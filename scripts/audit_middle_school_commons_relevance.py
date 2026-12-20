#!/usr/bin/env python3
"""Audit the currently stored middle-school Commons images against their lesson topics."""
from __future__ import annotations

import json
import runpy
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
COURSE_FILE = ROOT / "learning-platform/data/course-content.js"
namespace = runpy.run_path(str(ROOT / "scripts/harvest_middle_school_images.py"), run_name="image_quality_audit_test")
is_relevant = namespace["candidate_topic_is_relevant"]

raw = COURSE_FILE.read_text(encoding="utf-8")
marker = "window.DanaFarazCourseContent"
marker_at = raw.find(marker)
assignment = raw.find("=", marker_at)
end = raw.rfind(";")
if marker_at < 0 or assignment < 0 or end < assignment:
    raise RuntimeError("Could not parse course-content.js")
courses = json.loads(raw[assignment + 1 : end].strip())

rows = []
for course_id, course in courses.items():
    if not course_id[:1] in {"7", "8", "9"} or course_id == "8-science":
        continue
    for chapter in course.get("chapters", []):
        for section in chapter.get("sections", []):
            for image in section.get("visuals", []) or []:
                source_title = image.get("sourceTitle")
                if not source_title:
                    continue
                topic = image.get("searchTitleEn") or (chapter.get("title", "") + " " + section.get("title", ""))
                relevant = is_relevant(
                    course_id,
                    topic,
                    source_title,
                    image.get("sourceDescription", ""),
                )
                rows.append({
                    "course": course_id,
                    "section": section.get("title", ""),
                    "sourceTitle": source_title,
                    "relevant": relevant,
                })

known_bad_terms = (
    "New Jersey Pine Barrens Ablaze",
    "Edward House from the Discovery Terrace",
    "ThinkPad T430",
    "Circle Line train interior",
    "PIIGS Mk 4 map",
)
known_bad_results = {
    term: [
        row for row in rows
        if term.lower() in row["sourceTitle"].lower()
    ]
    for term in known_bad_terms
}
missing_known_bad = [
    term for term, matches in known_bad_results.items()
    if not matches or any(match["relevant"] for match in matches)
]
rejected = [row for row in rows if not row["relevant"]]
accepted = [row for row in rows if row["relevant"]]

print(json.dumps({
    "auditedCommonsImages": len(rows),
    "retainedAsTopicRelevant": len(accepted),
    "flaggedForRemovalOrReplacement": len(rejected),
    "knownOffTopicExamplesRejected": len(known_bad_terms) - len(missing_known_bad),
    "rejectedExamples": rejected,
}, ensure_ascii=False, indent=2))

if missing_known_bad:
    raise SystemExit("Some known off-topic Commons images were not rejected: " + repr(missing_known_bad))
