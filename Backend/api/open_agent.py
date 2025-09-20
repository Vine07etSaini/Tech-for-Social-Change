# tutor/open_agent.py
import os
import re
import json
import requests
from datetime import datetime , timedelta
from typing import Tuple, Dict, Any, Optional
from langchain_google_genai import ChatGoogleGenerativeAI
from dotenv import load_dotenv
from langchain_openai import ChatOpenAI
load_dotenv()

# CONFIG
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

# LLM (Gemini) instance
# LLM = ChatGoogleGenerativeAI(
#     model="gemini-1.5-flash",
#     temperature=0.0,
#     google_api_key=os.getenv("GOOGLE_API_KEY")
# )

LLM = ChatOpenAI(
    api_key=os.getenv("NVIDIA_API_KEY"),
    base_url="https://integrate.api.nvidia.com/v1",
    model="mistralai/mistral-nemotron",
    temperature=0.1,
    max_tokens=4096
)

# ---------------- helpers ----------------
def call_weatherapi(endpoint_key: str, query: str, extra: Optional[Dict[str,Any]] = None) -> dict:
    api_key = os.getenv("WEATHER_API_KEY")
    path = ENDPOINTS[endpoint_key]
    params = {"key": api_key, "q": query}
    if extra:
        params.update({k: v for k, v in extra.items() if v is not None})
    resp = requests.get(BASE_URL + path, params=params, timeout=12)
    resp.raise_for_status()
    return resp.json()

def parse_common_response(endpoint_key: str, data: dict) -> dict:
    if endpoint_key == "current":
        cur = data["current"]
        return {"summary": f"{cur['temp_c']}°C, {cur['condition']['text']}, Humidity {cur['humidity']}%", "air_quality": cur.get("air_quality", {})}
    if endpoint_key == "forecast":
        fdays = data.get("forecast", {}).get("forecastday", [])
        return {"summary": f"Forecast for {data.get('location',{}).get('name')} — {len(fdays)} day(s)", "forecast": fdays}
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

# ---------------- parsing & decision ----------------
CLASSIFY_PROMPT = """
You are an assistant that extracts intent for a climate tutoring agent.
Given a user message, return a JSON object with keys:
 - topic: one of [greenhouse_gases, air_quality, heatwaves, astronomy_solar, marine, historical_weather, alerts, future_forecast] or null
 - city: city name mentioned by user or null
 - date: date string in YYYY-MM-DD if user explicitly asked for a specific date, else null
 - query: short query string to pass to WeatherAPI (city or lat,lon) - prefer city if available
Return only valid JSON.
User message:
\"\"\"{message}\"\"\"
"""

def extract_slots_from_message(message: str) -> Dict[str, Optional[str]]:
    # ask LLM to extract structured slots
    try:
        raw = LLM.invoke(CLASSIFY_PROMPT.format(message=message)).content
    except Exception:
        raw = None

    # try to extract JSON from LLM response
    if raw:
        m = re.search(r"(\{(?:.|\n)*\})", raw)
        candidate = m.group(1) if m else raw.strip()
        try:
            parsed = json.loads(candidate)
            # normalize
            topic = parsed.get("topic")
            if isinstance(topic, str):
                topic = topic.strip().lower().replace(" ", "_")
                if topic not in TOPIC_ENDPOINT_MAP:
                    topic = None
            return {
                "topic": topic,
                "city": parsed.get("city"),
                "date": parsed.get("date"),
                "query": parsed.get("query") or parsed.get("city")
            }
        except Exception:
            pass

    # fallback heuristics
    # topic keyword match
    lower = message.lower()
    topic = None
    for t in TOPIC_ENDPOINT_MAP.keys():
        if t.replace("_"," ") in lower or t in lower:
            topic = t
            break
    # detect city: simple heuristic: look for 'in CITY' or capitalized words sequence
    city_match = re.search(r"in\s+([A-Za-z\s\-]{2,40})", message, re.I)
    city = city_match.group(1).strip() if city_match else None
    # date detection YYYY-MM-DD or words like tomorrow/today/yesterday
    date = None
    mdate = re.search(r"(\d{4}-\d{2}-\d{2})", message)
    if mdate:
        date = mdate.group(1)
    elif "tomorrow" in lower:
        date = (datetime.now().date() + timedelta(days=1)).strftime("%Y-%m-%d")
    elif "today" in lower:
        date = datetime.now().date().strftime("%Y-%m-%d")
    return {"topic": topic, "city": city, "date": date, "query": city}
