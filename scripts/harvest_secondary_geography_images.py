#!/usr/bin/env python3
"""Download genuinely topic-matched open geography media for grades 10–12."""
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
IMAGE_DIR = ROOT / "learning-platform/assets/images/lesson-library/secondary-geography"
PACK_PATH = DATA_DIR / "secondary-geography-image-packs.js"
CREDITS_PATH = DATA_DIR / "lesson-image-credit-register-secondary-geography.md"

helper = runpy.run_path(
    str(ROOT / "scripts/harvest_middle_school_images.py"),
    run_name="secondary_geography_helpers",
)
commons_candidates = helper["commons_candidates"]
download_as_webp = helper["download_as_webp"]
tokens = helper["tokens"]
clean_html = helper["clean_html"]
safe_cell = helper["safe_cell"]

CATALOG_PATH = DATA_DIR / "official-upper-secondary-catalog.js"
GRADE10_PATH = DATA_DIR / "official-grade10-outlines.js"
UPPER_PATH = DATA_DIR / "official-upper-secondary-outlines.js"

# (book code, chapter index, section index, Persian section title,
#  English Commons query, expected region terms, expected topic cues,
#  Persian caption)
TOPICS = [
    # Grade 10 — Geography of Iran
    ("110218",0,0,"جغرافیا، علمی برای زندگی بهتر","geography landscape map human environment fieldwork",("geography","world","earth"),("geography","landscape","map","field"),"جغرافیا پیوند میان محیط طبیعی، انسان و مکان‌ها را بررسی می‌کند."),
    ("110218",0,1,"روش مطالعه و پژوهش در جغرافیا","geographic fieldwork surveying cartography GIS remote sensing",("geography","world","earth"),("fieldwork","survey","mapping","cartography","gis","remote sensing"),"ابزارها و روش‌های مطالعهٔ جغرافیایی؛ نقشه‌برداری و گردآوری داده‌های مکانی."),
    ("110218",1,0,"موقعیت جغرافیایی ایران","Iran location map neighboring countries Caspian Sea Persian Gulf",("iran","iranian","persia","persian gulf"),("map","location","geographic","border","coast"),"موقعیت جغرافیایی ایران و همسایگان؛ دریای خزر و خلیج فارس."),
    ("110218",1,1,"ناهمواری‌های ایران","Iran physical relief topographic elevation map Zagros Alborz mountains",("iran","iranian","zagros","alborz","persia"),("relief","topographic","elevation","mountain","plateau","terrain"),"ناهمواری‌های ایران؛ رشته‌کوه‌های البرز و زاگرس و فلات مرکزی."),
    ("110218",1,2,"آب‌وهوای ایران","Iran climate zones Köppen precipitation temperature climate map",("iran","iranian","persia"),("climate","rainfall","precipitation","temperature","climatic","map"),"پراکندگی نواحی آب‌وهوایی ایران و تفاوت بارش و دما."),
    ("110218",1,3,"منابع آب ایران","Iran water resources rivers lakes wetlands dams reservoirs map",("iran","iranian","persia"),("water","river","lake","wetland","reservoir","dam","watershed","map"),"منابع آب ایران؛ رودها، دریاچه‌ها، تالاب‌ها و حوضه‌های آبریز."),
    ("110218",2,0,"ویژگی‌های جمعیت ایران","Iran population density distribution demographic map cities",("iran","iranian","persia"),("population","density","demographic","distribution","settlement","map"),"پراکندگی جمعیت ایران و تفاوت تراکم جمعیت در نواحی کشور."),
    ("110218",2,1,"توان‌های اقتصادی ایران","Iran economic geography agriculture industry oil mining resources map",("iran","iranian","persia"),("economic","economy","agriculture","industry","oil","mining","resource","map"),"توان‌های اقتصادی ایران؛ کشاورزی، صنعت، معدن و منابع انرژی."),
    ("110218",2,2,"سکونتگاه‌های ایران","Iran urban rural settlements cities villages aerial photograph map",("iran","iranian","persia"),("settlement","city","cities","village","urban","rural","map"),"سکونتگاه‌های شهری و روستایی ایران و الگوی پراکندگی آن‌ها."),
    ("110218",2,3,"تقسیمات کشوری ایران","Iran provinces administrative divisions map provinces",("iran","iranian","persia"),("province","provinces","administrative","division","map"),"نقشهٔ تقسیمات کشوری و مرز استان‌های ایران."),

    # Grade 11 — Regional geography
    ("111218",0,0,"معنا و مفهوم ناحیه","geographical region concept physical cultural economic regions map",("world","earth","geography","region"),("region","regional","map","geographic","physical","cultural"),"مفهوم ناحیه در جغرافیا؛ تقسیم مکان‌ها بر پایهٔ ویژگی‌های مشترک."),
    ("111218",0,1,"انسان و ناحیه","human geography regions settlement population landscape map",("world","earth","geography","region"),("human","population","settlement","landscape","region","map"),"رابطهٔ انسان و ناحیه؛ جمعیت، سکونتگاه و شیوهٔ زندگی."),
    ("111218",1,0,"نواحی آب‌وهوایی","world climate zones Köppen climate classification map",("world","earth","global"),("climate","climatic","rainfall","temperature","zone","map"),"نقشهٔ نواحی آب‌وهوایی جهان و پراکندگی اقلیم‌ها."),
    ("111218",1,1,"ناهمواری‌ها و اشکال زمین","world physical relief topographic map mountains plains plateaus",("world","earth","global"),("relief","topographic","mountain","plain","plateau","landform","elevation"),"ناهمواری‌های سطح زمین؛ کوهستان‌ها، دشت‌ها و فلات‌ها."),
    ("111218",1,2,"نواحی زیستی","world biomes vegetation ecosystems distribution map",("world","earth","global"),("biome","ecosystem","vegetation","forest","desert","savanna","tundra","map"),"پراکندگی زیست‌بوم‌های جهان و ارتباط آن‌ها با اقلیم و پوشش گیاهی."),
    ("111218",1,3,"مطالعهٔ موردی نپال","Nepal Himalaya physical geography landscape mountains topographic map",("nepal","himalaya","himalayan","everest"),("mountain","relief","topographic","landscape","elevation","map"),"چشم‌انداز و ناهمواری‌های نپال در رشته‌کوه هیمالیا."),
    ("111218",2,0,"نواحی فرهنگی","world cultural regions cultural geography map",("world","global","geography"),("cultural","culture","language","religion","region","map"),"نواحی فرهنگی جهان و پراکندگی ویژگی‌های فرهنگی."),
    ("111218",2,1,"نواحی اقتصادی: کشاورزی و صنعت","world agricultural industrial regions economic geography map",("world","global","geography"),("agriculture","industry","industrial","economic","region","map"),"پراکندگی نواحی کشاورزی و صنعتی جهان."),
    ("111218",2,2,"تجارت و اقتصاد جهانی","world trade routes shipping ports global trade flow map",("world","global","earth"),("trade","shipping","port","route","economic","flow","map"),"شبکهٔ تجارت جهانی، مسیرهای حمل کالا و پیوند بنادر."),
    ("111218",2,3,"ناحیهٔ فرهنگی جهان اسلام","Islamic world cultural geography map Muslim countries regions",("islamic","muslim","world","middle east"),("cultural","geography","region","country","map"),"نقشهٔ ناحیهٔ فرهنگی جهان اسلام و پراکندگی کشورهای آن."),
    ("111218",3,0,"معنا و مفهوم ناحیهٔ سیاسی","world political geography regions sovereign states map",("world","global","earth"),("political","state","country","border","region","map"),"مرزها و نواحی سیاسی در جغرافیای جهان."),
    ("111218",3,1,"کشور، یک ناحیهٔ سیاسی","world map sovereign countries political boundaries",("world","global","earth"),("country","countries","political","boundary","border","map"),"کشورها و مرزهای سیاسی؛ نمونه‌ای از ناحیه‌بندی سیاسی."),
    ("111218",3,2,"ژئوپلیتیک","geopolitics world strategic regions political geography map",("world","global","earth"),("geopolitic","strategic","political","region","map","border"),"ژئوپلیتیک و اهمیت موقعیت مکانی در روابط و مناسبات کشورها."),
    ("111218",3,3,"خلیج فارس و اتحادیهٔ اروپا","Persian Gulf map European Union countries political map",("persian gulf","iran","european union","europe","eu"),("map","gulf","strait","country","political","union"),"جایگاه خلیج فارس و اتحادیهٔ اروپا در جغرافیای سیاسی جهان."),

    # Grade 12 — Applied geography
    ("112218",0,0,"شهرها و روستاها","urban rural settlements city village aerial geography photograph",("world","earth","settlement"),("urban","rural","settlement","city","village","aerial","geography"),"نمونه‌هایی از سکونتگاه‌های شهری و روستایی و تفاوت الگوی آن‌ها."),
    ("112218",0,1,"مدیریت شهر و روستا","urban planning city master plan rural planning aerial map",("world","earth","settlement"),("urban","planning","city","rural","management","map","aerial"),"برنامه‌ریزی و مدیریت سکونتگاه‌ها؛ کاربری زمین و خدمات شهری."),
    ("112218",0,2,"فنون و مهارت‌های جغرافیایی","GIS cartography topographic map contour lines remote sensing",("world","earth","geography"),("gis","cartography","topographic","map","contour","remote sensing","geographic"),"مهارت‌های جغرافیایی؛ خواندن نقشه، منحنی میزان و داده‌های مکانی."),
    ("112218",1,0,"ویژگی‌ها و انواع شیوه‌های حمل‌ونقل","transport modes road rail air maritime shipping transport geography",("world","global","earth"),("transport","road","rail","air","maritime","shipping","network"),"شیوه‌های حمل‌ونقل جاده‌ای، ریلی، هوایی و دریایی."),
    ("112218",1,1,"مدیریت حمل‌ونقل","transport planning traffic management public transit logistics map",("world","earth","city"),("transport","planning","traffic","management","public","transit","logistics","map"),"مدیریت شبکهٔ حمل‌ونقل، ترافیک و جابه‌جایی مسافر و کالا."),
    ("112218",1,2,"فنون و مهارت‌های جغرافیایی","transport network map GIS route planning cartography",("world","earth","geography"),("transport","network","map","gis","route","cartography"),"کاربرد نقشه و سامانه‌های اطلاعات جغرافیایی در مطالعهٔ حمل‌ونقل."),
    ("112218",2,0,"ویژگی‌ها و انواع مخاطرات طبیعی","natural hazards earthquake flood drought landslide hazard map",("world","earth","global"),("hazard","earthquake","flood","drought","landslide","volcano","map"),"مخاطرات طبیعی؛ نمونه‌هایی از زمین‌لرزه، سیل، خشکسالی و لغزش زمین."),
    ("112218",2,1,"مدیریت مخاطرات طبیعی","disaster risk management flood risk earthquake preparedness map",("world","earth","global"),("disaster","risk","management","preparedness","flood","earthquake","map"),"مدیریت خطر و کاهش آسیب‌پذیری در برابر مخاطرات طبیعی."),
    ("112218",2,2,"فنون و مهارت‌های جغرافیایی","hazard risk map geographic information systems remote sensing",("world","earth","geography"),("hazard","risk","map","gis","remote sensing","geographic"),"خواندن نقشه‌های خطر و به‌کارگیری داده‌های مکانی در مدیریت بحران."),
]

def assignment_object(path: Path, marker: str) -> dict:
    raw = path.read_text(encoding="utf-8")
    pos = raw.find(marker)
    if pos < 0:
        raise RuntimeError(f"Missing data marker: {marker} in {path}")
    start = raw.find("=", pos)
    end = raw.rfind(";")
    if start < 0 or end < start:
        raise RuntimeError(f"Could not parse data object: {path}")
    return json.loads(raw[start + 1:end].strip())

def norm(value: str) -> str:
    return re.sub(r"[^a-z0-9]+", " ", str(value or "").lower()).strip()

def candidate_matches(candidate: dict, region_terms: tuple[str, ...], topic_cues: tuple[str, ...]) -> bool:
    title = str(candidate.get("title", ""))
    description = str(candidate.get("description", ""))
    corpus = norm(title + " " + description)
    region_ok = any(norm(term) in corpus for term in region_terms)
    cue_ok = any(norm(term) in corpus for term in topic_cues)
    if not (region_ok and cue_ok):
        return False
    # Prefer substantive photographs, maps and satellite views; reject generic
    # logo/flag icons and files with extremely short metadata.
    if len(corpus) < 18:
        return False
    if re.search(r"\b(flag icon|logo|coat of arms|map icon|blank map template)\b", corpus):
        return False
    return True

def main() -> int:
    catalog = assignment_object(CATALOG_PATH, "window.DanaFarazOfficialCatalog")
    grade10 = assignment_object(GRADE10_PATH, "window.DanaFarazOfficialOutlines")
    upper = assignment_object(UPPER_PATH, "window.DanaFarazOfficialUpperSecondaryOutlines")
    outlines = {**grade10, **upper}
    catalog_by_code = {}
    for stream in (catalog.get("streams") or {}).values():
        for books in (stream.get("grades") or {}).values():
            for book in books or []:
                catalog_by_code[str(book.get("code") or "")] = book

    IMAGE_DIR.mkdir(parents=True, exist_ok=True)
    records: dict[str, dict[int, dict[int, dict[str, Any]]]] = {}
    credits = [
        "# منابع تصاویر جغرافیای متوسطهٔ دوم",
        "",
        "تصاویر از Wikimedia Commons و با مجوزهای CC BY، CC BY-SA، CC0 یا مالکیت عمومی دریافت می‌شوند.",
        "هر تصویر به زیرعنوان مشخص متصل شده و عنوان، پدیدآورنده، مجوز و منبع اصلی در سایت ثبت می‌شود.",
        "",
        "| کتاب | فصل | زیرعنوان | فایل | پدیدآورنده | مجوز | منبع |",
        "|---|---|---|---|---|---|---|",
    ]
    used_sha1: set[str] = set()
    added = 0
    failed = []

    for code, chapter_index, section_index, title_fa, query, regions, cues, caption_fa in TOPICS:
        outline = outlines.get(code)
        if not outline:
            failed.append(f"Missing official outline for {code}")
            continue
        chapters = outline.get("chapters") or []
        if chapter_index >= len(chapters):
            failed.append(f"Missing chapter index {code}/{chapter_index}")
            continue
        chapter = chapters[chapter_index]
        topics = chapter.get("topics") or []
        if section_index >= len(topics):
            failed.append(f"Missing topic index {code}/{chapter_index}/{section_index}")
            continue
        official_title = str(topics[section_index])
        # Prevent stale query metadata if official topic titles change.
        if not official_title or len(official_title) < 3:
            failed.append(f"Invalid official topic title {code}/{chapter_index}/{section_index}")
            continue

        print(f"Search {code} | {chapter.get('title','')} | {official_title}", flush=True)
        try:
            candidates = commons_candidates(query, tokens(query))
        except Exception as exc:
            failed.append(f"Search failed: {code}/{chapter_index}/{section_index}: {exc}")
            continue
        chosen = next((c for c in candidates if candidate_matches(c, regions, cues)
                       and (c.get("sha1") or c.get("source")) not in used_sha1
                       and min(int(c.get("width",0)), int(c.get("height",0))) >= 420), None)
        if not chosen:
            # One broader-but-still-region-specific retry can rescue underindexed files.
            retry = " ".join(query.split()[:5])
            if retry != query:
                try:
                    candidates = commons_candidates(retry, tokens(retry))
                except Exception:
                    candidates = []
                chosen = next((c for c in candidates if candidate_matches(c, regions, cues)
                               and (c.get("sha1") or c.get("source")) not in used_sha1
                               and min(int(c.get("width",0)), int(c.get("height",0))) >= 420), None)
        if not chosen:
            failed.append(f"No verified relevant open image: {code}/{chapter_index}/{section_index} {official_title}")
            continue

        filename = f"{code}_ch{chapter_index+1:02d}_s{section_index+1:02d}.webp"
        destination = IMAGE_DIR / filename
        try:
            if not download_as_webp(chosen["image_url"], destination):
                failed.append(f"Image conversion failed: {chosen['title']}")
                continue
        except Exception as exc:
            failed.append(f"Download failed: {chosen['title']} / {exc}")
            continue

        sha1 = chosen.get("sha1") or chosen["source"]
        used_sha1.add(sha1)
        rel_path = "../assets/images/lesson-library/secondary-geography/" + filename
        author = chosen.get("artist") or "مشارکت‌کنندهٔ ویکی‌مدیا"
        record = {
            "src": rel_path,
            "localPath": destination.relative_to(ROOT).as_posix(),
            "alt": f"تصویر جغرافیایی دربارهٔ {official_title}",
            "caption": caption_fa,
            "sourceTitle": chosen["title"],
            "sourceDescription": chosen.get("description",""),
            "credit": author,
            "license": chosen.get("license",""),
            "licenseUrl": chosen.get("license_url",""),
            "source": chosen["source"],
            "labelsFa": [{"en": chosen["title"][:140], "fa": caption_fa[:180]}],
            "sectionIndex": section_index,
            "sectionTitle": official_title,
        }
        records.setdefault(code, {}).setdefault(chapter_index, {})[section_index] = record
        credits.append(
            "| {} | {} | {} | {} | {} | {} | [منبع]({}) |".format(
                safe_cell(str(catalog_by_code.get(code,{}).get("title") or outline.get("name") or code)),
                safe_cell(str(chapter.get("title") or "")),
                safe_cell(official_title),
                record["localPath"],
                safe_cell(author),
                safe_cell(record["license"]),
                record["source"],
            )
        )
        added += 1
        print(f"  Added: {chosen['title']} [{record['license']}]", flush=True)
        time.sleep(0.12)

    IMAGE_DIR.mkdir(parents=True, exist_ok=True)
    # Generate a small static JS pack; it is loaded after the official image maps.
    lines = [
        "/* منبع‌گذاری تصاویر واقعی جغرافیای متوسطهٔ دوم؛ تولید خودکار از Wikimedia Commons */",
        "(function(){",
        " const packs=window.DanaFarazOfficialCodeEnhancements||(window.DanaFarazOfficialCodeEnhancements={});",
        " const data=" + json.dumps(records, ensure_ascii=False, separators=(",",":")) + ";",
        " for(const [code,chapters] of Object.entries(data)){",
        "  const course=packs[code]||(packs[code]=[]);",
        "  for(const [ci,sections] of Object.entries(chapters)){",
        "   const chapter=course[Number(ci)]||(course[Number(ci)]={});",
        "   const old=Array.isArray(chapter.sections)?chapter.sections:[];",
        "   const max=Math.max(old.length,...Object.keys(sections).map(Number).map(n=>n+1));",
        "   chapter.sections=Array.from({length:max},(_,si)=>{",
        "    const prior=old[si]||{}; const image=sections[si];",
        "    return image?{...prior,images:[image]}:prior;",
        "   });",
        "  }",
        " }",
        "})();",
        "",
    ]
    PACK_PATH.write_text("\n".join(lines), encoding="utf-8")
    CREDITS_PATH.write_text("\n".join(credits) + "\n", encoding="utf-8")
    print("\nSecondary geography image summary", flush=True)
    print("Subtopics targeted:", len(TOPICS), flush=True)
    print("Open-licensed relevant images downloaded:", added, flush=True)
    print("Pack file:", PACK_PATH.relative_to(ROOT), flush=True)
    print("Credit register:", CREDITS_PATH.relative_to(ROOT), flush=True)
    print("Not found / skipped:", len(failed), flush=True)
    for problem in failed:
        print(" - " + problem, flush=True)
    # The job should deploy partial successes; the report records anything still missing.
    return 0

if __name__ == "__main__":
    try:
        raise SystemExit(main())
    except Exception as error:
        print("Secondary geography image harvest failed:", error, file=sys.stderr)
        raise
