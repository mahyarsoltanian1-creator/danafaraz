/* سیاست نمایش کتاب‌ها: فقط درس‌هایی که فعلاً خارج از دامنهٔ پلتفرم هستند حذف می‌شوند.
   درس‌های عمومیِ مشترک مانند سواد رسانه‌ای و مدیریت خانواده باید در فهرست کامل کتاب‌ها باقی بمانند. */
(function(root){
  const excludedSlugs = new Set([
    "quran", "quranic-sciences", "art", "defense",
    "entrepreneurship", "technology", "work-technology", "work-and-technology",
    "thinking", "research", "lifestyle", "thinking-and-research",
    "thinking-lifestyle", "thinking-lifestyle-girls", "thinking-lifestyle-boys",
    "thinking-lifestyle-shared"
  ]);

  function normalize(value){
    return String(value || "")
      .normalize("NFKC")
      .replace(/[يى]/g, "ی")
      .replace(/ك/g, "ک")
      .replace(/\s+/g, " ")
      .trim();
  }

  function isExcludedCourse(value){
    const item = typeof value === "string" ? { title: value } : (value || {});
    const slug = normalize(item.slug || item.courseSlug || "").toLowerCase().replace(/_/g, "-");
    const title = normalize(item.title || item.name || item.label || item.courseName || "");

    // «عربی، زبان قرآن» یک درس مستقل است و حذف نمی‌شود.
    if (/^arabic(?:-|$)/i.test(slug) || (/عربی/.test(title) && /قرآن/.test(title))) return false;
    if (excludedSlugs.has(slug)) return true;

    return /قرآن|هنر|آمادگی\s*دفاعی|کار\s*و\s*فناوری|کارگاه\s*کارآفرینی(?:\s*و\s*تولید)?/.test(title);
  }

  root.RahDaneshCatalogPolicy = Object.freeze({ isExcludedCourse });
})(window);