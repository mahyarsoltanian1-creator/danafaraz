import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";

(() => {
  "use strict";

  const canvas = document.getElementById("human-canvas");
  const status = document.getElementById("human-status");
  const list = document.getElementById("human-structure-list");
  const search = document.getElementById("human-search");
  if (!canvas || !status || !list) return;

  const MODEL_BASE = "https://cdn.jsdelivr.net/npm/open-anatomy-3d@0.1.0/models/";
  const CATALOG_URL = "https://cdn.jsdelivr.net/npm/open-anatomy-3d@0.1.0/catalog.json";
  const SOURCE_URL = "https://github.com/MervinR07/open-anatomy-3d";
  const systems = ["skin", "skeleton", "muscles", "organs", "vessels", "nerves", "joints"];
  const systemNames = {
    skin: "پوست و پوشش بدن",
    skeleton: "دستگاه اسکلتی",
    muscles: "دستگاه ماهیچه‌ای",
    organs: "اندام‌های داخلی",
    vessels: "قلب و رگ‌ها",
    nerves: "دستگاه عصبی",
    joints: "مفصل‌ها"
  };
  const systemIcons = {
    skin: "🧍", skeleton: "🦴", muscles: "💪", organs: "🫀",
    vessels: "🩸", nerves: "🧠", joints: "🦿"
  };

  const faNames = {
    ankle_l:"مفصل مچ پای چپ", ankle_r:"مفصل مچ پای راست",
    elbow_l:"مفصل آرنج چپ", elbow_r:"مفصل آرنج راست",
    hip_l:"مفصل ران چپ", hip_r:"مفصل ران راست",
    knee_l:"مفصل زانوی چپ", knee_r:"مفصل زانوی راست",
    shoulder_l:"مفصل شانهٔ چپ", shoulder_r:"مفصل شانهٔ راست",
    wrist_l:"مفصل مچ دست چپ", wrist_r:"مفصل مچ دست راست",
    abdominal_muscles:"ماهیچه‌های دیوارهٔ شکم",
    back_muscles_l:"ماهیچه‌های پشت، سمت چپ", back_muscles_r:"ماهیچه‌های پشت، سمت راست",
    calf_l:"ماهیچه‌های ساق پای چپ", calf_r:"ماهیچه‌های ساق پای راست",
    chest_muscles_l:"ماهیچه‌های سینه، سمت چپ", chest_muscles_r:"ماهیچه‌های سینه، سمت راست",
    deltoid_l:"ماهیچهٔ دالی شانهٔ چپ", deltoid_r:"ماهیچهٔ دالی شانهٔ راست",
    diaphragm:"دیافراگم", foot_muscles_l:"ماهیچه‌های پای چپ", foot_muscles_r:"ماهیچه‌های پای راست",
    forearm_muscles_l:"ماهیچه‌های ساعد چپ", forearm_muscles_r:"ماهیچه‌های ساعد راست",
    gluteal_l:"ماهیچه‌های سرینی چپ", gluteal_r:"ماهیچه‌های سرینی راست",
    hamstrings_l:"ماهیچه‌های پشت ران چپ", hamstrings_r:"ماهیچه‌های پشت ران راست",
    hand_muscles_l:"ماهیچه‌های دست چپ", hand_muscles_r:"ماهیچه‌های دست راست",
    iliopsoas_l:"ماهیچهٔ ایلیوپسواس چپ", iliopsoas_r:"ماهیچهٔ ایلیوپسواس راست",
    adductors_l:"ماهیچه‌های نزدیک‌کنندهٔ ران چپ", adductors_r:"ماهیچه‌های نزدیک‌کنندهٔ ران راست",
    intercostals_l:"ماهیچه‌های بین‌دنده‌ای چپ", intercostals_r:"ماهیچه‌های بین‌دنده‌ای راست",
    neck_muscles_l:"ماهیچه‌های گردن چپ", neck_muscles_r:"ماهیچه‌های گردن راست",
    pelvic_floor:"ماهیچه‌های کف لگن",
    quadriceps_l:"ماهیچه‌های چهارسر ران چپ", quadriceps_r:"ماهیچه‌های چهارسر ران راست",
    rotator_cuff_l:"گروه ماهیچه‌های چرخانندهٔ شانهٔ چپ", rotator_cuff_r:"گروه ماهیچه‌های چرخانندهٔ شانهٔ راست",
    shin_muscles_l:"ماهیچه‌های جلوی ساق چپ", shin_muscles_r:"ماهیچه‌های جلوی ساق راست",
    shoulder_muscles_l:"ماهیچه‌های کمربند شانه‌ای چپ", shoulder_muscles_r:"ماهیچه‌های کمربند شانه‌ای راست",
    trapezius_l:"ماهیچهٔ ذوزنقه‌ای چپ", trapezius_r:"ماهیچهٔ ذوزنقه‌ای راست",
    upper_arm_muscles_l:"ماهیچه‌های بازوی چپ", upper_arm_muscles_r:"ماهیچه‌های بازوی راست",
    cranial_nerves:"اعصاب جمجمه‌ای و چشمی", spinal_cord:"نخاع",
    adrenal_l:"غدهٔ فوق‌کلیهٔ چپ", adrenal_r:"غدهٔ فوق‌کلیهٔ راست",
    appendix:"آپاندیس", brain:"مغز", brainstem:"ساقهٔ مغز",
    breast_l:"بافت پستان چپ", breast_r:"بافت پستان راست",
    bronchi:"نایژه‌ها", cerebellum:"مخچه", esophagus:"مری",
    eye_l:"چشم چپ", eye_r:"چشم راست", fallopian_tubes:"لوله‌های رحمی",
    gallbladder:"کیسهٔ صفرا و مجاری صفراوی", heart:"قلب",
    kidney_l:"کلیهٔ چپ", kidney_r:"کلیهٔ راست", colon:"رودهٔ بزرگ",
    larynx:"حنجره", liver:"کبد", lung_l:"شش چپ", lung_r:"شش راست",
    reproductive:"اندام‌های تولیدمثلی مرد", ovary_l:"تخمدان چپ", ovary_r:"تخمدان راست",
    pancreas:"لوزالمعده (پانکراس)", pharynx:"حلق", pituitary:"غدهٔ هیپوفیز",
    prostate:"غدهٔ پروستات", salivary_glands:"غدد بزاقی",
    small_intestine:"رودهٔ باریک", spleen:"طحال", stomach:"معده",
    thymus:"غدهٔ تیموس", tongue:"زبان", trachea:"نای",
    ureter_l:"میزنای چپ", ureter_r:"میزنای راست", bladder:"مثانه",
    uterus:"رحم", vagina:"واژن",
    spine_cervical:"مهره‌های گردنی", clavicle_l:"ترقوهٔ چپ", clavicle_r:"ترقوهٔ راست",
    foot_l:"استخوان‌های پای چپ", foot_r:"استخوان‌های پای راست",
    forearm_l:"استخوان‌های ساعد چپ", forearm_r:"استخوان‌های ساعد راست",
    hand_l:"استخوان‌های دست چپ", hand_r:"استخوان‌های دست راست",
    mandible:"آروارهٔ پایین", patella_l:"کشکک زانوی چپ", patella_r:"کشکک زانوی راست",
    spine_lumbar:"مهره‌های کمری", pelvis:"لگن و استخوان خاجی",
    ribs_l:"دنده‌های چپ", ribs_r:"دنده‌های راست",
    lower_leg_l:"استخوان‌های ساق پای چپ", lower_leg_r:"استخوان‌های ساق پای راست",
    scapula_l:"کتف چپ", scapula_r:"کتف راست", skull:"جمجمه",
    sternum:"استخوان جناغ", teeth:"دندان‌ها و لثه",
    femur_l:"استخوان ران چپ", femur_r:"استخوان ران راست",
    spine_thoracic:"مهره‌های سینه‌ای", humerus_l:"استخوان بازوی چپ", humerus_r:"استخوان بازوی راست"
  };

  const facts = {
    heart: {
      description:"قلب یک اندام ماهیچه‌ای توخالی است که با انقباض‌های منظم، خون را در رگ‌ها به جریان می‌اندازد.",
      role:"پمپ‌کردن خون و کمک به رساندن اکسیژن و مواد غذایی به سلول‌ها و بازگرداندن مواد زاید.",
      note:"قلب انسان چهار حفره دارد: دو دهلیز و دو بطن. دریچه‌ها کمک می‌کنند خون در مسیر درست حرکت کند."
    },
    lung_l: {
      description:"شش چپ یکی از دو اندام اصلی تنفس است. درون شش، شاخه‌های فراوان راه‌های هوایی به کیسه‌های هوایی بسیار ریز می‌رسند.",
      role:"تبادل اکسیژن و کربن‌دی‌اکسید میان هوای کیسه‌های هوایی و خون مویرگ‌ها.",
      note:"شش راست معمولاً سه لوب و شش چپ دو لوب دارد؛ جای قلب باعث تفاوت شکل آن‌ها می‌شود."
    },
    lung_r: {
      description:"شش راست یکی از دو اندام اصلی تنفس است. درون شش، شاخه‌های فراوان راه‌های هوایی به کیسه‌های هوایی بسیار ریز می‌رسند.",
      role:"تبادل اکسیژن و کربن‌دی‌اکسید میان هوای کیسه‌های هوایی و خون مویرگ‌ها.",
      note:"شش راست معمولاً سه لوب دارد؛ شش چپ به‌دلیل جایگاه قلب دو لوب دارد."
    },
    brain: {
      description:"مغز بخش اصلی دستگاه عصبی مرکزی است و از بخش‌های گوناگونی تشکیل شده که اطلاعات را دریافت، پردازش و با هم هماهنگ می‌کنند.",
      role:"پردازش اطلاعات حسی، برنامه‌ریزی حرکت، یادگیری، حافظه و تنظیم بسیاری از فعالیت‌های بدن.",
      note:"مغز به‌تنهایی کار نمی‌کند؛ نخاع و شبکهٔ اعصاب، ارتباط آن را با سراسر بدن برقرار می‌کنند."
    },
    cerebellum: {
      description:"مخچه در بخش پشتی و پایینی مغز قرار دارد و در تنظیم دقیق حرکت نقش مهمی ایفا می‌کند.",
      role:"هماهنگی حرکت‌ها، تعادل و تنظیم زمان‌بندی و دقت حرکات.",
      note:"مخچه حرکت را به‌تنهایی آغاز نمی‌کند؛ به روان و هماهنگ‌شدن اجرای آن کمک می‌کند."
    },
    brainstem: {
      description:"ساقهٔ مغز مغز را به نخاع متصل می‌کند و مسیر عبور بسیاری از پیام‌های عصبی است.",
      role:"مشارکت در تنظیم فعالیت‌های حیاتی خودکار، مانند تنفس و ضربان قلب، و عبور پیام‌ها.",
      note:"بخش‌هایی از ساقهٔ مغز در حفظ هوشیاری و چرخهٔ خواب و بیداری نیز نقش دارند."
    },
    spinal_cord: {
      description:"نخاع رشته‌ای بلند از بافت عصبی است که درون کانال مهره‌ای قرار دارد و راه ارتباطی مهم مغز با بدن است.",
      role:"انتقال پیام‌های عصبی میان مغز و بدن و مشارکت در برخی پاسخ‌های انعکاسی.",
      note:"همهٔ پاسخ‌های سریع به پردازش آگاهانهٔ مغز نیاز ندارند؛ بعضی مدارهای انعکاسی در نخاع قرار دارند."
    },
    liver: {
      description:"کبد اندامی بزرگ در بخش بالایی شکم است و در تنظیم شیمیایی خون و سوخت‌وساز مواد نقش گسترده‌ای دارد.",
      role:"ساخت صفرا، پردازش مواد جذب‌شده، ذخیرهٔ برخی مواد و کمک به خنثی‌سازی مواد زیان‌آور.",
      note:"کبد فقط بخشی از گوارش نیست؛ در تنظیم قند خون و ساخت پروتئین‌های مهم خون نیز مشارکت دارد."
    },
    stomach: {
      description:"معده کیسه‌ای ماهیچه‌ای است که غذا را موقتاً نگه می‌دارد و با حرکات خود آن را با شیرهٔ گوارشی مخلوط می‌کند.",
      role:"ذخیره و مخلوط‌کردن غذا و آغاز هضم شیمیایی بخش‌هایی از پروتئین‌ها.",
      note:"بخش عمدهٔ جذب مواد غذایی در رودهٔ باریک انجام می‌شود، نه در معده."
    },
    small_intestine: {
      description:"رودهٔ باریک لوله‌ای بلند و چین‌خورده است که سطح داخلی آن با پرزها و ریزپرزها افزایش می‌یابد.",
      role:"تکمیل بخش بزرگی از هضم غذا و جذب بیشتر مواد غذایی به خون یا لنف.",
      note:"افزایش سطح جذب باعث می‌شود مواد غذایی با کارایی بیشتری وارد بدن شوند."
    },
    colon: {
      description:"رودهٔ بزرگ بخش پایانی لولهٔ گوارش است و محتویات باقی‌مانده را به‌تدریج به سمت راست‌روده هدایت می‌کند.",
      role:"جذب بخشی از آب و یون‌ها و شکل‌گیری و نگهداری مدفوع پیش از دفع.",
      note:"میکروب‌های مفید روده نیز در فرایندهای گوارشی و تولید برخی ترکیبات نقش دارند."
    },
    kidney_l: {
      description:"کلیهٔ چپ یکی از دو اندام لوبیایی‌شکل دستگاه ادراری است و از واحدهای میکروسکوپی فراوانی به نام نفرون تشکیل شده است.",
      role:"پالایش خون، تنظیم آب و یون‌ها و ساخت ادرار.",
      note:"کلیه‌ها در تنظیم فشار خون و تعادل اسید و باز بدن نیز مشارکت می‌کنند."
    },
    kidney_r: {
      description:"کلیهٔ راست یکی از دو اندام لوبیایی‌شکل دستگاه ادراری است و از واحدهای میکروسکوپی فراوانی به نام نفرون تشکیل شده است.",
      role:"پالایش خون، تنظیم آب و یون‌ها و ساخت ادرار.",
      note:"کلیه‌ها در تنظیم فشار خون و تعادل اسید و باز بدن نیز مشارکت می‌کنند."
    },
    pancreas: {
      description:"لوزالمعده غده‌ای است که هم در دستگاه گوارش و هم در دستگاه درون‌ریز نقش دارد.",
      role:"ترشح آنزیم‌های گوارشی و آزادسازی هورمون‌هایی مانند انسولین و گلوکاگون.",
      note:"انسولین و گلوکاگون در تنظیم مقدار گلوکز خون نقش‌های مکمل دارند."
    },
    trachea: {
      description:"نای لوله‌ای است که هوا را از حنجره به نایژه‌ها می‌رساند. حلقه‌های غضروفی دیوارهٔ آن را باز نگه می‌دارند.",
      role:"هدایت هوا به سوی شش‌ها و کمک به پاک‌سازی ذرات به‌کمک مخاط و مژک‌ها.",
      note:"نای به دو نایژهٔ اصلی تقسیم می‌شود؛ هر نایژه وارد یکی از شش‌ها می‌شود."
    },
    bronchi: {
      description:"نایژه‌ها دو شاخهٔ اصلی نای هستند که وارد شش‌ها می‌شوند و درون آن‌ها به شاخه‌های کوچک‌تر تقسیم می‌شوند.",
      role:"توزیع هوا در بخش‌های مختلف شش‌ها.",
      note:"هرچه شاخه‌ها باریک‌تر می‌شوند، به نایژک‌ها و در ادامه به نواحی دارای کیسه‌های هوایی می‌رسند."
    },
    esophagus: {
      description:"مری لوله‌ای ماهیچه‌ای است که حلق را به معده وصل می‌کند.",
      role:"انتقال لقمهٔ غذا به معده با موج‌های هماهنگ انقباض عضلات دیواره.",
      note:"این حرکت موجی را حرکت دودی یا پریستالسیس می‌نامند."
    },
    gallbladder: {
      description:"کیسهٔ صفرا زیر کبد قرار دارد و صفرا را ذخیره و در زمان نیاز به رودهٔ باریک هدایت می‌کند.",
      role:"ذخیره و غلیظ‌کردن صفرا و کمک به ورود آن به روده برای هضم چربی‌ها.",
      note:"صفرا آنزیم نیست؛ به پراکنده‌شدن قطره‌های چربی کمک می‌کند."
    },
    spleen: {
      description:"طحال اندامی از دستگاه لنفاوی است که در بخش بالایی و چپ شکم قرار دارد.",
      role:"پایش خون، مشارکت در پاسخ ایمنی و بازیافت گلبول‌های قرمز فرسوده.",
      note:"طحال با گره‌های لنفاوی تفاوت دارد؛ خون از آن عبور می‌کند."
    },
    thymus: {
      description:"تیموس غده‌ای در پشت استخوان جناغ است که در رشد و آموزش گروهی از سلول‌های دفاعی نقش دارد.",
      role:"کمک به بلوغ لنفوسیت‌های T که در ایمنی اختصاصی اهمیت دارند.",
      note:"تیموس در دوران کودکی و نوجوانی فعال‌تر است و با افزایش سن کوچک‌تر می‌شود."
    },
    pituitary: {
      description:"غدهٔ هیپوفیز غده‌ای کوچک در زیر مغز است که با هیپوتالاموس ارتباط نزدیکی دارد.",
      role:"ترشح هورمون‌هایی که فعالیت چندین غده و فرایند بدن را تنظیم می‌کنند.",
      note:"هیپوفیز با اینکه کوچک است، در شبکهٔ تنظیم هورمونی بدن جایگاه مهمی دارد."
    },
    adrenal_l: {
      description:"غدهٔ فوق‌کلیهٔ چپ روی بخش بالایی کلیهٔ چپ قرار دارد.",
      role:"ساخت هورمون‌هایی مانند کورتیزول، آلدوسترون و آدرنالین که در پاسخ به شرایط گوناگون نقش دارند.",
      note:"غدهٔ فوق‌کلیه بخشی از دستگاه درون‌ریز است و خودِ کلیه محسوب نمی‌شود."
    },
    adrenal_r: {
      description:"غدهٔ فوق‌کلیهٔ راست روی بخش بالایی کلیهٔ راست قرار دارد.",
      role:"ساخت هورمون‌هایی مانند کورتیزول، آلدوسترون و آدرنالین که در پاسخ به شرایط گوناگون نقش دارند.",
      note:"غدهٔ فوق‌کلیه بخشی از دستگاه درون‌ریز است و خودِ کلیه محسوب نمی‌شود."
    },
    larynx: {
      description:"حنجره در مسیر هوا میان حلق و نای قرار دارد و تارهای صوتی درون آن جای گرفته‌اند.",
      role:"عبور هوا، تولید صدا و کمک به محافظت از راه هوایی هنگام بلع.",
      note:"ارتعاش تارهای صوتی با عبور هوا صدا ایجاد می‌کند."
    },
    pharynx: {
      description:"حلق ناحیه‌ای ماهیچه‌ای در پشت بینی و دهان است که با مسیرهای تنفسی و گوارشی ارتباط دارد.",
      role:"هدایت هوا به حنجره و غذا به مری.",
      note:"در زمان بلع، هماهنگی ماهیچه‌ها و بسته‌شدن ورودی راه هوایی اهمیت دارد."
    },
    bladder: {
      description:"مثانه اندامی ماهیچه‌ای و کشسان است که ادرار را پیش از دفع موقتاً ذخیره می‌کند.",
      role:"نگهداری ادرار و تخلیهٔ کنترل‌شدهٔ آن.",
      note:"ادرار از طریق دو میزنای وارد مثانه می‌شود."
    },
    uterus: {
      description:"رحم اندامی ماهیچه‌ای در دستگاه تولیدمثل زنانه است.",
      role:"در بارداری، محل رشد و پشتیبانی از جنین در حال رشد است.",
      note:"این ساختار در مدل فقط برای آموزش جایگاه و ارتباط اندام‌ها نمایش داده شده است."
    },
    ovary_l: {
      description:"تخمدان چپ یکی از دو غدهٔ دستگاه تولیدمثل زنانه است.",
      role:"ساخت یاخته‌های تخمک و ترشح هورمون‌هایی مانند استروژن و پروژسترون.",
      note:"تخمدان‌ها علاوه بر نقش تولیدمثلی، در تنظیم هورمونی بدن نیز سهم دارند."
    },
    ovary_r: {
      description:"تخمدان راست یکی از دو غدهٔ دستگاه تولیدمثل زنانه است.",
      role:"ساخت یاخته‌های تخمک و ترشح هورمون‌هایی مانند استروژن و پروژسترون.",
      note:"تخمدان‌ها علاوه بر نقش تولیدمثلی، در تنظیم هورمونی بدن نیز سهم دارند."
    },
    prostate: {
      description:"پروستات غده‌ای از دستگاه تولیدمثل مردانه است که در زیر مثانه قرار دارد.",
      role:"ساخت بخشی از مایع منی و مشارکت در عملکرد دستگاه تولیدمثل.",
      note:"این توضیح صرفاً برای شناخت علمی ساختار بدن است."
    }
  };

  const wordMap = {
    "ankle":"مچ پا","joint":"مفصل","elbow":"آرنج","hip":"ران","knee":"زانو","shoulder":"شانه","wrist":"مچ دست",
    "abdominal":"شکمی","wall":"دیواره","muscles":"ماهیچه‌ها","muscle":"ماهیچه","back":"پشت","calf":"ساق",
    "chest":"سینه","pectoral":"سینه‌ای","deltoid":"دالی","diaphragm":"دیافراگم","foot":"پا","forearm":"ساعد",
    "gluteal":"سرینی","hamstrings":"پشت ران","hand":"دست","iliopsoas":"ایلیوپسواس","adductors":"نزدیک‌کننده‌ها",
    "intercostal":"بین‌دنده‌ای","neck":"گردن","pelvic":"لگنی","floor":"کف","quadriceps":"چهارسر ران",
    "rotator":"چرخاننده","cuff":"کلاهک","shin":"جلوی ساق","trapezius":"ذوزنقه‌ای","upper":"بالایی","arm":"بازو",
    "cranial":"جمجمه‌ای","nerves":"اعصاب","nerve":"عصب","spinal":"نخاعی","cord":"نخاع","adrenal":"فوق‌کلیه",
    "gland":"غده","appendix":"آپاندیس","brain":"مغز","brainstem":"ساقهٔ مغز","breast":"بافت پستان","bronchi":"نایژه‌ها",
    "cerebellum":"مخچه","esophagus":"مری","eye":"چشم","fallopian":"رحمی","tubes":"لوله‌ها","gallbladder":"کیسهٔ صفرا",
    "bile":"صفرا","ducts":"مجاری","heart":"قلب","kidney":"کلیه","colon":"رودهٔ بزرگ","large":"بزرگ","intestine":"روده",
    "larynx":"حنجره","voice":"صوت","box":"بخش","liver":"کبد","lung":"شش","male":"مردانه","reproductive":"تولیدمثلی",
    "organs":"اندام‌ها","ovary":"تخمدان","pancreas":"لوزالمعده","pharynx":"حلق","pituitary":"هیپوفیز",
    "prostate":"پروستات","salivary":"بزاقی","glands":"غدد","small":"باریک","spleen":"طحال","stomach":"معده",
    "thymus":"تیموس","tongue":"زبان","trachea":"نای","ureter":"میزنای","bladder":"مثانه","urinary":"ادراری",
    "uterus":"رحم","vagina":"واژن","spine":"ستون مهره‌ها","cervical":"گردنی","clavicle":"ترقوه","bones":"استخوان‌ها",
    "mandible":"فک پایین","jaw":"فک","patella":"کشکک زانو","lumbar":"کمری","pelvis":"لگن","sacrum":"خاجی",
    "ribs":"دنده‌ها","lower":"پایینی","leg":"پا","scapula":"کتف","skull":"جمجمه","sternum":"جناغ",
    "teeth":"دندان‌ها","gums":"لثه","thigh":"ران","femur":"استخوان ران","thoracic":"سینه‌ای","humerus":"استخوان بازو",
    "radius":"زند زبرین","ulna":"زند زیرین","tibia":"درشت‌نی","fibula":"نازک‌نی","artery":"سرخرگ",
    "arteries":"سرخرگ‌ها","vein":"سیاهرگ","veins":"سیاهرگ‌ها","aorta":"آئورت","vessels":"رگ‌ها",
    "carotid":"کاروتید","jugular":"وداجی","pulmonary":"شش","lymph":"لنفاوی","lymphatic":"لنفاوی"
  };

  const elements = {
    icon: document.getElementById("human-detail-icon"),
    system: document.getElementById("human-detail-system"),
    name: document.getElementById("human-detail-name"),
    english: document.getElementById("human-detail-english"),
    description: document.getElementById("human-detail-description"),
    role: document.getElementById("human-detail-role"),
    note: document.getElementById("human-detail-note"),
    count: document.getElementById("human-result-count")
  };

  let renderer = null;
  let scene = null;
  let camera = null;
  let controls = null;
  let modelRoot = null;
  let resizeObserver = null;
  let frameId = 0;
  let catalog = [];
  let activeSystem = "organs";
  let selectedKey = "heart";
  let currentSex = "male";
  let modelLoadToken = 0;
  let layerState = {
    skin:false, skeleton:true, muscles:false, organs:true, vessels:false, nerves:false, joints:true
  };
  let structureNodes = new Map();
  let selectableMeshes = [];
  let highlightedMaterials = [];
  let jointMarkers = [];
  let baseCamera = null;
  let baseTarget = null;

  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  const reducedMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function setStatus(message, state) {
    status.textContent = message;
    status.dataset.state = state || "info";
    status.classList.toggle("is-hidden", state === "ready");
  }

  function faName(item) {
    if (faNames[item.key]) return faNames[item.key];
    const label = (item.label || item.key).replace(/\s*\(L\)/g, " LEFT").replace(/\s*\(R\)/g, " RIGHT");
    const words = label.replace(/[(),]/g, " ").split(/\s+/).filter(Boolean);
    let translated = words.map(word => {
      const upper = word.toUpperCase();
      if (upper === "LEFT") return "چپ";
      if (upper === "RIGHT") return "راست";
      return wordMap[word.toLowerCase()] || word;
    }).join(" ");
    return translated || item.key;
  }

  function sideSuffix(item) {
    if (/_l$/.test(item.key)) return " در سمت چپ بدن قرار دارد.";
    if (/_r$/.test(item.key)) return " در سمت راست بدن قرار دارد.";
    return "";
  }

  function fallbackFact(item) {
    const category = (item.category || "").toLowerCase();
    const system = item.system;
    if (system === "muscles") return {
      description:faName(item) + " بخشی از دستگاه ماهیچه‌ای است. ماهیچه‌ها از سلول‌های تخصص‌یافته ساخته شده‌اند و با انقباض و شل‌شدن، نیرو تولید می‌کنند.",
      role:"کمک به حرکت بدن، حفظ وضعیت اندام‌ها و تولید بخشی از گرمای بدن.",
      note:"این ساختار در این مدل به‌صورت یک گروه آموزشی نمایش داده می‌شود و ممکن است چند ماهیچهٔ نزدیک به هم را دربر بگیرد." + sideSuffix(item)
    };
    if (system === "skeleton") return {
      description:faName(item) + " بخشی از اسکلت بدن است. استخوان‌ها با بافت‌های پیوندی و مفصل‌ها در کنار هم چارچوب بدن را می‌سازند.",
      role:"پشتیبانی از بدن، حفاظت از اندام‌های حساس و فراهم‌کردن تکیه‌گاه برای حرکت.",
      note:"استخوان زنده است؛ بافت استخوانی پیوسته بازسازی می‌شود." + sideSuffix(item)
    };
    if (system === "vessels") return {
      description:faName(item) + " بخشی از شبکهٔ رگ‌های بدن است که با قلب، مسیر گردش خون را تشکیل می‌دهد.",
      role:"انتقال خون و جابه‌جایی اکسیژن، مواد غذایی، هورمون‌ها و مواد زاید میان اندام‌ها.",
      note:"سرخرگ‌ها خون را از قلب دور می‌کنند و سیاهرگ‌ها آن را به قلب بازمی‌گردانند." + sideSuffix(item)
    };
    if (system === "nerves") return {
      description:faName(item) + " بخشی از دستگاه عصبی است؛ شبکه‌ای که پیام‌ها را میان مغز، نخاع و اندام‌ها جابه‌جا می‌کند.",
      role:"دریافت یا انتقال پیام‌های عصبی و هماهنگی پاسخ‌های بدن.",
      note:"پیام عصبی در نورون‌ها به شکل تغییرات الکتریکی غشا و انتقال شیمیایی در محل اتصال نورون‌ها حرکت می‌کند." + sideSuffix(item)
    };
    if (system === "skin") return {
      description:"پوست پوشش بیرونی بدن است و از چند لایه و ساختارهای وابسته تشکیل می‌شود.",
      role:"محافظت از بدن، کاهش از دست‌رفتن آب و مشارکت در حس و تنظیم دمای بدن.",
      note:"پوست بزرگ‌ترین اندام بدن از نظر سطح است."
    };
    if (system === "joints") return {
      description:faName(item) + " محل ارتباط دو یا چند استخوان است.",
      role:"ایجاد پایداری و فراهم‌کردن دامنه‌ای از حرکت میان استخوان‌ها.",
      note:"ساختار مفصل‌ها با توجه به مقدار و نوع حرکت آن‌ها متفاوت است." + sideSuffix(item)
    };
    if (category.includes("respiratory")) return {
      description:faName(item) + " بخشی از دستگاه تنفس است و در مسیر عبور هوا یا تبادل گازها نقش دارد.",
      role:"کمک به ورود اکسیژن و خروج کربن‌دی‌اکسید.",
      note:"تبادل اصلی گازها در کیسه‌های هوایی شش‌ها انجام می‌شود." + sideSuffix(item)
    };
    if (category.includes("digestive")) return {
      description:faName(item) + " بخشی از لولهٔ گوارش یا اندام‌های کمکی گوارش است.",
      role:"کمک به دریافت، جابه‌جایی، هضم یا جذب مواد غذایی.",
      note:"گوارش حاصل همکاری چند اندام و ترشح آنزیم‌ها و مواد گوناگون است." + sideSuffix(item)
    };
    if (category.includes("neurological")) return {
      description:faName(item) + " بخشی از دستگاه عصبی است که در دریافت و پردازش اطلاعات یا انتقال پیام‌ها نقش دارد.",
      role:"هماهنگی فعالیت‌ها و پاسخ‌های بدن.",
      note:"بخش‌های دستگاه عصبی مرکزی و محیطی با هم کار می‌کنند." + sideSuffix(item)
    };
    if (category.includes("renal") || category.includes("urinary")) return {
      description:faName(item) + " بخشی از دستگاه ادراری و تنظیم آب و مواد محلول بدن است.",
      role:"کمک به پالایش خون، ساخت یا انتقال ادرار و حفظ تعادل آب و یون‌ها.",
      note:"کلیه‌ها، میزنای‌ها، مثانه و پیشابراه اجزای اصلی مسیر ادرارند." + sideSuffix(item)
    };
    if (category.includes("endocrine")) return {
      description:faName(item) + " غده یا بخشی از دستگاه درون‌ریز است که پیام‌رسان‌های شیمیایی به نام هورمون تولید یا آزاد می‌کند.",
      role:"تنظیم فعالیت‌هایی مانند رشد، سوخت‌وساز، پاسخ به فشار و تعادل داخلی بدن.",
      note:"هورمون‌ها معمولاً از راه خون به سلول‌های هدف می‌رسند." + sideSuffix(item)
    };
    return {
      description:faName(item) + " یکی از ساختارهای نام‌گذاری‌شده در مدل سه‌بعدی بدن انسان است." + sideSuffix(item),
      role:"این بخش با ساختارهای اطراف خود همکاری می‌کند تا عملکرد طبیعی دستگاه مربوط حفظ شود.",
      note:"مدل برای مشاهدهٔ ارتباط فضایی اندام‌ها طراحی شده است؛ توضیح تخصصی‌تر این بخش در مرحلهٔ تکمیل محتوای اطلس افزوده می‌شود."
    };
  }

  function factFor(item) {
    return facts[item.key] || fallbackFact(item);
  }

  function setSelectedDetails(item) {
    if (!item) return;
    const fact = factFor(item);
    elements.icon.textContent = systemIcons[item.system] || "🔎";
    elements.system.textContent = systemNames[item.system] || "ساختار بدن";
    elements.name.textContent = faName(item);
    elements.english.textContent = item.label || item.key;
    elements.description.textContent = fact.description;
    elements.role.textContent = fact.role;
    elements.note.textContent = fact.note;
  }

  function clearHighlight() {
    highlightedMaterials = [];
    if (!modelRoot) return;
    modelRoot.traverse(object => {
      if (!object.isMesh || !object.material) return;
      const materials = Array.isArray(object.material) ? object.material : [object.material];
      materials.forEach(material => {
        if (material.userData && material.userData.baseEmissive) {
          material.emissive.copy(material.userData.baseEmissive);
          material.emissiveIntensity = material.userData.baseEmissiveIntensity || 0;
        }
      });
    });
  }

  function setHighlight(key) {
    clearHighlight();
    if (!modelRoot || !structureNodes.has(key)) return;
    const target = structureNodes.get(key);
    target.traverse(object => {
      if (!object.isMesh || !object.material) return;
      const materials = Array.isArray(object.material) ? object.material : [object.material];
      materials.forEach(material => {
        if (!material.emissive) return;
        material.emissive.set(0x087dff);
        material.emissiveIntensity = reducedMotion ? 1.35 : 0.72;
        highlightedMaterials.push(material);
      });
    });
  }

  function animateHighlight(nowMs) {
    if (!highlightedMaterials.length) return;
    const wave = reducedMotion ? 0.5 : 0.5 - 0.5 * Math.cos((nowMs / 2800) * Math.PI * 2);
    const intensity = reducedMotion ? 1.35 : 0.72 + wave * 1.68;
    highlightedMaterials.forEach(material => { material.emissiveIntensity = intensity; });
    canvas.dataset.highlightIntensity = intensity.toFixed(2);
  }

  function selectStructure(key) {
    const item = catalog.find(entry => entry.key === key);
    if (!item) return;
    selectedKey = key;
    if (item.system !== activeSystem) {
      activeSystem = item.system;
      renderSystemFilters();
      renderStructureList();
    }
    if (!layerState[item.system]) {
      layerState[item.system] = true;
      applyLayers();
    }
    setSelectedDetails(item);
    setHighlight(key);
    list.querySelectorAll("[data-structure-key]").forEach(button => {
      button.setAttribute("aria-pressed", String(button.dataset.structureKey === key));
    });
  }

  function renderSystemFilters() {
    document.querySelectorAll("[data-system-filter]").forEach(button => {
      button.setAttribute("aria-pressed", String(button.dataset.systemFilter === activeSystem));
    });
  }

  function renderStructureList() {
    const term = (search && search.value || "").trim().toLocaleLowerCase();
    const entries = catalog.filter(item => {
      const sexOk = !item.sex || item.sex === currentSex;
      const systemOk = item.system === activeSystem;
      const name = faName(item).toLocaleLowerCase();
      const english = (item.label || "").toLocaleLowerCase();
      const key = item.key.toLocaleLowerCase();
      return sexOk && systemOk && (!term || name.includes(term) || english.includes(term) || key.includes(term));
    });

    list.textContent = "";
    entries.forEach(item => {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "hu-structure";
      button.dataset.structureKey = item.key;
      button.setAttribute("aria-pressed", String(item.key === selectedKey));
      const title = document.createElement("span");
      title.className = "hu-structure-title";
      title.textContent = faName(item);
      const subtitle = document.createElement("small");
      subtitle.textContent = item.label || item.key;
      button.append(title, subtitle);
      button.addEventListener("click", () => selectStructure(item.key));
      list.appendChild(button);
    });

    if (elements.count) elements.count.textContent = entries.length + " ساختار";
    if (!entries.length) {
      const empty = document.createElement("p");
      empty.className = "hu-empty";
      empty.textContent = "ساختاری با این عبارت پیدا نشد.";
      list.appendChild(empty);
    }
  }

  function applyLayers() {
    if (!modelRoot) return;
    systems.filter(system => system !== "joints").forEach(system => {
      const group = modelRoot.getObjectByName(system);
      if (group) group.visible = Boolean(layerState[system]);
    });
    jointMarkers.forEach(marker => { marker.visible = Boolean(layerState.joints); });

    document.querySelectorAll("[data-layer-toggle]").forEach(button => {
      const layer = button.dataset.layerToggle;
      button.setAttribute("aria-pressed", String(Boolean(layerState[layer])));
    });
  }

  function addJointMarkers() {
    jointMarkers.forEach(marker => {
      if (marker.parent) marker.parent.remove(marker);
      marker.geometry.dispose();
      marker.material.dispose();
    });
    jointMarkers = [];
    const markerGeometry = new THREE.SphereGeometry(0.013, 14, 10);
    catalog.filter(item => item.system === "joints" && item.sex === undefined).forEach(item => {
      const anchor = currentSex === "female" ? (item.anchorFemale || item.anchor) : item.anchor;
      if (!Array.isArray(anchor) || anchor.length !== 3) return;
      const markerMaterial = new THREE.MeshStandardMaterial({
        color:0x6ddcff, emissive:0x000000, emissiveIntensity:0,
        roughness:0.35, metalness:0, transparent:true, opacity:0.82,
        depthTest:true, depthWrite:false
      });
      markerMaterial.userData.baseEmissive = markerMaterial.emissive.clone();
      markerMaterial.userData.baseEmissiveIntensity = markerMaterial.emissiveIntensity;
      const marker = new THREE.Mesh(markerGeometry.clone(), markerMaterial);
      marker.position.set(anchor[0], anchor[1], anchor[2]);
      marker.userData.structureKey = item.key;
      marker.name = "joint-marker-" + item.key;
      modelRoot.add(marker);
      jointMarkers.push(marker);
      structureNodes.set(item.key, marker);
    });
  }

  function prepareModel(root) {
    structureNodes = new Map();
    selectableMeshes = [];
    root.traverse(object => {
      if (object.name && catalog.some(item => item.key === object.name)) structureNodes.set(object.name, object);
      if (!object.isMesh) return;
      object.frustumCulled = true;
      const originals = Array.isArray(object.material) ? object.material : [object.material];
      const clones = originals.map(material => {
        const copy = material.clone();
        if (copy.emissive) {
          copy.userData.baseEmissive = copy.emissive.clone();
          copy.userData.baseEmissiveIntensity = copy.emissiveIntensity || 0;
        }
        if (copy.roughness !== undefined) copy.roughness = Math.max(0.22, copy.roughness);
        return copy;
      });
      object.material = Array.isArray(object.material) ? clones : clones[0];
      selectableMeshes.push(object);
    });
  }

  function fitCamera() {
    if (!modelRoot || !camera || !controls) return;
    modelRoot.updateMatrixWorld(true);
    const bounds = new THREE.Box3().setFromObject(modelRoot);
    const size = bounds.getSize(new THREE.Vector3());
    const center = bounds.getCenter(new THREE.Vector3());
    const maxDimension = Math.max(size.x, size.y, size.z, 1.2);
    const fitDistance = (maxDimension * 0.5) / Math.tan(THREE.MathUtils.degToRad(camera.fov * 0.5));
    const distance = fitDistance * 1.25;
    camera.position.copy(center).add(new THREE.Vector3(0.055, 0.06, 1).normalize().multiplyScalar(distance));
    camera.near = Math.max(0.005, distance / 140);
    camera.far = Math.max(25, distance * 10);
    camera.updateProjectionMatrix();
    controls.target.copy(center);
    controls.minDistance = maxDimension * 0.58;
    controls.maxDistance = maxDimension * 4.5;
    controls.update();
    baseCamera = camera.position.clone();
    baseTarget = controls.target.clone();
  }

  function disposeModel() {
    if (!modelRoot) return;
    if (scene) scene.remove(modelRoot);
    modelRoot.traverse(object => {
      if (object.geometry) object.geometry.dispose();
      if (object.material) {
        const materials = Array.isArray(object.material) ? object.material : [object.material];
        materials.forEach(material => material.dispose());
      }
    });
    modelRoot = null;
    structureNodes.clear();
    selectableMeshes = [];
    jointMarkers = [];
    highlightedMaterials = [];
  }

  async function loadModel(sex) {
    currentSex = sex;
    const loadToken = ++modelLoadToken;
    document.querySelectorAll("[data-sex-choice]").forEach(button => {
      button.setAttribute("aria-pressed", String(button.dataset.sexChoice === sex));
    });
    disposeModel();
    setStatus("در حال آماده‌سازی بارگذاری مدل سه‌بعدی…", "loading");
    try {
      // Load the decoder only when a body model is actually requested.
      const { MeshoptDecoder } = await import("https://cdn.jsdelivr.net/npm/three@0.188.0/examples/jsm/libs/meshopt_decoder.module.js");
      if (loadToken !== modelLoadToken) return;
      const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
      const modelUrl = MODEL_BASE + "anatomy-" + sex + ".glb";
      const versionedUrl = modelUrl + "?v=0.1.0-20261228";
      loader.load(
        versionedUrl,
        gltf => {
          if (loadToken !== modelLoadToken) {
            gltf.scene.traverse(object => {
              if (object.geometry) object.geometry.dispose();
              if (object.material) {
                const materials = Array.isArray(object.material) ? object.material : [object.material];
                materials.forEach(material => material.dispose());
              }
            });
            return;
          }
          modelRoot = gltf.scene;
          prepareModel(modelRoot);
          scene.add(modelRoot);
          addJointMarkers();
          applyLayers();
          fitCamera();
          const preferred = catalog.find(item => item.key === selectedKey && (!item.sex || item.sex === currentSex));
          const firstOrgan = catalog.find(item => item.system === "organs" && (!item.sex || item.sex === currentSex));
          selectStructure(preferred ? preferred.key : (firstOrgan ? firstOrgan.key : catalog[0].key));
          setStatus("مدل آماده است؛ برای چرخاندن بکش، برای بزرگ‌نمایی اسکرول کن و روی یک ساختار بزن.", "ready");
        },
        event => {
          if (loadToken === modelLoadToken && event.total) {
            const percent = Math.round((event.loaded / event.total) * 100);
            setStatus("در حال دریافت مدل سه‌بعدی… " + percent + "٪", "loading");
          }
        },
        error => {
          if (loadToken !== modelLoadToken) return;
          console.error("Human anatomy model load failed:", error);
          setStatus("بارگذاری مدل انجام نشد. اتصال اینترنت را بررسی کن یا صفحه را دوباره بارگذاری کن؛ فهرست اجزا همچنان در دسترس است.", "error");
        }
      );
    } catch (error) {
      if (loadToken !== modelLoadToken) return;
      console.error("Human anatomy decoder failed:", error);
      setStatus("آماده‌سازی نمایش سه‌بعدی انجام نشد؛ فهرست اجزا همچنان در دسترس است.", "error");
    }
  }
  function resize() {
    if (!renderer || !camera) return;
    const rect = canvas.getBoundingClientRect();
    if (rect.width < 2 || rect.height < 2) return;
    renderer.setSize(rect.width, rect.height, false);
    camera.aspect = rect.width / rect.height;
    camera.updateProjectionMatrix();
  }

  function resetView() {
    if (!camera || !controls || !baseCamera || !baseTarget) return;
    controls.autoRotate = false;
    camera.position.copy(baseCamera);
    controls.target.copy(baseTarget);
    controls.update();
    const button = document.querySelector("[data-human-auto-rotate]");
    if (button) {
      button.setAttribute("aria-pressed", "false");
      button.textContent = "چرخش خودکار";
    }
  }

  function bindCanvasPicking() {
    let down = null;
    canvas.addEventListener("pointerdown", event => {
      down = { x:event.clientX, y:event.clientY, id:event.pointerId };
    });
    canvas.addEventListener("pointerup", event => {
      if (!down || down.id !== event.pointerId) return;
      const movement = Math.hypot(event.clientX - down.x, event.clientY - down.y);
      down = null;
      if (movement > 7 || !modelRoot) return;
      const rect = canvas.getBoundingClientRect();
      if (rect.width < 2 || rect.height < 2) return;
      pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(selectableMeshes.concat(jointMarkers), false);
      if (!hits.length) return;
      let current = hits[0].object;
      if (current.userData.structureKey) {
        selectStructure(current.userData.structureKey);
        return;
      }
      while (current && current !== modelRoot) {
        if (structureNodes.has(current.name)) {
          selectStructure(current.name);
          return;
        }
        current = current.parent;
      }
    });
    canvas.addEventListener("pointercancel", () => { down = null; });
  }

  function initViewer() {
    let gl = null;
    try {
      gl = canvas.getContext("webgl2") || canvas.getContext("webgl");
    } catch (error) {
      gl = null;
    }
    if (!gl) {
      setStatus("این مرورگر نمایش سه‌بعدی را پشتیبانی نمی‌کند؛ فهرست ساختارها و توضیحات همچنان قابل استفاده است.", "error");
      return false;
    }

    try {
      renderer = new THREE.WebGLRenderer({
        canvas, antialias:true, alpha:false, powerPreference:"low-power", stencil:false, depth:true
      });
    } catch (error) {
      console.error("Human anatomy renderer initialization failed:", error);
      setStatus("راه‌اندازی نمایشگر سه‌بعدی ممکن نشد. صفحه را دوباره بارگذاری کن.", "error");
      return false;
    }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.4));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;

    scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0b2434);

    const hemi = new THREE.HemisphereLight(0xd5f3ff, 0x132c38, 2.1);
    scene.add(hemi);
    const key = new THREE.DirectionalLight(0xffffff, 3.0);
    key.position.set(-5, 8, 9);
    scene.add(key);
    const fill = new THREE.DirectionalLight(0x62c5ff, 1.5);
    fill.position.set(6, 2, -7);
    scene.add(fill);
    const rim = new THREE.PointLight(0x5de6d1, 1.8, 9);
    rim.position.set(-4, 3, -3);
    scene.add(rim);

    camera = new THREE.PerspectiveCamera(36, 1, 0.005, 30);
    camera.up.set(0, 1, 0);
    controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.055;
    controls.enablePan = false;
    controls.rotateSpeed = 0.62;
    controls.zoomSpeed = 0.72;
    controls.autoRotate = false;
    controls.autoRotateSpeed = 0.38;

    resizeObserver = new ResizeObserver(resize);
    resizeObserver.observe(canvas);
    resize();
    bindCanvasPicking();

    const render = () => {
      frameId = requestAnimationFrame(render);
      if (!renderer || !scene || !camera) return;
      if (controls) controls.update();
      animateHighlight(performance.now());
      renderer.render(scene, camera);
    };
    render();
    return true;
  }

  function bindControls() {
    document.querySelectorAll("[data-system-filter]").forEach(button => {
      button.addEventListener("click", () => {
        activeSystem = button.dataset.systemFilter;
        renderSystemFilters();
        renderStructureList();
      });
    });
    document.querySelectorAll("[data-layer-toggle]").forEach(button => {
      button.addEventListener("click", () => {
        const layer = button.dataset.layerToggle;
        layerState[layer] = !layerState[layer];
        applyLayers();
      });
    });
    document.querySelectorAll("[data-sex-choice]").forEach(button => {
      button.addEventListener("click", () => {
        if (button.dataset.sexChoice !== currentSex) loadModel(button.dataset.sexChoice);
        renderStructureList();
      });
    });
    document.querySelector("[data-human-reset]")?.addEventListener("click", resetView);
    document.querySelector("[data-human-auto-rotate]")?.addEventListener("click", event => {
      if (!controls) return;
      controls.autoRotate = !controls.autoRotate;
      event.currentTarget.setAttribute("aria-pressed", String(controls.autoRotate));
      event.currentTarget.textContent = controls.autoRotate ? "توقف چرخش" : "چرخش خودکار";
    });
    search?.addEventListener("input", renderStructureList);
  }

  async function start() {
    setStatus("در حال آماده‌سازی فهرست ساختارهای بدن…", "loading");
    try {
      const response = await fetch(CATALOG_URL + "?v=0.1.0-20261228", { cache:"force-cache" });
      if (!response.ok) throw new Error("catalog HTTP " + response.status);
      catalog = await response.json();
      catalog = catalog.filter(item => systems.includes(item.system));
      renderSystemFilters();
      renderStructureList();
    } catch (error) {
      console.error("Human anatomy catalog failed:", error);
      setStatus("دریافت فهرست اجزا انجام نشد؛ اتصال اینترنت را بررسی کن.", "error");
      return;
    }

    if (!initViewer()) return;
    loadModel("male");
  }

  bindControls();
  start();

  window.addEventListener("beforeunload", () => {
    if (frameId) cancelAnimationFrame(frameId);
    if (resizeObserver) resizeObserver.disconnect();
    if (controls) controls.dispose();
    disposeModel();
    if (renderer) renderer.dispose();
  });
})();