/* بازبینی محتوایی درسنامه‌ها و تقویت پاسخ‌های تشریحی داناافراز */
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
  const list=value=>Array.isArray(value)?value:[];
  list(page.paragraphs).forEach(add);
  list(page.bullets).forEach(add);
  add(page.note);
  if(page.example && typeof page.example==="object"){
   add(page.example.title);add(page.example.prompt);add(page.example.result);
   list(page.example.steps).forEach(add);
  }
  if(page.diagram && typeof page.diagram==="object"){
   add(page.diagram.title);
   list(page.diagram.steps).forEach(add);
   list(page.diagram.labels).forEach(add);
  }
  list(page.questions).forEach(q=>{if(q&&typeof q==="object"){add(q.prompt);add(q.answer);add(q.solution);}});
  list(page.sections).forEach(section=>{
   if(!section||typeof section!=="object")return;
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
  thinCourseCodes:[],courseSummary:[],curatedAnswerEdits:0,curatedBodyEdits:0,curatedChapterIntroEdits:0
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
 const curatedBodies=[
  {code:"111232",chapter:"هدایت مستمر",section:"تبیین و پاسداری از آموزه‌ها",body:"تبیین آموزه‌ها یعنی روشن کردن مفاهیم و پاسخ‌گویی مستدل به پرسش‌های تازه. پاسداری از آموزه‌ها نیز به حفظ منابع معتبر، انتقال درست دانش و تشخیص برداشت‌های نادرست نیاز دارد. این کار باید با استدلال، آگاهی از شرایط زمان و پرهیز از تحمیل دیدگاه انجام شود."},
  {code:"111233",chapter:"منابع تاریخ اسلام و ایران",section:"نقد منبع",body:"در نقد منبع باید زمان و مکان تولید، نویسنده، مخاطب، هدف و فاصلهٔ آن از رخداد را سنجید. سپس متن را با روایت‌های دیگر، شواهد مادی و داده‌های مستقل مقایسه کرد. یک منبع ممکن است ارزشمند باشد و هم‌زمان محدودیت یا سوگیری داشته باشد؛ بنابراین نتیجه‌گیری باید با احتیاط و ذکر شواهد انجام شود."},
  {code:"112228",chapter:"شخصیت الهی انسان",section:"استعداد و پرورش",body:"توانایی‌های اخلاقی و معنوی با آموزش، تجربه، تمرین و انتخاب‌های روزمره رشد می‌کنند. پرورش این استعدادها به شناخت توانایی‌های فرد، فرصت یادگیری و توجه به پیامد رفتار نیاز دارد. رشد معنوی را نمی‌توان فقط با ادعا سنجید؛ رفتار مسئولانه و احترام به حقوق دیگران نیز در ارزیابی آن اهمیت دارد."},
  {code:"112232",chapter:"سنت",section:"اعتبار روایت",body:"در بررسی اعتبار روایت، هم زنجیرهٔ راویان و هم محتوای نقل‌شده ارزیابی می‌شود. آشنایی با وثاقت راویان، پیوستگی سند، تعارض احتمالی با منابع معتبر و قرائن تاریخی به سنجش کمک می‌کند. اعتبار سند به‌تنهایی جای فهم دلالت متن و تناسب آن با موضوع فقهی را نمی‌گیرد."},
  {code:"112232",chapter:"مفاهیم",section:"منطوق و مفهوم",body:"منطوق معنایی است که عبارت به‌طور مستقیم و بر پایهٔ ساختار زبانی بیان می‌کند؛ مفهوم، دلالتی است که از سکوت یا قید و شرط عبارت و با رعایت ضوابط فهمیده می‌شود. برای تشخیص مفهوم باید زمینهٔ کلام، نوع قید و نبودن قرینهٔ مخالف بررسی شود؛ هر برداشت ناگفته‌ای مفهوم معتبر به شمار نمی‌آید."},
  {code:"112232",chapter:"عام و خاص، مطلق و مقید",section:"تخصیص و تقیید",body:"عام حکمی را دربارهٔ همهٔ افراد یک مجموعه بیان می‌کند و خاص بخشی از آن مجموعه را جدا می‌سازد؛ مطلق نیز موضوع را بدون قید توصیفی می‌آورد، درحالی‌که مقید آن را به ویژگی یا شرطی محدود می‌کند. در استنباط، باید نسبت دو دلیل و امکان جمع میان آن‌ها بررسی شود تا دامنهٔ حکم درست فهمیده شود."},
  {code:"112232",chapter:"عقل (۱)",section:"دلیل عقلی",body:"دلیل عقلی استدلالی است که از مقدمات روشن و پیوند منطقی معتبر به نتیجه می‌رسد. برای ارزیابی آن باید معنای اصطلاح‌ها، درستی مقدمات و اعتبار رابطهٔ استنتاج مشخص باشد. صرف سازگاری یک نتیجه با پسند شخصی یا تجربهٔ محدود، برهان عقلی کامل محسوب نمی‌شود."},
  {code:"112233",chapter:"تاریخ‌نگاری و منابع دورهٔ معاصر",section:"نقد منبع",body:"در ارزیابی منبع تاریخی معاصر، زمان نگارش، نویسنده، مخاطب، هدف و نزدیکی منبع به رویداد را بررسی کن. سپس گزارش مستقیم را از تفسیر و داوری جدا ساز و ادعاها را با اسناد و روایت‌های مستقل مقایسه کن. این روش از پذیرفتن شتاب‌زدهٔ روایت‌های جانبدارانه جلوگیری می‌کند."},
  {code:"112233",chapter:"جنگ جهانی دوم و جهان پس از آن",section:"ایران در جنگ",body:"موقعیت جغرافیایی ایران در سال‌های جنگ جهانی دوم بر مسیرهای ارتباطی، انتقال کالا و حضور قدرت‌های خارجی اثر گذاشت. برای تحلیل این دوره باید جایگاه راه‌ها و منابع را در کنار وضعیت سیاسی و پیامدهای اجتماعی بررسی کرد؛ یک عامل جغرافیایی به‌تنهایی همهٔ تحولات را توضیح نمی‌دهد."},
  {code:"112233",chapter:"نهضت ملی شدن صنعت نفت ایران",section:"منابع و استقلال اقتصادی",body:"نفت در اقتصاد ایران منبع مهم درآمد و عاملی اثرگذار بر سیاست و روابط خارجی بود. بحث ملی شدن صنعت نفت به مالکیت منابع، اختیار تصمیم‌گیری اقتصادی و نقش قراردادها پیوند داشت. برای تحلیل آن باید منافع گروه‌های داخلی، شرایط بین‌المللی و پیامدهای اقتصادی و سیاسی را کنار هم دید."},
  {code:"112233",chapter:"استقرار و تثبیت نظام جمهوری اسلامی",section:"قانون اساسی و نهادسازی",body:"قانون اساسی چارچوب کلی ساختار حکومت، نهادهای اصلی، حدود اختیارات و حقوق شهروندان را مشخص می‌کند. نهادسازی نیز به تبدیل اصول کلی به سازوکارهای اجرایی و قانونی مربوط است. در تحلیل تاریخی این مرحله، متن قانون، شرایط تصویب و شیوهٔ شکل‌گیری نهادها باید جداگانه بررسی شوند."},
  {code:"112234",chapter:"حیات طیبه (۱): حیاتی شایستهٔ جانشین الهی",section:"ایمان و عمل صالح",body:"در نگرش قرآنی، ایمان تنها اظهار باور نیست و با انتخاب و رفتار انسان پیوند دارد. عمل صالح به رفتاری گفته می‌شود که با معیارهای درست اخلاقی و دینی سازگار باشد و آثار آن در رابطهٔ فرد با خدا، خود و دیگران دیده شود. برای تحلیل آیات، باید ارتباط باور و رفتار را با شاهد متنی توضیح داد."},
  {code:"112234",chapter:"والعاقبة للمتقین",section:"تقوا و پیامد عمل",body:"تقوا به مراقبت آگاهانه از رفتار و انتخاب در چارچوب ارزش‌های الهی اشاره دارد. در فهم این مفهوم باید نیت، عمل و پیامد رفتار را از هم جدا نکرد؛ تصمیم مسئولانه با توجه به حق دیگران و نتیجهٔ بلندمدت همراه است. برداشت از پیام آیه نیز باید با عبارت‌ها و زمینهٔ متن سازگار بماند."},
  {code:"112240",chapter:"زندگی با طعم تردید",section:"تصمیم و عدم قطعیت",body:"در شرایطی که نتیجهٔ تصمیم قطعی نیست، گزینه‌ها را بر پایهٔ شواهد موجود، ارزش‌ها، منابع و پیامدهای احتمالی مقایسه کن. احتمال هر پیامد را با واقعیت قطعی اشتباه نگیر و در صورت کمبود اطلاعات، پرسش‌های بیشتری مطرح کن. تصمیم سنجیده می‌تواند با تغییر شواهد بازبینی شود."},
  {code:"112240",chapter:"زندگی با طعم پختگی",section:"پختگی عاطفی",body:"پختگی عاطفی به شناخت احساس، فهم علت آن و بیان محترمانه و متناسب با موقعیت مربوط است. فرد می‌تواند پیش از واکنش مکث کند، دیدگاه دیگران را بشنود و احساس خود را بدون تحقیر یا سرکوب بیان کند. این مهارت با تمرین و بازنگری در تجربه‌ها تقویت می‌شود."},
  {code:"112245",chapter:"آزادی و میل",section:"خودکنترلی",body:"خودکنترلی یعنی فرد بتواند میان خواستهٔ فوری و هدف یا ارزش بلندمدت خود فاصله بگذارد، پیامدها را بسنجد و آگاهانه انتخاب کند. مکث، شناخت محرک‌ها و در نظر گرفتن حقوق دیگران از اجزای این مهارت‌اند؛ خودکنترلی به معنای نادیده گرفتن نیازهای طبیعی نیست."},
  {code:"112245",chapter:"خویشتن‌داری",section:"مدیریت میل",body:"مدیریت میل با شناخت موقعیت‌های برانگیزاننده، نیاز واقعی و پیامدهای انتخاب آغاز می‌شود. سپس می‌توان راهکاری متناسب با ارزش‌ها و شرایط برگزید؛ مانند تغییر برنامه، درخواست حمایت یا به‌تعویق انداختن تصمیم. هدف، انتخاب آگاهانه و مسئولانه است، نه انکار همهٔ خواسته‌ها."},
  {code:"112245",chapter:"احساس گناه",section:"پشیمانی و اصلاح",body:"احساس پشیمانی زمانی سازنده است که به شناخت رفتار نادرست، توجه به پیامد آن و اقدام مناسب برای جبران منجر شود. فرد می‌تواند مسئولیت رفتار را بپذیرد، از فرد آسیب‌دیده عذرخواهی کند و راهی برای کاهش احتمال تکرار آن بیابد؛ سرزنش بی‌پایان به‌تنهایی اصلاح ایجاد نمی‌کند."},
  {code:"112245",chapter:"پختگی اجتماعی",section:"همکاری و مسئولیت",body:"پختگی اجتماعی در توانایی همکاری، شنیدن دیدگاه‌های متفاوت، انجام تعهدها و رعایت حقوق دیگران آشکار می‌شود. در خانواده و گروه، مسئولیت‌ها باید با گفت‌وگو و توجه به توانایی‌ها و شرایط افراد تقسیم شوند. مشارکت منصفانه به اعتماد و حل بهتر مسائل مشترک کمک می‌کند."},
  {code:"112245",chapter:"مهارت حل اختلاف",section:"مذاکره و توافق",body:"در مذاکره، هر طرف باید فرصت بیان نگرانی و خواستهٔ خود را داشته باشد. تمرکز بر مسئله به جای سرزنش شخصیت، شنیدن فعال، روشن کردن منافع مشترک و پیشنهاد راه‌حل‌های قابل اجرا به توافق کمک می‌کند. توافق پایدار باید محترمانه باشد و حقوق و مرزهای طرفین را حفظ کند."}
 ];
 curatedBodies.forEach(item=>{
  const course=courses[item.code];
  const chapter=(course?.chapters||[]).find(ch=>clean(ch.title)===item.chapter);
  const section=(chapter?.sections||[]).find(s=>clean(s.title)===item.section);
  if(section){section.body=item.body;stats.curatedBodyEdits++;}
 });
 const curatedIntros=[
  {code:"110208",chapter:"في قسم الجوازات — در بخش گذرنامه",text:"این درس گفت‌وگوی مربوط به امور گذرنامه را بهانه‌ای برای شناخت فعل‌های ثلاثی مزید قرار می‌دهد. دانش‌آموز باید ریشه و وزن فعل را تشخیص دهد، اثر حروف افزوده بر معنا را بررسی کند و ترجمه را با فاعل و بافت جمله هماهنگ سازد. هدف، پیوند دادن صرف فعل با فهم متن واقعی است."},
  {code:"110208",chapter:"مع مسؤول استقبال الفندق — با مسئول پذیرش هتل",text:"در این گفت‌وگوی خدماتی، ضمیرها و اسم‌های موصول برای پیوند دادن جمله‌ها و ارجاع درست به اشخاص و چیزها به کار می‌روند. شناخت معرفه و نکره نیز کمک می‌کند مرجع هر واژه روشن شود. هنگام ترجمه باید ضمیر را به مرجع مناسب برگرداند و رابطهٔ جمله‌ها را در فارسی حفظ کرد."},
  {code:"110208",chapter:"مع مشرف خدمات الفندق — با سرپرست خدمات هتل",text:"این درس اسم معرب و مبنی را در یک موقعیت گفت‌وگویی بررسی می‌کند. در اسم معرب، نقش دستوری می‌تواند بر پایان واژه اثر بگذارد؛ اما اسم مبنی شکل پایانی ثابتی دارد. تشخیص این تفاوت همراه با شناخت نقش واژه در جمله، ترجمه و تجزیهٔ درست متن را آسان‌تر می‌کند."},
  {code:"110208",chapter:"ليلة المبيت — شب اقامت",text:"این درس کاربرد فعل مجهول را در روایت و توصیف تمرین می‌کند. در ساخت مجهول، توجه از انجام‌دهندهٔ عمل به خود رویداد یا چیزی که عمل بر آن واقع شده منتقل می‌شود. برای ترجمه باید زمان فعل، نائب فاعل و پیوند جمله با بافت روایت را تشخیص داد."},
  {code:"111234",chapter:"سورهٔ حاقه، آیات ۱۸ تا ۳۷",text:"در این بخش، قرائت آیات با تمرین حرکات کشیده و تشخیص محل اجرای آن‌ها همراه است. دانش‌آموز باید شکل نوشتاری و آوایی حروف را با دقت بخواند، سپس معنای کلی آیات را از متن و پیوند عبارت‌ها دریافت کند. تمرین حفظ سورهٔ بینه نیز بخشی از برنامهٔ این درس است."},
  {code:"111234",chapter:"سورهٔ جن، آیات ۱ تا ۱۰",text:"این درس خواندن حروف الف، همزه و باء را در متن آیات تمرین می‌کند و هم‌زمان به تمایز مفهوم آیه و سوره می‌پردازد. برای فهم متن، ابتدا واژه‌ها و ساخت جمله را درست بخوان، سپس پیام آیات را در ارتباط با یکدیگر بررسی کن. حفظ سورهٔ فجر نیز در این بخش دنبال می‌شود."},
  {code:"111234",chapter:"سورهٔ شوری، آیات ۱ تا ۸",text:"در این بخش، تلفظ و تشخیص حروف تاء، ثاء و جیم در متن قرآنی تمرین می‌شود. آشنایی با فواتح سور به شناخت شیوهٔ آغاز برخی سوره‌ها کمک می‌کند؛ بااین‌حال، برداشت از معنای آن‌ها باید با دقت و پرهیز از حدس بی‌پشتوانه انجام شود. حفظ سورهٔ عبس نیز در برنامه قرار دارد."},
  {code:"111234",chapter:"سورهٔ کهف، آیات ۱۰۳ تا ۱۱۰",text:"این درس خواندن حروف حاء، خاء، دال و ذال را در متن آیات تمرین می‌کند و به موضوع جمع و نگهداری قرآن نیز می‌پردازد. برای مطالعه، نخست قرائت دقیق را انجام بده، سپس مفهوم آیات و پیوند آن‌ها را بررسی کن. حفظ سورهٔ انشقاق نیز بخشی از فعالیت آموزشی است."},
  {code:"111234",chapter:"سورهٔ فرقان، آیات ۲۵ تا ۳۴",text:"در این بخش، تشخیص و تلفظ حروف ضاد و طاء با مطالعهٔ آیات همراه می‌شود. آشنایی با تفسیر اجتهادی نشان می‌دهد که برداشت از متن باید بر زبان، قرائن و دانش معتبر تکیه داشته باشد؛ یک نظر شخصی به‌تنهایی تفسیر مستند نیست. حفظ سورهٔ بروج نیز در این درس تمرین می‌شود."},
  {code:"111234",chapter:"سورهٔ انبیاء، آیات ۳۰ تا ۳۷",text:"این درس خواندن حروف میم و نون را در متن آیات تمرین می‌کند و روش فهم قرآن در پرتو آیات دیگر را معرفی می‌سازد. در این روش، برای روشن شدن یک مفهوم، آیات مرتبط با موضوع کنار هم بررسی می‌شوند؛ سپس نتیجه باید با سیاق هر آیه سازگار باشد. حفظ سورهٔ نبا نیز در برنامه آمده است."},
  {code:"112245",chapter:"پختگی عاطفی",text:"پختگی عاطفی به شناخت احساس، فهم علت آن و بیان محترمانه و متناسب با موقعیت مربوط است. فرد می‌تواند پیش از واکنش مکث کند، دیدگاه دیگران را بشنود و احساس خود را بدون تحقیر یا سرکوب بیان کند. این مهارت با تمرین و بازنگری در تجربه‌ها تقویت می‌شود."}
 ];
 curatedIntros.forEach(item=>{
  const course=courses[item.code];
  const chapter=(course?.chapters||[]).find(ch=>clean(ch.title)===item.chapter);
  if(chapter){chapter.explanation=item.text;stats.curatedChapterIntroEdits++;}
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
   if(clean(chapter.explanation).length<80){stats.shortExplanations++;row.shortExplanations++;}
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