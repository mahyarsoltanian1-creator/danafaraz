/* سیاست نمایش کتاب‌ها: مسیر فعلی سایت روی درس‌های اصلی و تخصصی متمرکز است.
   داده‌های درس‌های کنارگذاشته‌شده حفظ شده‌اند تا در توسعه‌های بعدی قابل بازگردانی باشند. */
(function(root){
  const excludedSlugs = new Set([
    "quran", "quranic-sciences", "art", "defense", "media",
    "entrepreneurship", "technology", "work-technology", "work-and-technology",
    "thinking", "research", "lifestyle", "thinking-and-research",
    "thinking-lifestyle", "thinking-lifestyle-girls", "thinking-lifestyle-boys",
    "thinking-lifestyle-shared", "family", "family-girls", "family-boys",
    "family-shared"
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

    return /قرآن|هنر|تفکر|آمادگی\s*دفاعی|کار\s*و\s*فناوری|کارگاه\s*کارآفرینی(?:\s*و\s*تولید)?|مدیریت\s*خانواده\s*و\s*سبک\s*زندگی/.test(title);
  }

  root.RahDaneshCatalogPolicy = Object.freeze({ isExcludedCourse });
})(window);
