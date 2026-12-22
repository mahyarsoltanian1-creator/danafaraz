/* داناافراز | تصاویر مستند و دارای مجوز برای جغرافیای هشتم */
(function () {
  const course = window.DanaFarazCourseContent && window.DanaFarazCourseContent["8-social"];
  if (!course || !Array.isArray(course.chapters)) {
    window.DanaFarazGeographyVisualStatus = { applied: false, reason: "8-social course unavailable" };
    return;
  }
  const base = "../assets/images/lesson-library/middle-school/geography/";
  const cc0 = "https://creativecommons.org/publicdomain/zero/1.0/";
  const by4 = "https://creativecommons.org/licenses/by/4.0/";
  const bySa4 = "https://creativecommons.org/licenses/by-sa/4.0/";
  const bySa3 = "https://creativecommons.org/licenses/by-sa/3.0/";
  const by2 = "https://creativecommons.org/licenses/by/2.0/";
  const pd = "https://creativecommons.org/publicdomain/mark/1.0/";
  const img = (file, alt, caption, credit, license, licenseUrl, source, afterParagraph, labelsFa) => ({
    src: base + file, alt, caption, credit, license, licenseUrl, source, afterParagraph,
    ...(labelsFa ? { labelsFa } : {})
  });
  const chapters = [
    {
      index: 8,
      sections: [
        [
          img("asia-relief-map.webp", "نقشهٔ ناهمواری‌های آسیا با رنگ‌بندی ارتفاع، فلات‌ها، رشته‌کوه‌ها و پهنه‌های آبی", "نقشهٔ طبیعی آسیا؛ برای پیدا کردن رشته‌کوه هیمالیا، فلات تبت، جلگه‌ها و اقیانوس‌های پیرامون قاره.", "Atlas Abierto", "CC BY 4.0", by4, "https://commons.wikimedia.org/wiki/File:Asia_-_mapa_f%C3%ADsico_con_relieve_(Atlas_Abierto).png", 0, [
            { en: "Cordillera del Himalaya", fa: "رشته‌کوه هیمالیا" },
            { en: "Meseta del Tíbet", fa: "فلات تبت" },
            { en: "Océano Índico", fa: "اقیانوس هند" },
            { en: "Océano Pacífico", fa: "اقیانوس آرام" }
          ]),
          img("asia-himalaya.webp", "چشم‌انداز رشته‌کوه هیمالیا با قله‌های بلند و برف‌پوش", "رشته‌کوه هیمالیا؛ ارتفاع زیاد بر دما، سرچشمهٔ رودها و مسیر حرکت توده‌های هوا اثر می‌گذارد.", "lensnmatter", "CC0 1.0", cc0, "https://commons.wikimedia.org/wiki/File:The_Himalayas_(46407126511).jpg", 2)
        ],
        [
          img("asia-population-density.webp", "نقشهٔ تراکم جمعیت آسیا بر پایهٔ داده‌های سال ۲۰۲۳", "تراکم جمعیت آسیا (دادهٔ ۲۰۲۳)؛ این نقشه برای مقایسهٔ الگوهای مکانی است و آمار روزآمد جمعیت محسوب نمی‌شود.", "Our World in Data", "CC BY 4.0", by4, "https://commons.wikimedia.org/wiki/File:Population_density,_Asia,_2023.svg", 0, [
            { en: "Population density", fa: "تراکم جمعیت" },
            { en: "2023 data", fa: "داده‌های سال ۲۰۲۳" }
          ]),
          img("asia-rice-terraces.webp", "شالیزارهای پلکانی در دامنه‌های سبز ساپا در ویتنام", "شالیزارهای پلکانی ساپا در ویتنام؛ نمونه‌ای از سازگاری کشاورزی با شیب زمین و مدیریت آب.", "Eerin25", "CC0 1.0", cc0, "https://commons.wikimedia.org/wiki/File:Rice_terraces_in_Vietnam.jpg", 2)
        ]
      ]
    },
    {
      index: 9,
      sections: [
        [
          img("southwest-asia-physical.webp", "نقشهٔ طبیعی خاورمیانه شامل رشته‌کوه‌ها، بیابان‌ها، رودها و دریاهای پیرامون", "نقشهٔ طبیعی جنوب غربی آسیا؛ نسخهٔ CIA World Factbook (تا سال ۲۰۱۷). برای شناخت عوارض طبیعی و موقعیت منطقه استفاده شود، نه برای بررسی مرزهای سیاسی امروز.", "Central Intelligence Agency (CIA)", "Public Domain — U.S. Government work", pd, "https://commons.wikimedia.org/wiki/File:%22Physical_Middle_East%22_CIA_World_Factbook.png", 0, [
            { en: "Tigris", fa: "رود دجله" },
            { en: "Euphrates", fa: "رود فرات" },
            { en: "Persian Gulf", fa: "خلیج فارس" },
            { en: "Arabian Peninsula", fa: "شبه‌جزیرهٔ عربستان" }
          ]),
          img("iran-zagros-mountains.webp", "نمای هوایی رشته‌کوه زاگرس در ایران با چین‌خوردگی‌های موازی و دره‌ها", "رشته‌کوه زاگرس از بالا؛ چین‌خوردگی‌ها و ناهمواری‌های زاگرس بر مسیر رودها و شکل سکونت‌گاه‌ها اثر دارند.", "Chrisrabinson", "CC BY-SA 4.0", bySa4, "https://commons.wikimedia.org/wiki/File:Zagros_Mountains_from_above.jpg", 2)
        ],
        [
          img("strait-of-hormuz-map.webp", "نقشهٔ موقعیت تنگهٔ هرمز میان خلیج فارس و دریای عمان", "نقشهٔ تنگهٔ هرمز؛ برگرفته از نقشهٔ پروفایل ایران در سال ۲۰۰۴ و مناسب برای شناخت جایگاه جغرافیایی گذرگاه.", "Central Intelligence Agency (CIA)", "Public Domain — U.S. Government work", pd, "https://commons.wikimedia.org/wiki/File:Strait_of_Hormuz_2004.png", 1, [
            { en: "Strait of Hormuz", fa: "تنگهٔ هرمز" },
            { en: "Persian Gulf", fa: "خلیج فارس" },
            { en: "Gulf of Oman", fa: "دریای عمان" }
          ]),
          img("strait-of-hormuz-satellite.webp", "تصویر ماهواره‌ای واقعی از تنگهٔ هرمز، سواحل ایران و شبه‌جزیرهٔ مسندم", "نمای ماهواره‌ای تنگهٔ هرمز؛ تصویر ماهوارهٔ Terra در ۲ دسامبر ۲۰۲۰. تفاوت آب‌های خلیج فارس و دریای عمان و شکل ساحل‌ها را مشاهده کن.", "MODIS Land Rapid Response Team, NASA GSFC", "Public Domain — NASA", pd, "https://commons.wikimedia.org/wiki/File:Strait_of_Hormuz_(MODIS_2020-12-04).jpg", 2)
        ]
      ]
    },
    {
      index: 10,
      sections: [
        [
          img("europe-topography.webp", "نقشهٔ توپوگرافی اروپا در سال ۲۰۲۴ با رنگ‌بندی ارتفاعات و عمق آب‌ها", "نقشهٔ توپوگرافی اروپا (۲۰۲۴)؛ برای تشخیص جلگه‌های شمال و مرکز و رشته‌کوه‌های جنوب قاره.", "Janwillemvanaalst", "CC BY-SA 4.0", bySa4, "https://commons.wikimedia.org/wiki/File:Europe_topographic_map_2024.jpg", 0, [
            { en: "Alps", fa: "رشته‌کوه آلپ" },
            { en: "Pyrenees", fa: "پیرنه" },
            { en: "Ural Mountains", fa: "کوه‌های اورال" },
            { en: "Mediterranean Sea", fa: "دریای مدیترانه" }
          ]),
          img("europe-alps.webp", "چشم‌انداز کوهستان آلپ با قله‌های برف‌پوش و درهٔ سرسبز", "رشته‌کوه آلپ در اروپا؛ نمونه‌ای از کوهستان‌های بلند و جوان‌تر در جنوب قاره.", "Aleš Krivec", "CC0 1.0", cc0, "https://commons.wikimedia.org/wiki/File:Early_evening_at_Alps.jpg", 2)
        ],
        [
          img("africa-physical-map.webp", "نقشهٔ طبیعی و سیاسی آفریقا با نمایش جمعیت و نواحی پرجمعیت بر پایهٔ داده‌های ۲۰۱۸", "نقشهٔ طبیعی آفریقا؛ لایه‌های طبیعی و جمعیتی آن مربوط به سال ۲۰۱۸ است و برای مشاهدهٔ الگوها به‌کار می‌رود، نه آمار فعلی.", "Janwillemvanaalst", "CC BY 4.0", by4, "https://commons.wikimedia.org/wiki/File:Map_of_Africa_(physical,_political,_population)_with_legend.jpg", 0, [
            { en: "Sahara", fa: "صحرای بزرگ آفریقا" },
            { en: "Nile", fa: "رود نیل" },
            { en: "Congo Basin", fa: "حوضهٔ کنگو" },
            { en: "Kalahari", fa: "بیابان کالاهاری" }
          ]),
          img("africa-sahara.webp", "تپه‌های ماسه‌ای صحرای بزرگ آفریقا در نزدیکی مرزوگا، مراکش", "چشم‌انداز صحرای بزرگ آفریقا در مراکش؛ نمونه‌ای از محیط بیابانی شمال قاره.", "Beatriz Posada Alonso", "CC BY-SA 3.0", bySa3, "https://commons.wikimedia.org/wiki/File:Sahara_Desert.jpg", 2)
        ]
      ]
    },
    {
      index: 11,
      sections: [
        [
          img("north-america-physical-map.webp", "نقشهٔ فیزیکی بدون برچسب آمریکای شمالی برای تمرین شناسایی ناهمواری‌ها", "نقشهٔ فیزیکی بی‌برچسب آمریکای شمالی؛ رشته‌کوه‌ها، جلگه‌ها و موقعیت دریاها را روی نقشه پیدا و نام‌گذاری کن.", "Mapswire", "CC BY 4.0", by4, "https://commons.wikimedia.org/wiki/File:North_America_physical_map_blank.jpg", 0),
          img("south-america-physical-map.webp", "نقشهٔ فیزیکی، سیاسی و جمعیتی آمریکای جنوبی بر پایهٔ داده‌های ۲۰۱۸", "نقشهٔ آمریکای جنوبی؛ موقعیت آند، حوضهٔ آمازون و نواحی پرجمعیت را با راهنمای نقشه مقایسه کن.", "Janwillemvanaalst", "CC BY 4.0", by4, "https://commons.wikimedia.org/wiki/File:Map_of_South_America_(physical,_political,_population)_with_legend.jpg", 1, [
            { en: "Andes", fa: "رشته‌کوه آند" },
            { en: "Amazon Basin", fa: "حوضهٔ آمازون" },
            { en: "Atacama Desert", fa: "بیابان آتاکاما" }
          ]),
          img("amazon-rainforest.webp", "چشم‌انداز جنگل بارانی آمازون در برزیل از نمایی گسترده", "جنگل بارانی آمازون در برزیل؛ پوشش گیاهی انبوه این ناحیه با بارش فراوان و شبکهٔ رودها ارتباط دارد.", "Antonio Campoy", "CC BY 2.0", by2, "https://commons.wikimedia.org/wiki/File:Amazon_Rainforest.jpg", 2)
        ],
        [
          img("oceania-satellite-map.webp", "نقشهٔ ماهواره‌ای اقیانوسیه و جزایر اقیانوس آرام با نمایش عوارض خشکی و بستر دریا", "نمای ماهواره‌ای اقیانوسیه؛ پراکندگی جزایر اقیانوس آرام و فاصلهٔ زیاد آن‌ها از یکدیگر را بررسی کن.", "Koyos", "Public Domain — released by author", pd, "https://commons.wikimedia.org/wiki/File:Oceania_satellite_map.jpg", 0),
          img("australia-relief-map.webp", "نقشهٔ ناهمواری استرالیا با نمایش ارتفاعات، فلات‌ها و محدودهٔ ایالت‌ها", "نقشهٔ برجستگی‌های استرالیا؛ نواحی مرتفع شرق و بخش‌های خشک داخلی را با هم مقایسه کن.", "Виктор В", "CC BY-SA 3.0", bySa3, "https://commons.wikimedia.org/wiki/File:Australia_relief_map.jpg", 1, [
            { en: "Great Dividing Range", fa: "رشته‌کوه بزرگ جداکننده" },
            { en: "Great Victoria Desert", fa: "بیابان بزرگ ویکتوریا" }
          ]),
          img("great-barrier-reef.webp", "تصویر واقعی از آب‌سنگ بزرگ مرجانی استرالیا در زیر آب", "آب‌سنگ بزرگ مرجانی استرالیا؛ نمونه‌ای از زیست‌بوم دریایی ارزشمند اقیانوسیه.", "Edibe Celik", "CC0 1.0", cc0, "https://commons.wikimedia.org/wiki/File:Great_Barrier_Reef_(GBR)_1.jpg", 2)
        ]
      ]
    }
  ];

  let count = 0;
  chapters.forEach(chapter => {
    const target = course.chapters[chapter.index];
    if (!target || !Array.isArray(target.sections)) return;
    chapter.sections.forEach((visuals, sectionIndex) => {
      if (!target.sections[sectionIndex]) return;
      target.sections[sectionIndex].visuals = visuals;
      count += visuals.length;
    });
  });
  window.DanaFarazGeographyVisualStatus = { applied: count === 18, imageCount: count, chapters: chapters.length };
})();