/* حذف مثال‌های یکسان و جایگزینی با تمرین متناسب با هر زیربخش */
(function(){
 const courses=window.DanaFarazOfficialCodeCourses||{};
 const stats={courses:0,chapters:0,duplicateGroups:0,examplesRewritten:0};
 function firstSentence(value){
  const s=String(value||"").replace(/\s+/g," ").trim();
  if(!s)return "";
  const matches=s.match(/.{1,260}?(?:[.!؟؛](?:\s|$)|$)/g);
  return matches&&matches[0]?matches[0].trim():s.slice(0,260);
 }
 for(const [code,course] of Object.entries(courses)){
  if(!Array.isArray(course.chapters))continue;
  stats.courses++;
  for(const chapter of course.chapters){
   stats.chapters++;
   const sections=Array.isArray(chapter.sections)?chapter.sections:[];
   const groups=new Map();
   sections.forEach((section,index)=>{
    const example=String(section.example||"").replace(/\s+/g," ").trim();
    if(!example)return;
    if(!groups.has(example))groups.set(example,[]);
    groups.get(example).push(index);
   });
   for(const [example,indices] of groups){
    if(indices.length<2)continue;
    stats.duplicateGroups++;
    indices.slice(1).forEach(index=>{
     const section=sections[index];
     const context=firstSentence(section.body);
     const question=String(section.question||"").trim();
     const prompt="تمرین اختصاصیِ بخش «"+(section.title||"این بخش")+"»: "+(context||"مفهوم اصلی را با یک نمونهٔ تازه توضیح بده.")+
       (question?" اکنون این پرسش را با تکیه بر توضیح بالا حل کن: "+question:" یک نمونهٔ تازه بساز و دلیل خود را بنویس.");
     section.example=prompt;
     section.exampleType="تمرین کاربردیِ اختصاصی";
     stats.examplesRewritten++;
    });
   }
  }
 }
 window.DanaFarazSectionExampleAudit=stats;
})();