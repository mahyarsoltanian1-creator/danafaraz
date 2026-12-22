/* داناافراز | تصاویر مستند و دارای مجوز برای تاریخ و مدنیات هشتم */
(function () {
  const course = window.DanaFarazCourseContent && window.DanaFarazCourseContent["8-social"];
  if (!course || !Array.isArray(course.chapters)) {
    window.DanaFarazHumanitiesVisualStatus = { applied: false, reason: "course unavailable" };
    return;
  }
  const base = "../assets/images/lesson-library/middle-school/history-civics/";
  const by4 = "https://creativecommons.org/licenses/by/4.0/";
  const bySa4 = "https://creativecommons.org/licenses/by-sa/4.0/";
  const bySa3 = "https://creativecommons.org/licenses/by-sa/3.0/";
  const by2 = "https://creativecommons.org/licenses/by/2.0/";
  const cc0 = "https://creativecommons.org/publicdomain/zero/1.0/";
  const pd = "https://creativecommons.org/publicdomain/mark/1.0/";
  const img = (file, alt, caption, credit, license, licenseUrl, source, afterParagraph, sourceTitle) => ({
    src: base + file, alt, caption, credit, license, licenseUrl, source, afterParagraph,
    ...(sourceTitle ? { sourceTitle } : {})
  });

  const routing = [
    {
      index: 0,
      sections: [
        [
          img("civics-cooperation-community-cleanup.webp",
            "گروهی از داوطلبان در حال پاک‌سازی و سامان‌دهی یک فضای عمومی در محله",
            "نمونه‌ای از مشارکت داوطلبانه در یک کار عمومی؛ پیش از اجرا باید هدف، اجازهٔ لازم، تقسیم مسئولیت و برنامهٔ نگهداری مشخص باشد.",
            "Esthee2010", "CC BY-SA 4.0", bySa4,
            "https://commons.wikimedia.org/wiki/File:Cleanup_exercise_in_Ghana_4.jpg", 2,
            "Cleanup exercise in Ghana 4")
        ],
        []
      ]
    },
    {
      index: 1,
      sections: [
        [
          img("civics-iran-parliament-exterior.webp",
            "نمای بیرونی ساختمان مجلس شورای اسلامی ایران",
            "ساختمان مجلس شورای اسلامی؛ تصویری برای پیوند بحث قانون‌گذاری با یک نهاد رسمی. عکس، نقش حقوقی مجلس را به‌تنهایی توضیح نمی‌دهد و باید همراه متن قانون و ساختار رسمی خوانده شود.",
            "Mahdifa33", "CC BY-SA 4.0", bySa4,
            "https://commons.wikimedia.org/wiki/File:National_Consultative_Majlis.JPG", 1,
            "National Consultative Majlis")
        ],
        []
      ]
    },
    {
      index: 2,
      sections: [
        [],
        [
          img("civics-tehran-courthouse.webp",
            "ساختمان دادگستری در تهران",
            "ساختمان دادگستری تهران؛ نمونه‌ای از فضای نهادی مرتبط با رسیدگی قضایی. وظایف دقیق هر مرجع را باید از قانون و صلاحیت قانونی آن شناخت.",
            "Photo: مانفی", "CC BY-SA 3.0", bySa3,
            "https://commons.wikimedia.org/wiki/File:Tehran_Courthouse.JPG", 1,
            "Tehran Courthouse"),
          img("civics-supreme-court-building.webp",
            "نمای بیرونی ساختمان دیوان عالی کشور در ایران",
            "ساختمان دیوان عالی کشور؛ برای شناخت یک نهاد قضایی. تصویر معماری، جایگزین مطالعهٔ وظایف و حدود صلاحیت قانونی این نهاد نیست.",
            "Orijentolog", "CC BY-SA 3.0", bySa3,
            "https://commons.wikimedia.org/wiki/File:Supreme_Court_of_Iran_Building.JPG", 3,
            "Supreme Court of Iran Building")
        ]
      ]
    },
    {
      index: 3,
      sections: [
        [
          img("media-historical-printing-press.webp",
            "طرح تاریخی یک دستگاه چاپ دستی با حروف‌چینی و صفحهٔ چاپ",
            "طرح یک دستگاه چاپ در سال ۱۸۱۹؛ نمونه‌ای از فناوری تکثیر متن. این تصویر یک نمونهٔ تاریخی است و ادعای نخستین دستگاه چاپ جهان را نشان نمی‌دهد.",
            "John Farey", "Public Domain / Public Domain Mark", pd,
            "https://commons.wikimedia.org/wiki/File:Printing_press.jpg", 2,
            "Printing press (engraving, 1819)"),
          img("media-telegraph-device.webp",
            "دستگاه تلگراف تاریخی در یک مجموعهٔ آموزشی و موزه‌ای",
            "دستگاه تلگراف؛ پیام در این فناوری با کد و از راه شبکهٔ فنی منتقل می‌شد. نمونهٔ تصویر برای آشنایی با ابزار تاریخی ارتباط دوربرد است.",
            "FSRMWiki", "CC BY-SA 4.0", bySa4,
            "https://commons.wikimedia.org/wiki/File:Telegraph_at_FSRM.jpg", 4,
            "Telegraph at FSRM")
        ],
        [
          img("media-radio-studio.webp",
            "فضای یک استودیوی رادیویی و تجهیزات تولید برنامه",
            "استودیوی رادیو؛ تولید محتوای رسانه‌ای به گوینده، نویسنده، گروه فنی و برنامه‌ریزی نیاز دارد.",
            "Limsj", "CC BY-SA 4.0", bySa4,
            "https://commons.wikimedia.org/wiki/File:Radio_Studio.jpg", 1,
            "Radio Studio")
        ]
      ]
    },
    {
      index: 4,
      sections: [
        [
          img("early-islam-arabia-map-570.webp",
            "نقشهٔ بازسازی‌شدهٔ عربستان در حدود سال ۵۷۰ میلادی و سرزمین‌های پیرامون",
            "بازسازی تقریبی جغرافیای عربستان در حدود ۵۷۰ میلادی. نقشه برای شناخت کلی موقعیت مکه و نواحی پیرامون است؛ خود منبع احتمال خطا را یادآوری می‌کند و نباید مرزها را قطعی دانست.",
            "VenDei", "CC0 1.0", cc0,
            "https://commons.wikimedia.org/wiki/File:Map_of_600CE_Arabia.png", 0,
            "Map of 600CE Arabia"),
          img("early-islam-hira-cave.webp",
            "دهانهٔ غار حرا در کوه نور در نزدیکی مکه",
            "غار حرا در کوه نور؛ تصویر برای شناخت مکان جغرافیاییِ مرتبط با آغاز دعوت در سنت اسلامی است و هیچ بازنمایی از شخصیت مقدس ارائه نمی‌کند.",
            "saudipics", "CC BY-SA 4.0", bySa4,
            "https://commons.wikimedia.org/wiki/File:Hira_Cave.jpg", 3,
            "Hira Cave")
        ],
        [
          img("karbala-imam-husayn-shrine.webp",
            "نمای معماری حرم امام حسین در کربلا، عراق",
            "نمایی از بنای حرم در کربلا؛ تصویری برای شناخت مکان و میراث معماری و زیارتی. این تصویر بازنمایی شخصیت‌های مقدس نیست.",
            "Toushiro", "Public Domain — released by author", pd,
            "https://commons.wikimedia.org/wiki/File:ImamHusaynMosqueKarbalaIraq.jpg", 2,
            "ImamHusaynMosqueKarbalaIraq")
        ]
      ]
    },
    {
      index: 5,
      sections: [
        [
          img("iran-sasanian-empire-map.webp",
            "نقشهٔ بیشترین گسترهٔ شاهنشاهی ساسانی در دورهٔ تاریخی آن",
            "نقشهٔ بیشترین گسترهٔ شاهنشاهی ساسانی؛ این نقشه قلمرو در اوج قدرت را نشان می‌دهد، نه مرزهای ثابت همهٔ سال‌های حکومت.",
            "Ali Zifan", "CC BY-SA 4.0", bySa4,
            "https://commons.wikimedia.org/wiki/File:Sasanian_Empire_(greatest_extent).svg", 2,
            "Sasanian Empire (greatest extent)")
        ],
        [
          img("iran-isfahan-jameh-mosque.webp",
            "نمایی از مسجد جامع اصفهان با گنبد و تزئینات آجری و کاشی‌کاری",
            "مسجد جامع اصفهان بنایی چنددوره‌ای است؛ ساختار چهارایوانی و بخش‌هایی از گنبدها به دورهٔ سلجوقی مربوط‌اند، اما همهٔ تزئینات قابل مشاهده متعلق به همان دوره نیستند.",
            "seier+seier+seier", "CC BY 2.0", by2,
            "https://commons.wikimedia.org/wiki/File:Jameh_mosque_Isfahan.jpg", 2,
            "Jameh mosque Isfahan")
        ]
      ]
    },
    {
      index: 6,
      sections: [
        [
          img("medieval-ghaznavid-empire-map.webp",
            "نقشهٔ قلمرو غزنویان در یک بازهٔ تاریخی",
            "نقشهٔ قلمرو غزنویان؛ منبع نقشه از پژوهش تاریخی استفاده کرده است. محدوده‌ها در طول حکومت تغییر می‌کردند و باید عنوان و سال نقشه را در تفسیر در نظر گرفت.",
            "Arab League; Rcsprinter123", "CC BY 4.0", by4,
            "https://commons.wikimedia.org/wiki/File:Ghaznavid_Empire_(map).jpg", 0,
            "Ghaznavid Empire (map)"),
          img("medieval-seljuk-empire-map.webp",
            "نقشهٔ قلمرو سلجوقیان در حدود سال ۱۰۹۲ میلادی",
            "نقشهٔ سلجوقیان در حدود ۱۰۹۲ میلادی؛ این نقشه یک مقطع زمانی را نشان می‌دهد و نباید به کل دورهٔ سلجوقی تعمیم داده شود.",
            "Ktrinko", "CC BY-SA 4.0", bySa4,
            "https://commons.wikimedia.org/wiki/File:Map_of_the_Seljuk_Empire_(1092).png", 2,
            "Map of the Seljuk Empire (1092)"),
          img("medieval-khwarazmian-empire-map.webp",
            "نقشهٔ قلمرو خوارزمشاهیان در دورهٔ گسترش قدرت",
            "نقشهٔ قلمرو خوارزمشاهیان؛ بازسازی تاریخی برای شناخت موقعیت و گسترهٔ حکومت. مرزهای تقریبی‌اند و در طول زمان تغییر کرده‌اند.",
            "Ktrinko", "CC BY-SA 4.0", bySa4,
            "https://commons.wikimedia.org/wiki/File:Map_of_the_Khwarazmian_Empire.png", 4,
            "Map of the Khwarazmian Empire")
        ],
        [
          img("iran-isfahan-jameh-mosque.webp",
            "مسجد جامع اصفهان؛ نمونه‌ای از معماری و آجرکاری در چند دورهٔ تاریخی",
            "مسجد جامع اصفهان از بناهای چنددوره‌ای ایران است. بخش‌هایی از ساختار آن به دورهٔ سلجوقی مربوط می‌شود؛ برای تاریخ‌گذاری هر بخش باید به پژوهش تخصصی معماری مراجعه کرد.",
            "seier+seier+seier", "CC BY 2.0", by2,
            "https://commons.wikimedia.org/wiki/File:Jameh_mosque_Isfahan.jpg", 2,
            "Jameh mosque Isfahan")
        ]
      ]
    },
    {
      index: 7,
      sections: [
        [
          img("medieval-khwarazmian-mongol-map-1200.webp",
            "نقشهٔ بازسازی‌شدهٔ قلمرو خوارزمشاهیان و حوزهٔ قدرت مغولان در حدود سال ۱۲۰۰ میلادی",
            "نقشهٔ تقریبی خوارزمشاهیان و مغولان در حدود ۱۲۰۰ میلادی؛ برای شناخت همسایگی و زمینهٔ جغرافیایی استفاده می‌شود، نه تعیین مرزهای قطعی و بی‌اختلاف.",
            "Ktrinko", "CC BY-SA 4.0", bySa4,
            "https://commons.wikimedia.org/wiki/File:Map_of_the_Khwarazmian_Empire_and_the_Mongol_Federation_circa_1200_CE.png", 1,
            "Map of the Khwarazmian Empire and the Mongol Federation circa 1200 CE"),
          img("medieval-timurid-empire-map.webp",
            "نقشهٔ قلمرو تیموریان در دورهٔ گسترش حکومت",
            "نقشهٔ قلمرو تیموریان؛ نقشه یک بازسازی تاریخی از گسترهٔ حکومت در یک دوره است و مرزهای اداری در طول زمان تغییر می‌کردند.",
            "Gabriel Ziegler", "CC BY-SA 4.0", bySa4,
            "https://commons.wikimedia.org/wiki/File:TimuridEmpire.jpg", 4,
            "TimuridEmpire")
        ],
        [
          img("medieval-gur-emir-mausoleum.webp",
            "آرامگاه گور امیر در سمرقند با گنبد و تزئینات معماری",
            "آرامگاه گور امیر در سمرقند؛ نمونه‌ای شاخص از معماری دورهٔ تیموری و میراث شهری آسیای مرکزی.",
            "Ziegler175", "CC BY-SA 3.0", bySa3,
            "https://commons.wikimedia.org/wiki/File:GurEmirMausoleum.jpg", 1,
            "GurEmirMausoleum"),
          img("medieval-gur-emir-samarqand.webp",
            "نمای دیگری از مجموعهٔ گور امیر در سمرقند",
            "نمای معماری گور امیر؛ برای بررسی تناسب گنبد، کاشی‌کاری و نقش بنا در فضای شهری سمرقند.",
            "LBM1948", "CC BY-SA 4.0", bySa4,
            "https://commons.wikimedia.org/wiki/File:Samarcanda,_Gur-e_Amir_25.jpg", 3,
            "Samarcanda, Gur-e Amir 25")
        ]
      ]
    }
  ];

  let count = 0;
  let chapterCount = 0;
  routing.forEach(chapter => {
    const target = course.chapters[chapter.index];
    if (!target || !Array.isArray(target.sections)) return;
    chapter.sections.forEach((visuals, sectionIndex) => {
      if (!target.sections[sectionIndex]) return;
      target.sections[sectionIndex].visuals = visuals;
      count += visuals.length;
    });
    chapterCount++;
  });
  window.DanaFarazHumanitiesVisualStatus = {
    applied: chapterCount === 8 && count === 20,
    imagePlacements: count,
    uniqueAssets: 19,
    chapters: chapterCount
  };
})();