import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";

(() => {
  "use strict";

  const canvas = document.getElementById("anatomy-canvas");
  const status = document.getElementById("anatomy-status");
  if (!canvas || !status) return;

  const organs = {
    brain: {
      group: "Organ_Brain", name: "مغز", icon: "🧠", system: "دستگاه عصبی",
      description: "مغز مرکز اصلی پردازش اطلاعات عصبی است. پیام‌های حسی را دریافت و تفسیر می‌کند و در هماهنگی حرکت، رفتار و بسیاری از فعالیت‌های بدن نقش دارد.",
      function: "هماهنگی فعالیت‌های بدن، پردازش اطلاعات حسی و کنترل پاسخ‌های عصبی.",
      note: "در قورباغه نیز مانند دیگر مهره‌داران، مغز بخشی از دستگاه عصبی مرکزی است."
    },
    heart: {
      group: "Organ_Heart", name: "قلب", icon: "❤️", system: "دستگاه گردش خون",
      description: "قلب قورباغهٔ بالغ سه حفره دارد: دو دهلیز و یک بطن. خون از راه رگ‌ها به قلب بازمی‌گردد و سپس برای گردش در بدن و اندام‌های تنفسی پمپ می‌شود.",
      function: "ایجاد فشار برای به‌حرکت‌درآوردن خون و رساندن اکسیژن و مواد موردنیاز به بافت‌ها.",
      note: "مدل، شکل و جایگاه قلب را به‌صورت شماتیک نشان می‌دهد؛ مسیر واقعی گردش خون پیچیده‌تر است."
    },
    lungs: {
      group: "Organ_Lungs", name: "شش‌ها", icon: "🫁", system: "دستگاه تنفس",
      description: "شش‌ها اندام‌های تنفسی‌ای هستند که در آن‌ها اکسیژن وارد خون و بخشی از کربن‌دی‌اکسید از خون خارج می‌شود. در قورباغه، پوست مرطوب نیز در تبادل گازها نقش مهمی دارد.",
      function: "تبادل گازهای تنفسی میان هوا و خون.",
      note: "تنفس قورباغه فقط به شش‌ها وابسته نیست؛ تنفس پوستی نیز اهمیت دارد."
    },
    liver: {
      group: "Organ_Liver", name: "کبد", icon: "🟤", system: "گوارش و سوخت‌وساز",
      description: "کبد اندامی بزرگ است که در ساخت صفرا، ذخیره و آزادسازی برخی مواد غذایی و تنظیم فرایندهای سوخت‌وساز نقش دارد.",
      function: "کمک به هضم چربی‌ها از راه صفرا و تنظیم بخشی از سوخت‌وساز بدن.",
      note: "کبد فقط یک اندام گوارشی نیست؛ در تنظیم شیمیایی محیط داخلی بدن نیز نقش دارد."
    },
    esophagus: {
      group: "Organ_Esophagus", name: "مری", icon: "〰️", system: "دستگاه گوارش",
      description: "مری لوله‌ای عضلانی است که حلق را به معده متصل می‌کند. غذا با حرکت‌های هماهنگ دیوارهٔ آن به سمت معده جابه‌جا می‌شود.",
      function: "انتقال غذا از دهان و حلق به معده.",
      note: "حرکت غذا در مری با فرایندی به نام حرکات دودی یا پریستالسیس انجام می‌شود."
    },
    stomach: {
      group: "Organ_Stomach", name: "معده", icon: "🟠", system: "دستگاه گوارش",
      description: "معده غذا را به‌طور موقت نگه می‌دارد و با انقباض عضلات و ترشحات گوارشی، آن را مخلوط و برای ادامهٔ هضم آماده می‌کند.",
      function: "ذخیرهٔ کوتاه‌مدت، مخلوط‌کردن غذا و آغاز بخش‌هایی از هضم شیمیایی.",
      note: "غذا پس از معده وارد روده می‌شود تا هضم و جذب ادامه پیدا کند."
    },
    kidneys: {
      group: "Organ_Kidneys", name: "کلیه‌ها", icon: "🫘", system: "دستگاه دفع و تنظیم آب",
      description: "کلیه‌ها خون را پالایش می‌کنند و در تنظیم مقدار آب و یون‌های بدن نقش دارند. مواد دفعی از راه ادرار از بدن خارج می‌شوند.",
      function: "تصفیهٔ خون، دفع مواد زاید و کمک به حفظ تعادل آب و نمک‌ها.",
      note: "کلیه‌ها علاوه بر دفع مواد زاید، در ثابت نگه‌داشتن شرایط داخلی بدن نقش تنظیمی دارند."
    },
    intestines: {
      group: "Organ_Intestines", name: "روده‌ها", icon: "➰", system: "دستگاه گوارش",
      description: "در رودهٔ باریک، هضم غذا کامل‌تر می‌شود و مواد غذایی قابل‌جذب وارد بدن می‌شوند. رودهٔ بزرگ نیز در جذب آب و شکل‌گیری مواد دفعی نقش دارد.",
      function: "ادامهٔ هضم، جذب مواد غذایی و بازجذب بخشی از آب.",
      note: "در این مدل، رودهٔ باریک و بخش انتهایی روده برای واضح‌ترشدن مسیر، با هم نمایش داده شده‌اند."
    },
    cloaca: {
      group: "Organ_Cloaca", name: "کلوآک", icon: "🔹", system: "دستگاه‌های دفع و تولیدمثل",
      description: "کلوآک محفظه‌ای مشترک در انتهای بدن بسیاری از دوزیستان و دیگر مهره‌داران است. مجراهای گوارشی، ادراری و تولیدمثلی به آن راه پیدا می‌کنند.",
      function: "دریافت و عبور مواد دفعی و محصولات دستگاه تولیدمثل.",
      note: "کلوآک در همهٔ مهره‌داران وجود ندارد؛ در قورباغه یکی از ویژگی‌های مهم ساختمان بدن است."
    },
    skin: {
      group: "Skin_Body", name: "پوست", icon: "🟢", system: "پوشش بدن",
      description: "پوست قورباغه نازک، مرطوب و نسبتاً نفوذپذیر است. این پوشش از بدن محافظت می‌کند و در تبادل آب و گازهای تنفسی نیز نقش دارد.",
      function: "پوشش و حفاظت بدن، کمک به تنفس پوستی و تبادل آب با محیط.",
      note: "خشک‌شدن پوست می‌تواند تبادل گازها را دشوار کند؛ به همین دلیل رطوبت برای بسیاری از دوزیستان اهمیت دارد."
    }
  };

  const buttons = [...document.querySelectorAll("[data-organ-id]")];
  const info = {
    icon: document.getElementById("organ-icon"),
    system: document.getElementById("organ-system"),
    name: document.getElementById("organ-name"),
    description: document.getElementById("organ-description"),
    function: document.getElementById("organ-function"),
    note: document.getElementById("organ-note")
  };

  let renderer = null;
  let scene = null;
  let camera = null;
  let controls = null;
  let modelRoot = null;
  let baseCamera = null;
  let baseTarget = null;
  let resizeObserver = null;
  let animationFrame = 0;
  let selectedId = "heart";
  let skinVisible = true;
  let organsVisible = true;
  let hitMeshes = [];
  let groups = new Map();
  let highlightedMaterials = [];

  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  const reducedMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;

  function setStatus(message, state = "info") {
    status.textContent = message;
    status.dataset.state = state;
    status.classList.toggle("is-hidden", state === "ready");
  }

  function getGroupOwner(object) {
    let current = object;
    while (current && current !== modelRoot) {
      if (current.name === "Skin_Body" || current.name?.startsWith("Organ_")) return current;
      current = current.parent;
    }
    return null;
  }

  function prepareMaterials(root) {
    root.traverse(object => {
      if (!object.isMesh) return;
      object.frustumCulled = true;
      const owner = getGroupOwner(object);
      if (owner?.name?.startsWith("Organ_")) hitMeshes.push(object);

      const originalMaterials = Array.isArray(object.material) ? object.material : [object.material];
      const cloned = originalMaterials.map(material => {
        const copy = material.clone();
        if (copy.emissive) {
          copy.emissive = new THREE.Color(0x000000);
          copy.emissiveIntensity = 0;
        }
        if (copy.roughness !== undefined) copy.roughness = Math.max(0.18, copy.roughness);
        return copy;
      });
      object.material = Array.isArray(object.material) ? cloned : cloned[0];
    });
  }

  function fitCamera() {
    if (!modelRoot) return;
    modelRoot.updateMatrixWorld(true);
    const bounds = new THREE.Box3().setFromObject(modelRoot);
    const size = bounds.getSize(new THREE.Vector3());
    const center = bounds.getCenter(new THREE.Vector3());
    const maxDimension = Math.max(size.x, size.y, size.z, 1);
    const fitDistance = (maxDimension * 0.5) / Math.tan(THREE.MathUtils.degToRad(camera.fov * 0.5));
    const distance = fitDistance * 1.28;
    const direction = new THREE.Vector3(0.06, 0.14, 1).normalize();

    camera.position.copy(center).addScaledVector(direction, distance);
    camera.near = Math.max(0.02, distance / 100);
    camera.far = Math.max(100, distance * 12);
    camera.updateProjectionMatrix();
    controls.target.copy(center);
    controls.minDistance = maxDimension * 0.55;
    controls.maxDistance = maxDimension * 5.2;
    controls.update();

    baseCamera = camera.position.clone();
    baseTarget = controls.target.clone();
  }

  function setHighlight() {
    const selectedGroup = organs[selectedId]?.group;
    highlightedMaterials = [];

    modelRoot?.traverse(object => {
      if (!object.isMesh || !object.material) return;
      const owner = getGroupOwner(object);
      const active = Boolean(selectedGroup && owner?.name === selectedGroup);
      const materials = Array.isArray(object.material) ? object.material : [object.material];

      materials.forEach(material => {
        if (!material.emissive) return;
        if (active) {
          // A vivid blue base; the render loop gently breathes its intensity.
          material.emissive.set(0x087dff);
          material.emissiveIntensity = reducedMotion ? 1.35 : 0.72;
          highlightedMaterials.push(material);
        } else {
          material.emissive.set(0x000000);
          material.emissiveIntensity = 0;
        }
      });
    });
  }

  function animateHighlight(nowMs) {
    if (!highlightedMaterials.length) return;

    // One smooth, soft pulse every 2.8 seconds (about 0.36 Hz).
    // No abrupt on/off flashing; honor the operating system's reduced-motion setting.
    const wave = reducedMotion
      ? 0.5
      : 0.5 - 0.5 * Math.cos((nowMs / 2800) * Math.PI * 2);
    const intensity = reducedMotion ? 1.35 : 0.72 + wave * 1.68;

    highlightedMaterials.forEach(material => {
      material.emissiveIntensity = intensity;
    });

    // A small observable value also makes the animation easier to verify in QA.
    canvas.dataset.highlightIntensity = intensity.toFixed(2);
  }

  function selectOrgan(id) {
    const entry = organs[id];
    if (!entry) return;
    selectedId = id;
    info.icon.textContent = entry.icon;
    info.system.textContent = entry.system;
    info.name.textContent = entry.name;
    info.description.textContent = entry.description;
    info.function.textContent = entry.function;
    info.note.textContent = entry.note;
    buttons.forEach(button => button.setAttribute("aria-pressed", String(button.dataset.organId === id)));
    setHighlight();
  }

  function setLayerVisibility() {
    const skin = groups.get("Skin_Body");
    if (skin) skin.visible = skinVisible;

    groups.forEach((object, name) => {
      if (name.startsWith("Organ_")) object.visible = organsVisible;
    });

    const skinButton = document.querySelector('[data-layer-toggle="skin"]');
    const organButton = document.querySelector('[data-layer-toggle="organs"]');
    if (skinButton) skinButton.setAttribute("aria-pressed", String(skinVisible));
    if (organButton) organButton.setAttribute("aria-pressed", String(organsVisible));
    buttons.forEach(button => {
      if (button.dataset.organId === "skin") button.disabled = !skinVisible;
      else button.disabled = !organsVisible;
    });
  }

  function selectFromCanvas(event) {
    if (!modelRoot || !hitMeshes.length) return;
    const rect = canvas.getBoundingClientRect();
    if (rect.width < 2 || rect.height < 2) return;
    pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(pointer, camera);
    const hits = raycaster.intersectObjects(hitMeshes, false);
    if (!hits.length) return;

    const owner = getGroupOwner(hits[0].object);
    if (!owner) return;
    const match = Object.entries(organs).find(([, value]) => value.group === owner.name);
    if (match) selectOrgan(match[0]);
  }

  function bindCanvasPicking() {
    let down = null;
    canvas.addEventListener("pointerdown", event => {
      down = { x: event.clientX, y: event.clientY, id: event.pointerId };
    });
    canvas.addEventListener("pointerup", event => {
      if (!down || down.id !== event.pointerId) return;
      const distance = Math.hypot(event.clientX - down.x, event.clientY - down.y);
      if (distance < 7) selectFromCanvas(event);
      down = null;
    });
    canvas.addEventListener("pointercancel", () => { down = null; });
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
    const autoButton = document.querySelector("[data-auto-rotate]");
    if (autoButton) {
      autoButton.setAttribute("aria-pressed", "false");
      autoButton.textContent = "چرخش خودکار";
    }
  }

  function bindControls() {
    buttons.forEach(button => {
      button.addEventListener("click", () => selectOrgan(button.dataset.organId));
    });

    document.querySelector('[data-layer-toggle="skin"]')?.addEventListener("click", () => {
      skinVisible = !skinVisible;
      setLayerVisibility();
    });
    document.querySelector('[data-layer-toggle="organs"]')?.addEventListener("click", () => {
      organsVisible = !organsVisible;
      setLayerVisibility();
    });
    document.querySelector("[data-reset-view]")?.addEventListener("click", resetView);
    document.querySelector("[data-auto-rotate]")?.addEventListener("click", event => {
      if (!controls) return;
      controls.autoRotate = !controls.autoRotate;
      event.currentTarget.setAttribute("aria-pressed", String(controls.autoRotate));
      event.currentTarget.textContent = controls.autoRotate ? "توقف چرخش" : "چرخش خودکار";
    });
  }

  function initViewer() {
    let gl = null;
    try {
      gl = canvas.getContext("webgl2") || canvas.getContext("webgl");
    } catch (error) {
      gl = null;
    }
    if (!gl) {
      setStatus("مرورگر یا دستگاه، نمایش سه‌بعدی را پشتیبانی نمی‌کند. از فهرست اجزا و توضیحات استفاده کن.", "error");
      return;
    }

    try {
      renderer = new THREE.WebGLRenderer({
        canvas,
        antialias: true,
        alpha: false,
        powerPreference: "low-power",
        stencil: false,
        depth: true
      });
    } catch (error) {
      console.error("Anatomy renderer initialization failed:", error);
      setStatus("راه‌اندازی نمایشگر سه‌بعدی ممکن نشد؛ صفحه را دوباره بارگذاری کن.", "error");
      return;
    }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;

    scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0b2434);

    const hemi = new THREE.HemisphereLight(0xd5f3ff, 0x132c38, 2.15);
    scene.add(hemi);
    const key = new THREE.DirectionalLight(0xffffff, 3.15);
    key.position.set(-5, 8, 9);
    scene.add(key);
    const fill = new THREE.DirectionalLight(0x62c5ff, 1.55);
    fill.position.set(6, 2, -7);
    scene.add(fill);
    const rim = new THREE.PointLight(0x5de6d1, 1.9, 18);
    rim.position.set(-4, 3, -3);
    scene.add(rim);

    camera = new THREE.PerspectiveCamera(36, 1, 0.05, 120);
    camera.up.set(0, 1, 0);
    controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.055;
    controls.enablePan = false;
    controls.rotateSpeed = 0.62;
    controls.zoomSpeed = 0.72;
    controls.autoRotate = false;
    controls.autoRotateSpeed = 0.42;

    resizeObserver = new ResizeObserver(resize);
    resizeObserver.observe(canvas);
    resize();
    bindCanvasPicking();

    setStatus("در حال بارگذاری مدل سه‌بعدی قورباغه…", "loading");
    const loader = new GLTFLoader();
    const modelUrl = new URL(
      ["localhost", "127.0.0.1"].includes(window.location.hostname)
        ? "../assets/models/anatomy/frog.glb"
        : "https://mahyarsoltanian1-creator.github.io/danafaraz/learning-platform/assets/models/anatomy/frog.glb",
      window.location.href
    );
    modelUrl.searchParams.set("v", "20261228-anatomy-frog-1");

    loader.load(
      modelUrl.href,
      gltf => {
        modelRoot = gltf.scene;
        prepareMaterials(modelRoot);
        scene.add(modelRoot);

        modelRoot.traverse(object => {
          if (object.name === "Skin_Body" || object.name?.startsWith("Organ_")) groups.set(object.name, object);
        });

        fitCamera();
        setLayerVisibility();
        selectOrgan("heart");
        resize();
        setStatus("مدل آماده است؛ برای چرخاندن بکش، برای بزرگ‌نمایی اسکرول کن و روی اندام‌ها بزن.", "ready");
      },
      undefined,
      error => {
        console.error("Frog anatomy model failed to load:", error);
        setStatus("مدل بارگذاری نشد. اتصال فایل frog.glb را بررسی کن یا صفحه را تازه‌سازی کن.", "error");
      }
    );

    const render = () => {
      if (document.hidden) {
        animationFrame = 0;
        return;
      }
      controls.update();
      animateHighlight(performance.now());
      renderer.render(scene, camera);
      animationFrame = requestAnimationFrame(render);
    };
    animationFrame = requestAnimationFrame(render);

    document.addEventListener("visibilitychange", () => {
      if (document.hidden) {
        if (animationFrame) cancelAnimationFrame(animationFrame);
        animationFrame = 0;
      } else if (!animationFrame && renderer && !renderer.getContext().isContextLost()) {
        animationFrame = requestAnimationFrame(render);
      }
    });
  }

  bindControls();
  initViewer();

  document.querySelectorAll("[data-theme-choice]").forEach(button => {
    button.addEventListener("click", () => {
      const theme = button.dataset.themeChoice;
      if (theme === "light") document.documentElement.removeAttribute("data-theme");
      else document.documentElement.dataset.theme = theme;
      document.querySelectorAll("[data-theme-choice]").forEach(item => {
        item.setAttribute("aria-pressed", String(item.dataset.themeChoice === theme));
      });
      try { localStorage.setItem("danafaraz-theme", theme); } catch (error) {}
    });
  });

  try {
    const savedTheme = localStorage.getItem("danafaraz-theme") || "light";
    if (savedTheme === "light") document.documentElement.removeAttribute("data-theme");
    else if (["dark", "green", "cream"].includes(savedTheme)) document.documentElement.dataset.theme = savedTheme;
    document.querySelectorAll("[data-theme-choice]").forEach(item => {
      item.setAttribute("aria-pressed", String(item.dataset.themeChoice === savedTheme));
    });
  } catch (error) {}

  if (reducedMotion) {
    const autoButton = document.querySelector("[data-auto-rotate]");
    if (autoButton) autoButton.title = "چرخش خودکار به‌صورت پیش‌فرض خاموش است.";
  }
})();