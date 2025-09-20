import os
import requests
from datetime import datetime
# from langchain_google_genai import ChatGoogleGenerativeAI
from langchain_mistralai import ChatMistralAI
from dotenv import load_dotenv
import re
from typing import Dict, Any , Optional, List

import json
from pydantic import BaseModel
from langchain_openai import ChatOpenAI

load_dotenv()
# -------------- WeatherAPI Config --------------
BASE_URL = "https://api.weatherapi.com"
ENDPOINTS = {
    "current": "/v1/current.json",
    "forecast": "/v1/forecast.json",
    "astronomy": "/v1/astronomy.json",
    "marine": "/v1/marine.json",
    "history": "/v1/history.json",
    "alerts": "/v1/alerts.json",
    "future": "/v1/future.json",
    "search": "/v1/search.json",
}

TOPIC_ENDPOINT_MAP = {
    "greenhouse_gases": ("current", {"aqi": "yes"}),
    "air_quality": ("current", {"aqi": "yes"}),
    "heatwaves": ("forecast", {"days": 3, "aqi": "yes"}),
    "astronomy_solar": ("astronomy", {"dt": None}),
    "marine": ("marine", {}),
    "historical_weather": ("history", {"dt": None}),
    "alerts": ("alerts", {}),
    "future_forecast": ("future", {"dt": None}),
}

# -------------- LLM Config (Gemini) --------------
# LLM = ChatGoogleGenerativeAI(
#     model="gemini-1.5-flash",
#     temperature=0.2,
#     google_api_key=os.getenv("GOOGLE_API_KEY")
# )

# LLM = ChatMistralAI(
#     model="mistral-large-latest",
#     temperature=0.2,
#     mistral_api_key=os.getenv("MISTRAL_API_KEY")
# )

LLM = ChatOpenAI(
    api_key=os.getenv("NVIDIA_API_KEY"),
    base_url="https://integrate.api.nvidia.com/v1",
    model="mistralai/mistral-nemotron",
    temperature=0.1,
    max_tokens=6096
)

# -------------- WeatherAPI Helpers --------------
def call_weatherapi(endpoint_key: str, query: str, extra: dict | None = None) -> dict:
    """Call WeatherAPI with selected endpoint and params."""
    api_key = os.getenv("WEATHER_API_KEY")
    path = ENDPOINTS[endpoint_key]
    params = {"key": api_key, "q": query}
    if extra:
        params.update({k: v for k, v in extra.items() if v is not None})
    resp = requests.get(BASE_URL + path, params=params, timeout=12)
    resp.raise_for_status()
    return resp.json()

def parse_common_response(endpoint_key: str, data: dict) -> dict:
    """Parse WeatherAPI responses into compact summaries."""
    if endpoint_key == "current":
        cur = data["current"]
        return {
            "summary": f"{cur['temp_c']}°C, {cur['condition']['text']}, Humidity {cur['humidity']}%",
            "air_quality": cur.get("air_quality", {}),
        }
    if endpoint_key == "forecast":
        fdays = data.get("forecast", {}).get("forecastday", [])
        return {"summary": f"Forecast: {len(fdays)} day(s)", "forecast": fdays}
    if endpoint_key == "astronomy":
        astro = data.get("astronomy", {}).get("astro", {})
        return {"summary": f"Sunrise {astro.get('sunrise')}, Sunset {astro.get('sunset')}", "astro": astro}
    if endpoint_key == "marine":
        return {"summary": "Marine data available", "marine": data.get("marine", {})}
    if endpoint_key == "history":
        hist = data.get("forecast", {}).get("forecastday", [])
        return {"summary": f"History entries: {len(hist)}", "history": hist}
    if endpoint_key == "alerts":
        alerts = data.get("alerts", {})
        return {"summary": f"Alerts: {len(alerts.get('alert', []))}", "alerts": alerts}
    if endpoint_key == "future":
        fut = data.get("forecast", {}).get("forecastday", [])
        return {"summary": f"Future entries: {len(fut)}", "future": fut}
    if endpoint_key == "search":
        return {"summary": f"Search results count: {len(data)}", "results": data}
    return {"summary": str(data)}

# -------------- Teacher & Critic Helpers --------------
def generate_teacher_lesson(name: str, age: int | None, topic: str, parsed: dict) -> str:
    """Generate a draft lesson using Gemini (Teacher)."""
    weather_summary = parsed.get("summary", "")
    extra_context = ""
    if "air_quality" in parsed:
        aq = parsed["air_quality"]
        extra_context = f"Air quality PM2.5={aq.get('pm2_5')}, US EPA Index={aq.get('us-epa-index')}"

    prompt = (
        f"Create an engaging educational explanation for {name or 'Student'} "
        f"(age {age or 'unknown'}) about '{topic}'.\n\n"
        f"Local context: {weather_summary}\n{extra_context}\n\n"
        "Keep it age-appropriate and include one simple action the student can do today."
    )
    return LLM.invoke(prompt).content

def generate_critic_edit(draft_text: str) -> str:
    """Refine the draft lesson into a shorter, clearer final version (Critic)."""
    prompt = (
        "You are an editor. Make this shorter and clearer for a high-school student. "
        "Keep accuracy and one clear actionable step.\n\n"
        f"Draft:\n{draft_text}"
    )
    return LLM.invoke(prompt).content


plan_template = """
You are EcoGPT, a friendly, concise climate teacher and  coach for Indian youth.

Input context (JSON): {context}

Task:
1) Produce THREE actionable items tailored to the user: immediate, weekly, community. Each action MUST include:
   - id (string)
   - title (string)
   - type (immediate/weekly/community)
   - description (1 sentence)
   - estimatedImpact: {{ "value": number|null, "unit": string }}  (if not quantifiable set value to null)
   - tip (one-line practical tip)
   - citationKeys (array of short keys, optional)
   - completed (boolean, default false)

2) Provide ONE bonus action named `bonus_action` with the same schema as above (id/title/type/description/estimatedImpact/tip/citationKeys/completed).

3) Provide a one-line `impact_summary` (string) and a `confidence` level (one of: low, medium, high).

4) Create a short story of 10 sentences about the context (use `context.location.age_group):
   'age_group': 10 sentence short story(10 sentences)
   Make them local and culturally resonant. When possible mention the city from context (use `context.location.city`) and local cues (monsoon, autos, chai/chapati, rooftops, rickshaws, festivals). Tone: hopeful.

5) Provide a `detailed_explanation` object with:
   - `overview` (2-4 sentences explaining the topic in plain language),
   - `local_examples` (array of 3 examples). Each example must be an object with:
       - `title` (short)
       - `text` (2-3 sentences, use local context: city, weather, transport, meals, festivals, monsoon, etc.)
   - `why_it_matters` (1 short paragraph with impacts, use conservative numeric estimates if possible)

6) Output a single concise `illustration_prompt` (1 sentence) for an image generator summarizing the scene.

Important constraints:
- Use the `context` fields (for example: `context.location.city`, `context.aqi`, `context.rainfall`, `context.temperature`) to make actions, stories and examples specific and local.
- For estimatedImpact values, prefer conservative numeric estimates in kg CO2e or liters of water when appropriate, otherwise set value to null and unit to "unknown".
- All fields must be present. If some values are unknown, use null for numbers and an informative string where appropriate.
- **Output ONLY valid JSON**. No extra text, no commentary. The top-level JSON must contain exactly these keys:
  `actions` (array of 3 action objects), `bonus_action` (single action object),
  `impact_summary`, `confidence`, `story_child`, `story_teen`, `story_adult`,
  `detailed_explanation`, `illustration_prompt`.

Output JSON schema example (keys and types):
{{
  "actions": [
    {{
      "id": "action_1",
      "title": "Use Public Transport for 3 Days",
      "type": "immediate",
      "description": "Take the Delhi Metro instead of private vehicle",
      "estimatedImpact": {{ "value": 12, "unit": "kg CO2e" }},
      "tip": "Download the Metro app for easy planning",
      "citationKeys": ["aqi","transport_data"],
      "completed": false
    }},
    {{ "...": "..." }},
    {{ "...": "..." }}
  ],
  "impact_summary": "Your weekly choices can cut ~20kg CO2e.",
  "confidence": "high",
  "story_child": "Maya grew mint on her balcony and loved the smell!",
  "detailed_explanation": {{
    "overview": "Air quality affects breathing and climate...",
    "local_examples": [
      {{ "title": "Delhi Metro", "text": "Replacing a 10km car ride with metro avoids ~2kg CO2." }},
      {{ "title": "Chapati Cooking", "text": "Switching from coal tandoors to LPG reduces black carbon." }},
      {{ "title": "Monsoon Autos", "text": "Shared autos in rain cut fuel use vs. solo rides." }}
    ],
    "why_it_matters": "Small lifestyle changes multiplied by millions reduce CO2 and smog significantly."
  }},
  "illustration_prompt": "Youth in Delhi using metro, cycling, and rooftop gardens under monsoon clouds."
}}

Produce values tailored to the provided context JSON.
"""

class EstimatedImpact(BaseModel):
    value: Optional[float] = None
    unit: str = "unknown"

class ActionItem(BaseModel):
    id: str
    title: str
    type: str
    description: str
    estimatedImpact: EstimatedImpact
    tip: str
    citationKeys: List[str] = []
    completed: bool = False

class LocalExample(BaseModel):
    title: str
    text: str

class DetailedExplanation(BaseModel):
    overview: str
    local_examples: List[LocalExample]
    why_it_matters: str

class ActionPlan(BaseModel):
    actions: List[ActionItem]
    bonus_action: ActionItem
    impact_summary: str
    confidence: str
    story_child: str
    story_teen: str
    story_adult: str
    detailed_explanation: DetailedExplanation
    illustration_prompt: str


def generate_local_action_plan(context: dict) -> dict:
    """
    Calls Gemini with a strict schema and returns an ActionPlan dict.
    Always well-formed (thanks to Pydantic structured output).
    """
    print("Context for planner:", context)
    structured_llm = LLM.with_structured_output(ActionPlan)
    prompt = plan_template.format(context=json.dumps(context, ensure_ascii=False))
    plan: ActionPlan = structured_llm.invoke(prompt)
    return plan.model_dump()