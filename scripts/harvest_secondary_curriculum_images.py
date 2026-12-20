#!/usr/bin/env python3
"""Find open-licensed Commons images for official grade 10–12 lesson topics.

Images are inserted only when both the translated topic and a subject-specific
cue match the Commons title/description. Every image is saved with a Persian
caption and full source/author/license metadata.
"""
from __future__ import annotations

import json
import re
import runpy
import sys
import time
from pathlib import Path
from typing import Any

ROOT = Path(__file__).resolve().parents[1]
DATA_DIR = ROOT / "learning-platform/data"
IMAGE_DIR = ROOT / "learning-platform/assets/images/lesson-library/secondary-curriculum"
PACK_PATH = DATA_DIR / "secondary-curriculum-image-packs.js"
CREDITS_PATH = DATA_DIR / "lesson-image-credit-register-secondary-curriculum.md"

helpers = runpy.run_path(
    str(ROOT / "scripts/harvest_middle_school_images.py"),
    run_name="secondary_curriculum_image_helpers",
)
geo_helpers = runpy.run_path(
    str(ROOT / "scripts/harvest_secondary_geography_images.py"),
    run_name="secondary_curriculum_outline_helpers",
)
commons_candidates = helpers["commons_candidates"]
download_as_webp = helpers["download_as_webp"]
tokens = helpers["tokens"]
clean_html = helpers["clean_html"]
translate_title = helpers["translate_title"]
safe_cell = helpers["safe_cell"]
assignment_object = geo_helpers["assignment_object"]

CATALOG_PATH = DATA_DIR / "official-upper-secondary-catalog.js"
GRADE10_PATH = DATA_DIR / "official-grade10-outlines.js"
UPPER_PATH = DATA_DIR / "official-upper-secondary-outlines.js"

SUBJECT_HINTS = {
    "biology": "biology anatomy cell ecology botanical organism microscope",
    "chemistry": "chemistry molecular structure laboratory chemical reaction crystal",
    "physics": "physics mechanics optics electricity magnetism experiment",
    "physics-math": "physics mechanics force motion energy electricity optics",
    "math": "mathematics algebra equation numbers probability statistics",
    "geometry": "geometry geometric construction polygon triangle circle symmetry",
    "arabic": "Arabic alphabet grammar manuscript calligraphy language",
    "literature": "Persian literature poetry manuscript book literary text",
    "writing": "writing Persian calligraphy handwriting text composition",
    "english": "English language vocabulary reading conversation grammar",
    "history": "history historical artifact manuscript monument archive",
    "sociology": "sociology social life culture community population society",
    "economy": "economics market production trade industry agriculture economy",
    "logic": "logic reasoning syllogism argument venn diagram philosophy",
    "art": "art painting sculpture architecture design artwork",
    "media": "media literacy communication newspaper photography broadcast",
    "defense": "first aid emergency preparedness safety rescue geography",
    "religion": "religious history architecture manuscript calligraphy culture",
    "quran": "Quran manuscript Arabic calligraphy text",
    "ethics": "ethics community family communication psychology",
    "entrepreneurship": "entrepreneurship business production workshop product design",
    "laboratory": "science laboratory experiment measurement scientific instrument",
    "geography": "geography map landscape topography climate population environment",
    "environment": "environment ecology biodiversity pollution conservation climate",
    "psychology": "psychology brain cognition emotion memory behavior",
    "philosophy": "philosophy reasoning ideas concepts logic historical manuscript",
    "political": "political geography map government parliament civic society",
    "law": "law justice court legislation civic rights legal system",
}

GENERIC_TOPIC_WORDS = {
    "lesson", "chapter", "unit", "topic", "section", "introduction",
    "review", "overview", "meaning", "concept", "concepts", "definition",
    "definitions", "what", "why", "how", "with", "from", "into", "about",
    "the", "and", "for", "this", "that", "basic", "general", "study",
    "learning", "part", "first", "second", "third", "fourth",
}
BLOCKED_MEDIA_TERMS = (
    "ai generated", "ai-generated", "midjourney", "stable diffusion",
    "dall-e", "dall·e", "flag icon", "logo", "coat of arms",
    "computer desktop screenshot", "bios setup", "phone number",
    "guitar chord", "concert poster", "album cover",
)

def normalize(value: str) -> str:
    return re.sub(r"[^a-z0-9]+", " ", str(value or "").lower()).strip()

def subject_hint(book: dict) -> str:
    slug = str(book.get("slug") or "").lower()
    title = str(book.get("title") or "").lower()
    keys = [slug]
    if "عربی" in title:
        keys.append("arabic")
    if "زیست" in title or "زیست‌شناسی" in title:
        keys.append("biology")
    if "فیزیک" in title:
        keys.append("physics")
    if "شیمی" in title:
        keys.append("chemistry")
    if "ریاضی" in title:
        keys.append("math")
    if "هندسه" in title:
        keys.append("geometry")
    if "تاریخ" in title:
        keys.append("history")
    if "جغرافیا" in title:
        keys.append("geography")
    if "جامعه‌شناسی" in title:
        keys.append("sociology")
    if "اقتصاد" in title:
        keys.append("economy")
    if "منطق" in title:
        keys.append("logic")
    if "هنر" in title:
        keys.append("art")
    if "دین" in title or "احکام" in title or "قرآن" in title:
        keys.append("religion")
    if "کارآفرینی" in title:
        keys.append("entrepreneurship")
    if "آزمایشگاه" in title:
        keys.append("laboratory")
    if "محیط زیست" in title or "انسان و محیط" in title:
        keys.append("environment")
    if "فلسفه" in title:
        keys.append("philosophy")
    if "رسانه" in title:
        keys.append("media")
    if "روان‌شناسی" in title or "روانشناسی" in title:
        keys.append("psychology")
    if "حقوق" in title or "قانون" in title:
        keys.append("law")
    selected = []
    for key in keys:
        for known, phrase in SUBJECT_HINTS.items():
            if known == key or known in key:
                if phrase not in selected:
                    selected.append(phrase)
    return " ".join(selected[:2]) or "educational subject academic study"

def candidate_matches(candidate: dict, topic_terms: set[str], hint_terms: set[str]) -> bool:
    corpus = tokens(str(candidate.get("title", "")) + " " + str(candidate.get("description", "")))
    if not topic_terms:
        return False
    overlap = topic_terms & corpus
    minimum = 2 if len(topic_terms) >= 4 else 1
    if len(overlap) < minimum:
        return False
    if hint_terms and not (hint_terms & corpus):
        return False
    full_text = normalize(str(candidate.get("title", "")) + " " + str(candidate.get("description", "")))
    if any(normalize(term) in full_text for term in BLOCKED_MEDIA_TERMS):
        return False
    return True

def main() -> int:
    catalog = assignment_object(CATALOG_PATH, "window.DanaFarazOfficialCatalog")
    grade10 = assignment_object(GRADE10_PATH, "window.DanaFarazOfficialOutlines")
    upper = assignment_object(UPPER_PATH, "window.DanaFarazUpperSecondaryOutlines")
    outlines = {**grade10, **upper}

    books_by_code: dict[str, dict[str, Any]] = {}
    for stream in (catalog.get("streams") or {}).values():
        for grade, books in (stream.get("grades") or {}).items():
            for book in books or []:
                code = str(book.get("code") or "")
                if code and code not in books_by_code:
                    books_by_code[code] = {**book, "grade": str(grade)}

    IMAGE_DIR.mkdir(parents=True, exist_ok=True)
    pack: dict[str, dict[int, list[dict[str, Any]]]] = {}
    credit_rows = [
        "# منابع تصاویر دروس متوسطهٔ دوم",
        "",
        "تصاویر از Wikimedia Commons و با مجوزهای CC BY، CC BY-SA، CC0 یا مالکیت عمومی دریافت شده‌اند.",
        "هر تصویر فقط زمانی درج می‌شود که عنوان/توضیح آن با زیرموضوع و رشتهٔ کتاب تطبیق داشته باشد.",
        "",
        "| پایه | کتاب | فصل | زیرموضوع رسمی | پدیدآورنده | مجوز | منبع |",
        "|---|---|---|---|---|---|---|",
    ]

    used_sha1: set[str] = set()
    targeted = 0
    translated = 0
    downloaded = 0
    rejected = 0
    skipped = []
    topic_count = 0

    extracted_path = Path(sys.argv[1]) if len(sys.argv) > 1 else None
    if extracted_path and extracted_path.exists():
        extracted = json.loads(extracted_path.read_text(encoding="utf-8"))
        target_rows = list(extracted.get("topics") or [])
        print(
            "Using extracted lesson-section topics:",
            len(target_rows),
            "| detailed sections:",
            sum(1 for row in target_rows if row.get("source") == "lesson-section"),
            "| outline-only topics:",
            sum(1 for row in target_rows if row.get("source") == "official-outline"),
            flush=True,
        )
    else:
        target_rows = []
        for code, outline in outlines.items():
            book = books_by_code.get(str(code), {})
            title = str(book.get("title") or outline.get("name") or code)
            if "geography" in str(book.get("slug") or "").lower() or "جغرافیا" in title:
                continue
            for chapter_index, chapter in enumerate(outline.get("chapters") or []):
                for section_index, topic_value in enumerate(chapter.get("topics") or []):
                    target_rows.append({
                        "code": str(code),
                        "grade": str(book.get("grade") or ""),
                        "bookTitle": title,
                        "slug": str(book.get("slug") or ""),
                        "chapterIndex": chapter_index,
                        "sectionIndex": section_index,
                        "chapterTitle": str(chapter.get("title") or ""),
                        "sectionTitle": clean_html(topic_value),
                        "source": "official-outline",
                    })

    for row in target_rows:
        code = str(row.get("code") or "")
        chapter_index = int(row.get("chapterIndex", 0))
        section_index = int(row.get("sectionIndex", 0))
        topic = clean_html(row.get("sectionTitle") or "")
        book = books_by_code.get(code, {})
        title = str(row.get("bookTitle") or book.get("title") or code)
        slug = str(row.get("slug") or book.get("slug") or "").lower()
        # Geography uses its own region-aware harvester, not the broad fallback below.
        if code in {"110218", "111218", "112218"} or "geography" in slug or "جغرافیا" in title:
            continue
        if len(topic) < 3:
            continue
        hint_book = {**book, "slug": slug, "title": title}
        hint = subject_hint(hint_book)
        hint_terms = tokens(hint)
        chapter_title = str(row.get("chapterTitle") or "")
        topic_count += 1
        targeted += 1
        english = translate_title(topic, "fa|en")
        if not english:
            skipped.append(f"No English topic translation: {code}/{chapter_index}/{section_index} {topic}")
            continue
        translated += 1
        topic_terms = tokens(english) - GENERIC_TOPIC_WORDS
        if not topic_terms:
            skipped.append(f"No specific search terms: {code}/{chapter_index}/{section_index} {topic}")
            continue
        query = f"{english} {hint}"
        print(f"Search {code} | {topic} | {query}", flush=True)
        try:
            candidates = commons_candidates(query, topic_terms)
        except Exception as exc:
            skipped.append(f"Commons search failed: {code}/{chapter_index}/{section_index} {topic}: {exc}")
            continue
        chosen = next(
            (
                candidate for candidate in candidates
                if candidate_matches(candidate, topic_terms, hint_terms)
                and (candidate.get("sha1") or candidate.get("source")) not in used_sha1
                and min(int(candidate.get("width", 0)), int(candidate.get("height", 0))) >= 420
            ),
            None,
        )
        if not chosen:
            rejected += len(candidates)
            skipped.append(f"No verified relevant open image: {code}/{chapter_index}/{section_index} {topic}")
            continue

        filename = f"{code}_ch{chapter_index+1:02d}_s{section_index+1:02d}.webp"
        destination = IMAGE_DIR / filename
        try:
            if not download_as_webp(chosen["image_url"], destination):
                skipped.append(f"Image conversion failed: {chosen['title']}")
                continue
        except Exception as exc:
            skipped.append(f"Download failed: {chosen['title']} / {exc}")
            continue

        sha1 = chosen.get("sha1") or chosen["source"]
        used_sha1.add(sha1)
        relative_path = destination.relative_to(ROOT).as_posix()
        record = {
            "src": "../assets/images/lesson-library/secondary-curriculum/" + filename,
            "localPath": relative_path,
            "alt": f"تصویر مرتبط با «{topic}» در کتاب «{title}»",
            "caption": f"تصویر آموزشی مرتبط با زیرموضوع «{topic}».",
            "sourceTitle": chosen["title"],
            "sourceDescription": str(chosen.get("description") or "")[:900],
            "credit": chosen.get("artist") or "مشارکت‌کنندهٔ ویکی‌مدیا",
            "license": chosen.get("license") or "",
            "licenseUrl": chosen.get("license_url") or "",
            "source": chosen["source"],
            "sha1": sha1,
            "sectionTitle": topic,
            "labelsFa": [{"en": chosen["title"][:140], "fa": topic[:180]}],
        }
        if row.get("source") == "lesson-section":
            record["sectionIndex"] = section_index
        pack.setdefault(code, {}).setdefault(chapter_index, []).append(record)
        credit_rows.append(
            "| {} | {} | {} | {} | {} | {} | [منبع]({}) |".format(
                safe_cell(str(row.get("grade") or book.get("grade") or "")),
                safe_cell(title),
                safe_cell(chapter_title),
                safe_cell(topic),
                safe_cell(str(record["credit"])),
                safe_cell(str(record["license"])),
                record["source"],
            )
        )
        downloaded += 1
        print(f"  Added: {chosen['title']} [{record['license']}]", flush=True)
        time.sleep(0.10)

        book = books_by_code.get(str(code), {})
        title = str(book.get("title") or outline.get("name") or code)
        slug = str(book.get("slug") or "").lower()
        # Geography uses its own region-aware harvester, not the broad fallback below.
        if "geography" in slug or "جغرافیا" in title:
            continue
        hint = subject_hint(book)
        hint_terms = tokens(hint)
        for chapter_index, chapter in enumerate(outline.get("chapters") or []):
            topics = chapter.get("topics") or []
            for section_index, topic_value in enumerate(topics):
                topic = clean_html(topic_value)
                if len(topic) < 3:
                    continue
                topic_count += 1
                targeted += 1
                english = translate_title(topic, "fa|en")
                if not english:
                    skipped.append(f"No English topic translation: {code}/{chapter_index}/{section_index} {topic}")
                    continue
                translated += 1
                topic_terms = tokens(english) - GENERIC_TOPIC_WORDS
                if not topic_terms:
                    skipped.append(f"No specific search terms: {code}/{chapter_index}/{section_index} {topic}")
                    continue
                query = f"{english} {hint}"
                print(f"Search {code} | {topic} | {query}", flush=True)
                try:
                    candidates = commons_candidates(query, topic_terms)
                except Exception as exc:
                    skipped.append(f"Commons search failed: {code}/{chapter_index}/{section_index} {topic}: {exc}")
                    continue
                chosen = next(
                    (
                        candidate for candidate in candidates
                        if candidate_matches(candidate, topic_terms, hint_terms)
                        and (candidate.get("sha1") or candidate.get("source")) not in used_sha1
                        and min(int(candidate.get("width", 0)), int(candidate.get("height", 0))) >= 420
                    ),
                    None,
                )
                if not chosen:
                    rejected += len(candidates)
                    skipped.append(f"No verified relevant open image: {code}/{chapter_index}/{section_index} {topic}")
                    continue

                filename = f"{code}_ch{chapter_index+1:02d}_s{section_index+1:02d}.webp"
                destination = IMAGE_DIR / filename
                try:
                    if not download_as_webp(chosen["image_url"], destination):
                        skipped.append(f"Image conversion failed: {chosen['title']}")
                        continue
                except Exception as exc:
                    skipped.append(f"Download failed: {chosen['title']} / {exc}")
                    continue

                sha1 = chosen.get("sha1") or chosen["source"]
                used_sha1.add(sha1)
                relative_path = destination.relative_to(ROOT).as_posix()
                record = {
                    "src": "../assets/images/lesson-library/secondary-curriculum/" + filename,
                    "localPath": relative_path,
                    "alt": f"تصویر مرتبط با «{topic}» در کتاب «{title}»",
                    "caption": f"تصویر آموزشی مرتبط با زیرموضوع «{topic}».",
                    "sourceTitle": chosen["title"],
                    "sourceDescription": str(chosen.get("description") or "")[:900],
                    "credit": chosen.get("artist") or "مشارکت‌کنندهٔ ویکی‌مدیا",
                    "license": chosen.get("license") or "",
                    "licenseUrl": chosen.get("license_url") or "",
                    "source": chosen["source"],
                    "sha1": sha1,
                    "sectionTitle": topic,
                    "labelsFa": [{"en": chosen["title"][:140], "fa": topic[:180]}],
                }
                pack.setdefault(str(code), {}).setdefault(chapter_index, []).append(record)
                credit_rows.append(
                    "| {} | {} | {} | {} | {} | {} | [منبع]({}) |".format(
                        safe_cell(str(book.get("grade") or "")),
                        safe_cell(title),
                        safe_cell(str(chapter.get("title") or "")),
                        safe_cell(topic),
                        safe_cell(str(record["credit"])),
                        safe_cell(str(record["license"])),
                        record["source"],
                    )
                )
                downloaded += 1
                print(f"  Added: {chosen['title']} [{record['license']}]", flush=True)
                time.sleep(0.10)

    lines = [
        "/* تصاویر منبع‌دار برای زیرموضوع‌های رسمی کتاب‌های متوسطهٔ دوم */",
        "(function(){",
        " const packs=window.DanaFarazOfficialCodeEnhancements||(window.DanaFarazOfficialCodeEnhancements={});",
        " const data=" + json.dumps(pack, ensure_ascii=False, separators=(",",":")) + ";",
        " for(const [code,chapters] of Object.entries(data)){",
        "  const course=packs[code]||(packs[code]=[]);",
        "  for(const [ci,images] of Object.entries(chapters)){",
        "   const chapter=course[Number(ci)]||(course[Number(ci)]={});",
        "   const existing=Array.isArray(chapter.images)?chapter.images:[];",
        "   chapter.images=[...existing,...images];",
        "  }",
        " }",
        "})();",
        "",
    ]
    PACK_PATH.write_text("\n".join(lines), encoding="utf-8")
    CREDITS_PATH.write_text("\n".join(credit_rows) + "\n", encoding="utf-8")

    print("\nSecondary curriculum image summary", flush=True)
    print("Unique books in official catalog:", len(books_by_code), flush=True)
    print("Official outline books:", len(outlines), flush=True)
    print("Lesson topics targeted (geography handled separately):", topic_count, flush=True)
    print("Topics translated:", translated, flush=True)
    print("Relevant open-licensed images downloaded:", downloaded, flush=True)
    print("Candidates rejected by the topic filter:", rejected, flush=True)
    print("Topics skipped / unresolved:", len(skipped), flush=True)
    print("Image pack:", PACK_PATH.relative_to(ROOT), flush=True)
    print("Credit register:", CREDITS_PATH.relative_to(ROOT), flush=True)
    for reason in skipped:
        print(" - " + reason, flush=True)
    return 0

if __name__ == "__main__":
    raise SystemExit(main())
