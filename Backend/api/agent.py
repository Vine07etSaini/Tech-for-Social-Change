import os
from typing import TypedDict, Optional
from datetime import datetime
from langgraph.graph import StateGraph, START, END
# from langchain_google_genai import ChatGoogleGenerativeAI
# from langchain_mistralai import ChatMistralAI
from langchain_openai import ChatOpenAI

from .utils import generate_local_action_plan , call_weatherapi , parse_common_response
from .open_agent import extract_slots_from_message, TOPIC_ENDPOINT_MAP
import json
# ---------- State ----------
class AgentState(TypedDict):
    user_message: str
    profile: Optional[dict]
    topic: Optional[str]
    city: Optional[str]
    date: Optional[str]
    weather_summary : str
    decision: dict
    parsed: dict
    raw: dict
    plan: dict # plan produced by teacher

# ---------- LLM (if needed separately) ----------
# llm = ChatGoogleGenerativeAI(
#     model="gemini-1.5-flash",
#     temperature=0.2,
#     google_api_key=os.getenv("GOOGLE_API_KEY")
# )

llm = ChatOpenAI(
    api_key=os.getenv("NVIDIA_API_KEY"),
    base_url="https://integrate.api.nvidia.com/v1",
    model="mistralai/mistral-nemotron",
    temperature=0.1,
    max_tokens=4096
)

# ---------- Nodes ----------
def researcher(state: AgentState):
    slots = extract_slots_from_message(state["user_message"])
    topic = slots.get("topic")
    city = slots.get("city") or state.get("city") or (state.get("profile", {}).get("location_name") if state.get("profile") else None)
    date = slots.get("date")

    mapping = TOPIC_ENDPOINT_MAP.get(topic, TOPIC_ENDPOINT_MAP["greenhouse_gases"])
    endpoint_key, extras = mapping[0], mapping[1]
    extras = extras.copy() if extras else {}
    if endpoint_key in {"history", "future", "astronomy"}:
        extras["dt"] = date or datetime.now().strftime("%Y-%m-%d")

    if not city:
        raise ValueError("No city provided to researcher")

    payload = call_weatherapi(endpoint_key, city, extras)
    parsed = parse_common_response(endpoint_key, payload)
      
    state["topic"] = topic
    state["city"] = city
    state["date"] = extras.get("dt")
    state["decision"] = {"endpoint": endpoint_key, "topic": topic, "query": city, "extras": extras}
    state["parsed"] = parsed
    state["raw"] = payload
    return state

def summarizer(state: AgentState):
    """
    Use LLM to generate a plain text summary of the weather data.
    Input: raw_api_weather, city, decision
    Output: summary_text string
    """
    city = state.get("city", "Unknown City")
    decision = state.get("decision", {})
    raw = state.get("raw", {})
    
    print(f"Summarizer: {city} {decision} -> {raw}")
    print(f"Summarizer: {json.dumps(raw, ensure_ascii=False)[:4000]}")
    # Build the detailed prompt
    prompt = f"""
You are EcoGPT, a helpful climate assistant.

Task: Summarize the weather data in plain language with numeric values where possible
(e.g., temperatures in °C, rainfall in mm, wind in kph, PM2.5 in µg/m³).

Context:
- City: {city}
- Decision: {json.dumps(decision, ensure_ascii=False, indent=2)}
- Raw Weather Data: {json.dumps(raw, ensure_ascii=False)[:4000]}  # truncate if too big

Please provide a concise summary (4–6 sentences) that highlights:
- Average, min, max temperatures
- Air quality (PM2.5 / AQI if available)
- Rainfall or dryness
- Wind or extreme events
- Any risks or anomalies

Return ONLY plain text, no JSON.
"""

    # Simple LLM call
    try:
        response = llm.invoke(prompt)   # using your ChatOpenAI llm from above
        summary_text = response.content if hasattr(response, "content") else str(response)
        print(f"Summarizer: {summary_text}")
    except Exception as e:
        print(f"Error in summarizer: {e}")
        summary_text = f"Weather summarization failed: {str(e)}"

    state["weather_summary"] = summary_text
    return state

def teacher(state: AgentState):
    """
    Produce only:
      - local action plan & stories & detailed_explanation (using generate_local_action_plan)
      - we DO NOT produce draft/final lessons anymore
    """
    profile = state.get("profile", {})
    context = {
        "location": {"city": state["city"], "country": "India"},
        "aqi": state["parsed"].get("air_quality") if isinstance(state["parsed"], dict) else None,
        "weather_summary": state["weather_summary"] if isinstance(state["parsed"], dict) else None,
        "user_query": state.get("user_message"),
        "user_profile": {
            "age_group": profile.get("age_group"),
            "gender": profile.get("gender"),
            "lifestyle": profile.get("lifestyle"),
            "lifestyle_summary": profile.get("lifestyle_summary")
        }
    }
    print(f"Teacher: {context}")
    try:
        plan = generate_local_action_plan(context)
    except Exception as e:
        plan = {"error": "plan_generation_failed", "detail": str(e)}

    # Ensure basic normalization (avoid returning partial/malformed plan)
    if isinstance(plan, dict):
        # guarantee keys exist and minimal shapes
        plan.setdefault("actions", [])
        plan.setdefault("bonus_action", {})
        plan.setdefault("impact_summary", "")
        plan.setdefault("confidence", "low")
        plan.setdefault("story_child", "")
        plan.setdefault("story_teen", "")
        plan.setdefault("story_adult", "")
        plan.setdefault("detailed_explanation", {"overview": "", "local_examples": [], "why_it_matters": ""})
        plan.setdefault("illustration_prompt", "")
    state["plan"] = plan
    return state

def critic(state: AgentState):
    # We won't produce a lesson; critic will do light sanitization on plan
    p = state.get("plan")
    if isinstance(p, dict):
        # make sure actions have required defaults
        def fix_action(a):
            if not isinstance(a, dict):
                return {"id":"unknown","title":"Invalid","type":"immediate","description":"", "estimatedImpact":{"value":None,"unit":"unknown"},"tip":"","citationKeys":[],"completed":False}
            a.setdefault("id", "act_"+str(abs(hash(str(a)))%10000))
            a.setdefault("title", "Untitled")
            a.setdefault("type", "immediate")
            a.setdefault("description", "")
            ei = a.get("estimatedImpact")
            if not isinstance(ei, dict):
                a["estimatedImpact"] = {"value": None, "unit": "unknown"}
            else:
                a["estimatedImpact"].setdefault("value", None)
                a["estimatedImpact"].setdefault("unit", "unknown")
            a.setdefault("tip", "")
            a.setdefault("citationKeys", [])
            a.setdefault("completed", False)
            return a

        p["actions"] = [fix_action(a) for a in p.get("actions", [])][:3]
        p["bonus_action"] = fix_action(p.get("bonus_action", {}))
        # ensure detailed_explanation keys
        de = p.get("detailed_explanation", {})
        de.setdefault("overview", "")
        de.setdefault("local_examples", [])
        de.setdefault("why_it_matters", "")
        p["detailed_explanation"] = de
        p.setdefault("impact_summary", "")
        p.setdefault("confidence", "low")
        p.setdefault("story_child", "")
        p.setdefault("story_teen", "")
        p.setdefault("story_adult", "")
        p.setdefault("illustration_prompt", "")
        state["plan"] = p
    return state

# ---------- Build Graph ----------
graph = StateGraph(AgentState)
graph.add_node("researcher", researcher)
graph.add_node("summarizer", summarizer)
graph.add_node("teacher", teacher)
graph.add_node("critic", critic)

graph.add_edge(START, "researcher")
graph.add_edge("researcher", "summarizer")
graph.add_edge("summarizer", "teacher")
graph.add_edge("teacher", "critic")
graph.add_edge("critic", END)

agent_app = graph.compile()
