/* تکمیل خودکار بسته‌های تکمیلی فصل برای کدهای رسمی؛ فقط بر پایهٔ درسنامه‌های موجود */
(function(){
 const catalog=window.DanaFarazOfficialCatalog;
 const courses=window.DanaFarazOfficialCodeCourses||(window.DanaFarazOfficialCodeCourses={});
 const packs=window.DanaFarazOfficialCodeEnhancements||(window.DanaFarazOfficialCodeEnhancements={});
 const shared=window.DanaFarazCourseContent||{};
 const sharedExtra=window.DanaFarazEnhancements||{};
 const sourceUrl="https://chap.sch.ir/motevasete-list";
 const txt=x=>typeof x==="string"?x.trim():"";
 const question=(s,level)=>txt(s&&s.question)?{
   level:level||"خودآزمایی",prompt:txt(s.question),answer:txt(s.answer)||"پاسخ باید با تعریف و شواهد فصل سازگار باشد.",
   solution:txt(s.answer)||"ابتدا مفهوم را تعریف کن، سپس رابطهٔ آن را با داده‌های سؤال توضیح بده."
 }:null;
 function page(title,paragraphs,extra){return {title,paragraphs:paragraphs.map(txt).filter(Boolean),...extra};}
 function build(ch,index){
  const sections=(ch.sections||[]).filter(s=>txt(s.body)||txt(s.explanation)||txt(s.example));
  const names=sections.map(s=>txt(s.title)).filter(Boolean);
  const qs=sections.map((s,i)=>question(s,["مفهومی","کاربردی","تحلیلی"][i]||"تحلیلی")).filter(Boolean);
  const main=txt(ch.explanation)||txt(ch.description)||"این فصل را با توجه به عنوان، زیرموضوع‌ها و متن کتاب مطالعه کن.";
  const advanced=txt(ch.advanced)||"در تحلیل این فصل، تعریف‌ها، شواهد و رابطهٔ میان مفهوم‌ها را مشخص کن و شرایط کاربرد هر نتیجه را بررسی کن.";
  const review=txt(ch.review)||"در پایان، مفهوم‌های اصلی را با زبان خودت توضیح بده و برای هرکدام نمونه‌ای تازه طراحی کن.";
  const d=ch.diagram||{type:"custom-flow",title:"نقشهٔ فصل",steps:names.slice(0,5)};
  const first=sections[0]||{};
  const pages=[
   page("۱. تصویر کلی فصل: "+txt(ch.title),[main,advanced],{bullets:names,diagram:d,note:"ابتدا موضوع اصلی را بخوان و سپس رابطهٔ زیرموضوع‌ها را پیدا کن."}),
   page("۲. آموزش مفهومی: "+(names[0]||"مفهوم نخست"),[txt(first.body)||txt(first.explanation),txt(first.example)],{
    bullets:["تعریف و مفهوم اصلی","رابطه با موضوع‌های دیگر","کاربرد در تحلیل"],
    ...(question(first,"خودآزمایی")?{questions:[question(first,"خودآزمایی")]}:{}),
    example:{title:"نمونهٔ آموزشی",prompt:txt(first.example)||"برای این مفهوم نمونه‌ای مستقل طراحی کن.",
      steps:["داده‌ها و واژه‌های کلیدی را مشخص کن.","مفهوم مرتبط را انتخاب کن.","رابطه و نتیجه را توضیح بده."],result:txt(first.answer)||"نتیجه باید با تعریف فصل سازگار باشد."}}),
   page("۳. گسترش و مقایسهٔ مفهوم‌ها",sections.slice(1).map(s=>txt(s.title)+" — "+txt(s.body)).concat([advanced]),{
    bullets:names,questions:qs.slice(0,2),note:"برای هر مفهوم، یک ویژگی و یک نمونهٔ مستقل ثبت کن."}),
   page("۴. مثال و تمرین هدایت‌شده",[
    txt(first.example)||"یک موقعیت تازه بر اساس موضوع این فصل طراحی کن.",
    "مسئله را به داده، مفهوم، ارتباط و نتیجه تقسیم کن و پاسخ را مرحله‌به‌مرحله بنویس."
   ],{example:{title:"روش تحلیل مرحله‌ای",prompt:txt(first.question)||("یک پرسش دربارهٔ "+txt(ch.title)+" طراحی کن."),
     steps:["موضوع و داده‌های مهم را مشخص کن.","تعریف یا قاعدهٔ مناسب را انتخاب کن.","رابطهٔ میان داده‌ها و مفهوم را توضیح بده.","پاسخ را با شرایط مسئله بسنج."],
     result:txt(first.answer)||"پاسخ باید با شواهد فصل سازگار باشد."}}),
   page("۵. پیوند موضوع‌های فصل",[main,sections.map(s=>txt(s.title)+"؛ "+txt(s.body)).join(" "),advanced],{
    bullets:names,diagram:d,questions:qs.slice(0,2),note:"در پاسخ تحلیلی، دلیل و محدودیت نتیجه را هم بیان کن."}),
   page("۶. کاربرد در موقعیت تازه",[txt(first.body),txt(first.example),
    "یک مسئلهٔ جدید بساز و ببین آیا قاعدهٔ فصل در آن نیز کاربرد دارد یا شرط متفاوتی لازم است."],{
    example:{title:"انتقال یادگیری",prompt:txt(first.example)||"یک نمونه از محیط پیرامون انتخاب کن.",
      steps:["موقعیت تازه را توصیف کن.","مفهوم فصل را به آن پیوند بده.","شباهت و تفاوت را مشخص کن.","نتیجه و محدودیت آن را بنویس."],
      result:txt(first.answer)||"پاسخ را با تعریف و شرایط فصل تطبیق بده."}}),
   page("۷. خطاهای رایج و اصلاح آن‌ها",[
    "خطا: حفظ تعریف بدون فهم کاربرد. راه اصلاح: تعریف را با نمونه و مورد نقض مقایسه کن.",
    "خطا: تعمیم بدون بررسی شرایط. راه اصلاح: دامنه و فرض‌های نتیجه را مشخص کن.",
    "خطا: نوشتن نتیجه بدون دلیل. راه اصلاح: شواهد و گام‌های استدلال را جداگانه بیاور."
   ],{bullets:["تعریف را از مثال جدا کن.","شرایط و استثناها را بررسی کن.","برای ادعا دلیل بیاور."],questions:qs.slice(1,3)}),
   page("۸. سازمان‌دهی و مرور",[
    "در فصل «"+txt(ch.title)+"»، معیار مقایسه را از ماهیت موضوع پیدا کن. برای مفهوم‌های نظری، تعریف و دلیل؛ برای رویدادها، زمینه و پیامد؛ و برای متن‌ها، واژه، ساختار، قرینه و پیام را بررسی کن.",
    "برای هر زیرموضوع از همین فصل یک تعریف یا گزاره، یک شاهد یا مثال مشخص و یک پرسش تحلیلی ثبت کن. سپس رابطهٔ میان مفهوم‌ها را با فعل دقیق توضیح بده و محدودهٔ اعتبار نتیجه را بنویس.",
    "در پایان، پاسخ‌ها را بدون نگاه به متن بازیابی کن و هرجا نتوانستی دلیل یا شاهد بیاوری، همان بخش را برای مرور دوباره علامت بزن."
   ],{bullets:names,diagram:d,note:"نقشهٔ مفهومی باید نوع رابطه را نشان دهد، نه اینکه فقط عنوان‌ها را کنار هم قرار دهد."}),
   page("۹. پرسش‌های تحلیلی و پاسخ",[
    advanced,"پیش از دیدن پاسخ، برداشت خود را بنویس و شاهد مرتبط را مشخص کن.",
    "در پایان توضیح بده چرا پاسخ‌های دیگر با تعریف یا شرایط مسئله سازگار نیستند."
   ],{questions:qs,bullets:["دقت در تعریف","استدلال مرحله‌به‌مرحله","توجه به شرایط"]}),
   page("۱۰. آزمون جمع‌بندی و تثبیت",[review,
    "مرور فاصله‌دار و بازیابی بدون نگاه به متن، یادگیری را پایدارتر می‌کند.",
    "نکته‌هایی را که دشوار بوده‌اند در دفتر مرور ثبت کن و در نوبت بعد دوباره پاسخ بده."
   ],{questions:qs.slice().reverse(),bullets:["تعریف مفاهیم","تحلیل کاربردی","مقایسه و نتیجه‌گیری"],
     note:"این بستهٔ تألیفی مکمل درسنامهٔ موجود است؛ متن و شکل‌های کتاب رسمی را نیز مطالعه کن."})
  ];
  return {documentTitle:"درس‌نامهٔ تکمیلی ۱۰ صفحه‌ای · "+txt(ch.title),documentLabel:"داناافراز · محتوای تألیفی",sourceUrl,pages,
   objectives:["مفهوم‌های اصلی فصل را تعریف کنی.","ارتباط زیرموضوع‌ها را توضیح بدهی.","یک موقعیت تازه را تحلیل کنی.","به پرسش‌ها با دلیل پاسخ بدهی."],
   prerequisites:["آشنایی با واژه‌های کلیدی درس","توانایی استخراج نکته از متن"],
   keyPoints:names,deepDive:[advanced,"برای انتقال یادگیری، مفهوم را در موقعیتی تازه به کار ببر و محدودیت نتیجه را مشخص کن."],
   sections:sections.map(s=>({deepNotes:[txt(s.body), "برای تثبیت، یک نمونهٔ تازه و یک مورد نقض احتمالی را بررسی کن."],
     keyTakeaway:txt(s.answer),transferPrompt:txt(s.example)})),
   secondaryPoints:["میان اصطلاح‌های نزدیک تمایز بگذار.","هر برداشت را با شاهد پشتیبانی کن."],
   studyPath:["خواندن نگاه کلی","مطالعهٔ زیرموضوع‌ها","حل مثال","بازیابی فعال","مرور فاصله‌دار"],
   commonErrors:["تعمیم بدون بررسی شرایط","حفظ اصطلاح بدون فهم کاربرد","پاسخ بدون استدلال"],chapterReview:review};
 }
 if(catalog&&catalog.streams){
  Object.entries(catalog.streams).forEach(([branch,stream])=>{
   Object.entries(stream.grades||{}).forEach(([grade,books])=>{
    books.forEach(book=>{
     const code=String(book.code),key=String(grade)+"-"+book.slug;
     let course=courses[code]||shared[key];
     if(!course||course.outlineOnly||!Array.isArray(course.chapters))return;
     if(!courses[code])courses[code]={...course,officialCode:code,officialTitle:book.title};
     const old=packs[code]||[];
     const legacy=sharedExtra[key]||[];
     packs[code]=course.chapters.map((chapter,index)=>{
      const existing=old[index]||legacy[index]||{};
      return Array.isArray(existing.pages)&&existing.pages.length===10?existing:build(chapter,index);
     });
    });
   });
  });
 }
 window.DanaFarazOfficialCodeCourses=courses;
 window.DanaFarazOfficialCodeEnhancements=packs;
})();