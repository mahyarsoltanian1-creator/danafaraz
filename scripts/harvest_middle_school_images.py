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


def translate_title(text: str) -> str:
    query = urllib.parse.urlencode({"q": text[:450], "langpair": "fa|en"})
    url = MYMEMORY_API + "?" + query
    try:
        payload = request_json(url, attempts=2, timeout=18)
        translated = clean_html((payload.get("responseData") or {}).get("translatedText"))
        if translated and not re.search(r"[\u0600-\u06FF]", translated):
            return translated
    except Exception as exc:
        print("Translation warning:", str(exc)[:180], flush=True)
    return ""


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


def target_per_section(course_id: str) -> int:
    if any(key in course_id for key in ("science", "math", "social")):
        return 2
    return 1


def build_search_queries(translated: str, hint: str) -> list[str]:
    """Build short, topic-focused Commons searches instead of one long AND query."""
    words = [
        word for word in re.findall(r"[a-z0-9]+", translated.lower())
        if len(word) > 2 and word not in STOPWORDS
    ]
    hint_words = [
        word for word in re.findall(r"[a-z0-9]+", hint.lower())
        if len(word) > 2 and word not in STOPWORDS
    ]
    if not words:
        words = hint_words[:]

    variants: list[list[str]] = [
        words[-3:],
        words[-2:],
        words[:2] + words[-1:],
        words[-1:],
        words[-2:-1],
        words[-2:] + hint_words[:1],
        words[-1:] + hint_words[:2],
        hint_words[:1],
        hint_words[1:2],
    ]
    queries: list[str] = []
    for variant in variants:
        query = " ".join(dict.fromkeys(variant)).strip()
        if query and query not in queries:
            queries.append(query)
    return queries[:9]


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
                target_count = target_per_section(course_id)
                if len(current) >= target_count:
                    total_reused += len(current)
                    continue

                translated = translate_title(chapter_title + "، " + section_title)
                if not translated:
                    warnings.append("Translation unavailable: " + course_id + " / " + section_title)
                    continue
                relevant_terms = tokens(translated)
                search_queries = build_search_queries(translated, hint)
                candidates: list[dict] = []
                candidate_hashes: set[str] = set()
                search_errors: list[str] = []
                try:
                    for query in search_queries:
                        found = commons_candidates(query, relevant_terms)
                        for candidate in found:
                            fingerprint = candidate.get("sha1") or candidate["source"]
                            if fingerprint not in candidate_hashes:
                                candidate_hashes.add(fingerprint)
                                candidates.append(candidate)
                        if len(candidates) >= max(10, target_count * 5):
                            break
                except Exception as exc:
                    search_errors.append(str(exc)[:160])
                if not candidates and search_errors:
                    warnings.append(
                        "Commons search failed: " + course_id + " / " + section_title
                        + " / " + " | ".join(search_errors[:2])
                    )
                    continue
                candidates.sort(
                    key=lambda item: (
                        item["score"],
                        min(item["width"], item["height"]),
                        item["width"] * item["height"],
                    ),
                    reverse=True,
                )

                selected = current[:]
                author_set = {
                    str(record.get("credit", "")).strip().lower()
                    for record in current if record.get("credit")
                }
                for candidate in candidates:
                    if len(selected) >= target_count:
                        break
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
                            f"نمای تصویری از «{safe_cell(candidate['title'])}»؛ "
                            f"برای بررسی مفهوم «{section_title}» در این بخش."
                        ),
                        "sourceTitle": candidate["title"],
                        "sourceDescription": candidate["description"],
                        "credit": candidate["artist"],
                        "license": candidate["license"],
                        "licenseUrl": candidate["license_url"],
                        "source": candidate["source"],
                        "searchTitleEn": translated[:180],
                        "labelsFa": [{"en": translated[:120], "fa": section_title}],
                        "sha1": candidate["sha1"],
                        "afterSentence": after_sentence,
                    }
                    selected.append(image_record)
                    used_sha1.add(sha1)
                    if author:
                        author_set.add(author)
                    course_added += 1
                    total_added += 1
                    credit_rows.append(
                        "| {} | {} | {} | {} | {} | {} | [منبع]({}) |".format(
                            safe_cell(course_name),
                            safe_cell(chapter_title),
                            safe_cell(section_title),
                            local_path,
                            safe_cell(candidate["artist"]),
                            safe_cell(candidate["license"]),
                            candidate["source"],
                        )
                    )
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
