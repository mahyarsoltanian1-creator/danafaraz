#!/usr/bin/env node
"use strict";

/**
 * Execute the same data-only scripts as the book page and export real
 * upper-secondary lesson-section titles for the source-image harvester.
 *
 * Usage: node scripts/extract_secondary_lesson_topics.js OUTPUT.json
 */
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const ROOT = path.resolve(__dirname, "..");
const DATA = path.join(ROOT, "learning-platform", "data");
const OUTPUT = process.argv[2];
if (!OUTPUT) {
  console.error("Usage: node scripts/extract_secondary_lesson_topics.js OUTPUT.json");
  process.exit(2);
}

// Keep the script order identical to the data-loading order in book/index.html.
const SCRIPT_ORDER = [
  "course-content.js",
  "lesson-enhancements.js",
  "grade10-content.js",
  "gifted-grade10-content.js",
  "gifted-grades11-12-content.js",
  "general-grade10-content.js",
  "upper-secondary-outlines.js",
  "general-grades11-12-content.js",
  "gifted-deep-pages-11-12.js",
  "gifted-deep-pages-grade10.js",
  "grade10-regular-deep-pages.js",
  "grade10-deep-examples.js",
  "official-grade10-outlines.js",
  "official-upper-secondary-outlines.js",
  "official-upper-secondary-catalog.js",
  "course-catalog-policy.js",
  "official-code-courses.js",
  "official-additional-humanities.js",
  "official-additional-grade11-humanities.js",
  "official-additional-islamic-11.js",
  "official-additional-grade12-humanities.js",
  "official-additional-grade12-humanities-2.js",
  "official-additional-grade12-maaref.js",
  "official-additional-grade12-special.js",
  "official-additional-grade11-lab.js",
  "official-section-example-quality.js",
  "official-lesson-refinement.js",
  "official-grade10-minority-provisional.js",
  "official-pack-coverage.js",
];

const window = {};
const sandbox = {
  window,
  console,
  URL,
  URLSearchParams,
  Intl,
  Date,
  Math,
  JSON,
  Map,
  Set,
  Array,
  Object,
  String,
  Number,
  RegExp,
  Error,
  TypeError,
  parseInt,
  parseFloat,
  isNaN,
  isFinite,
  structuredClone: global.structuredClone,
};
vm.createContext(sandbox);

for (const filename of SCRIPT_ORDER) {
  const fullPath = path.join(DATA, filename);
  if (!fs.existsSync(fullPath)) {
    throw new Error("Missing required curriculum data file: " + fullPath);
  }
  const source = fs.readFileSync(fullPath, "utf8");
  try {
    vm.runInContext(source, sandbox, {
      filename: fullPath,
      timeout: 30000,
      displayErrors: true,
    });
  } catch (error) {
    throw new Error("Could not evaluate " + filename + ": " + error.stack);
  }
}

const catalog = window.DanaFarazOfficialCatalog;
const courseByCode = window.DanaFarazOfficialCodeCourses || {};
const grade10Outlines = window.DanaFarazOfficialOutlines || {};
const upperOutlines = window.DanaFarazUpperSecondaryOutlines || {};
if (!catalog || !catalog.streams) throw new Error("Official book catalog was not loaded.");
if (!Object.keys(courseByCode).length) throw new Error("No official code courses were loaded.");

const books = new Map();
for (const [streamId, stream] of Object.entries(catalog.streams)) {
  for (const [grade, entries] of Object.entries(stream.grades || {})) {
    for (const book of entries || []) {
      const code = String(book.code || "");
      if (!code) continue;
      if (!books.has(code)) books.set(code, { ...book, grade: String(grade), stream: streamId });
    }
  }
}

const topics = [];
const coveredChapterKeys = new Set();
const geographyCodes = new Set(["110218", "111218", "112218"]);

for (const [code, course] of Object.entries(courseByCode)) {
  if (geographyCodes.has(String(code))) continue;
  const book = books.get(String(code)) || {};
  const chapters = Array.isArray(course.chapters) ? course.chapters : [];
  chapters.forEach((chapter, chapterIndex) => {
    const sections = Array.isArray(chapter.sections) ? chapter.sections : [];
    sections.forEach((section, sectionIndex) => {
      const title = String(section?.title || "").trim();
      const body = String(section?.body || section?.intro || section?.paragraphs?.join(" ") || "").trim();
      if (!title || !body || course.outlineOnly) return;
      topics.push({
        code: String(code),
        grade: String(book.grade || course.grade || ""),
        stream: String(book.stream || ""),
        bookTitle: String(book.title || course.officialTitle || course.name || code),
        slug: String(book.slug || ""),
        chapterIndex,
        sectionIndex,
        chapterTitle: String(chapter.title || ""),
        sectionTitle: title,
        bodyPreview: body.slice(0, 320),
        source: "lesson-section",
      });
      coveredChapterKeys.add(String(code) + ":" + chapterIndex);
    });
  });
}

// For outline-only books (or chapters with no detailed sections), use the exact
// official topic headings. Never add duplicate outline headings over real text.
const outlines = { ...grade10Outlines, ...upperOutlines };
for (const [code, outline] of Object.entries(outlines)) {
  if (geographyCodes.has(String(code))) continue;
  const book = books.get(String(code)) || {};
  for (const [chapterIndex, chapter] of (outline.chapters || []).entries()) {
    if (coveredChapterKeys.has(String(code) + ":" + chapterIndex)) continue;
    const topicList = Array.isArray(chapter.topics) ? chapter.topics : [];
    topicList.forEach((topic, sectionIndex) => {
      const title = String(topic || "").trim();
      if (!title) return;
      topics.push({
        code: String(code),
        grade: String(book.grade || outline.grade || ""),
        stream: String(book.stream || ""),
        bookTitle: String(book.title || outline.name || code),
        slug: String(book.slug || ""),
        chapterIndex,
        sectionIndex,
        chapterTitle: String(chapter.title || ""),
        sectionTitle: title,
        bodyPreview: "",
        source: "official-outline",
      });
    });
  }
}

const seen = new Set();
const unique = [];
for (const item of topics) {
  const key = [item.code, item.chapterIndex, item.sectionIndex, item.sectionTitle].join("::");
  if (seen.has(key)) continue;
  seen.add(key);
  unique.push(item);
}
unique.sort((a, b) =>
  a.code.localeCompare(b.code) ||
  a.chapterIndex - b.chapterIndex ||
  a.sectionIndex - b.sectionIndex
);

const output = {
  generatedAt: new Date().toISOString(),
  officialCatalogCodes: books.size,
  loadedCourseCodes: Object.keys(courseByCode).length,
  outlineCodes: Object.keys(outlines).length,
  sectionTopicCount: unique.length,
  topics: unique,
};
fs.mkdirSync(path.dirname(path.resolve(OUTPUT)), { recursive: true });
fs.writeFileSync(OUTPUT, JSON.stringify(output, null, 2), "utf8");
console.log(JSON.stringify({
  officialCatalogCodes: output.officialCatalogCodes,
  loadedCourseCodes: output.loadedCourseCodes,
  outlineCodes: output.outlineCodes,
  sectionTopicCount: output.sectionTopicCount,
  fromDetailedLessonSections: unique.filter(x => x.source === "lesson-section").length,
  fromOfficialOutlines: unique.filter(x => x.source === "official-outline").length,
  geographyExcluded: geographyCodes.size,
  output: path.resolve(OUTPUT),
}, null, 2));
if (unique.length < 617) {
  throw new Error("Only " + unique.length + " lesson topics extracted; expected at least the 617 official outline topics.");
}
