/* تکمیل تصویرهای موضوعی کتاب‌های قرآن متوسطهٔ اول */
(function () {
  const enhancements = window.DanaFarazEnhancements || {};
  const atlas = "../assets/images/secondary-islamic-culture-atlas.svg";
  const credit = "تصویرسازی آموزشی اختصاصی مسیر دانش";
  const license = "تصویرسازی آموزشی اختصاصی مسیر دانش";

  const chapters = [
    {
      sectionTitle: "دقت در حروف و حرکت‌ها",
      sectionIndex: 0,
      panel: 0,
      alt: "نسخهٔ خطی و صفحه‌آرایی متون عربی",
      caption: "آداب خواندن؛ توجه به حروف، حرکت‌ها و نشانه‌های نوشتاری."
    },
    {
      sectionTitle: "تمرین پیوسته و خوداصلاحی",
      sectionIndex: 1,
      panel: 2,
      alt: "کتابخانه و فضای مطالعهٔ آموزشی",
      caption: "تمرین خواندن، مرور متن و اصلاح تدریجی قرائت."
    },
    {
      sectionTitle: "یافتن معنی از بافت",
      sectionIndex: 0,
      panel: 0,
      alt: "نسخهٔ خطی برای بررسی واژگان و معنا",
      caption: "معنی واژه را با توجه به جمله و بافت متن پیدا می‌کنیم."
    },
    {
      sectionTitle: "ساخت ترجمهٔ روان",
      sectionIndex: 1,
      panel: 2,
      alt: "کتابخانه و مطالعهٔ متن",
      caption: "ترجمهٔ روان با فهم جمله و ارتباط واژه‌ها ساخته می‌شود."
    },
    {
      sectionTitle: "تشخیص پیام اصلی",
      sectionIndex: 0,
      panel: 0,
      alt: "متن مکتوب و مطالعهٔ دقیق",
      caption: "برای شناخت پیام، متن را دقیق می‌خوانیم و شواهد آن را می‌یابیم."
    },
    {
      sectionTitle: "تبدیل پیام به رفتار",
      sectionIndex: 1,
      panel: 4,
      alt: "همیاری و رفتار مسئولانه در جامعه",
      caption: "پیام اخلاقی زمانی معنادار می‌شود که در رفتار روزمره دیده شود."
    },
    {
      sectionTitle: "برنامهٔ مرور",
      sectionIndex: 0,
      panel: 2,
      alt: "کتابخانه و فضای مطالعه",
      caption: "مرور منظم به تثبیت یادگیری و یادآوری آموخته‌ها کمک می‌کند."
    },
    {
      sectionTitle: "بازگویی پیام با زبان خود",
      sectionIndex: 1,
      panel: 4,
      alt: "گفت‌وگو و همیاری اجتماعی",
      caption: "بازگویی پیام با زبان خود، فهم و کاربرد آن را روشن می‌کند."
    }
  ];

  for (const courseId of ["7-quran", "8-quran", "9-quran"]) {
    const packs = enhancements[courseId];
    if (!Array.isArray(packs)) continue;

    const chapterTopics = [
      chapters.slice(0, 2),
      chapters.slice(2, 4),
      chapters.slice(4, 6),
      chapters.slice(6, 8)
    ];

    packs.forEach((pack, chapterIndex) => {
      if (!pack || pack.image || (Array.isArray(pack.images) && pack.images.length)) return;
      const topicImages = chapterTopics[chapterIndex] || [];
      pack.images = topicImages.map(entry => ({
        src: atlas,
        panel: entry.panel,
        columns: 3,
        rows: 2,
        sectionIndex: entry.sectionIndex,
        sectionTitle: entry.sectionTitle,
        alt: entry.alt,
        caption: entry.caption,
        credit,
        license
      }));
    });
  }
})();
