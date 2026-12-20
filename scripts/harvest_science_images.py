#!/usr/bin/env python3
"""Download openly licensed, topic-matched Commons images for grade 8 science lessons.

The script is run by GitHub Actions, where outbound downloads are available. It
adds local image files and source/license metadata to each matching lesson section.
"""
from __future__ import annotations

import html
import json
import mimetypes
import re
import sys
import time
import urllib.error
import urllib.parse
import urllib.request
from pathlib import Path
from typing import Any

ROOT = Path(__file__).resolve().parents[1]
PLAN_PATH = ROOT / "learning-platform/data/lesson-image-plan-8-science.json"
COURSE_PATH = ROOT / "learning-platform/data/course-content.js"
IMAGE_DIR = ROOT / "learning-platform/assets/images/lesson-library/8-science"
CREDITS_PATH = ROOT / "learning-platform/data/lesson-image-credit-register-8-science.md"
API_URL = "https://commons.wikimedia.org/w/api.php"
USER_AGENT = "RahDanesh-LessonImageHarvester/1.1 (+https://github.com/mahyarsoltanian1-creator/welcome-demo; educational open-media integration)"
MAX_DOWNLOAD_BYTES = 4 * 1024 * 1024
ALLOWED_MIME = {"image/jpeg", "image/png", "image/webp", "image/gif", "image/svg+xml"}
STOPWORDS = {
    "with", "from", "into", "and", "the", "for", "photo", "image",
    "diagram", "educational", "science", "model", "illustration",
    "human", "system", "sample", "samples", "experiment", "laboratory",
}


def clean_html(value: Any) -> str:
    if isinstance(value, dict):
        value = value.get("value", "")
    text = html.unescape(str(value or ""))
    text = re.sub(r"<br\s*/?>", " ", text, flags=re.I)
    text = re.sub(r"<[^>]+>", " ", text)
    text = re.sub(r"\{\{[^}]+\}\}", " ", text)
    return re.sub(r"\s+", " ", text).strip()


def load_course() -> tuple[dict, str, str]:
    text = COURSE_PATH.read_text(encoding="utf-8")
    marker = "window.DanaFarazCourseContent"
    start = text.find(marker)
    if start < 0:
        raise RuntimeError("Could not find DanaFarazCourseContent assignment")
    eq = text.find("=", start)
    end = text.rfind(";")
    if eq < 0 or end < eq:
        raise RuntimeError("Course-content JS wrapper is malformed")
    data = json.loads(text[eq + 1:end].strip())
    return data, text[:eq + 1], text[end:]


def request_json(url: str, attempts: int = 3) -> dict:
    for attempt in range(attempts):
        req = urllib.request.Request(url, headers={"User-Agent": USER_AGENT})
        try:
            with urllib.request.urlopen(req, timeout=20) as response:
                return json.loads(response.read().decode("utf-8"))
        except (urllib.error.URLError, TimeoutError, json.JSONDecodeError) as exc:
            if attempt + 1 >= attempts:
                raise
            delay = min(2 ** attempt, 12)
            print(f"Retrying Commons request in {delay}s: {exc}", flush=True)
            time.sleep(delay)
    raise RuntimeError("Commons API request failed")


def request_bytes(url: str, attempts: int = 4) -> tuple[bytes, str]:
    for attempt in range(attempts):
        req = urllib.request.Request(
            url,
            headers={
                "User-Agent": USER_AGENT,
                "Accept": "image/avif,image/webp,image/png,image/jpeg,*/*;q=0.8",
            },
        )
        try:
            with urllib.request.urlopen(req, timeout=40) as response:
                content_type = response.headers.get("Content-Type", "").split(";")[0].lower()
                data = response.read(MAX_DOWNLOAD_BYTES + 1)
                if len(data) > MAX_DOWNLOAD_BYTES:
                    raise ValueError("Image thumbnail exceeds size limit")
                return data, content_type
        except (urllib.error.URLError, TimeoutError, ValueError) as exc:
            if attempt + 1 >= attempts:
                raise
            time.sleep(min(2 ** attempt, 8))
    raise RuntimeError("Image download failed")


def license_allowed(meta: dict) -> tuple[bool, str, str]:
    short = clean_html(meta.get("LicenseShortName"))
    usage = clean_html(meta.get("UsageTerms"))
    license_name = short or usage
    normalized = license_name.lower()
    allowed = (
        normalized.startswith("cc by ")
        or normalized.startswith("cc by-sa ")
        or normalized.startswith("cc0")
        or "public domain" in normalized
        or "public domain mark" in normalized
    )
    license_url = clean_html(meta.get("LicenseUrl"))
    if not license_url and "public domain" in normalized:
        license_url = "https://creativecommons.org/publicdomain/mark/1.0/"
    return allowed, license_name, license_url


def tokenize(value: str) -> set[str]:
    return {
        token for token in re.findall(r"[a-z0-9]+", value.lower())
        if len(token) > 2 and token not in STOPWORDS
    }


def looks_like_image(data: bytes, mime: str) -> bool:
    head = data[:1200].lstrip(b"\xef\xbb\xbf \r\n\t").lower()
    if mime == "image/jpeg":
        return data.startswith(b"\xff\xd8\xff")
    if mime == "image/png":
        return data.startswith(b"\x89PNG\r\n\x1a\n")
    if mime == "image/gif":
        return data.startswith((b"GIF87a", b"GIF89a"))
    if mime == "image/webp":
        return len(data) > 12 and data[:4] == b"RIFF" and data[8:12] == b"WEBP"
    if mime == "image/svg+xml":
        return b"<svg" in head or (b"<?xml" in head and b"<svg" in head)
    return False


def is_ai_generated(*values: str) -> bool:
    text = " ".join(values).lower()
    markers = (
        "gemini", "midjourney", "stable diffusion", "dall-e",
        "dall·e", "ai generated", "ai-generated", "artificial intelligence generated"
    )
    return any(marker in text for marker in markers)


def is_blocked_topic(*values: str) -> bool:
    text = " ".join(values).lower()
    markers = (
        "semen", "pentylenetetrazol", "cocaine", "methamphetamine", "heroin",
        "prawn", "brabazon", "river is dying", "grazing incidence", "x-ray telescope",
        # Previously identified off-topic or misleading items in school lessons.
        "chemical and physical change after reclamation",
        "entropyfirstgraph",
        "laron syndrome",
        "tetrons",
        "four-power analyzer method",
        "tectonic structure north american craton",
        "improved rice cooking approach to maximise arsenic removal",
        # Advanced/irrelevant images previously matched to grade-8 science by
        # broad keyword overlap. Replace them with school-level explanations.
        "liver tissue pfk-2 regulation",
        "microbiota-gut-brain axis",
        "lightsprint-penumbra-shadows",
        "oci multi-lens array fiber disconnection",
        "dcra ray diagram",
        "sweden energy consumption",
    )
    return any(marker in text for marker in markers)


def science_visual_dedupe_keys(image: dict) -> set[str]:
    """Collapse exact files and language/edit variants of the same illustration."""
    keys = set()
    sha1 = str(image.get("sha1") or "").strip().lower()
    if sha1:
        keys.add("sha1:" + sha1)
    source = str(image.get("source") or "").strip().lower()
    if source:
        keys.add("source:" + source)
    title = str(image.get("sourceTitle") or "").lower()
    title = re.sub(r"\\.(svg|png|jpe?g|webp|gif)$", "", title)
    words = re.findall(r"[a-z0-9]+", title)
    suffixes = {"de", "en", "edit", "edited", "copy", "final", "version", "rev"}
    while words and (words[-1] in suffixes or words[-1].isdigit()):
        words.pop()
    if words:
        keys.add("title:" + " ".join(words))
    return keys


def topic_matches(record: dict, must_match: list[str]) -> bool:
    if not must_match:
        return True
    content = " ".join([
        str(record.get("sourceTitle", "")),
        str(record.get("sourceDescription", "")),
        str(record.get("alt", "")),
    ])
    corpus = tokenize(content)
    required = tokenize(" ".join(must_match))
    return bool(required.intersection(corpus))


def commons_candidates(query: str, must_match: list[str] | None = None) -> list[dict]:
    params = {
        "action": "query",
        "format": "json",
        "generator": "search",
        "gsrnamespace": "6",
        "gsrlimit": "12",
        "gsrsearch": query,
        "prop": "imageinfo",
        "iiprop": "url|extmetadata|size|mime|sha1",
        "iiextmetadatafilter": "Artist|Credit|ImageDescription|LicenseShortName|LicenseUrl",
        "maxlag": "5",
        "iiurlwidth": "900",
    }
    url = API_URL + "?" + urllib.parse.urlencode(params)
    payload = request_json(url)
    pages = payload.get("query", {}).get("pages", {})
    query_tokens = tokenize(query)
    required_tokens = tokenize(" ".join(must_match or []))
    found = []
    for page in pages.values():
        infos = page.get("imageinfo") or []
        if not infos:
            continue
        info = infos[0]
        mime = str(info.get("mime", "")).lower()
        if mime not in ALLOWED_MIME and mime != "image/svg+xml":
            continue
        width = int(info.get("width", 0) or 0)
        height = int(info.get("height", 0) or 0)
        if min(width, height) < 280:
            continue
        meta = info.get("extmetadata") or {}
        allowed, license_name, license_url = license_allowed(meta)
        if not allowed:
            continue
        description = clean_html(meta.get("ImageDescription"))
        title = str(page.get("title", "")).replace("File:", "", 1)
        artist = clean_html(meta.get("Artist")) or clean_html(meta.get("Credit")) or ""
        if is_ai_generated(title, description, artist) or is_blocked_topic(title, description):
            continue
        corpus = tokenize(title + " " + description)
        if required_tokens and not required_tokens.intersection(corpus):
            continue
        score = len(query_tokens.intersection(corpus))
        minimum_score = 2 if len(query_tokens) >= 2 else 1
        if score < minimum_score:
            continue
        image_url = info.get("thumburl") or info.get("url")
        source_page = info.get("descriptionurl")
        if not image_url or not source_page:
            continue
        found.append({
            "title": title,
            "description": description,
            "mime": mime,
            "width": width,
            "height": height,
            "sha1": info.get("sha1", ""),
            "imageUrl": image_url,
            "source": source_page,
            "license": license_name,
            "licenseUrl": license_url,
            "credit": artist or "Wikimedia Commons contributor",
            "score": score,
        })
    found.sort(key=lambda item: (item["score"], min(item["width"], item["height"])), reverse=True)
    return found


def commons_file_candidate(file_title: str) -> dict | None:
    """Resolve one curated Commons filename and accept it only with an open license."""
    params = {
        "action": "query",
        "format": "json",
        "titles": "File:" + file_title,
        "prop": "imageinfo",
        "iiprop": "url|extmetadata|size|mime|sha1",
        "iiextmetadatafilter": "Artist|Credit|ImageDescription|LicenseShortName|LicenseUrl",
        "iiurlwidth": "900",
        "maxlag": "5",
    }
    url = API_URL + "?" + urllib.parse.urlencode(params)
    payload = request_json(url)
    pages = payload.get("query", {}).get("pages", {})
    for page in pages.values():
        if "missing" in page:
            return None
        infos = page.get("imageinfo") or []
        if not infos:
            return None
        info = infos[0]
        mime = str(info.get("mime", "")).lower()
        if mime not in ALLOWED_MIME and mime != "image/svg+xml":
            return None
        width = int(info.get("width", 0) or 0)
        height = int(info.get("height", 0) or 0)
        if min(width, height) < 280:
            return None
        meta = info.get("extmetadata") or {}
        allowed, license_name, license_url = license_allowed(meta)
        if not allowed:
            return None
        description = clean_html(meta.get("ImageDescription"))
        title = str(page.get("title", "")).replace("File:", "", 1)
        artist = clean_html(meta.get("Artist")) or clean_html(meta.get("Credit")) or ""
        if is_ai_generated(title, description, artist) or is_blocked_topic(title, description):
            return None
        image_url = info.get("thumburl") or info.get("url")
        source_page = info.get("descriptionurl")
        if not image_url or not source_page:
            return None
        return {
            "title": title,
            "description": description,
            "mime": mime,
            "width": width,
            "height": height,
            "sha1": info.get("sha1", ""),
            "imageUrl": image_url,
            "source": source_page,
            "license": license_name,
            "licenseUrl": license_url,
            "credit": artist or "Wikimedia Commons contributor",
            "score": 10000,
            "curated": True,
        }
    return None


def extension_for(mime: str, response_type: str, url: str) -> str:
    chosen = response_type if response_type in ALLOWED_MIME else mime
    ext = mimetypes.guess_extension(chosen or "") or ""
    if ext == ".jpe":
        ext = ".jpg"
    if ext not in {".jpg", ".jpeg", ".png", ".webp", ".gif", ".svg"}:
        suffix = Path(urllib.parse.urlparse(url).path).suffix.lower()
        ext = suffix if suffix in {".jpg", ".jpeg", ".png", ".webp", ".gif"} else ".jpg"
    return ext


def split_sentences(text: str) -> list[str]:
    parts = re.split(r"(?<=[.!؟?])\s+", text.strip())
    return [part.strip() for part in parts if part.strip()]


def main() -> int:
    if not PLAN_PATH.exists():
        raise FileNotFoundError(PLAN_PATH)
    plan = json.loads(PLAN_PATH.read_text(encoding="utf-8"))
    data, prefix, suffix = load_course()
    course = data.get(plan["courseId"])
    if not course:
        raise RuntimeError("Course not found: " + plan["courseId"])

    IMAGE_DIR.mkdir(parents=True, exist_ok=True)
    used_sha1: set[str] = set()
    used_visual_keys: set[str] = set()
    total_added = 0
    total_reused = 0
    warnings: list[str] = []
    credit_rows: list[str] = [
        "# دفتر منابع و مجوز تصاویر علوم هشتم",
        "",
        "تصاویر از Wikimedia Commons دریافت شده‌اند. برای هر فایل، پدیدآورنده، صفحهٔ منبع و نوع مجوز ثبت شده است.",
        "",
        "| فصل / زیرعنوان | فایل محلی | پدیدآورنده | مجوز | منبع |",
        "|---|---|---|---|---|",
    ]

    for entry in plan["entries"]:
        ci = int(entry["chapterIndex"])
        si = int(entry["sectionIndex"])
        chapter = course["chapters"][ci]
        section = chapter["sections"][si]
        target_count = int(entry["count"])
        current = section.get("visuals") or []
        must_match = entry.get("mustMatch") or []
        valid_current = []
        for image in current:
            local_rel = image.get("localPath")
            visual_keys = science_visual_dedupe_keys(image)
            if visual_keys & used_visual_keys:
                continue
            if image.get("sha1") and image.get("sha1") in used_sha1:
                continue
            if image.get("license") and "public domain" in str(image.get("license", "")).lower() and not image.get("licenseUrl"):
                image["licenseUrl"] = "https://creativecommons.org/publicdomain/mark/1.0/"
            complete_record = all(image.get(field) for field in ("source", "credit", "license", "licenseUrl"))
            clean_topic = topic_matches(image, must_match) and not is_blocked_topic(
                image.get("sourceTitle", ""), image.get("sourceDescription", "")
            )
            if local_rel and (ROOT / local_rel).exists() and complete_record and clean_topic:
                valid_current.append(image)
                used_visual_keys.update(visual_keys)
                if image.get("sha1"):
                    used_sha1.add(image["sha1"])
        if len(valid_current) >= target_count:
            section["visuals"] = valid_current[:target_count]
            for image in section["visuals"]:
                credit_rows.append(
                    "| {} / {} | {} | {} | {} | [منبع]({}) |".format(
                        chapter["title"], section["title"], image.get("localPath", ""),
                        image.get("credit", ""), image.get("license", ""), image.get("source", "")
                    )
                )
            total_reused += len(section["visuals"])
            continue

        selected = list(valid_current)
        candidates: list[dict] = []
        for exact_file in entry.get("manualFiles", []):
            try:
                manual_candidate = commons_file_candidate(exact_file)
                if manual_candidate:
                    candidates.append(manual_candidate)
                else:
                    warnings.append(f"Curated Commons file unavailable or not openly licensed: {exact_file}")
            except Exception as exc:
                warnings.append(f"Curated file {exact_file}: {exc}")
            time.sleep(0.15)

        query_variants = entry.get("queries") or [entry["query"]]
        for query in query_variants:
            if len(candidates) >= (target_count - len(selected)) * 3:
                break
            try:
                candidates.extend(commons_candidates(query, must_match))
            except Exception as exc:
                warnings.append(f"{chapter['title']} / {section['title']}: {exc}")
            time.sleep(0.25)
        candidates.sort(key=lambda item: (item["score"], min(item["width"], item["height"])), reverse=True)

        seen_for_entry: set[str] = set()
        authors_for_entry = {
            str(image.get("credit", "")).strip().lower()
            for image in selected if image.get("credit")
        }
        for candidate in candidates:
            if len(selected) >= target_count:
                break
            author_key = str(candidate.get("credit", "")).strip().lower()
            if author_key and author_key != "wikimedia commons contributor" and author_key in authors_for_entry:
                continue
            sha1 = candidate.get("sha1") or candidate["source"]
            if sha1 in used_sha1 or sha1 in seen_for_entry:
                continue
            seen_for_entry.add(sha1)
            file_no = len(selected) + 1
            base_name = f"ch{ci + 1:02d}-s{si + 1:02d}-{file_no:02d}"
            try:
                binary, response_type = request_bytes(candidate["imageUrl"])
            except Exception as exc:
                warnings.append(f"Download failed {candidate['title']}: {exc}")
                continue
            if len(binary) < 4000:
                warnings.append(f"Skipped very small image: {candidate['title']}")
                continue
            effective_mime = response_type if response_type in ALLOWED_MIME else candidate["mime"]
            if not looks_like_image(binary, effective_mime):
                warnings.append(f"Skipped invalid image payload: {candidate['title']}")
                continue
            ext = extension_for(candidate["mime"], response_type, candidate["imageUrl"])
            filename = base_name + ext
            destination = IMAGE_DIR / filename
            destination.write_bytes(binary)
            local_path = destination.relative_to(ROOT).as_posix()
            relative_src = "../assets/images/lesson-library/8-science/" + filename
            labels = entry.get("labelsFa") or []
            image_record = {
                "src": relative_src,
                "localPath": local_path,
                "alt": f"تصویر علمی مرتبط با «{section['title']}» از فصل «{chapter['title']}»",
                "caption": (
                    (entry.get("manualCaptions") or {}).get(candidate["title"])
                    or (
                        f"نمای علمی مرتبط با «{section['title']}»؛ "
                        f"جزئیات تصویر را با توضیح همین زیرعنوان تطبیق بده."
                    )
                ),
                "sourceTitle": candidate["title"],
                "sourceDescription": candidate["description"][:700],
                "credit": candidate["credit"],
                "license": candidate["license"],
                "licenseUrl": candidate["licenseUrl"],
                "source": candidate["source"],
                "labelsFa": labels,
                "sha1": candidate["sha1"],
                "afterSentence": [0, 2, 3][file_no - 1] if target_count == 3 else ([0, 2][file_no - 1]),
            }
            selected.append(image_record)
            if author_key:
                authors_for_entry.add(author_key)
            used_sha1.add(sha1)
            total_added += 1
            credit_rows.append(
                "| {} / {} | {} | {} | {} | [منبع]({}) |".format(
                    chapter["title"], section["title"], local_path,
                    candidate["credit"], candidate["license"], candidate["source"]
                )
            )
            time.sleep(0.15)

        section["visuals"] = selected
        if len(selected) < target_count:
            warnings.append(
                f"Only {len(selected)}/{target_count} images for "
                f"{chapter['title']} / {section['title']}"
            )

    serialized = json.dumps(data, ensure_ascii=False, indent=2)
    COURSE_PATH.write_text(prefix + "\n" + serialized + suffix, encoding="utf-8")
    CREDITS_PATH.write_text("\n".join(credit_rows) + "\n", encoding="utf-8")

    active_paths = {
        str(image.get("localPath"))
        for chapter in course["chapters"]
        for section in chapter["sections"]
        for image in (section.get("visuals") or [])
        if image.get("localPath")
    }
    for old_file in IMAGE_DIR.iterdir():
        if old_file.is_file() and old_file.relative_to(ROOT).as_posix() not in active_paths:
            old_file.unlink()

    per_chapter = []
    for chapter in course["chapters"]:
        count = sum(len(section.get("visuals") or []) for section in chapter["sections"])
        per_chapter.append((chapter["title"], count))
    print("Image collection summary")
    print(f"New image files downloaded: {total_added}")
    print(f"Existing local image files reused: {total_reused}")
    print(f"Inline image records across all sections: {sum(count for _, count in per_chapter)}")
    for title, count in per_chapter:
        print(f"- {title}: {count} inline images")
    print(f"Image credit register: {CREDITS_PATH.relative_to(ROOT)}")
    if warnings:
        print("Warnings:")
        for warning in warnings:
            print(" - " + warning)
    return 0


if __name__ == "__main__":
    try:
        raise SystemExit(main())
    except Exception as error:
        print(f"Image harvesting failed: {error}", file=sys.stderr)
        raise
