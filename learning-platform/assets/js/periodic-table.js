import * as THREE from "https://mahyarsoltanian1-creator.github.io/danafaraz/learning-platform/assets/vendor/three/three.module.js";
import { OrbitControls } from "https://mahyarsoltanian1-creator.github.io/danafaraz/learning-platform/assets/vendor/three/addons/controls/OrbitControls.js";

const DATA_URL = new URL("../data/periodic-table-source.json", import.meta.url).href;
const ISOTOPE_URL = new URL("../data/isotopes-2024.json", import.meta.url).href;
const PERSIAN_NAMES = {
1:"هیدروژن",2:"هلیوم",3:"لیتیوم",4:"بریلیم",5:"بور",6:"کربن",7:"نیتروژن",8:"اکسیژن",9:"فلوئور",10:"نئون",
11:"سدیم",12:"منیزیم",13:"آلومینیوم",14:"سیلیسیم",15:"فسفر",16:"گوگرد",17:"کلر",18:"آرگون",19:"پتاسیم",20:"کلسیم",
21:"اسکاندیم",22:"تیتانیوم",23:"وانادیم",24:"کروم",25:"منگنز",26:"آهن",27:"کبالت",28:"نیکل",29:"مس",30:"روی",
31:"گالیم",32:"ژرمانیم",33:"آرسنیک",34:"سلنیم",35:"برم",36:"کریپتون",37:"روبیدیم",38:"استرانسیم",39:"ایتریم",40:"زیرکونیم",
41:"نیوبیم",42:"مولیبدن",43:"تکنسیم",44:"روتنیم",45:"رودیم",46:"پالادیم",47:"نقره",48:"کادمیم",49:"ایندیم",50:"قلع",
51:"آنتیموان",52:"تلوریم",53:"ید",54:"زنون",55:"سزیم",56:"باریم",57:"لانتان",58:"سریم",59:"پرازئودیمیم",60:"نئودیمیم",
61:"پرومتیم",62:"ساماریم",63:"یوروپیم",64:"گادولینیم",65:"تربیم",66:"دیسپروزیم",67:"هولمیم",68:"اربیم",69:"تولیم",70:"ایتربیم",
71:"لوتتیم",72:"هافنیم",73:"تانتال",74:"تنگستن",75:"رنیم",76:"اسمیم",77:"ایریدیم",78:"پلاتین",79:"طلا",80:"جیوه",
81:"تالیم",82:"سرب",83:"بیسموت",84:"پولونیم",85:"استاتین",86:"رادون",87:"فرانسیم",88:"رادیم",89:"اکتینیم",90:"توریم",
91:"پروتاکتینیم",92:"اورانیم",93:"نپتونیم",94:"پلوتونیم",95:"آمریسیم",96:"کوریم",97:"برکلیم",98:"کالیفرنیم",99:"اینشتینیم",100:"فرمیم",
101:"مندلیفیم",102:"نوبلیم",103:"لورنسیم",104:"رادرفوردیم",105:"دوبنیم",106:"سیبورگیم",107:"بوریم",108:"هاسیم",109:"مایتنریم",110:"دارمشتادیم",
111:"رونتگنیم",112:"کوپرنیکیم",113:"نیهونیم",114:"فلروویم",115:"مسکوویم",116:"لیورموریم",117:"تنسین",118:"اوگانسون"
};
const CATEGORY_FA = {
"alkali metal":"فلز قلیایی","alkaline earth metal":"فلز قلیایی خاکی","transition metal":"فلز واسطه",
"post-transition metal":"فلز پس‌واسطه","metalloid":"شبه‌فلز","diatomic nonmetal":"نافلز دواتمی",
"polyatomic nonmetal":"نافلز چنداتمی","noble gas":"گاز نجیب","lanthanide":"لانتانید","actinide":"اکتینید",
"unknown":"دسته‌بندی نامشخص",
"unknown, probably transition metal":"فلز واسطهٔ پیش‌بینی‌شده",
"unknown, probably post-transition metal":"فلز پس‌واسطهٔ پیش‌بینی‌شده",
"unknown, probably metalloid":"شبه‌فلزِ پیش‌بینی‌شده",
"unknown, predicted to be noble gas":"گاز نجیبِ پیش‌بینی‌شده"
};
const CATEGORY_COLORS = {
"alkali metal":"#ca6e62","alkaline earth metal":"#d6a55f","transition metal":"#4e91bc",
"post-transition metal":"#528c8b","metalloid":"#8a85bc","diatomic nonmetal":"#4b9d87",
"polyatomic nonmetal":"#41928c","noble gas":"#6c83b9","lanthanide":"#8e78af","actinide":"#9d705e","unknown":"#61788a",
"unknown, probably transition metal":"#58758c",
"unknown, probably post-transition metal":"#587f83",
"unknown, probably metalloid":"#8175a0",
"unknown, predicted to be noble gas":"#6677ad"
};
const PHASE_FA = {Gas:"گاز",Liquid:"مایع",Solid:"جامد",Unknown:"نامشخص"};
const $ = id => document.getElementById(id);
const fmt = (value, digits = 3) => Number(value).toLocaleString("fa-IR",{maximumFractionDigits:digits});
const superscript = value => String(value).replace(/[0-9]/g, digit => "⁰¹²³⁴⁵⁶⁷⁸⁹"[Number(digit)]);
let elements = [];
let isotopeData = {};
let selectedNumber = 6;
let selectedElement = null;
let selectedIsotope = null;
let atomScene = null;
let atomAnimation = null;
let atomPlaying = !window.matchMedia("(prefers-reduced-motion: reduce)").matches;

function shellDistribution(configuration) {
  const shells = [];
  const matches = String(configuration || "").matchAll(/(\d)([spdf])(\d+)/g);
  for (const match of matches) {
    const n = Number(match[1]);
    shells[n - 1] = (shells[n - 1] || 0) + Number(match[3]);
  }
  while (shells.length && !shells[shells.length - 1]) shells.pop();
  return shells;
}
function categoryFa(category) { return CATEGORY_FA[category] || CATEGORY_FA.unknown; }
function makeCell(element, row, column, inFBlock = false) {
  const button = document.createElement("button");
  button.type = "button";
  button.className = "element-cell cat-" + String(element.category || "unknown").replaceAll(" ","-");
  button.dataset.number = String(element.number);
  button.dataset.category = element.category || "unknown";
  button.dataset.search = [element.number,element.symbol,element.name,PERSIAN_NAMES[element.number]].join(" ").toLowerCase();
  button.style.setProperty("--cell-bg", CATEGORY_COLORS[element.category] || CATEGORY_COLORS.unknown);
  if (!inFBlock) {
    button.style.gridRow = String(row);
    button.style.gridColumn = String(column);
  } else {
    button.style.height = "72px";
  }
  const mass = Number(element.atomicMass);
  button.innerHTML = '<span class="cell-number">' + element.number + '</span><strong class="cell-symbol">' + element.symbol + '</strong><span class="cell-name">' + (PERSIAN_NAMES[element.number] || element.name) + '</span><span class="cell-mass">' + (Number.isFinite(mass) ? fmt(mass,3) : "—") + '</span>';
  button.setAttribute("aria-label", element.number + " " + element.symbol + "، " + (PERSIAN_NAMES[element.number] || element.name));
  button.setAttribute("aria-pressed", String(element.number === selectedNumber));
  button.addEventListener("click", () => selectElement(element.number));
  return button;
}
function buildTable() {
  const main = $("periodic-grid");
  const lanth = $("lanthanide-grid");
  const act = $("actinide-grid");
  main.replaceChildren(); lanth.replaceChildren(); act.replaceChildren();
  elements.forEach(element => {
    const category = element.category || "unknown";
    if (category === "lanthanide") {
      lanth.append(makeCell(element,0,0,true));
    } else if (category === "actinide") {
      act.append(makeCell(element,0,0,true));
    } else if (Number(element.group) && Number(element.period)) {
      main.append(makeCell(element,element.period,element.group,false));
    }
  });
  const placeholders = [
    {row:6,text:"۵۷ تا ۷۱",label:"لانتانیدها"},
    {row:7,text:"۸۹ تا ۱۰۳",label:"اکتینیدها"}
  ];
  placeholders.forEach(item => {
    const node = document.createElement("div");
    node.className = "placeholder";
    node.style.gridRow = String(item.row);
    node.style.gridColumn = "3";
    node.innerHTML = "<strong>" + item.text + "</strong><span>" + item.label + "</span>";
    main.append(node);
  });
  buildFilters();
  applyFilters();
}
function buildFilters() {
  const select = $("category-filter");
  const categories = [...new Set(elements.map(item => item.category || "unknown"))];
  categories.forEach(category => {
    const option = document.createElement("option");
    option.value = category;
    option.textContent = categoryFa(category);
    select.append(option);
  });
  const legend = $("family-legend");
  legend.replaceChildren();
  categories.forEach(category => {
    const item = document.createElement("span");
    const swatch = document.createElement("i");
    swatch.style.background = CATEGORY_COLORS[category] || CATEGORY_COLORS.unknown;
    const label = document.createElement("span");
    label.textContent = categoryFa(category);
    item.append(swatch,label);
    legend.append(item);
  });
}
function applyFilters() {
  const query = $("element-search").value.trim().toLocaleLowerCase();
  const category = $("category-filter").value;
  document.querySelectorAll(".element-cell").forEach(cell => {
    const matchesText = !query || cell.dataset.search.includes(query);
    const matchesCategory = category === "all" || cell.dataset.category === category;
    cell.classList.toggle("is-dimmed", !(matchesText && matchesCategory));
  });
  const matches = elements.filter(element => {
    const queryText = [element.number,element.symbol,element.name,PERSIAN_NAMES[element.number]].join(" ").toLocaleLowerCase();
    return (!query || queryText.includes(query)) && (category === "all" || element.category === category);
  }).length;
  $("table-hint").textContent = query || category !== "all"
    ? fmt(matches,0) + " عنصر با فیلتر فعلی مطابقت دارد. برای دیدن عنصر انتخابی، خانهٔ روشن را انتخاب کن."
    : "در موبایل، جدول را به چپ و راست بکش. برای پیدا کردن سریع عنصر از جست‌وجو استفاده کن.";
}
function configWithSuperscripts(configuration) {
  return String(configuration || "").replace(/(\d)([spdf])(\d+)/g, (_,n,orbital,count) => n + orbital + superscript(count));
}
function getIsotopeOptions(element) {
  const listed = isotopeData[String(element.number)];
  if (Array.isArray(listed) && listed.length) return listed;
  const referenceMass = Math.max(element.number,Math.round(Number(element.atomicMass) || element.number));
  return [{a:referenceMass,abundance:null,reference:true,fallback:true}];
}
function isotopeAbundanceScore(isotope) {
  if (Array.isArray(isotope.abundance)) return (isotope.abundance[0] + isotope.abundance[1]) / 2;
  return Number.isFinite(isotope.abundance) ? isotope.abundance : -1;
}
function chooseDefaultIsotope(element) {
  const options = getIsotopeOptions(element);
  return options.reduce((best,current) => isotopeAbundanceScore(current) > isotopeAbundanceScore(best) ? current : best,options[0]);
}
function formatAbundance(isotope) {
  if (isotope.abundance === null || isotope.abundance === undefined) return "";
  if (Array.isArray(isotope.abundance)) {
    return fmt(isotope.abundance[0],5) + " تا " + fmt(isotope.abundance[1],5) + "٪";
  }
  return fmt(isotope.abundance,5) + "٪";
}
function isotopeAbundanceLabel(isotope) {
  if (isotope.abundance === null || isotope.abundance === undefined) {
    return isotope.fallback ? "عدد جرمی مرجع؛ فراوانی طبیعی ثبت نشده" : "فراوانی طبیعی گزارش نشده";
  }
  return (Array.isArray(isotope.abundance) ? "دامنهٔ نماینده: " : "فراوانی نماینده: ") + formatAbundance(isotope);
}
function updateDetails(element,isotopeRecord = selectedIsotope) {
  const isotope = isotopeRecord || chooseDefaultIsotope(element);
  const shells = shellDistribution(element.electronConfiguration);
  const name = PERSIAN_NAMES[element.number] || element.name;
  const protonCount = element.number;
  const neutronCount = Number(isotope.a) - protonCount;
  const electronCount = protonCount;
  const massNumber = Number(isotope.a);

  $("detail-number").textContent = fmt(element.number,0);
  $("detail-symbol").textContent = element.symbol;
  $("detail-category").textContent = categoryFa(element.category);
  $("detail-name").textContent = name;
  $("detail-en").textContent = element.name;
  $("detail-summary").textContent = buildSummary(element);
  $("fact-number").textContent = fmt(element.number,0);
  $("fact-mass").textContent = fmt(element.atomicMass,4);
  $("fact-group").textContent = element.group ? fmt(element.group,0) : "—";
  $("fact-period").textContent = element.period ? fmt(element.period,0) : "—";
  $("fact-phase").textContent = PHASE_FA[element.phase] || "نامشخص";
  $("fact-protons").textContent = fmt(protonCount,0);
  $("fact-neutrons").textContent = fmt(neutronCount,0);
  $("fact-electrons").textContent = fmt(electronCount,0);
  $("fact-mass-number").textContent = fmt(massNumber,0);
  $("electron-config").textContent = configWithSuperscripts(element.electronConfiguration).replace(/\s+/g," ");

  const shellList = $("shell-list");
  shellList.replaceChildren();
  shells.forEach((count,index) => {
    const item = document.createElement("div");
    item.className = "shell-item";
    const label = document.createElement("span");
    label.className = "shell-label";
    label.textContent = ["K","L","M","N","O","P","Q"][index] || String(index+1);
    const bar = document.createElement("span");
    bar.className = "shell-bar";
    const fill = document.createElement("i");
    fill.style.width = (Math.min(1,count/[2,8,18,32,32,18,8][index] || 1)*100) + "%";
    bar.append(fill);
    const number = document.createElement("strong");
    number.className = "shell-count";
    number.textContent = String(count);
    item.append(label,bar,number);
    shellList.append(item);
  });

  const isotopeList = $("isotope-list");
  isotopeList.replaceChildren();
  getIsotopeOptions(element).forEach(option => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "isotope-option";
    button.setAttribute("aria-pressed",String(Number(option.a) === massNumber));
    button.setAttribute("aria-label",element.name + "-" + option.a + "، " + isotopeAbundanceLabel(option));
    const label = document.createElement("span");
    label.className = "isotope-label";
    const symbol = document.createElement("strong");
    symbol.className = "isotope-symbol";
    symbol.textContent = superscript(option.a) + element.symbol;
    const abundance = document.createElement("span");
    abundance.className = "isotope-abundance";
    abundance.textContent = isotopeAbundanceLabel(option);
    label.append(symbol,abundance);
    const mass = document.createElement("span");
    mass.className = "isotope-mass";
    mass.textContent = "A " + fmt(option.a,0);
    button.append(label,mass);
    button.addEventListener("click",() => selectIsotope(option.a));
    isotopeList.append(button);
  });

  const abundanceText = isotope.abundance === null || isotope.abundance === undefined
    ? (isotope.fallback
      ? "این عنصر در جدول فراوانی‌های طبیعی CIAAW رکورد ایزوتوپی ندارد؛ عدد جرمی نمایشی از مقدار مرجع جدول عنصر گرفته شده است."
      : "برای این ایزوتوپ، CIAAW عدد جرمی نماینده را نشان می‌دهد اما فراوانی طبیعیِ نماینده‌ای گزارش نمی‌کند.")
    : "فراوانی ایزوتوپیِ نماینده در جدول CIAAW 2024: " + formatAbundance(isotope) + ". دامنه‌ها می‌توانند با منشأ نمونه تغییر کنند.";
  $("isotope-selection-note").textContent = abundanceText;
  $("nucleus-note").textContent = "ایزوتوپ " + superscript(massNumber) + element.symbol + ": هسته از " + fmt(protonCount,0) + " پروتون و " + fmt(neutronCount,0) + " نوترون ساخته شده است (A = Z + N). اتم خنثیِ آن " + fmt(electronCount,0) + " الکترون دارد. هر کره یک نوکلئون را نشان می‌دهد؛ اندازه‌ها و فاصله‌ها در مقیاس واقعی نیستند.";
}
function buildSummary(element) {
  const phase = PHASE_FA[element.phase] || "نامشخص";
  const family = categoryFa(element.category);
  return (PERSIAN_NAMES[element.number] || element.name) + " در گروه " + (element.group || "نامشخص") + " و دورهٔ " + (element.period || "نامشخص") + " جدول تناوبی قرار دارد. این عنصر در خانوادهٔ «" + family + "» است و در دمای اتاق معمولاً حالت " + phase + " دارد.";
}
function selectElement(number) {
  const element = elements.find(item => item.number === Number(number));
  if (!element) return;
  selectedNumber = element.number;
  selectedElement = element;
  selectedIsotope = chooseDefaultIsotope(element);
  document.querySelectorAll(".element-cell").forEach(cell => cell.setAttribute("aria-pressed",String(Number(cell.dataset.number) === selectedNumber)));
  updateDetails(element,selectedIsotope);
  if (atomScene) atomScene.build(element,selectedIsotope);
}
function selectIsotope(massNumber) {
  if (!selectedElement) return;
  const isotope = getIsotopeOptions(selectedElement).find(option => Number(option.a) === Number(massNumber));
  if (!isotope) return;
  selectedIsotope = isotope;
  updateDetails(selectedElement,selectedIsotope);
  if (atomScene) atomScene.build(selectedElement,selectedIsotope);
}

function fibonacciPositions(count, radius, seed) {
  const positions = [];
  const golden = Math.PI * (3 - Math.sqrt(5));
  let state = seed >>> 0;
  const random = () => { state = (state * 1664525 + 1013904223) >>> 0; return state / 4294967296; };
  for (let i=0;i<count;i++) {
    const y = 1 - (i/(Math.max(1,count-1)))*2;
    const ring = Math.sqrt(Math.max(0,1-y*y));
    const theta = golden*i + random()*.32;
    const r = radius * Math.cbrt(.18 + random()*.82);
    positions.push(new THREE.Vector3(Math.cos(theta)*ring*r,y*r,Math.sin(theta)*ring*r));
  }
  return positions;
}
function createParticleMesh(count, radius, color, emissive, positions) {
  const geometry = new THREE.SphereGeometry(radius,12,10);
  const material = new THREE.MeshStandardMaterial({color,emissive,emissiveIntensity:.28,roughness:.34,metalness:.12});
  const mesh = new THREE.InstancedMesh(geometry,material,count);
  const matrix = new THREE.Matrix4();
  const rotation = new THREE.Quaternion();
  const scale = new THREE.Vector3(1,1,1);
  positions.forEach((position,index) => {
    matrix.compose(position,rotation,scale);
    mesh.setMatrixAt(index,matrix);
  });
  mesh.instanceMatrix.needsUpdate = true;
  mesh.computeBoundingSphere();
  return mesh;
}
function createAtomViewer() {
  const canvas = $("atom-canvas");
  const status = $("render-status");
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:"low-power",stencil:false});
  } catch (error) {
    status.textContent = "نمای سه‌بعدی در این مرورگر در دسترس نیست.";
    return null;
  }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1,1.35));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;
  renderer.shadowMap.enabled = false;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x071b2b);
  const camera = new THREE.PerspectiveCamera(36,1,.05,160);
  const controls = new OrbitControls(camera,canvas);
  controls.enableDamping = true;
  controls.dampingFactor = .055;
  controls.enablePan = false;
  controls.autoRotate = true;
  controls.autoRotateSpeed = .38;
  const ambient = new THREE.HemisphereLight(0xd8f4ff,0x0b263a,2.1); scene.add(ambient);
  const key = new THREE.DirectionalLight(0xffffff,3.0); key.position.set(-5,7,9); scene.add(key);
  const fill = new THREE.DirectionalLight(0x4abde8,1.5); fill.position.set(6,1,-7); scene.add(fill);
  const rim = new THREE.PointLight(0x5de6d1,2.0,28); rim.position.set(-4,3,-4); scene.add(rim);
  const starPositions = [];
  let seed = 92471;
  for(let i=0;i<320;i++){
    seed = (seed*1664525+1013904223)>>>0;
    const a=seed/4294967296*Math.PI*2;
    seed = (seed*1664525+1013904223)>>>0;
    const z=(seed/4294967296)*2-1;
    const r=7+((i%7)*.7);
    const planar=Math.sqrt(1-z*z);
    starPositions.push(Math.cos(a)*planar*r,z*r,Math.sin(a)*planar*r);
  }
  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute("position",new THREE.Float32BufferAttribute(starPositions,3));
  const stars = new THREE.Points(starGeo,new THREE.PointsMaterial({color:0x79c6dc,size:.035,transparent:true,opacity:.6,depthWrite:false}));
  scene.add(stars);
  const root = new THREE.Group(); scene.add(root);
  let electronMesh = null;
  let electronRecords = [];
  let activeElement = null;
  let elapsed = 0;
  let lastTime = performance.now();
  const electronPosition = new THREE.Vector3();
  let baseCamera = new THREE.Vector3();
  let baseTarget = new THREE.Vector3();
  const dummy = new THREE.Object3D();
  const electronGeo = new THREE.SphereGeometry(.068,18,14);
  const electronMat = new THREE.MeshStandardMaterial({color:0x9befff,emissive:0x39c5ef,emissiveIntensity:1.25,roughness:.18,metalness:.05});
  function clearRoot() {
    while(root.children.length){
      const child=root.children[root.children.length-1];
      root.remove(child);
      child.traverse?.(obj=>{
        if(obj.geometry && obj.geometry !== electronGeo) obj.geometry.dispose();
        if(obj.material){const mats=Array.isArray(obj.material)?obj.material:[obj.material];mats.forEach(mat=>{if(mat!==electronMat)mat.dispose();});}
      });
    }
    electronMesh=null;electronRecords=[];
  }
  function build(element,isotope) {
    activeElement = element;
    clearRoot();
    const z = element.number;
    const massNumber = Math.max(z,Math.round(Number(isotope?.a)||Number(element.atomicMass)||z));
    const neutronCount = massNumber-z;
    const totalNucleons = z+neutronCount;
    const nucleusRadius = .26 + Math.cbrt(totalNucleons)*.052;
    const particleRadius = Math.max(.035,Math.min(.075,.43/Math.cbrt(totalNucleons)));
    const positions = fibonacciPositions(totalNucleons,nucleusRadius,element.number*173+91);
    const protons = positions.slice(0,z);
    const neutrons = positions.slice(z);
    const protonMesh = createParticleMesh(z,particleRadius,0xff806d,0x7d1d1b,protons);
    protonMesh.name = "Protons";
    root.add(protonMesh);
    if(neutrons.length){
      const neutronMesh = createParticleMesh(neutrons.length,particleRadius,0x68aee7,0x143c73,neutrons);
      neutronMesh.name = "Neutrons";
      root.add(neutronMesh);
    }
    const nucleusHalo = new THREE.Mesh(new THREE.SphereGeometry(nucleusRadius*1.14,32,24),new THREE.MeshBasicMaterial({color:0x62d8ef,transparent:true,opacity:.055,side:THREE.BackSide,depthWrite:false}));
    root.add(nucleusHalo);
    const shells = shellDistribution(element.electronConfiguration);
    const maxShell = Math.max(1,shells.length);
    const electronCount = shells.reduce((sum,value)=>sum+value,0);
    const records = [];
    const orbitMaterial = new THREE.LineBasicMaterial({color:0x65c9de,transparent:true,opacity:.36});
    const orbitPoints = 128;
    let electronIndex = 0;
    for(let shell=0;shell<maxShell;shell++){
      const count = shells[shell] || 0;
      if(!count) continue;
      const radius = nucleusRadius + .75 + shell*.58;
      const normal = new THREE.Vector3(
        Math.sin(shell*1.17+.55)*.48,
        Math.cos(shell*.82+.4)*.52,
        1
      ).normalize();
      const plane = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,0,1),normal);
      const points=[];
      for(let j=0;j<=orbitPoints;j++){
        const angle=j/orbitPoints*Math.PI*2;
        const p=new THREE.Vector3(Math.cos(angle)*radius,Math.sin(angle)*radius,0).applyQuaternion(plane);
        points.push(p);
      }
      const orbitGeo=new THREE.BufferGeometry().setFromPoints(points);
      const orbit=new THREE.LineLoop(orbitGeo,orbitMaterial.clone());
      root.add(orbit);
      for(let i=0;i<count;i++){
        records.push({radius:radius,angle:(i/count)*Math.PI*2+shell*.41, speed:(shell%2===0?1:-1)*(.72+1.5/(shell+1)), plane:plane});
        electronIndex++;
      }
    }
    if(electronIndex !== electronCount){
      console.warn("Electron shell total differs from atomic number",element.symbol,electronIndex,electronCount,z);
    }
    if(electronCount){
      electronMesh = new THREE.InstancedMesh(electronGeo,electronMat,electronCount);
      electronMesh.name = "Electrons";
      electronMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      root.add(electronMesh);
      electronRecords = records;
      updateElectrons(0);
    }
    const outerRadius = nucleusRadius + .75 + (maxShell-1)*.58;
    const distance = Math.max(5.3,(outerRadius+1.15)/Math.tan(THREE.MathUtils.degToRad(camera.fov*.5)));
    camera.position.set(distance*.12,distance*.06,distance);
    camera.near = Math.max(.03,distance/150);
    camera.far = Math.max(100,distance*8);
    camera.updateProjectionMatrix();
    controls.target.set(0,0,0);
    controls.minDistance = Math.max(3,outerRadius*.72);
    controls.maxDistance = distance*2.7;
    controls.update();
    baseCamera.copy(camera.position);
    baseTarget.copy(controls.target);
    $("detail-number").textContent = fmt(z,0);
    status.classList.add("hidden");
    canvas.dataset.loaded = "true";
    canvas.dataset.element = String(z);
    canvas.dataset.electronCount = String(electronCount);
    canvas.dataset.protons = String(z);
    canvas.dataset.neutrons = String(neutronCount);
    canvas.dataset.massNumber = String(massNumber);
    canvas.dataset.isotope = element.symbol + "-" + String(massNumber);
    canvas.dataset.shells = shells.join(",");
    const isotopeBadge = $("atom-isotope-badge");
    if (isotopeBadge) isotopeBadge.textContent = superscript(massNumber) + element.symbol;
    canvas.setAttribute("aria-label","مدل سه‌بعدی آموزشی ایزوتوپ " + massNumber + " " + element.name);
    return true;
  }
  function updateElectrons(delta) {
    if(!electronMesh || !electronRecords.length) return;
    if(atomPlaying) elapsed += delta;
    electronRecords.forEach((record,index)=>{
      const angle = record.angle + (atomPlaying ? elapsed*record.speed : 0);
      electronPosition.set(Math.cos(angle)*record.radius,Math.sin(angle)*record.radius,0).applyQuaternion(record.plane);
      dummy.position.copy(electronPosition);
      const pulse = 1 + .08*Math.sin(elapsed*2.6+index*.8);
      dummy.scale.setScalar(pulse);
      dummy.updateMatrix();
      electronMesh.setMatrixAt(index,dummy.matrix);
    });
    electronMesh.instanceMatrix.needsUpdate = true;
  }
  function resize() {
    const rect=canvas.getBoundingClientRect();
    if(rect.width<2 || rect.height<2) return;
    renderer.setSize(rect.width,rect.height,false);
    camera.aspect=rect.width/rect.height;
    camera.updateProjectionMatrix();
  }
  const resizeObserver=new ResizeObserver(resize);
  resizeObserver.observe(canvas);
  window.addEventListener("resize",resize,{passive:true});
  function animate(now) {
    if(document.hidden){lastTime=now;requestAnimationFrame(animate);return;}
    const delta=Math.min(.04,Math.max(0,(now-lastTime)/1000));
    lastTime=now;
    updateElectrons(delta);
    controls.update();
    renderer.render(scene,camera);
    requestAnimationFrame(animate);
  }
  requestAnimationFrame(animate);
  $("toggle-electrons").addEventListener("click",event=>{
    atomPlaying=!atomPlaying;
    const button=event.currentTarget;
    button.setAttribute("aria-pressed",String(atomPlaying));
    button.textContent=atomPlaying?"توقف حرکت الکترون‌ها":"ادامهٔ حرکت الکترون‌ها";
  });
  $("reset-camera").addEventListener("click",()=>{
    camera.position.copy(baseCamera);
    controls.target.copy(baseTarget);
    controls.update();
  });
  resize();
  status.textContent="مدل سه‌بعدی آماده است.";
  status.classList.add("hidden");
  return {build};
}

async function init() {
  try {
    const [response,isotopeResponse] = await Promise.all([
      fetch(DATA_URL,{cache:"force-cache"}),
      fetch(ISOTOPE_URL,{cache:"force-cache"})
    ]);
    if(!response.ok) throw new Error("دادهٔ عناصر: HTTP "+response.status);
    if(!isotopeResponse.ok) throw new Error("دادهٔ ایزوتوپ‌ها: HTTP "+isotopeResponse.status);
    [elements,isotopeData] = await Promise.all([response.json(),isotopeResponse.json()]);
    if(!Array.isArray(elements) || elements.length !== 118) throw new Error("دادهٔ ۱۱۸ عنصر کامل نیست.");
    if(!isotopeData || typeof isotopeData !== "object") throw new Error("دادهٔ ایزوتوپ‌ها معتبر نیست.");
    elements.sort((a,b)=>a.number-b.number);
    elements.forEach(element=>{
      const shells=shellDistribution(element.electronConfiguration);
      const total=shells.reduce((sum,count)=>sum+count,0);
      if(total !== element.number) console.warn("Electron configuration check:",element.symbol,total,element.number);
    });
    buildTable();
    $("element-search").addEventListener("input",applyFilters);
    $("category-filter").addEventListener("change",applyFilters);
    $("clear-search").addEventListener("click",()=>{
      $("element-search").value="";
      $("category-filter").value="all";
      applyFilters();
      $("element-search").focus();
    });
    atomScene=createAtomViewer();
    selectElement(selectedNumber);
  } catch(error) {
    console.error("Periodic table failed to initialize:",error);
    $("render-status").textContent="بارگذاری داده‌ها انجام نشد. صفحه را دوباره بارگذاری کن.";
    $("table-hint").textContent="خطا در خواندن دادهٔ عناصر: "+error.message;
  }
}
init();

[executed on device: ms (9749a580-70e6-4e32-a6f5-3c5f5eb1a288)]