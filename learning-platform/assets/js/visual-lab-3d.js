import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";

(() => {
  "use strict";

  const modelBase = new URL("../models/visual-lab/", import.meta.url);
  const configs = {
    physics: {
      canvas: "physics-3d-canvas",
      status: "physics-3d-status",
      model: "car.glb",
      exposure: 1.08,
      cameraFactor: 1.12,
      minDistance: 3.5,
      maxDistance: 24,
      background: 0x0b2436
    },
    biology: {
      canvas: "neuron-3d-canvas",
      status: "neuron-3d-status",
      model: "neuron.glb",
      exposure: 1.12,
      cameraFactor: 1.32,
      minDistance: 5,
      maxDistance: 35,
      background: 0x0b2734
    },
    chemistry: {
      canvas: "flask-3d-canvas",
      status: "flask-3d-status",
      model: "flask.glb",
      exposure: 1.12,
      cameraFactor: 1.30,
      minDistance: 2,
      maxDistance: 12,
      background: 0x10263b
    }
  };

  const viewers = new Map();
  const loader = new GLTFLoader();
  const reducedMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;

  function setStatus(id, message, state = "info") {
    const el = document.getElementById(id);
    if (!el) return;
    el.textContent = message;
    el.dataset.state = state;
    el.classList.toggle("is-hidden", state === "ready");
  }

  function makeRenderer(canvas, cfg) {
    const renderer = new THREE.WebGLRenderer({
      canvas,
      alpha: false,
      antialias: true,
      powerPreference: "low-power",
      stencil: false,
      depth: true
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = cfg.exposure;
    renderer.shadowMap.enabled = false;
    return renderer;
  }

  function addLights(scene) {
    const hemi = new THREE.HemisphereLight(0xc9ecff, 0x10253a, 2.0);
    scene.add(hemi);

    const key = new THREE.DirectionalLight(0xffffff, 3.2);
    key.position.set(-5, 8, 9);
    scene.add(key);

    const fill = new THREE.DirectionalLight(0x4ab9ff, 1.5);
    fill.position.set(6, 2, -7);
    scene.add(fill);

    const rim = new THREE.PointLight(0x5de6d1, 2.0, 18);
    rim.position.set(-4, 3, -3);
    scene.add(rim);
  }

  function getWorldBounds(object) {
    object.updateMatrixWorld(true);
    return new THREE.Box3().setFromObject(object);
  }

  function frameCamera(camera, controls, bounds, cfg, key) {
    const size = bounds.getSize(new THREE.Vector3());
    const center = bounds.getCenter(new THREE.Vector3());
    const maxDim = Math.max(size.x, size.y, size.z, 1);
    const fov = THREE.MathUtils.degToRad(camera.fov);
    const fitDistance = (maxDim * 0.5) / Math.tan(fov * 0.5);
    const distance = fitDistance * cfg.cameraFactor;

    const direction = key === "physics"
      ? new THREE.Vector3(0.35, 0.24, 1).normalize()
      : key === "biology"
        ? new THREE.Vector3(0.06, 0.20, 1).normalize()
        : new THREE.Vector3(0.12, 0.05, 1).normalize();

    camera.position.copy(center).addScaledVector(direction, distance);
    camera.near = Math.max(0.02, distance / 100);
    camera.far = Math.max(100, distance * 12);
    camera.updateProjectionMatrix();
    controls.target.copy(center);
    controls.minDistance = cfg.minDistance;
    controls.maxDistance = Math.max(cfg.maxDistance, distance * 2.3);
    controls.update();
  }

  function makeGlowMaterial(color = 0xffbd4a) {
    return new THREE.MeshStandardMaterial({
      color,
      emissive: color,
      emissiveIntensity: 1.8,
      roughness: 0.24,
      metalness: 0.05
    });
  }

  function createViewer(key, cfg) {
    const canvas = document.getElementById(cfg.canvas);
    if (!canvas) return null;

    let renderer;
    try {
      renderer = makeRenderer(canvas, cfg);
    } catch (error) {
      setStatus(cfg.status, "نمای سه‌بعدی روی این مرورگر در دسترس نیست؛ از نسخهٔ سادهٔ آموزشی استفاده کن.", "error");
      console.warn("Visual Lab WebGL is unavailable:", error);
      return null;
    }

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(cfg.background);
    addLights(scene);

    const camera = new THREE.PerspectiveCamera(34, 1, 0.05, 120);
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.055;
    controls.enablePan = false;
    controls.rotateSpeed = 0.62;
    controls.zoomSpeed = 0.72;
    controls.autoRotate = false;
    controls.autoRotateSpeed = 0.55;

    const viewer = {
      key,
      cfg,
      canvas,
      renderer,
      scene,
      camera,
      controls,
      root: null,
      vehicle: null,
      liquid: null,
      liquidSurface: null,
      pulse: null,
      pulseFrom: null,
      pulseTo: null,
      pulseStart: 0,
      pulseDuration: 0,
      pulseFrame: 0,
      currentProgress: 0,
      baseCamera: null,
      baseTarget: null,
      resizeObserver: null,
      ready: false,
      disposed: false
    };
    viewers.set(key, viewer);

    renderer.domElement.addEventListener("webglcontextlost", event => {
      event.preventDefault();
      setStatus(cfg.status, "ارتباط گرافیکی موقتاً قطع شد. صفحه را دوباره بارگذاری کن.", "error");
    }, false);

    const resize = () => {
      if (viewer.disposed) return;
      const rect = canvas.getBoundingClientRect();
      if (rect.width < 2 || rect.height < 2) return;
      renderer.setSize(rect.width, rect.height, false);
      camera.aspect = rect.width / rect.height;
      camera.updateProjectionMatrix();
    };
    viewer.resize = resize;
    viewer.resizeObserver = new ResizeObserver(resize);
    viewer.resizeObserver.observe(canvas);

    setStatus(cfg.status, "در حال آماده‌سازی مدل سه‌بعدی…", "loading");
    const modelUrl = (() => { const url = new URL(cfg.model, modelBase); url.searchParams.set("v", "20261228-assets-origin-1"); return url.href; })();
    let loadAttempt = 0;
    const showModelLoadError = text => {
      setStatus(cfg.status, text, "error");
      canvas.dataset.loadError = "true";
      const statusElement = document.getElementById(cfg.status);
      if (!statusElement) return;
      const retry = document.createElement("button");
      retry.type = "button";
      retry.className = "three-control";
      retry.textContent = "تلاش دوباره";
      retry.addEventListener("click", loadModel);
      statusElement.appendChild(retry);
    };
    const loadModel = () => {
      const attempt = ++loadAttempt;
      canvas.dataset.loadError = "";
      setStatus(cfg.status, "در حال آماده‌سازی مدل سه‌بعدی…", "loading");
      const loadTimeout = window.setTimeout(() => {
        if (attempt !== loadAttempt || viewer.ready || viewer.disposed) return;
        showModelLoadError("بارگذاری مدل بیش از ۲۵ ثانیه طول کشید. اتصال را بررسی کن و دوباره تلاش کن.");
      }, 25000);
      loader.load(
        modelUrl,
      gltf => {
        window.clearTimeout(loadTimeout);
        if (attempt !== loadAttempt || viewer.disposed) return;
        viewer.root = gltf.scene;
        viewer.root.traverse(object => {
          if (!object.isMesh) return;
          object.frustumCulled = true;
          if (object.material) {
            const materials = Array.isArray(object.material) ? object.material : [object.material];
            materials.forEach(material => {
              if (material.color) material.color.convertSRGBToLinear();
              if (material.roughness !== undefined) material.roughness = Math.max(0.16, material.roughness);
            });
          }
        });
        scene.add(viewer.root);
        const bounds = getWorldBounds(viewer.root);
        frameCamera(camera, controls, bounds, cfg, key);
        viewer.baseCamera = camera.position.clone();
        viewer.baseTarget = controls.target.clone();
        viewer.ready = true;
        canvas.dataset.loaded = "true";
        canvas.dataset.loadError = "";

        if (key === "physics") {
          viewer.vehicle = viewer.root.getObjectByName("Vehicle");
          if (viewer.vehicle) viewer.vehicle.position.x = -2.15;
          updateVehicle(viewer, viewer.currentProgress);
        } else if (key === "biology") {
          prepareNeuron(viewer);
          updateMyelinVisibility(viewer, document.getElementById("myelin-toggle")?.checked ?? true);
        } else if (key === "chemistry") {
          viewer.liquid = viewer.root.getObjectByName("Liquid");
          viewer.liquidSurface = viewer.root.getObjectByName("Liquid_Surface");
          updatePH(viewer, Number(document.getElementById("ph-value")?.value ?? 7));
        }

        resize();
        setStatus(cfg.status, "مدل سه‌بعدی آماده است؛ برای چرخاندن بکش و برای بزرگ‌نمایی اسکرول کن.", "ready");
      },
      undefined,
      error => {
        window.clearTimeout(loadTimeout);
        if (attempt !== loadAttempt || viewer.disposed) return;
        console.error("Visual Lab model failed to load:", key, error);
        showModelLoadError("بارگذاری مدل ناموفق بود. اتصال را بررسی کن و دوباره تلاش کن.");
      }
      );
    };
    viewer.retryLoad = loadModel;
    loadModel();

    const render = () => {
      if (viewer.disposed || document.hidden) {
        viewer.pulseFrame = 0;
        return;
      }
      const panel = canvas.closest(".lab-panel");
      if (panel && !panel.classList.contains("active")) {
        viewer.pulseFrame = 0;
        return;
      }
      const rect = canvas.getBoundingClientRect();
      if (viewer.ready && rect.width > 2 && rect.height > 2) {
        controls.update();
        if (key === "biology" && viewer.pulse?.visible) animateImpulse(viewer, performance.now());
        renderer.render(scene, camera);
      }
      viewer.pulseFrame = requestAnimationFrame(render);
    };
    viewer.render = render;
    viewer.pulseFrame = requestAnimationFrame(render);

    return viewer;
  }

  function prepareNeuron(viewer) {
    const root = viewer.root;
    if (!root) return;
    const axon = root.getObjectByName("Axon");
    if (axon) {
      const bounds = getWorldBounds(axon);
      const center = bounds.getCenter(new THREE.Vector3());
      const fromWorld = new THREE.Vector3(bounds.min.x + 0.1, center.y, center.z);
      const toWorld = new THREE.Vector3(bounds.max.x - 0.1, center.y, center.z);
      viewer.pulseFrom = root.worldToLocal(fromWorld.clone());
      viewer.pulseTo = root.worldToLocal(toWorld.clone());
      viewer.nodePositions = [];
      for (let i = 1; i <= 6; i++) {
        const node = root.getObjectByName("Ranvier_Node_" + String(i).padStart(2, "0"));
        if (!node) continue;
        const worldPosition = node.getWorldPosition(new THREE.Vector3());
        viewer.nodePositions.push(root.worldToLocal(worldPosition.clone()));
      }
      viewer.nodePositions.sort((a, b) => a.x - b.x);
      if (viewer.canvas) viewer.canvas.dataset.nodeCount = String(viewer.nodePositions.length);
      const pulseGeo = new THREE.SphereGeometry(0.16, 24, 16);
      const pulse = new THREE.Mesh(pulseGeo, makeGlowMaterial(0xffc15c));
      pulse.name = "Live_Nerve_Impulse";
      pulse.visible = false;
      root.add(pulse);
      viewer.pulse = pulse;
    }
  }

  function updateMyelinVisibility(viewer, enabled) {
    if (!viewer?.root) return;
    viewer.myelinEnabled = Boolean(enabled);
    viewer.root.traverse(object => {
      if (object.name?.startsWith("Myelin_")) object.visible = viewer.myelinEnabled;
    });
    if (viewer.canvas) viewer.canvas.dataset.myelin = viewer.myelinEnabled ? "on" : "off";
  }

  function updateVehicle(viewer, progress) {
    if (!viewer) return;
    const p = THREE.MathUtils.clamp(progress, 0, 1);
    viewer.currentProgress = p;
    if (viewer.canvas) viewer.canvas.dataset.progress = p.toFixed(3);
    if (!viewer.vehicle) return;
    viewer.vehicle.position.x = -2.15 + p * 4.3;
  }

  function updatePH(viewer, value) {
    if (!viewer) return;
    viewer.currentPH = value;
    if (viewer.canvas) viewer.canvas.dataset.ph = Number(value).toFixed(1);
    if (!viewer.liquid) return;
    const stops = [
      { v: 0, c: new THREE.Color("#dc2626") },
      { v: 2, c: new THREE.Color("#ef4444") },
      { v: 4, c: new THREE.Color("#f97316") },
      { v: 6, c: new THREE.Color("#eab308") },
      { v: 7, c: new THREE.Color("#22c55e") },
      { v: 9, c: new THREE.Color("#14b8a6") },
      { v: 11, c: new THREE.Color("#2563eb") },
      { v: 14, c: new THREE.Color("#7c3aed") }
    ];
    const v = THREE.MathUtils.clamp(value, 0, 14);
    let left = stops[0], right = stops[stops.length - 1];
    for (let i = 0; i < stops.length - 1; i++) {
      if (v >= stops[i].v && v <= stops[i + 1].v) {
        left = stops[i];
        right = stops[i + 1];
        break;
      }
    }
    const t = (v - left.v) / Math.max(0.0001, right.v - left.v);
    const color = left.c.clone().lerp(right.c, t);
    [viewer.liquid, viewer.liquidSurface].filter(Boolean).forEach(mesh => {
      const materials = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      materials.forEach(material => {
        if (material.color) material.color.copy(color);
        if (material.emissive) material.emissive.copy(color).multiplyScalar(0.10);
        material.needsUpdate = true;
      });
    });
  }

  function resetViewer(key) {
    const viewer = viewers.get(key);
    if (!viewer || !viewer.ready) return;
    viewer.controls.reset();
    if (viewer.baseCamera) viewer.camera.position.copy(viewer.baseCamera);
    if (viewer.baseTarget) viewer.controls.target.copy(viewer.baseTarget);
    viewer.controls.update();
  }

  function toggleAutoRotate(key, button) {
    const viewer = viewers.get(key);
    if (!viewer) return;
    viewer.controls.autoRotate = !viewer.controls.autoRotate;
    button.setAttribute("aria-pressed", String(viewer.controls.autoRotate));
    button.textContent = viewer.controls.autoRotate ? "توقف چرخش" : "چرخش خودکار";
  }

  function highlightNeuron(part) {
    const viewer = viewers.get("biology");
    if (!viewer?.root) return;
    viewer.root.traverse(object => {
      if (!object.isMesh || !object.material) return;
      const name = object.name || "";
      const matches = part === "Soma"
        ? name === "Soma" || name === "Nucleus" || name === "Nucleolus"
        : part === "Dendrite"
          ? name.includes("Dendrite")
          : part === "Axon"
            ? name === "Axon" || name.includes("Axon_Terminal") || name.includes("Synaptic")
            : part === "Myelin"
              ? name.startsWith("Myelin_")
              : part === "Node"
                ? name.startsWith("Ranvier_Node")
                : false;
      const materials = Array.isArray(object.material) ? object.material : [object.material];
      materials.forEach(material => {
        if (!material.emissive) return;
        material.emissive.set(matches ? 0x165b68 : 0x000000);
        material.emissiveIntensity = matches ? 0.48 : 0;
      });
    });
  }

  function playImpulse() {
    const viewer = viewers.get("biology");
    if (!viewer?.pulse || !viewer.pulseFrom || !viewer.pulseTo) return;
    viewer.pulse.visible = true;
    viewer.canvas.dataset.impulse = "running";
    viewer.pulseStart = performance.now();
    const myelin = document.getElementById("myelin-toggle")?.checked ?? true;
    viewer.pulseDuration = myelin ? 2550 : 4650;
  }

  function animateImpulse(viewer, now) {
    if (!viewer?.pulse?.visible || !viewer.pulseFrom || !viewer.pulseTo) return;
    const progress = THREE.MathUtils.clamp((now - viewer.pulseStart) / viewer.pulseDuration, 0, 1);
    if (viewer.myelinEnabled && viewer.nodePositions?.length) {
      const route = [viewer.pulseFrom, ...viewer.nodePositions, viewer.pulseTo];
      const segmentProgress = progress * (route.length - 1);
      const segment = Math.min(route.length - 2, Math.floor(segmentProgress));
      const localProgress = segmentProgress - segment;
      const jumpProgress = THREE.MathUtils.clamp(localProgress / 0.38, 0, 1);
      viewer.pulse.position.lerpVectors(route[segment], route[segment + 1], jumpProgress);
    } else {
      viewer.pulse.position.lerpVectors(viewer.pulseFrom, viewer.pulseTo, progress);
    }
    if (progress >= 1) {
      viewer.pulse.visible = false;
      viewer.canvas.dataset.impulse = "complete";
    }
  }

  function bindControls() {
    document.querySelectorAll("[data-3d-reset]").forEach(button => {
      button.addEventListener("click", () => resetViewer(button.dataset["3dReset"]));
    });
    document.querySelectorAll("[data-3d-auto]").forEach(button => {
      button.addEventListener("click", () => toggleAutoRotate(button.dataset["3dAuto"], button));
    });
    document.querySelectorAll("[data-neuron-part]").forEach(button => {
      button.addEventListener("click", () => {
        document.querySelectorAll("[data-neuron-part]").forEach(other => other.setAttribute("aria-pressed", String(other === button)));
        highlightNeuron(button.dataset.neuronPart);
      });
    });

    document.getElementById("start-impulse")?.addEventListener("click", playImpulse);
    document.getElementById("reset-impulse")?.addEventListener("click", () => {
      const viewer = viewers.get("biology");
      if (viewer?.pulse) viewer.pulse.visible = false;
      if (viewer?.canvas) viewer.canvas.dataset.impulse = "idle";
    });
    document.getElementById("myelin-toggle")?.addEventListener("change", event => {
      updateMyelinVisibility(viewers.get("biology"), event.target.checked);
      const viewer = viewers.get("biology");
      if (viewer?.pulse) viewer.pulse.visible = false;
      if (viewer?.canvas) viewer.canvas.dataset.impulse = "idle";
    });
    document.getElementById("ph-value")?.addEventListener("input", event => {
      updatePH(viewers.get("chemistry"), Number(event.target.value));
    });

    const motionCar = document.getElementById("motion-car");
    if (motionCar) {
      const sync = () => {
        const match = /translate\(\s*([-\d.]+)/.exec(motionCar.getAttribute("transform") || "");
        if (!match) return;
        const progress = (Number(match[1]) - 48) / 610;
        updateVehicle(viewers.get("physics"), progress);
      };
      new MutationObserver(sync).observe(motionCar, { attributes: true, attributeFilter: ["transform"] });
      sync();
    }

    const activateViewer = key => {
      requestAnimationFrame(() => {
        let viewer = viewers.get(key);
        if (!viewer && configs[key]) viewer = createViewer(key, configs[key]);
        viewer?.resize?.();
        if (viewer && !viewer.pulseFrame && !document.hidden) {
          viewer.pulseFrame = requestAnimationFrame(viewer.render);
        }
        if (viewer?.renderer && viewer?.ready) viewer.renderer.render(viewer.scene, viewer.camera);
      });
    };
    document.querySelectorAll("[data-lab-tab]").forEach(tab => {
      tab.addEventListener("click", () => activateViewer(tab.dataset.labTab));
      // The page's accessible tab handler changes aria-selected before focus arrives.
      tab.addEventListener("focus", () => activateViewer(tab.dataset.labTab));
    });
  }

  function init() {
    const webgl = (() => {
      try {
        const test = document.createElement("canvas");
        return !!(window.WebGLRenderingContext && (test.getContext("webgl2") || test.getContext("webgl")));
      } catch {
        return false;
      }
    })();
    if (!webgl) {
      Object.values(configs).forEach(cfg => setStatus(cfg.status, "نمای سه‌بعدی در این مرورگر پشتیبانی نمی‌شود؛ می‌توانی از کنترل‌های آموزشی استفاده کنی.", "error"));
      return;
    }

    bindControls();
    const selectedTab = document.querySelector("[data-lab-tab][aria-selected='true']");
    const activePanel = document.querySelector(".lab-panel.active");
    const initialKey = selectedTab?.dataset.labTab || activePanel?.dataset.labPanel || "physics";
    if (configs[initialKey]) createViewer(initialKey, configs[initialKey]);

    document.addEventListener("visibilitychange", () => {
      viewers.forEach(viewer => {
        if (document.hidden) {
          if (viewer.pulseFrame) cancelAnimationFrame(viewer.pulseFrame);
          viewer.pulseFrame = 0;
          return;
        }
        const panel = viewer.canvas.closest(".lab-panel");
        if (panel?.classList.contains("active") && !viewer.pulseFrame && !viewer.disposed) {
          viewer.pulseFrame = requestAnimationFrame(viewer.render);
        }
      });
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init, { once: true });
  } else {
    init();
  }
})();

[executed on device: ms (9749a580-70e6-4e32-a6f5-3c5f5eb1a288)]