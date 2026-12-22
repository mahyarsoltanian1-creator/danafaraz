#!/usr/bin/env node
"use strict";

/**
 * Regression test: image enrichment must never replace a lesson-level
 * ten-page pack with a shorter grouped chapter outline.
 *
 * The script sources are read from book/index.html so this test always uses
 * the real production load order, including cache-busted data script paths.
 */
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const ROOT = path.resolve(__dirname, "..");
const BOOK_DIR = path.join(ROOT, "learning-platform", "book");
const BOOK_HTML = path.join(BOOK_DIR, "index.html");
const html = fs.readFileSync(BOOK_HTML, "utf8");

const scriptSources = [...html.matchAll(/<script\s+src=["']([^"']+)["'][^>]*>/g)]
  .map((match) => match[1])
  .filter((src) => src.startsWith("../data/") && /\.js(?:[?#]|$)/i.test(src));

if (!scriptSources.length) {
  throw new Error("No curriculum data scripts were found in book/index.html.");
}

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
  Boolean,
  RegExp,
  Error,
  TypeError,
  parseInt,
  parseFloat,
  isNaN,
  isFinite,
  structuredClone,
};

vm.createContext(sandbox);

for (const source of scriptSources) {
  const relativePath = source.split(/[?#]/, 1)[0];
  const fullPath = path.resolve(BOOK_DIR, relativePath);
  if (!fs.existsSync(fullPath)) {
    throw new Error("Missing curriculum data script: " + fullPath);
  }
  const contents = fs.readFileSync(fullPath, "utf8");
  try {
    vm.runInContext(contents, sandbox, {
      filename: fullPath,
      timeout: 30000,
      displayErrors: true,
    });
  } catch (error) {
    throw new Error("Could not load " + source + ": " + error.stack);
  }
}

// Match the course visibility policy used by the real book and grade pages.
const catalogPolicyPath = path.join(ROOT, "learning-platform", "data", "course-catalog-policy.js");
vm.runInContext(fs.readFileSync(catalogPolicyPath, "utf8"), sandbox, {
  filename: catalogPolicyPath,
  timeout: 30000,
});

const isExcluded = window.RahDaneshCatalogPolicy?.isExcludedCourse;
if (typeof isExcluded !== "function") {
  throw new Error("Course visibility policy failed to load.");
}
for (const course of [
  { slug: "media", title: "تفکر و سواد رسانه‌ای" },
  { slug: "family", title: "مدیریت خانواده و سبک زندگی" },
]) {
  if (isExcluded(course)) {
    throw new Error("A required shared curriculum course is still excluded: " + course.slug);
  }
}
for (const course of [
  { slug: "art", title: "هنر" },
  { slug: "defense", title: "آمادگی دفاعی" },
  { slug: "quran", title: "قرآن" },
]) {
  if (!isExcluded(course)) {
    throw new Error("A deliberately excluded course was unexpectedly enabled: " + course.slug);
  }
}

const courses = window.DanaFarazOfficialCodeCourses || {};
const packs = window.DanaFarazOfficialCodeEnhancements || {};
const catalog = window.DanaFarazOfficialCatalog || {};
const quality = window.DanaFarazOfficialQualityAudit || {};

const codes = Object.keys(courses);
if (codes.length !== 104) {
  throw new Error("Expected 104 official course codes; found " + codes.length + ".");
}

let chapterTotal = 0;
let tenPageTotal = 0;
const failures = [];

for (const code of codes) {
  const chapters = Array.isArray(courses[code]?.chapters)
    ? courses[code].chapters
    : [];
  const coursePacks = Array.isArray(packs[code]) ? packs[code] : [];

  if (coursePacks.length < chapters.length) {
    failures.push({
      code,
      reason: "pack array is shorter than its lesson chapter array",
      chapters: chapters.length,
      packs: coursePacks.length,
    });
  }

  chapterTotal += chapters.length;

  chapters.forEach((chapter, index) => {
    const pages = coursePacks[index]?.pages;
    if (Array.isArray(pages) && pages.length === 10) {
      tenPageTotal += 1;
    } else {
      failures.push({
        code,
        chapter: index + 1,
        title: chapter?.title || "",
        pages: Array.isArray(pages) ? pages.length : 0,
        reason: "ten-page deep-learning pack missing after image enrichment",
      });
    }
  });
}

const criticalCourses = ["110209", "110225", "112245"];

for (const code of criticalCourses) {
  const actual = (courses[code]?.chapters || []).length;
  const packLength = (packs[code] || []).length;
  if (!actual || packLength < actual) {
    failures.push({
      code,
      actualChapters: actual,
      packLength,
      reason: "critical course packs were truncated during image enrichment",
    });
  }
}

if (chapterTotal !== quality.chapters) {
  failures.push({
    reason: "quality audit chapter count does not match loaded course data",
    courseChapterTotal: chapterTotal,
    qualityAuditChapterTotal: quality.chapters,
  });
}
if (quality.chaptersWithoutTenPages !== 0 || quality.chaptersWithTenPages !== chapterTotal) {
  failures.push({
    reason: "official quality audit reports incomplete ten-page coverage",
    chapters: quality.chapters,
    withTenPages: quality.chaptersWithTenPages,
    withoutTenPages: quality.chaptersWithoutTenPages,
  });
}

const bookCodes = new Set();
for (const stream of Object.values(catalog.streams || {})) {
  for (const books of Object.values(stream.grades || {})) {
    for (const book of books || []) {
      if (book.code) bookCodes.add(String(book.code));
    }
  }
}

if (bookCodes.size !== 104) {
  failures.push({
    reason: "official catalog and course-code coverage differ",
    catalogCodes: bookCodes.size,
    courseCodes: codes.length,
  });
}

// The grade selector must mark only the supported shared-course variants as ready.
const gradesHtml = fs.readFileSync(path.join(ROOT, "learning-platform", "grades", "index.html"), "utf8");
const readyMatch = gradesHtml.match(/const readyCourses=new Set\((\[[\s\S]*?\])\);/);
if (!readyMatch) {
  failures.push({ reason: "could not read the grade-page ready-course list" });
} else {
  const readyCourses = new Set(JSON.parse(readyMatch[1]));
  for (const key of ["10-media", "12-family-boys"]) {
    if (!readyCourses.has(key)) {
      failures.push({ reason: "supported shared course is incorrectly marked pending", key });
    }
  }
  if (readyCourses.has("12-family-girls")) {
    failures.push({ reason: "family-girls is marked ready without its own completed course content" });
  }
}

if (failures.length) {
  console.error(JSON.stringify({
    scriptCount: scriptSources.length,
    chapterTotal,
    tenPageTotal,
    failures,
  }, null, 2));
  process.exitCode = 1;
} else {
  console.log(JSON.stringify({
    result: "PASS",
    scriptCount: scriptSources.length,
    officialCourseCodes: codes.length,
    officialCatalogCodes: bookCodes.size,
    chapters: chapterTotal,
    tenPagePacks: tenPageTotal,
    missingTenPagePacks: 0,
    criticalCourses: Object.fromEntries(
      criticalCourses.map((code) => [
        code,
        {
          chapters: courses[code].chapters.length,
          packs: packs[code].length,
        },
      ])
    ),
  }, null, 2));
}