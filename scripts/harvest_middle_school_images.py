#!/usr/bin/env python3
"""Add topic-matched, openly licensed images inside every middle-school lesson section.

Images are fetched from Wikimedia Commons, converted to compact local WebP files,
and recorded with creator, license, and source URL. Persian lesson titles are
translated through MyMemory solely to improve image-search relevance.
"""
from __future__ import annotations

import html
import io
import json
import re
import sys
import time
import urllib.error
import urllib.parse
import urllib.request
from pathlib import Path
from typing import Any

from PIL import Image, ImageOps

ROOT = Path(__file__).resolve().parents[1]
COURSE_PATH = ROOT / "learning-platform/data/course-content.js"
IMAGE_DIR = ROOT / "learning-platform/assets/images/lesson-library/middle-school"
CREDITS_PATH = ROOT / "learning-platform/data/lesson-image-credit-register-middle-school.md"
COMMONS_API = "https://commons.wikimedia.org/w/api.php"
MYMEMORY_API = "https://api.mymemory.translated.net/get"
GOOGLE_TRANSLATE_API = "https://translate.googleapis.com/translate_a/single"
_TRANSLATION_CACHE: dict[tuple[str, str], str] = {}
_MYMEMORY_RATE_LIMITED = False
USER_AGENT = (
    "MasirDanesh-LessonImageHarvester/1.0 "
    "(educational open-media integration; https://github.com/mahyarsoltanian1-creator/welcome-demo)"
)
MAX_DOWNLOAD_BYTES = 5 * 1024 * 1024
ALLOWED_MIME = {"image/jpeg", "image/png", "image/webp", "image/gif", "image/svg+xml"}
STOPWORDS = {
    "the", "and", "for", "with", "from", "into", "about", "this", "that", "their",
    "lesson", "chapter", "image", "photo", "picture", "educational", "school",
    "study", "book", "grade", "middle", "secondary", "science", "subject",
    "of", "in", "on", "to", "by", "or", "an", "a", "is", "are",
}
BLOCKED = {
    "ai generated", "ai-generated", "stable diffusion", "midjourney", "dall-e",
    "gemini", "memorial", "river is dying", "grazing incidence", "x-ray telescope",
    "pentylenetetrazol", "methamphetamine", "cocaine", "heroin",
}
SUBJECT_HINTS = {
    "science": "biology chemistry physics natural science experiment",
    "math": "mathematics algebra geometry mathematical model",
    "social": "history geography culture society map",
    "arabic": "Arabic language alphabet calligraphy manuscript",
    "english": "English language vocabulary learning",
    "literature": "Persian literature poetry manuscript book",
    "writing": "writing calligraphy language text",
    "quran": "Quran Arabic calligraphy manuscript",
    "religion": "religion culture architecture mosque",
}

# Queries are written against the exact lesson topic to avoid relying on a
# machine translation of Persian book headings for geography sections.
SOCIAL_GEOGRAPHY_QUERY_OVERRIDES = {
    "7-social": {
        (4, 0): "Iran geographic location map neighboring countries Caspian Sea Persian Gulf",
        (4, 1): "Iran physical relief map Alborz Zagros mountains central plateau",
        (5, 0): "Iran climate zones precipitation temperature map",
        (5, 1): "Iran protected habitats wetlands forests deserts wildlife ecosystems",
        (7, 0): "Iran tourism historic monuments natural attractions travel destinations",
        (7, 1): "Iran UNESCO heritage sites cultural landscapes tourism",
    },
    "8-social": {
        (8, 0): "Asia physical geography relief map Himalaya Tibetan Plateau Gobi Desert rivers",
        (8, 1): "Asia population density urbanization agriculture industry economic geography map",
        (9, 0): "Southwest Asia physical geography relief map Zagros Anatolia Arabian Peninsula",
        (9, 1): "Iran Southwest Asia political map Persian Gulf Strait of Hormuz countries",
        (10, 0): "Europe physical geography relief map Alps rivers climate regions",
        (10, 1): "Africa physical geography relief map Sahara Nile Congo basin climate vegetation",
        (11, 0): "North America South America physical relief geography map Rocky Mountains Andes",
        (11, 1): "Australia Oceania physical geography map islands Great Barrier Reef",
    },
    "9-social": {
        (0, 0): "Earth planet satellite photograph continents oceans globe",
        (0, 1): "Earth rotation revolution day night seasons orbit educational diagram",
        (1, 0): "Earth physical relief map mountains plains ocean basins landforms",
        (1, 1): "Earth water cycle atmosphere hydrosphere ocean currents climate map",
        (2, 0): "World terrestrial biomes distribution map tundra forest desert savanna",
        (2, 1): "Endangered ecosystems biodiversity habitat conservation forest coral reef",
        (3, 0): "World population density distribution map population geography",
    },
}

# Hand-reviewed Wikimedia Commons sources for grade 8 geography.
# Persian captions are supplied locally; no external translation API is needed.
SOCIAL_GEOGRAPHY_FILE_OVERRIDES = {
    "8-social": {
        (8, 0): [
            ("Asia - mapa físico con relieve (Atlas Abierto).png", "نقشهٔ ناهمواری‌های آسیا؛ رشته‌کوه‌ها، فلات‌ها، رودها و ژرفای دریاها"),
            ("DEMTibet.png", "مدل ارتفاعی فلات تبت و رشته‌کوه هیمالیا در آسیای مرکزی و جنوبی"),
        ],
        (8, 1): [
            ("Population density, Asia, 2023.svg", "نقشهٔ تراکم جمعیت در قارهٔ آسیا در سال ۲۰۲۳"),
            ("Populous Asia (physical, political, population) with legend.jpg", "نقشهٔ ترکیبی آسیا؛ ویژگی‌های طبیعی، مرزهای سیاسی و پراکندگی جمعیت"),
        ],
        (9, 0): [
            ("Iran relief location map.jpg", "جایگاه فلات ایران در پیوند با آناتولی، هندوکش و نواحی پیرامونی جنوب غربی آسیا"),
            ("Zagros Mountains Forest Steppe Ecoregion - Relief Map.png", "نقشهٔ ناهمواری و پهنهٔ بوم‌شناختی رشته‌کوه زاگرس"),
        ],
        (9, 1): [
            ("Iran Physiography.jpg", "نقشهٔ ناهمواری‌ها و واحدهای طبیعی ایران"),
            ("Iran Pop Density 2017.svg", "نقشهٔ پراکندگی و تراکم جمعیت استان‌های ایران؛ داده‌های سال ۱۳۹۵"),
        ],
        (10, 0): [
            ("Maury Geography 101A Europe relief.jpg", "نقشهٔ برجستگی‌ها و ناهمواری‌های قارهٔ اروپا (نقشهٔ تاریخی؛ مناسبِ نمایش ناهمواری‌ها، نه مرزهای سیاسی امروز)"),
            ("Population density, Europe, 2024.svg", "نقشهٔ تراکم جمعیت در کشورهای اروپا در سال ۲۰۲۴"),
        ],
        (10, 1): [
            ("Physical Map of Africa.svg", "نقشهٔ طبیعی آفریقا با نام عوارض جغرافیایی"),
            ("Map of Africa (physical, political, population) with legend.jpg", "نقشهٔ ترکیبی آفریقا؛ ناهمواری‌ها، کشورهای سیاسی و پراکندگی جمعیت"),
        ],
        (11, 0): [
            ("América físico-político.jpg", "نقشهٔ فیزیکی ـ سیاسی قارهٔ آمریکا"),
            ("North America laea relief location map.jpg", "نقشهٔ برجستگی و ناهمواری‌های آمریکای شمالی"),
        ],
        (11, 1): [
            ("Australia relief map.jpg", "نقشهٔ ناهمواری‌های استرالیا و مرز ایالت‌های آن"),
            ("Oceania satellite map.jpg", "تصویر ماهواره‌ای اقیانوسیه؛ خشکی‌ها و ژرفای بستر اقیانوس"),
        ],
    }
}

SOCIAL_GEOGRAPHY_REGION_TERMS = {
    "asia": {"asia", "asian", "himalaya", "tibetan"},
    "southwest": {"southwest", "west", "iran", "middle", "arabian", "persian", "gulf"},
    "europe": {"europe", "european", "alps"},
    "africa": {"africa", "african", "sahara", "nile"},
    "north": {"north", "america", "american", "rocky"},
    "south": {"south", "america", "andes"},
    "oceania": {"australia", "oceania", "pacific"},
    "iran": {"iran", "iranian", "persian", "zagros", "alborz"},
    "earth": {"earth", "planet", "globe", "terrestrial"},
}



def clean_html(value: Any) -> str:
    if isinstance(value, dict):
        value = value.get("value", "")
    value = html.unescape(str(value or ""))
    value = re.sub(r"<br\s*/?>", " ", value, flags=re.I)
    value = re.sub(r"<[^>]+>", " ", value)
    value = re.sub(r"\{\{[^}]+\}\}", " ", value)
    return re.sub(r"\s+", " ", value).strip()


def extract_json_assignment(raw: str, marker: str) -> tuple[dict, str, str]:
    marker_at = raw.find(marker)
    if marker_at < 0:
        raise RuntimeError("Could not find " + marker + " assignment")
    eq = raw.find("=", marker_at)
    start = raw.find("{", eq)
    if eq < 0 or start < 0:
        raise RuntimeError("Malformed JavaScript assignment")
    depth = 0
    in_string = False
    escaped = False
    end = -1
    for pos in range(start, len(raw)):
        char = raw[pos]
        if in_string:
            if escaped:
                escaped = False
            elif char == "\\":
                escaped = True
            elif char == '"':
                in_string = False
            continue
        if char == '"':
            in_string = True
        elif char == "{":
            depth += 1
        elif char == "}":
            depth -= 1
            if depth == 0:
                end = pos + 1
                break
    if end < 0:
        raise RuntimeError("Unclosed JSON object in course content")
    data = json.loads(raw[start:end])
    return data, raw[:start], raw[end:]


def request_json(url: str, attempts: int = 3, timeout: int = 25) -> dict:
    last_error: Exception | None = None
    for attempt in range(attempts):
        req = urllib.request.Request(url, headers={"User-Agent": USER_AGENT})
        try:
            with urllib.request.urlopen(req, timeout=timeout) as response:
                return json.loads(response.read().decode("utf-8"))
        except (urllib.error.URLError, TimeoutError, json.JSONDecodeError) as exc:
            last_error = exc
            if attempt + 1 < attempts:
                time.sleep(min(2 ** attempt, 8))
    raise RuntimeError("Request failed: " + str(last_error))


def parse_google_translation(payload: Any) -> str:
    """Extract translated segments from the public Google Translate response shape."""
    if not isinstance(payload, list) or not payload or not isinstance(payload[0], list):
        return ""
    parts = []
    for segment in payload[0]:
        if isinstance(segment, list) and segment and isinstance(segment[0], str):
            parts.append(segment[0])
    return clean_html(" ".join(parts))


def google_translate_text(text: str, langpair: str) -> str:
    source, target = langpair.split("|", 1)
    query = urllib.parse.urlencode({
        "client": "gtx",
        "sl": source,
        "tl": target,
        "dt": "t",
        "q": text[:450],
    })
    payload = request_json(GOOGLE_TRANSLATE_API + "?" + query, attempts=1, timeout=14)
    return parse_google_translation(payload)


def translate_cached(text: str, langpair: str) -> str:
    global _MYMEMORY_RATE_LIMITED
    cleaned = clean_html(text)
    if not cleaned:
        return ""
    cache_key = (cleaned, langpair)
    if cache_key in _TRANSLATION_CACHE:
        return _TRANSLATION_CACHE[cache_key]

    translated = ""
    if not _MYMEMORY_RATE_LIMITED:
        query = urllib.parse.urlencode({"q": cleaned[:450], "langpair": langpair})
        try:
            payload = request_json(MYMEMORY_API + "?" + query, attempts=2, timeout=18)
            translated = clean_html((payload.get("responseData") or {}).get("translatedText"))
            status = payload.get("responseStatus")
            response_details = str(payload.get("responseDetails") or "")
            if status == 429 or "429" in response_details or "too many requests" in response_details.lower():
                _MYMEMORY_RATE_LIMITED = True
                translated = ""
        except Exception as exc:
            detail = str(exc)
            if "429" in detail or "too many requests" in detail.lower():
                _MYMEMORY_RATE_LIMITED = True
            print("Primary translation warning:", detail[:160], flush=True)
            translated = ""

    source, target = langpair.split("|", 1)
    valid = (
        translated
        and not re.search(r"[\u0600-\u06FF]", translated) if target == "en"
        else translated and re.search(r"[\u0600-\u06FF]", translated)
    )
    if not valid:
        try:
            translated = google_translate_text(cleaned, langpair)
        except Exception as exc:
            print("Backup translation warning:", str(exc)[:160], flush=True)
            translated = ""

    if target == "en" and re.search(r"[\u0600-\u06FF]", translated):
        translated = ""
    if target == "fa" and not re.search(r"[\u0600-\u06FF]", translated):
        translated = ""
    _TRANSLATION_CACHE[cache_key] = translated
    return translated


def translate_title(text: str, langpair: str = "fa|en") -> str:
    return translate_cached(text, langpair)


def translate_image_title(text: str) -> str:
    """Translate the Commons image title so English titles have a Persian label."""
    cleaned = re.sub(r"\.(jpe?g|png|webp|gif|svg)$", "", str(text), flags=re.I)
    cleaned = cleaned.replace("_", " ").strip()
    return translate_cached(cleaned, "en|fa")


def tokens(value: str) -> set[str]:
    return {
        item for item in re.findall(r"[a-z0-9]+", value.lower())
        if len(item) > 2 and item not in STOPWORDS
    }


def license_info(meta: dict) -> tuple[bool, str, str]:
    short = clean_html(meta.get("LicenseShortName"))
    usage = clean_html(meta.get("UsageTerms"))
    name = short or usage
    normalized = name.lower()
    allowed = (
        normalized.startswith("cc by ")
        or normalized.startswith("cc by-sa ")
        or normalized.startswith("cc0")
        or "public domain" in normalized
        or "public domain mark" in normalized
    )
    url = clean_html(meta.get("LicenseUrl"))
    if not url and "public domain" in normalized:
        url = "https://creativecommons.org/publicdomain/mark/1.0/"
    return allowed, name, url


def commons_candidates(query: str, relevant_terms: set[str]) -> list[dict]:
    params = {
        "action": "query",
        "format": "json",
        "generator": "search",
        "gsrnamespace": "6",
        "gsrlimit": "30",
        "gsrsearch": query,
        "prop": "imageinfo",
        "iiprop": "url|extmetadata|size|mime|sha1",
        "iiextmetadatafilter": "Artist|Credit|ImageDescription|LicenseShortName|LicenseUrl",
        "iiurlwidth": "900",
        "maxlag": "5",
    }
    payload = request_json(COMMONS_API + "?" + urllib.parse.urlencode(params))
    pages = (payload.get("query") or {}).get("pages") or {}
    query_terms = tokens(query)
    found: list[dict] = []
    for page in pages.values():
        infos = page.get("imageinfo") or []
        if not infos:
            continue
        info = infos[0]
        mime = str(info.get("mime", "")).lower()
        if mime not in ALLOWED_MIME:
            continue
        width = int(info.get("width", 0) or 0)
        height = int(info.get("height", 0) or 0)
        if min(width, height) < 280:
            continue
        meta = info.get("extmetadata") or {}
        allowed, license_name, license_url = license_info(meta)
        if not allowed:
            continue
        title = str(page.get("title", "")).replace("File:", "", 1)
        description = clean_html(meta.get("ImageDescription"))
        artist = clean_html(meta.get("Artist")) or clean_html(meta.get("Credit"))
        full_text = " ".join((title, description, artist)).lower()
        if any(term in full_text for term in BLOCKED):
            continue
        corpus = tokens(title + " " + description)
        relevance = len(query_terms.intersection(corpus))
        topic_relevance = len(relevant_terms.intersection(corpus))
        if relevance < 1 or (relevant_terms and topic_relevance < 1):
            continue
        image_url = info.get("thumburl") or info.get("url")
        source_url = info.get("descriptionurl")
        if not image_url or not source_url:
            continue
        found.append({
            "title": title,
            "description": description[:900],
            "artist": artist or "Wikimedia Commons contributor",
            "mime": mime,
            "width": width,
            "height": height,
            "sha1": info.get("sha1", ""),
            "image_url": image_url,
            "source": source_url,
            "license": license_name,
            "license_url": license_url,
            "score": relevance * 3 + topic_relevance,
        })
    found.sort(
        key=lambda item: (
            item["score"],
            min(item["width"], item["height"]),
            item["width"] * item["height"],
        ),
        reverse=True,
    )
    return found


def commons_file_candidate(file_title: str) -> dict | None:
    """Load one hand-selected Commons file and verify its reuse licence."""
    params = {
        "action": "query", "format": "json", "titles": "File:" + file_title,
        "prop": "imageinfo", "iiprop": "url|extmetadata|size|mime|sha1",
        "iiextmetadatafilter": "Artist|Credit|ImageDescription|LicenseShortName|LicenseUrl",
        "iiurlwidth": "1100", "maxlag": "5",
    }
    payload = request_json(COMMONS_API + "?" + urllib.parse.urlencode(params))
    pages = (payload.get("query") or {}).get("pages") or {}
    for page in pages.values():
        if "missing" in page:
            return None
        infos = page.get("imageinfo") or []
        if not infos:
            return None
        info = infos[0]
        mime = str(info.get("mime", "")).lower()
        if mime not in ALLOWED_MIME:
            return None
        image_url = info.get("thumburl") if mime == "image/svg+xml" else (info.get("thumburl") or info.get("url"))
        if not image_url:
            return None
        width, height = int(info.get("width", 0) or 0), int(info.get("height", 0) or 0)
        if min(width, height) < 280:
            return None
        meta = info.get("extmetadata") or {}
        allowed, license_name, license_url = license_info(meta)
        if not allowed:
            return None
        title = str(page.get("title", "")).replace("File:", "", 1)
        description = clean_html(meta.get("ImageDescription"))
        artist = clean_html(meta.get("Artist")) or clean_html(meta.get("Credit"))
        if any(term in " ".join((title, description, artist)).lower() for term in BLOCKED):
            return None
        source_url = info.get("descriptionurl")
        if not source_url:
            return None
        return {"title": title, "description": description[:900],
                "artist": artist or "Wikimedia Commons contributor", "mime": mime,
                "width": width, "height": height, "sha1": info.get("sha1", ""),
                "image_url": image_url, "source": source_url, "license": license_name,
                "license_url": license_url, "score": 999}
    return None



def download_as_webp(image_url: str, destination: Path) -> bool:
    req = urllib.request.Request(
        image_url,
        headers={
            "User-Agent": USER_AGENT,
            "Accept": "image/avif,image/webp,image/png,image/jpeg,*/*;q=0.8",
        },
    )
    with urllib.request.urlopen(req, timeout=40) as response:
        binary = response.read(MAX_DOWNLOAD_BYTES + 1)
    if len(binary) > MAX_DOWNLOAD_BYTES or len(binary) < 4000:
        return False
    with Image.open(io.BytesIO(binary)) as opened:
        image = ImageOps.exif_transpose(opened)
        image.thumbnail((1100, 1100), Image.Resampling.LANCZOS)
        if image.mode in ("RGBA", "LA") or "transparency" in image.info:
            background = Image.new("RGB", image.size, "white")
            if image.mode != "RGBA":
                image = image.convert("RGBA")
            background.paste(image, mask=image.getchannel("A"))
            image = background
        else:
            image = image.convert("RGB")
        destination.parent.mkdir(parents=True, exist_ok=True)
        image.save(destination, "WEBP", quality=80, method=5)
    return destination.exists() and destination.stat().st_size > 2500


def subject_hint(course_id: str) -> str:
    for key in ("science", "math", "social", "arabic", "english", "literature", "writing", "quran", "religion"):
        if key in course_id:
            return SUBJECT_HINTS[key]
    return "education learning"


def candidate_topic_is_relevant(
    course_id: str, translated_topic: str, source_title: str, description: str
) -> bool:
    """Reject weak keyword matches and obvious subject mismatches before display."""
    source = (str(source_title or "") + " " + str(description or "")).lower()
    corpus = tokens(source)
    identifier = course_id.lower()
    topic = tokens(translated_topic)

    if "arabic" in identifier:
        if (
            re.search(r"arabic", source)
            and re.search(r"letter|letters|alphabet|letterform|glyph", source)
            and re.search(r"letter|letters|alphabet|sound|sounds|pronunciation|حروف", translated_topic, re.I)
        ):
            return True

    if "science" in identifier and (
        "food nutrient group chart" in source_title.lower()
        or ("nutrient" in source and "food group" in source)
    ):
        if re.search(r"nutrient|nutrition|food", translated_topic, re.I):
            return True

    if "math" in identifier:
        # Sets of numbers is a direct visual for the real-number set lesson.
        if (
            re.search(r"sets? of numbers?", source)
            and re.search(r"real numbers?|number sets?|sets of numbers?", translated_topic, re.I)
        ):
            return True
        # These are almost always unrelated to school mathematics, even when a
        # broad word such as "line", "circle", "power", or "root" happens to match.
        if re.search(
            r"\b(train|railway|railroad|locomotive|metro|station|bios|chipset|"
            r"laptop|thinkpad|motherboard|pci express|root port|wildfire|"
            r"forest fire|pine barrens|building|house|construction site|guitar|guitar chord|"
            r"musical instrument|music sheet|singer|concert|album)\b",
            source,
        ):
            return False
        math_cues = {
            "algebra", "equation", "equations", "polygon", "polygons",
            "quadrilateral", "quadrilaterals", "triangle", "triangles",
            "symmetry", "geometry", "vector", "vectors", "coordinate",
            "coordinates", "slope", "factor", "factors", "prime", "sieve",
            "fraction", "fractions", "rational", "irrational", "integer",
            "integers", "natural", "real", "sets", "set", "exponent",
            "exponents", "radical", "radicals", "square root", "root",
            "roots", "parabola", "function", "functions", "probability",
            "statistics", "data", "interior", "exterior", "external",
            "angle", "angles", "circle", "circles", "diameter", "radius",
            "circumference", "matrix", "matrices", "graph", "graphs",
            "theorem", "congruent", "congruence", "calculation",
        }
        if not (math_cues & corpus):
            return False

    if "social" in identifier:
        # Geographic lesson pictures must refer to the named region and show a
        # geographic feature, map, population/settlement pattern or ecosystem.
        lowered_topic = translated_topic.lower()
        geography_topic = any(term in lowered_topic for term in (
            "geography", "physical map", "relief map", "population density",
            "climate map", "biomes", "earth rotation", "oceania", "continents",
            "southwest asia", "asia", "europe", "africa", "north america",
            "south america", "iran geographic", "iran physical", "iran climate",
            "جغرافیا", "آسیا", "اروپا", "افریقا", "آمریکا", "اقیانوسیه"
        ))
        if geography_topic:
            if "southwest" in lowered_topic:
                region_key = "southwest"
            elif "north america" in lowered_topic:
                region_key = "north"
            elif "south america" in lowered_topic:
                region_key = "south"
            elif "oceania" in lowered_topic or "australia" in lowered_topic:
                region_key = "oceania"
            elif "europe" in lowered_topic:
                region_key = "europe"
            elif "africa" in lowered_topic:
                region_key = "africa"
            elif "iran" in lowered_topic:
                region_key = "iran"
            elif "asia" in lowered_topic:
                region_key = "asia"
            else:
                region_key = "earth"
            region_terms = SOCIAL_GEOGRAPHY_REGION_TERMS[region_key]
            if not (region_terms & corpus):
                return False
            geographic_cues = {
                "map", "maps", "geography", "geographic", "physical", "relief",
                "topographic", "topography", "terrain", "mountain", "mountains",
                "plateau", "plateaus", "desert", "deserts", "river", "rivers",
                "climate", "population", "density", "urban", "urbanization",
                "agriculture", "industry", "economic", "economy", "biome",
                "biomes", "ecosystem", "ecosystems", "habitat", "biodiversity",
                "rotation", "revolution", "orbit", "globe", "satellite",
                "settlement", "settlements", "ocean", "oceans", "island", "islands",
                "iran", "zagros", "alborz", "himalaya", "gobi", "nile"
            }
            if not (geographic_cues & corpus):
                return False
        if any(term in translated_topic.lower() for term in ("tourism", "tourist", "گردشگری")):
            tourism_cues = {
                "tourism", "tourist", "travel", "visitor", "visitors",
                "destination", "destinations", "attraction", "attractions",
                "sightseeing", "heritage", "landmark", "landmarks",
                "museum", "museums", "hotel", "hotels", "hospitality",
                "recreation", "journey", "trip", "itinerary",
            }
            if not (tourism_cues & corpus):
                return False
            if re.search(r"\b(piigs|pigs|sovereign debt|eurozone debt)\b", source):
                return False

    if "science" in identifier and any(term in translated_topic.lower() for term in ("solar", "wind", "hydro", "renewable")):
        energy_cues = {
            "solar", "wind", "hydro", "hydropower", "renewable",
            "renewables", "turbine", "turbines", "photovoltaic",
            "electricity", "energy", "geothermal", "biomass",
        }
        if not (energy_cues & corpus):
            return False

    # Ignore broad words that can produce accidental hits in Commons metadata.
    weak = {
        "the", "and", "for", "from", "with", "into", "about", "this",
        "that", "lesson", "chapter", "section", "unit", "book", "study",
        "image", "photo", "picture", "diagram", "model", "example",
        "basic", "introduction", "review", "general", "overview",
        "number", "numbers", "line", "lines", "power", "system",
        "systems", "world", "life", "material", "materials", "matter",
        "energy", "resource", "resources", "property", "properties",
        "circle", "angle", "angles", "area", "shape", "shapes",
    }
    strong_topic = topic - weak
    if strong_topic:
        overlap = strong_topic & corpus
        required = 2 if len(strong_topic) >= 4 else 1
        if len(overlap) < required:
            return False
    return True


def append_credit_row(rows: list[str], course: dict, chapter_title: str, section_title: str, image: dict) -> None:
    if not all(image.get(field) for field in ("localPath", "credit", "license", "source")):
        return
    rows.append(
        "| {} | {} | {} | {} | {} | {} | [منبع]({}) |".format(
            safe_cell(str(course.get("name", ""))),
            safe_cell(chapter_title),
            safe_cell(section_title),
            image.get("localPath", ""),
            safe_cell(image.get("credit", "")),
            safe_cell(image.get("license", "")),
            image.get("source", ""),
        )
    )


def target_per_section(course_id: str) -> int:
    if any(key in course_id for key in ("science", "math", "social")):
        return 2
    return 1


def safe_cell(value: str) -> str:
    return clean_html(value).replace("|", "／").replace("\n", " ")[:180]


def main() -> int:
    raw = COURSE_PATH.read_text(encoding="utf-8")
    data, prefix, suffix = extract_json_assignment(raw, "window.DanaFarazCourseContent")
    IMAGE_DIR.mkdir(parents=True, exist_ok=True)

    target_courses = {
        course_id: course
        for course_id, course in data.items()
        if re.match(r"^[789]-", course_id) and course_id != "8-science"
    }
    used_sha1: set[str] = set()
    for course in data.values():
        for chapter in course.get("chapters", []):
            for section in chapter.get("sections", []):
                for record in section.get("visuals", []) or []:
                    if record.get("sha1"):
                        used_sha1.add(record["sha1"])

    credit_rows = [
        "# دفتر منابع و مجوز تصاویر درس‌های متوسطهٔ اول",
        "",
        "تصاویر از Wikimedia Commons و فقط با مجوزهای CC BY، CC BY-SA، CC0 یا مالکیت عمومی دریافت شده‌اند.",
        "فایل‌ها برای کاهش حجم به WebP تبدیل شده‌اند؛ پیوند منبع و نام پدیدآورنده برای هر تصویر ثبت شده است.",
        "",
        "| کتاب | فصل | زیرعنوان | فایل محلی | پدیدآورنده | مجوز | منبع |",
        "|---|---|---|---|---|---|---|",
    ]
    total_added = 0
    total_reused = 0
    total_sections = 0
    warnings: list[str] = []
    course_summaries: list[tuple[str, int, int]] = []

    for course_id, course in target_courses.items():
        course_name = str(course.get("name", course_id))
        course_added = 0
        course_sections = 0
        hint = subject_hint(course_id)
        for chapter_index, chapter in enumerate(course.get("chapters", [])):
            chapter_title = str(chapter.get("title", ""))
            for section_index, section in enumerate(chapter.get("sections", [])):
                section_title = str(section.get("title", ""))
                if not section_title:
                    continue
                course_sections += 1
                total_sections += 1
                current = list(section.get("visuals") or [])
                source_language = "ar|en" if ("arabic" in course_id or "quran" in course_id) else "fa|en"
                current = list(section.get("visuals") or [])
                override = SOCIAL_GEOGRAPHY_QUERY_OVERRIDES.get(course_id, {}).get((chapter_index, section_index))
                saved_topic = next(
                    (str(image.get("searchTitleEn") or "") for image in current if image.get("searchTitleEn")),
                    "",
                )
                translated = override or saved_topic or translate_title(
                    chapter_title + "، " + section_title, source_language
                )

                # Keep only images whose title/description supports this lesson.
                # If translation is temporarily unavailable, preserve current
                # images rather than deleting usable material without evidence.
                if translated:
                    valid_current = []
                    for image in current:
                        title = image.get("sourceTitle")
                        description = image.get("sourceDescription", "")
                        if title and not candidate_topic_is_relevant(course_id, translated, title, description):
                            warnings.append(
                                "Removed off-topic current image: "
                                + course_id + " / " + section_title + " / " + str(title)
                            )
                            if image.get("sha1"):
                                used_sha1.discard(image["sha1"])
                            continue
                        if title and not image.get("imageTitleTranslated"):
                            translated_image_title = translate_image_title(title)
                            if translated_image_title:
                                image["caption"] = f"{translated_image_title}؛ تصویر مرتبط با «{section_title}»."
                                image["labelsFa"] = [{"en": str(title)[:140], "fa": translated_image_title[:140]}]
                                image["imageTitleTranslated"] = True
                        valid_current.append(image)
                        append_credit_row(credit_rows, course, chapter_title, section_title, image)
                    current = valid_current
                    section["visuals"] = current
                else:
                    for image in current:
                        append_credit_row(credit_rows, course, chapter_title, section_title, image)

                target_count = target_per_section(course_id)
                if len(current) >= target_count:
                    total_reused += len(current)
                    continue

                if not translated:
                    warnings.append("Translation unavailable: " + course_id + " / " + section_title)
                    continue
                relevant_terms = tokens(translated)
                query = " ".join(translated.split()[:12])
                if len(relevant_terms) < 2:
                    query = (query + " " + " ".join(hint.split()[:3])).strip()

                preferred_specs = SOCIAL_GEOGRAPHY_FILE_OVERRIDES.get(course_id, {}).get(
                    (chapter_index, section_index), []
                )
                preferred_candidates = []
                for file_title, caption_fa in preferred_specs:
                    try:
                        candidate = commons_file_candidate(file_title)
                    except Exception as exc:
                        warnings.append("Exact Commons lookup failed: " + file_title + " / " + str(exc)[:140])
                        candidate = None
                    if candidate:
                        candidate["curatedCaptionFa"] = caption_fa
                        candidate["curatedExact"] = True
                        preferred_candidates.append(candidate)
                    else:
                        warnings.append("Curated Commons source unavailable or licence rejected: " + file_title)

                try:
                    candidates = preferred_candidates[:]
                    if len(candidates) < target_count:
                        candidates.extend(commons_candidates(query, relevant_terms))
                except Exception as exc:
                    warnings.append(
                        "Commons search failed: " + course_id + " / " + section_title + " / " + str(exc)[:160]
                    )
                    candidates = preferred_candidates[:]
                    if not candidates:
                        continue

                selected = current[:]
                author_set = {
                    str(record.get("credit", "")).strip().lower()
                    for record in current if record.get("credit")
                }
                for candidate in candidates:
                    if len(selected) >= target_count:
                        break
                    if not candidate.get("curatedExact") and not candidate_topic_is_relevant(
                        course_id, translated, candidate.get("title", ""), candidate.get("description", "")
                    ):
                        warnings.append(
                            "Rejected weak or off-topic Commons match: "
                            + course_id + " / " + section_title + " / " + candidate.get("title", "")
                        )
                        continue
                    sha1 = candidate.get("sha1") or candidate["source"]
                    if sha1 in used_sha1:
                        continue
                    author = candidate["artist"].strip().lower()
                    if author and author != "wikimedia commons contributor" and author in author_set:
                        continue

                    file_number = len(selected) + 1
                    file_name = (
                        course_id.replace("-", "_")
                        + f"_ch{chapter_index + 1:02d}_s{section_index + 1:02d}_{file_number:02d}.webp"
                    )
                    destination = IMAGE_DIR / file_name
                    try:
                        ok = download_as_webp(candidate["image_url"], destination)
                    except Exception as exc:
                        warnings.append("Image download failed: " + candidate["title"] + " / " + str(exc)[:120])
                        continue
                    if not ok:
                        warnings.append("Skipped invalid or tiny image: " + candidate["title"])
                        if destination.exists():
                            destination.unlink()
                        continue

                    local_path = destination.relative_to(ROOT).as_posix()
                    relative_src = "../assets/images/lesson-library/middle-school/" + file_name
                    translated_image_title = candidate.get("curatedCaptionFa") or translate_image_title(candidate["title"])
                    body = str(section.get("body", ""))
                    sentence_parts = [
                        part.strip()
                        for part in re.split(r"(?<=[.!؟?])\s+", body.strip())
                        if part.strip()
                    ]
                    positions = [0, max(0, len(sentence_parts) // 2)]
                    after_sentence = positions[min(file_number - 1, len(positions) - 1)]
                    image_record = {
                        "src": relative_src,
                        "localPath": local_path,
                        "alt": f"تصویر آموزشی مرتبط با «{section_title}» از فصل «{chapter_title}» در کتاب «{course_name}»",
                        "caption": (
                            f"{translated_image_title}؛ تصویر مرتبط با «{section_title}»."
                            if translated_image_title else
                            f"تصویر مرتبط با «{section_title}»؛ عنوان اصلی در منبع: {safe_cell(candidate['title'])}."
                        ),
                        "sourceTitle": candidate["title"],
                        "sourceDescription": candidate["description"],
                        "credit": candidate["artist"],
                        "license": candidate["license"],
                        "licenseUrl": candidate["license_url"],
                        "source": candidate["source"],
                        "searchTitleEn": translated[:180],
                        "labelsFa": (
                            [{"en": candidate["title"][:140], "fa": translated_image_title[:140]}]
                            if translated_image_title else []
                        ),
                        "imageTitleTranslated": bool(translated_image_title),
                        "sha1": candidate["sha1"],
                        "afterSentence": after_sentence,
                    }
                    selected.append(image_record)
                    used_sha1.add(sha1)
                    if author:
                        author_set.add(author)
                    course_added += 1
                    total_added += 1
                    append_credit_row(credit_rows, course, chapter_title, section_title, image_record)
                    time.sleep(0.08)

                section["visuals"] = selected
                if len(selected) < target_count:
                    warnings.append(
                        f"Only {len(selected)}/{target_count} images: {course_id} / "
                        f"{chapter_title} / {section_title}"
                    )
                time.sleep(0.12)

            if (chapter_index + 1) % 5 == 0:
                print(
                    f"Progress {course_id}: chapter {chapter_index + 1}/"
                    f"{len(course.get('chapters', []))}; new images {course_added}",
                    flush=True,
                )
        course_summaries.append((course_id, course_sections, course_added))
        print(f"Completed {course_id}: {course_sections} lesson sections, {course_added} new images", flush=True)

    serialized = json.dumps(data, ensure_ascii=False, indent=2)
    COURSE_PATH.write_text(prefix + serialized + suffix, encoding="utf-8")
    CREDITS_PATH.write_text("\n".join(credit_rows) + "\n", encoding="utf-8")

    print("\nMiddle-school image harvest summary")
    print("Courses processed:", len(target_courses))
    print("Lesson sections inspected:", total_sections)
    print("New local WebP images:", total_added)
    print("Existing image records reused:", total_reused)
    print("Image credit register:", CREDITS_PATH.relative_to(ROOT))
    for course_id, section_count, added in course_summaries:
        print(f"- {course_id}: {section_count} sections; {added} images")
    if warnings:
        print("Warnings (first 80):")
        for warning in warnings[:80]:
            print(" - " + warning)
        print("Total warnings:", len(warnings))
    return 0


if __name__ == "__main__":
    try:
        raise SystemExit(main())
    except Exception as error:
        print("Middle-school image harvesting failed:", error, file=sys.stderr)
        raise
