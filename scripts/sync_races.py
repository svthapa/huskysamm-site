import json
import os
import re
from datetime import datetime, timezone
from pathlib import Path
import requests

RESULTS_FILE = Path("data/results.json")


def format_seconds(total_seconds: int | float) -> str:
    """Convert seconds to H:MM:SS or MM:SS."""
    secs = int(round(total_seconds))
    h, rem = divmod(secs, 3600)
    m, s = divmod(rem, 60)
    return f"{h}:{m:02d}:{s:02d}" if h > 0 else f"{m}:{s:02d}"


def format_ticks(ticks: int | float) -> str:
    """Athlinks often returns finish time in milliseconds or .NET ticks."""
    if not ticks:
        return "Official"
    val = float(ticks)
    if val > 1e10:  # .NET 100-nanosecond ticks
        return format_seconds(val / 1e7)
    if val > 86400 * 5:  # milliseconds
        return format_seconds(val / 1000.0)
    return format_seconds(val)


def classify_category(name: str, sport: str = "", miles: float = 0.0) -> str:
    text = f"{name} {sport}".lower()
    if any(k in text for k in ["tri", "ironman", "70.3", "duathlon", "multisport"]):
        return "Triathlon"
    if miles >= 27.0 or any(k in text for k in ["50k", "50m", "50 mile", "100k", "100m", "ultra"]):
        return "Ultra"
    return "Run"


def format_distance(miles: float, label: str = "") -> str:
    if label:
        return label
    if miles <= 0:
        return "Race"
    if 0.9 <= miles <= 1.1:
        return "1 Mile"
    if 3.0 <= miles <= 3.25:
        return "5K"
    if 6.0 <= miles <= 6.4:
        return "10K"
    if 12.8 <= miles <= 13.4:
        return "13.1 Miles"
    if 25.8 <= miles <= 26.6:
        return "26.2 Miles"
    return f"{miles:.1f} Miles"


def fetch_athlinks_races(athlete_id: str) -> list[dict]:
    """Fetch official race results from Athlinks public athlete API."""
    if not athlete_id:
        print("ATHLINKS_ATHLETE_ID not set; skipping Athlinks.")
        return []

    url = f"https://alaska.athlinks.com/athletes/api/{athlete_id}/Races"
    headers = {
        "User-Agent": "Mozilla/5.0 (compatible; huskysamm-site-sync/1.0)",
        "Accept": "application/json",
    }

    try:
        resp = requests.get(url, headers=headers, timeout=20)
        resp.raise_for_status()
        payload = resp.json()
    except Exception as exc:
        print(f"Warning: Athlinks fetch failed ({exc}). Keeping existing entries.")
        return []

    # Handle both top-level list or {"result": [...]} / {"races": [...]} shapes
    if isinstance(payload, list):
        raw_races = payload
    else:
        raw_races = (
            payload.get("result")
            or payload.get("races")
            or payload.get("Races")
            or []
        )

    races = []
    for item in raw_races:
        event_name = (
            item.get("raceName")
            or item.get("eventName")
            or item.get("RaceName")
            or "Official Race"
        ).strip()

        raw_date = (
            item.get("raceDate")
            or item.get("eventDate")
            or item.get("RaceDate")
            or ""
        )
        date_str = str(raw_date)[:10]  # YYYY-MM-DD
        if not re.match(r"^\d{4}-\d{2}-\d{2}$", date_str):
            continue

        # Distance handling (Athlinks may provide meters or miles or a course pattern name)
        dist_label = (
            item.get("coursePattern")
            or item.get("courseName")
            or item.get("CoursePattern")
            or ""
        )
        dist_meters = item.get("distance") or item.get("Distance") or 0
        miles = float(dist_meters) / 1609.344 if dist_meters and float(dist_meters) > 500 else 0.0

        # Finish time
        time_str = item.get("displayTime") or item.get("time") or ""
        if not time_str:
            ticks = item.get("ticks") or item.get("Ticks") or item.get("timeInSeconds") or 0
            time_str = format_ticks(ticks)

        # Placement highlight
        highlights = []
        rank_o = item.get("rankO") or item.get("overallRank")
        rank_a = item.get("rankA") or item.get("ageGroupRank")
        if rank_o and int(rank_o) <= 10:
            highlights.append(f"#{rank_o} Overall")
        if rank_a and int(rank_a) <= 3:
            highlights.append(f"#{rank_a} Age Group")
        highlight = " • ".join(highlights) if highlights else "Official Chip Time"

        category = classify_category(
            event_name,
            str(item.get("raceCategory") or item.get("RaceCategory") or ""),
            miles,
        )

        races.append({
            "date": date_str,
            "event": event_name,
            "category": category,
            "distance": format_distance(miles, dist_label),
            "time": str(time_str),
            "highlight": highlight,
            "source": "athlinks",
        })

    print(f"Fetched {len(races)} races from Athlinks.")
    return races


def fetch_strava_races() -> list[dict]:
    """Fetch activities tagged as Race (workout_type 1 or 11) from Strava."""
    client_id = os.getenv("STRAVA_CLIENT_ID")
    client_secret = os.getenv("STRAVA_CLIENT_SECRET")
    refresh_token = os.getenv("STRAVA_REFRESH_TOKEN")

    if not all([client_id, client_secret, refresh_token]):
        print("Strava credentials not set; skipping Strava.")
        return []

    try:
        token_resp = requests.post(
            "https://www.strava.com/oauth/token",
            data={
                "client_id": client_id,
                "client_secret": client_secret,
                "refresh_token": refresh_token,
                "grant_type": "refresh_token",
            },
            timeout=20,
        )
        token_resp.raise_for_status()
        access_token = token_resp.json()["access_token"]
    except Exception as exc:
        print(f"Warning: Strava auth failed ({exc}). Skipping Strava.")
        return []

    races = []
    page = 1
    headers = {"Authorization": f"Bearer {access_token}"}

    while page <= 10:  # Up to 1,000 recent activities
        resp = requests.get(
            "https://www.strava.com/api/v3/athlete/activities",
            headers=headers,
            params={"per_page": 100, "page": page},
            timeout=20,
        )
        resp.raise_for_status()
        activities = resp.json()
        if not activities:
            break

        for act in activities:
            # Strava workout_type: 1 = Run Race, 11 = Ride Race
            if act.get("workout_type") not in (1, 11):
                continue

            date_str = str(act.get("start_date_local", ""))[:10]
            name = act.get("name", "Race").strip()
            miles = float(act.get("distance", 0)) / 1609.344
            elapsed = act.get("elapsed_time", 0)
            category = classify_category(name, act.get("sport_type", ""), miles)

            races.append({
                "date": date_str,
                "event": name,
                "category": category,
                "distance": format_distance(miles),
                "time": format_seconds(elapsed),
                "highlight": "Strava Verified Race",
                "source": "strava",
            })

        page += 1

    print(f"Fetched {len(races)} race activities from Strava.")
    return races


def merge_races(existing: list[dict], athlinks: list[dict], strava: list[dict]) -> list[dict]:
    """
    Priority order:
    1. Manual entries (source == 'manual' or entries without a source tag)
    2. Athlinks official chip results
    3. Strava race activities (skipped if a race already exists on the same date)
    """
    merged: dict[str, dict] = {}

    # Preserve manual entries (like 2 Ironmans in 2 Days or custom highlights)
    for r in existing:
        if r.get("source", "manual") == "manual":
            key = f"manual::{r['date']}::{r['event'].lower()}"
            r["source"] = "manual"
            merged[key] = r

    # Track dates already covered by manual or Athlinks so Strava doesn't duplicate them
    covered_dates = {r["date"] for r in merged.values() if len(r["date"]) == 10}

    for r in athlinks:
        key = f"athlinks::{r['date']}::{r['event'].lower()}"
        merged[key] = r
        covered_dates.add(r["date"])

    for r in strava:
        if r["date"] in covered_dates:
            continue
        key = f"strava::{r['date']}::{r['event'].lower()}"
        merged[key] = r

    return sorted(merged.values(), key=lambda x: x.get("date", ""), reverse=True)


def main():
    if RESULTS_FILE.exists():
        data = json.loads(RESULTS_FILE.read_text(encoding="utf-8"))
    else:
        data = {"last_updated": "", "personal_bests": [], "races": []}

    athlinks_races = fetch_athlinks_races(os.getenv("ATHLINKS_ATHLETE_ID", "").strip())
    strava_races = fetch_strava_races()

    data["races"] = merge_races(data.get("races", []), athlinks_races, strava_races)
    data["last_updated"] = datetime.now(timezone.utc).strftime("%Y-%m-%d")

    RESULTS_FILE.parent.mkdir(parents=True, exist_ok=True)
    RESULTS_FILE.write_text(json.dumps(data, indent=2) + "\n", encoding="utf-8")
    print(f"Saved {len(data['races'])} total races to {RESULTS_FILE}.")


if __name__ == "__main__":
    main()
