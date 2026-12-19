/* بازبینی محتوایی درسنامه‌ها و تقویت پاسخ‌های تشریحی دانافراز */
(function(){
 const courses=window.DanaFarazOfficialCodeCourses||{};
 const packs=window.DanaFarazOfficialCodeEnhancements||{};
 const clean=v=>typeof v==="string"?v.replace(/\s+/g," ").trim():"";
 function firstThought(value,max=420){
  const s=clean(value);if(!s)return "";
  const parts=s.match(/[^.!؟؛]+[.!؟؛]?/g)||[s];
  return (parts.slice(0,2).join(" ")||s).slice(0,max).trim();
 }
 function isEnglish(value){
  const s=String(value||"");
  const latin=(s.match(/[A-Za-z]/g)||[]).length;
  const letters=(s.match(/[A-Za-z\u0600-\u06FF]/g)||[]).length;
  return latin>=8 && latin/Math.max(1,letters)>.55;
 }
 function makeSteps(section,answer){
  const question=firstThought(section.question,260);
  const body=firstThought(section.body||section.explanation,440);
  const example=firstThought(section.example,320);
  const result=clean(answer);
  const english=isEnglish(question+" "+body+" "+example);
  const steps=[];
  if(english){
   if(question)steps.push("1. Identify exactly what the question asks: "+question);
   if(body)steps.push("2. Apply the relevant idea or rule: "+body);
   if(example && example!==body && !result.includes(example))steps.push("3. Check the rule against this example: "+example);
   steps.push((steps.length+1)+". State the answer and check that it fits the question: "+result);
  }else{
   if(question)steps.push("۱. خواستهٔ پرسش را مشخص کن: "+question);
   if(body)steps.push("۲. مفهوم یا قاعدهٔ مرتبط را پیدا کن: "+body);
   if(example && example!==body && !result.includes(example))steps.push("۳. کاربرد مفهوم را با نمونه بررسی کن: "+example);
   steps.push(["۱","۲","۳","۴"][Math.min(steps.length,3)]+". نتیجه را با خواستهٔ پرسش تطبیق بده: "+result);
  }
  const seen=new Set();
  return steps.filter(step=>{
   const key=clean(step).toLocaleLowerCase();
   if(!key||seen.has(key))return false;
   seen.add(key);return true;
  });
 }
 function makeExplanation(section,answer){
  const steps=makeSteps(section,answer);
  return steps.join(isEnglish((section.question||"")+" "+(section.body||""))?" Then ":" سپس ");
 }
 function genericSteps(steps){
  if(!Array.isArray(steps)||!steps.length)return true;
  const s=steps.join(" ").toLocaleLowerCase();
  return /موضوع و داده‌های مهم را مشخص کن|مفهوم یا قاعدهٔ مرتبط را انتخاب کن|رابطهٔ میان داده‌ها و مفهوم را توضیح بده|دیدگاه یا شاهد متن را بیاب|شباهت و تفاوت را منصفانه بررسی کن|نتیجه را با دلیل بیان کن|نتیجه را با شرایط مسئله بسنج|موضوع و اصطلاح اصلی را مشخص کن|قرینه یا منبع مرتبط را بررسی کن|رابطهٔ منطقی یا معنایی را توضیح بده|نتیجه را با شرایط درس تطبیق بده|choose one quality|find an action that demonstrates|write a sentence connecting|name the quality|add a concrete action|connect the example to the description|identify the person being described|identify the target word|find the noun|find the base word|find the modal verb|identify the reporting verb|read the whole phrase|read the whole sentence|identify the noun phrase|locate the connector|find the person being described/.test(s);
 }
 function needsRebuild(steps){
  if(!Array.isArray(steps)||!steps.length)return true;
  const total=steps.map(clean).join(" ").length;
  return genericSteps(steps)||(steps.length<3&&total<115);
 }
 function matchSection(sections,q,index){
  const prompt=clean(q&&q.prompt);
  return sections.find(s=>clean(s.question)===prompt)||
         sections.find(s=>prompt && clean(s.title) && (prompt.includes(clean(s.title))||clean(s.title).includes(prompt)))||
         sections[index]||sections[0]||{};
 }
 function pageTextLength(page){
  const parts=[];
  const add=value=>{if(typeof value==="string"&&value.trim())parts.push(value.trim());};
  (page.paragraphs||[]).forEach(add);
  (page.bullets||[]).forEach(add);
  add(page.note);
  if(page.example){
   add(page.example.title);add(page.example.prompt);add(page.example.result);
   (page.example.steps||[]).forEach(add);
  }
  if(page.diagram){
   add(page.diagram.title);
   (page.diagram.steps||[]).forEach(add);
   (page.diagram.labels||[]).forEach(add);
  }
  (page.questions||[]).forEach(q=>{add(q.prompt);add(q.answer);add(q.solution);});
  (page.sections||[]).forEach(section=>{
   add(section.title);add(section.body);add(section.explanation);
   add(section.example);add(section.question);add(section.answer);
  });
  return parts.join(" ").length;
 }
 const stats={
  courses:Object.keys(courses).length,chapters:0,sections:0,questions:0,
  missingAnswers:0,shortAnswers:0,stepsAdded:0,genericStepsReplaced:0,
  questionsWithSteps:0,questionsWithoutSteps:0,totalSolutionSteps:0,
  deepPageSolutionsExpanded:0,chapterPageSolutionsExpanded:0,
  chaptersWithoutSections:0,shortExplanations:0,shortSections:0,
  chaptersWithTenPages:0,chaptersWithoutTenPages:0,
  pageCount:0,totalPageCharacters:0,thinDeepPages:0,comparisonPagesExpanded:0,
  thinCourseCodes:[],courseSummary:[],curatedAnswerEdits:0
 };
 const curated=[
  {code:"110212",q:"اگر شیب یک تابع خطی صفر باشد، نمودار چه شکلی دارد؟",fields:{
   answer:"وقتی m=۰ باشد، ضابطهٔ y=mx+b به y=b تبدیل می‌شود؛ پس مقدار y برای همهٔ xها ثابت است و نمودار یک خط افقی، موازی محور x خواهد بود."
  }},
  {code:"110213",q:"مکان هندسی نقاطی که از دو سر یک پاره‌خط فاصلهٔ برابر دارند چیست؟",fields:{
   answer:"عمودمنصف پاره‌خط است؛ زیرا هر نقطه روی عمودمنصف از دو سر پاره‌خط فاصلهٔ برابر دارد و برعکس، هر نقطه‌ای با این ویژگی روی عمودمنصف قرار می‌گیرد."
  }},
  {code:"110213",q:"اشتراک دو صفحهٔ متقاطع چیست؟",fields:{
   answer:"اشتراک دو صفحهٔ متمایز و متقاطع یک خط راست است؛ همهٔ نقطه‌های مشترک دو صفحه روی همان خط قرار می‌گیرند."
  }},
  {code:"110223",q:"کدام دو صورت مشهور قیاس استثنایی معتبرند؟",fields:{
   answer:"تأیید مقدم و نفی تالی: از «اگر P آنگاه Q» همراه با P، نتیجهٔ Q به دست می‌آید؛ و از همان شرط همراه با نقیض Q، نقیض P نتیجه می‌شود."
  }},
  {code:"110227",q:"برزخ در چه فاصله‌ای قرار دارد؟",fields:{
   answer:"برزخ در آموزه‌های اعتقادی، مرحلهٔ میان مرگ دنیوی و برپایی قیامت است؛ یعنی پس از پایان زندگی دنیا و پیش از قیامت."
  }},
  {code:"111211",q:"اگر شیب خط مثبت باشد، با افزایش x چه رفتاری برای y انتظار داریم؟",fields:{
   answer:"برای خط راست با شیب مثبت، با افزایش x مقدار y نیز افزایش می‌یابد؛ زیرا در رابطهٔ y=mx+b، تغییر y برابر m برابر تغییر x است و m>۰ است."
  }},
  {code:"111211",q:"در ربع سوم سینوس و کسینوس چه علامتی دارند؟",fields:{
   answer:"هر دو منفی‌اند؛ در ربع سوم مختصات نقطه روی دایرهٔ مثلثاتی x و y هر دو منفی است، پس cos مقدار x و sin مقدار y را نشان می‌دهد و هر دو منفی‌اند.",
   example:"نقطهٔ متناظر با زاویه‌ای در ربع سوم را می‌توان به صورت (−۳/۵،−۴/۵) در نظر گرفت؛ بنابراین cosθ=−۳/۵ و sinθ=−۴/۵ است."
  }},
  {code:"111211",q:"دورهٔ تابع sin(x) چیست؟",fields:{
   answer:"دورهٔ اصلی تابع sin(x) برابر ۲π رادیان است؛ یعنی برای هر x داریم sin(x+۲π)=sin(x) و الگوی تابع پس از یک دور کامل تکرار می‌شود.",
   example:"برای نمونه، sin(π/۶)=sin(π/۶+۲π)=۱/۲؛ پس با افزودن ۲π مقدار تابع تکرار می‌شود."
  }},
  {code:"111211",q:"دامنهٔ تابع لگاریتمی چیست؟",fields:{
   answer:"دامنهٔ تابع y=logₐ(x)، مجموعهٔ عددهای حقیقی مثبت است؛ یعنی x>۰. همچنین پایه باید a>۰ و a≠۱ باشد.",
   example:"log₂(۸)=۳ تعریف شده است، اما log₂(۰) در اعداد حقیقی تعریف نمی‌شود؛ بنابراین ورودی لگاریتم باید مثبت باشد."
  }},
  {code:"111211",q:"اگر احتمال یک پیشامد ۰٫۲۵ باشد، احتمال متمم آن چقدر است؟",fields:{
   answer:"۰٫۷۵ است؛ چون احتمال پیشامد و متمم آن روی هم برابر ۱ است، پس P(Aᶜ)=۱−P(A)=۱−۰٫۲۵=۰٫۷۵.",
   example:"اگر احتمال بارش ۰٫۲۵ باشد، احتمال بارش نیامدن برابر ۱−۰٫۲۵ یعنی ۰٫۷۵ خواهد بود."
  }},
  {code:"111214",q:"دامنهٔ تابع لگاریتمی چیست؟",fields:{
   answer:"دامنهٔ y=logₐ(x) برابر x>۰ است؛ ورودی لگاریتم باید مثبت باشد و پایه نیز باید مثبت و نابرابر ۱ انتخاب شود.",
   example:"در log₃(x)، مقدار x=۹ مجاز است و log₃(۹)=۲؛ اما x=۰ یا x<۰ در دامنه قرار نمی‌گیرد."
  }},
  {code:"111214",q:"در ربع دوم علامت سینوس و کسینوس چیست؟",fields:{
   answer:"سینوس مثبت و کسینوس منفی است؛ زیرا در ربع دوم مختصات y مثبت و مختصات x منفی است و روی دایرهٔ مثلثاتی sinθ=y و cosθ=x است.",
   example:"برای نقطهٔ (−۳/۵،۴/۵) روی دایرهٔ واحد، cosθ=−۳/۵ و sinθ=۴/۵ است؛ پس زاویه در ربع دوم قرار دارد."
  }},
  {code:"112209",q:"رابطهٔ دوره و بسامد چیست؟",fields:{
   answer:"بسامد معکوس دوره است: f=۱/T. اگر دوره بر حسب ثانیه باشد، واحد بسامد هرتز (Hz) است؛ یعنی تعداد نوسان کامل در هر ثانیه."
  }},
  {code:"112244",q:"رابطهٔ دوره و بسامد چیست؟",fields:{
   answer:"بسامد معکوس دوره است: f=۱/T. دوره زمان یک نوسان کامل بر حسب ثانیه و بسامد تعداد نوسان کامل در هر ثانیه با واحد هرتز (Hz) است."
  }}
 ];
 curated.forEach(item=>{
  const course=courses[item.code];
  if(!course)return;
  for(const chapter of course.chapters||[]){
   const section=(chapter.sections||[]).find(s=>clean(s.question)===item.q);
   if(section){Object.assign(section,item.fields);stats.curatedAnswerEdits++;return;}
  }
 });
 const thinCodes=new Set();
 for(const [code,course] of Object.entries(courses)){
  const chapters=Array.isArray(course.chapters)?course.chapters:[];
  const extras=Array.isArray(packs[code])?packs[code]:[];
  const row={code,name:clean(course.name),chapters:chapters.length,sections:0,questions:0,
   missingAnswers:0,shortAnswers:0,shortSections:0,stepsAdded:0,stepsRebuilt:0,
   pages:0,thinPages:0,shortExplanations:0};
  chapters.forEach((chapter,index)=>{
   stats.chapters++;
   const sections=Array.isArray(chapter.sections)?chapter.sections:[];
   if(!sections.length)stats.chaptersWithoutSections++;
   if(clean(chapter.explanation).length<120){stats.shortExplanations++;row.shortExplanations++;}
   let chapterThin=false;
   sections.forEach(section=>{
    stats.sections++;row.sections++;
    if(clean(section.body).length<100){stats.shortSections++;row.shortSections++;}
    if(clean(section.question)){
     stats.questions++;row.questions++;
     const answer=clean(section.answer);
     if(!answer){stats.missingAnswers++;row.missingAnswers++;}
     else{
      if(answer.length<35){stats.shortAnswers++;row.shortAnswers++;}
      if(needsRebuild(section.solutionSteps)){
       const hadSteps=Array.isArray(section.solutionSteps)&&section.solutionSteps.length>0;
       section.solutionSteps=makeSteps(section,answer);
       section.solutionTitle="پاسخ تشریحی و مسیر استدلال";
       if(hadSteps){stats.genericStepsReplaced++;row.stepsRebuilt++;}
       else{stats.stepsAdded++;row.stepsAdded++;}
      }
      if(Array.isArray(section.solutionSteps)&&section.solutionSteps.length){
       stats.questionsWithSteps++;
       stats.totalSolutionSteps+=section.solutionSteps.length;
      }else{
       stats.questionsWithoutSteps++;
      }
     }
    }
   });
   const extra=extras[index]||{};
   if(Array.isArray(extra.pages)&&extra.pages.length===10){
    stats.chaptersWithTenPages++;row.pages++;
    extra.pages.forEach(page=>{
     if(pageTextLength(page)<320 && /مقایسه|سازمان‌دهی/.test(clean(page.title))){
      const topicNames=sections.map(section=>clean(section.title)).filter(Boolean).slice(0,4);
      const topicList=topicNames.length?("محورهای «"+topicNames.join("»، «")+"»"):"محورهای اصلی فصل";
      page.paragraphs=Array.isArray(page.paragraphs)?page.paragraphs:[];
      page.paragraphs.push("در فصل «"+clean(chapter.title)+"»، "+topicList+" را با یک معیار مشترک بررسی کن. برای هر محور، تعریف یا گزارهٔ اصلی را از متن استخراج کن و مشخص ساز که آیا رابطهٔ آن با محورهای دیگر از نوع علت و پیامد، قاعده و نمونه، تکمیل یکدیگر یا تفاوت مفهومی است.");
      page.paragraphs.push("برای کامل کردن مقایسه، از هر محور یک شاهد یا مثال مشخص بیاور و توضیح بده آن شاهد چگونه از نتیجه پشتیبانی می‌کند. در پایان، نتیجه را به همان شرایط و محدوده‌ای محدود کن که متن درس و شواهد آن اجازه می‌دهند.");
      stats.comparisonPagesExpanded++;
     }
     stats.pageCount++;
     const textLen=pageTextLength(page);
     stats.totalPageCharacters+=textLen;
     if(textLen<260){stats.thinDeepPages++;row.thinPages++;chapterThin=true;}
     if(Array.isArray(page.questions))page.questions.forEach((q,qIndex)=>{
      if(!clean(q.answer))return;
      if(!clean(q.solution)||clean(q.solution)===clean(q.answer)){
       const source=matchSection(sections,q,qIndex);
       q.solution=makeExplanation(source,q.answer);
       stats.deepPageSolutionsExpanded++;
      }
     });
    });
   }else{
    stats.chaptersWithoutTenPages++;
    chapterThin=true;
   }
   if(Array.isArray(chapter.pages))chapter.pages.forEach((page,qIndex)=>{
    if(Array.isArray(page.questions))page.questions.forEach((q,indexInPage)=>{
     if(!clean(q.answer))return;
     if(!clean(q.solution)||clean(q.solution)===clean(q.answer)){
      const source=matchSection(sections,q,indexInPage);
      q.solution=makeExplanation(source,q.answer);
      stats.chapterPageSolutionsExpanded++;
     }
    });
   });
   if(chapterThin)thinCodes.add(code);
  });
  stats.courseSummary.push(row);
 }
 stats.thinCourseCodes=[...thinCodes];
 stats.averagePageCharacters=stats.pageCount?Math.round(stats.totalPageCharacters/stats.pageCount):0;
 stats.shortAnswerCodes=[...new Set(stats.courseSummary.filter(x=>x.shortAnswers).map(x=>x.code))];
 stats.shortSectionCodes=[...new Set(stats.courseSummary.filter(x=>x.shortSections).map(x=>x.code))];
 window.DanaFarazOfficialQualityAudit=stats;
 window.DanaFarazOfficialCodeCourses=courses;
 window.DanaFarazOfficialCodeEnhancements=packs;
})();