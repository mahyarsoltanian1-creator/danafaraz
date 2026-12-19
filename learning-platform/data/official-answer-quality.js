/* بازبینی ساختاری درسنامه‌ها و تقویت پاسخ‌های تشریحی دانافراز */
(function(){
 const courses=window.DanaFarazOfficialCodeCourses||{};
 const packs=window.DanaFarazOfficialCodeEnhancements||{};
 const clean=v=>typeof v==="string"?v.replace(/\s+/g," ").trim():"";
 function firstThought(value,max=420){
  const s=clean(value);if(!s)return "";
  const parts=s.match(/[^.!؟؛]+[.!؟؛]?/g)||[s];
  const piece=parts.slice(0,2).join(" ");
  return (piece||s).slice(0,max).trim();
 }
 function makeSteps(section,answer){
  const body=firstThought(section.body||section.explanation,380);
  const example=firstThought(section.example,300);
  const result=clean(answer);
  const steps=[];
  if(body)steps.push("۱. مبنای مفهومی: "+body);
  if(example && example!==body && !result.includes(example))steps.push("۲. کاربرد مفهوم: "+example);
  steps.push((steps.length?"۳":"۲")+". نتیجه‌گیری: "+result);
  if(steps.length===1)steps.unshift("۱. خواستهٔ پرسش را با مفهوم اصلی بخش پیوند بده: "+clean(section.question||""));
  return steps;
 }
 function makeExplanation(section,answer){
  return makeSteps(section,answer).join(" سپس ");
 }
 function genericSteps(steps){
  if(!Array.isArray(steps)||!steps.length)return true;
  const s=steps.join(" ");
  return /موضوع و داده‌های مهم را مشخص کن|مفهوم یا قاعدهٔ مرتبط را انتخاب کن|رابطهٔ میان داده‌ها و مفهوم را توضیح بده|دیدگاه یا شاهد متن را بیاب|شباهت و تفاوت را منصفانه بررسی کن|نتیجه را با دلیل بیان کن|نتیجه را با شرایط مسئله بسنج/.test(s);
 }
 function matchSection(sections,q,index){
  const prompt=clean(q&&q.prompt);
  return sections.find(s=>clean(s.question)===prompt)||
         sections.find(s=>prompt && (prompt.includes(clean(s.title))||clean(s.title).includes(prompt)))||
         sections[index]||sections[0]||{};
 }
 const stats={
  courses:Object.keys(courses).length,chapters:0,sections:0,questions:0,
  missingAnswers:0,stepsAdded:0,genericStepsReplaced:0,
  questionsWithSteps:0,questionsWithoutSteps:0,totalSolutionSteps:0,
  deepPageSolutionsExpanded:0,chapterPageSolutionsExpanded:0,
  chaptersWithoutSections:0,shortExplanations:0,shortSections:0,
  chaptersWithTenPages:0,chaptersWithoutTenPages:0,
  thinDeepPages:0,thinCourseCodes:[]
 };
 for(const [code,course] of Object.entries(courses)){
  const chapters=Array.isArray(course.chapters)?course.chapters:[];
  const extras=Array.isArray(packs[code])?packs[code]:[];
  chapters.forEach((chapter,index)=>{
   stats.chapters++;
   const sections=Array.isArray(chapter.sections)?chapter.sections:[];
   if(!sections.length)stats.chaptersWithoutSections++;
   if(clean(chapter.explanation).length<120)stats.shortExplanations++;
   let chapterThin=false;
   sections.forEach(section=>{
    stats.sections++;
    if(clean(section.body).length<100)stats.shortSections++;
    if(clean(section.question)){
     stats.questions++;
     const answer=clean(section.answer);
     if(!answer)stats.missingAnswers++;
     if(answer && (!Array.isArray(section.solutionSteps)||!section.solutionSteps.length)){
      section.solutionSteps=makeSteps(section,answer);
      section.solutionTitle="پاسخ تشریحی و مسیر استدلال";
      stats.stepsAdded++;
     }else if(answer && genericSteps(section.solutionSteps)){
      section.solutionSteps=makeSteps(section,answer);
      section.solutionTitle="پاسخ تشریحی و مسیر استدلال";
      stats.genericStepsReplaced++;
     }
     if(answer && Array.isArray(section.solutionSteps)&&section.solutionSteps.length){
      stats.questionsWithSteps++;
      stats.totalSolutionSteps+=section.solutionSteps.length;
     }else if(answer){
      stats.questionsWithoutSteps++;
     }
    }
   });
   const extra=extras[index]||{};
   if(Array.isArray(extra.pages)&&extra.pages.length===10){
    stats.chaptersWithTenPages++;
    extra.pages.forEach((page,pIndex)=>{
     const textLen=(Array.isArray(page.paragraphs)?page.paragraphs.join(" "):"").length+
       (Array.isArray(page.bullets)?page.bullets.join(" "):"").length+
       clean(page.example&&page.example.prompt).length;
     if(textLen<260){stats.thinDeepPages++;chapterThin=true;}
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
   if(Array.isArray(chapter.pages))chapter.pages.forEach((page,pIndex)=>{
    if(Array.isArray(page.questions))page.questions.forEach((q,qIndex)=>{
     if(!clean(q.answer))return;
     if(!clean(q.solution)||clean(q.solution)===clean(q.answer)){
      const source=matchSection(sections,q,qIndex);
      q.solution=makeExplanation(source,q.answer);
      stats.chapterPageSolutionsExpanded++;
     }
    });
   });
   if(chapterThin)stats.thinCourseCodes.push(code);
  });
 }
 stats.thinCourseCodes=[...new Set(stats.thinCourseCodes)];
 window.DanaFarazOfficialQualityAudit=stats;
 window.DanaFarazOfficialCodeCourses=courses;
 window.DanaFarazOfficialCodeEnhancements=packs;
})();