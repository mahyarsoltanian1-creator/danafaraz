#!/usr/bin/env python3
"""Regression tests for source matching and image placement."""
from __future__ import annotations

import json
import os
import runpy
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
harvester = runpy.run_path(
    str(ROOT / "scripts/harvest_middle_school_images.py"),
    run_name="middle_school_relevance_test",
)
geography = runpy.run_path(
    str(ROOT / "scripts/harvest_secondary_geography_images.py"),
    run_name="secondary_geography_relevance_test",
)

candidate_matches = geography["candidate_matches"]
topics = geography["TOPICS"]
science = runpy.run_path(
    str(ROOT / "scripts/harvest_science_images.py"),
    run_name="grade8_science_relevance_test",
)
blocked_science_image = science["is_blocked_topic"]

checks = [
    (
        True,
        {"title": "Asia physical geography relief map", "description": "Topographic map of the Himalaya and Tibetan Plateau in Asia."},
        ("asia", "asian", "himalaya"),
        ("map", "relief", "topographic"),
    ),
    (
        False,
        {"title": "PIIGS Mk 4 map", "description": "Map of European sovereign debt and Commonwealth Games medals."},
        ("iran", "iranian", "persia"),
        ("tourism", "landmark", "map"),
    ),
    (
        False,
        {"title": "Circle Line train interior", "description": "Interior of a railway train."},
        ("asia", "asian"),
        ("relief", "map", "landform"),
    ),
    (
        True,
        {"title": "Iran physical relief map", "description": "Topographic map showing the Alborz and Zagros mountain ranges."},
        ("iran", "iranian", "zagros"),
        ("relief", "mountain", "topographic"),
    ),
    (
        False,
        {"title": "European Union political map", "description": "Member countries and political borders of Europe."},
        ("africa", "african"),
        ("relief", "climate", "physical"),
    ),
]
for expected, candidate, regions, cues in checks:
    actual = candidate_matches(candidate, regions, cues)
    if actual != expected:
        raise SystemExit(f"Geography candidate check failed: expected {expected}, got {actual}: {candidate}")
print(f"Passed {len(checks)} geography relevance cases.")

# Every listed geography topic must match an existing, official heading.
catalog = geography["assignment_object"](
    geography["CATALOG_PATH"], "window.DanaFarazOfficialCatalog"
)
grade10 = geography["assignment_object"](
    geography["GRADE10_PATH"], "window.DanaFarazOfficialOutlines"
)
upper = geography["assignment_object"](
    geography["UPPER_PATH"], "window.DanaFarazUpperSecondaryOutlines"
)
outlines = {**grade10, **upper}
for code, chapter_index, section_index, title_fa, *_ in topics:
    course = outlines.get(code)
    assert course, f"Missing outline for {code}"
    chapter = course["chapters"][chapter_index]
    assert chapter["topics"][section_index] == title_fa, (
        f"Official heading changed for {code}/{chapter_index}/{section_index}: "
        f"{chapter['topics'][section_index]} != {title_fa}"
    )
assert len(topics) == 33, f"Expected 33 mapped geography sections, got {len(topics)}"
assert {t[0] for t in topics} == {"110218", "111218", "112218"}
print(f"Verified {len(topics)} topic mappings against official outlines.")

# Ensure no code path assigns an arbitrary modulo image or appends unmatched
# chapter images at the top of a lesson.
illustrations = (ROOT / "learning-platform/data/official-generated-illustrations.js").read_text(encoding="utf-8")
renderer = (ROOT / "learning-platform/book/index.html").read_text(encoding="utf-8")
assert "sectionIndex%15" not in illustrations
assert "sectionIndex%8" not in illustrations
assert 'if(/geography|جغرافیا/.test(slug+" "+book))return null;' in illustrations
assert "imageIndex%sectionList.length" not in renderer
assert "if(!image)return;" in illustrations
assert "generatedIllustration:true" in illustrations
assert "image&&!image.generatedIllustration" in renderer
print("Verified no arbitrary fallback routing remains.")

# Verify the VM extractor found real section titles and the official outline fallback.
topic_json = Path(os.environ["RUNNER_TEMP"]) / "secondary-curriculum-topics.json"
assert topic_json.exists(), "Secondary lesson topic extractor did not write its JSON output"
extracted = json.loads(topic_json.read_text(encoding="utf-8"))
extracted_topics = extracted.get("topics") or []
assert len(extracted_topics) >= 617, f"Expected at least 617 secondary topics, got {len(extracted_topics)}"
assert all(item.get("sectionTitle") and item.get("code") for item in extracted_topics)
assert any(item.get("source") == "lesson-section" for item in extracted_topics), "No detailed lesson sections were extracted"
print(f"Verified {len(extracted_topics)} actual/official secondary section titles.")

# Test strict subject/topic matching for the broader secondary curriculum.
secondary = runpy.run_path(
    str(ROOT / "scripts/harvest_secondary_curriculum_images.py"),
    run_name="secondary_curriculum_quality_test",
)
secondary_match = secondary["candidate_matches"]
assert secondary_match(
    {"title": "Neuron structure and nerve cell", "description": "Biological cell and neural anatomy."},
    {"neuron", "structure", "nerve"},
    {"biology", "anatomy", "cell"},
)
assert not secondary_match(
    {"title": "Power chord on guitar", "description": "Music instrument chord positions."},
    {"power", "exponent", "root"},
    {"mathematics", "algebra", "geometry"},
)
assert not secondary_match(
    {"title": "Random abstract logo", "description": "AI-generated illustration."},
    {"molecule", "chemical", "reaction"},
    {"chemistry", "laboratory", "molecular"},
)
print("Verified strict secondary subject/topic image matching.")


# Verify the backup translator response parser and per-run translation cache.
parse_google = harvester["parse_google_translation"]
assert parse_google([[["Sun", "خورشید"], ["and", "و"], ["Earth", "زمین"]], None]) == "Sun and Earth"

translate_cached = harvester["translate_cached"]
translator_globals = translate_cached.__globals__
translator_globals["_TRANSLATION_CACHE"].clear()
translator_globals["_MYMEMORY_RATE_LIMITED"] = True
calls = []
def fake_translation_request(url, attempts=1, timeout=14):
    calls.append(url)
    if "tl=en" in url:
        return [[["sun", "خورشید"]], None, "fa"]
    return [[["خورشید", "sun"]], None, "en"]
translator_globals["request_json"] = fake_translation_request
assert translate_cached("خورشید", "fa|en") == "sun"
assert translate_cached("خورشید", "fa|en") == "sun"
assert len(calls) == 1, "Cached translation performed duplicate requests"
assert translate_cached("sun", "en|fa") == "خورشید"
print("Verified backup translation parsing and cache.")


# The current 8-science image set also contains duplicate/advanced matches.
dedupe_keys = science["science_visual_dedupe_keys"]
first_helium = dedupe_keys({"sourceTitle": "Helium atom QM.svg", "source": "https://commons.wikimedia.org/wiki/File:Helium_atom_QM.svg"})
second_helium = dedupe_keys({"sourceTitle": "Helium atom QM DE.svg", "source": "https://commons.wikimedia.org/wiki/File:Helium_atom_QM_DE.svg"})
third_helium = dedupe_keys({"sourceTitle": "Helium atom QM edit 1.svg", "source": "https://commons.wikimedia.org/wiki/File:Helium_atom_QM_edit_1.svg"})
assert first_helium & second_helium, "German-language duplicate atom image was not detected"
assert first_helium & third_helium, "Edited duplicate atom image was not detected"
for bad in (
    "Liver Tissue PFK-2 Regulation.png",
    "Microbiota-gut-brain axis",
    "Lightsprint-Penumbra-shadows.jpg",
    "OCI Multi-Lens Array Fiber Disconnection.jpeg",
    "DCRA ray diagram.png",
    "Sweden energy consumption.svg",
):
    assert blocked_science_image(bad), f"Advanced or mismatched grade-8 science image was not blocked: {bad}"

# Guard against known false matches and advanced/off-topic images in science.
for bad in (
    "Chemical and physical change after reclamation.png",
    "EntropyFirstGraph.jpg",
    "Laron syndrome 01.jpg",
    "Reinterpreting Electric Current: tetrons",
    "Circuit diagram of four-power analyzer method",
    "Tectonic structure North American craton.svg",
    "Improved rice cooking approach to maximise arsenic removal",
):
    assert blocked_science_image(bad), f"Known off-topic science image was not blocked: {bad}"
print("Verified known misleading science images are blocked.")
