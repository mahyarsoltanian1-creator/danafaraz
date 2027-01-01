(function () {
  "use strict";

  var CONFIG = window.DANAFARAZ_CONFIG || {};
  var STORE = "danafaraz-v1:";
  var LEGACY_STORE = "rah-danesh-v1:";
  var supabaseClient = null;
  var activeSession = null;
  var authMode = "signin";
  var lastInteraction = "";
  var noteObserver = null;
  var assetRoot = "";
  var logoUrl = "";

  function safeRead(key, fallback) {
    try {
      var value = localStorage.getItem(STORE + key);
      if (value === null) {
        var legacyValue = localStorage.getItem(LEGACY_STORE + key);
        if (legacyValue !== null) {
          localStorage.setItem(STORE + key, legacyValue);
          localStorage.removeItem(LEGACY_STORE + key);
          value = legacyValue;
        }
      }
      return value ? JSON.parse(value) : fallback;
    } catch (error) { return fallback; }
  }
  function safeWrite(key, value) {
    try {
      localStorage.setItem(STORE + key, JSON.stringify(value));
      try { localStorage.removeItem(LEGACY_STORE + key); } catch (ignored) {}
      return true;
    } catch (error) { return false; }
  }
  function migrateLegacyStorage() {
    try {
      for (var i = localStorage.length - 1; i >= 0; i--) {
        var oldKey = localStorage.key(i);
        if (!oldKey || oldKey.indexOf(LEGACY_STORE) !== 0) continue;
        var newKey = STORE + oldKey.slice(LEGACY_STORE.length);
        if (localStorage.getItem(newKey) === null) {
          localStorage.setItem(newKey, localStorage.getItem(oldKey));
        }
        localStorage.removeItem(oldKey);
      }
    } catch (error) {}
  }
  migrateLegacyStorage();
  function id() {
    if (window.crypto && typeof crypto.randomUUID === "function") return crypto.randomUUID();
    return "rd-" + Date.now().toString(36) + "-" + Math.random().toString(36).slice(2);
  }
  function guestProfile() {
    var guest = safeRead("guest-profile", null);
    if (!guest || !guest.id) {
      guest = { id: "guest-" + id(), name: "کاربر مهمان", guest: true };
      safeWrite("guest-profile", guest);
    }
    return guest;
  }
  function isAnonymousAuthUser(user) {
    return !!user && user.is_anonymous === true;
  }
  function upgradePendingKey(userId) { return "email-upgrade-pending:" + userId; }
  function currentUser() {
    if (activeSession && activeSession.user) {
      var u = activeSession.user;
      return {
        id: u.id,
        name: (u.user_metadata && (u.user_metadata.display_name || u.user_metadata.full_name)) || u.email || "کاربر",
        email: u.email || "",
        guest: isAnonymousAuthUser(u)
      };
    }
    return guestProfile();
  }
  function hasCloudSession(user) {
    return !!(supabaseClient && activeSession && activeSession.user &&
      user && activeSession.user.id === user.id);
  }
  function migrateLocalGuestData(fromId, toId) {
    if (!fromId || !toId || fromId === toId) return;
    var moves = [
      { from: STORE + "note:" + fromId + ":", to: STORE + "note:" + toId + ":" },
      { from: STORE + "progress:" + fromId + ":", to: STORE + "progress:" + toId + ":" },
      { from: STORE + "last-progress:" + fromId, to: STORE + "last-progress:" + toId },
      { from: STORE + "events:" + fromId, to: STORE + "events:" + toId }
    ];
    try {
      for (var i = localStorage.length - 1; i >= 0; i--) {
        var oldKey = localStorage.key(i);
        if (!oldKey) continue;
        var move = moves.find(function (item) { return oldKey.indexOf(item.from) === 0; });
        if (!move) continue;
        var newKey = move.to + oldKey.slice(move.from.length);
        var oldValue = localStorage.getItem(oldKey);
        var newValue = localStorage.getItem(newKey);
        if (newValue === null) {
          localStorage.setItem(newKey, oldValue);
        } else if (oldKey.indexOf(STORE + "events:" + fromId) === 0) {
          var oldEvents = [], newEvents = [];
          try { oldEvents = JSON.parse(oldValue) || []; } catch (ignored) {}
          try { newEvents = JSON.parse(newValue) || []; } catch (ignored) {}
          var seen = new Set();
          var merged = oldEvents.concat(newEvents).filter(function (item) {
            var key = item && (item.id || item.local_id || JSON.stringify(item));
            if (seen.has(key)) return false;
            seen.add(key);
            return true;
          });
          localStorage.setItem(newKey, JSON.stringify(merged));
        } else if (oldKey.indexOf(STORE + "progress:" + fromId + ":") === 0 ||
                   oldKey.indexOf(STORE + "last-progress:" + fromId) === 0) {
          var oldProgress = null, newProgress = null;
          try { oldProgress = JSON.parse(oldValue); } catch (ignored) {}
          try { newProgress = JSON.parse(newValue); } catch (ignored) {}
          var oldTime = oldProgress && Date.parse(oldProgress.last_opened_at || "");
          var newTime = newProgress && Date.parse(newProgress.last_opened_at || "");
          if (oldProgress && (!newProgress || (Number.isFinite(oldTime) && (!Number.isFinite(newTime) || oldTime > newTime)))) {
            localStorage.setItem(newKey, oldValue);
          }
        } else if (oldValue && oldValue !== '""') {
          localStorage.setItem(newKey, oldValue);
        }
        localStorage.removeItem(oldKey);
      }
    } catch (error) {}
  }
  async function syncLocalDataForUser(userId) {
    if (!supabaseClient || !activeSession || !activeSession.user || !userId) return false;
    var notePrefix = STORE + "note:" + userId + ":";
    var progressPrefix = STORE + "progress:" + userId + ":";
    var notes = [];
    var progress = [];
    try {
      for (var i = 0; i < localStorage.length; i++) {
        var key = localStorage.key(i);
        if (!key) continue;
        if (key.indexOf(notePrefix) === 0) {
          var body = "";
          try { body = JSON.parse(localStorage.getItem(key)); } catch (ignored) {}
          if (typeof body === "string") {
            var noteKey = key.slice(notePrefix.length);
            notes.push({
              user_id: userId,
              note_key: noteKey,
              page_url: new URL(noteKey, location.origin).href,
              title: document.title || "یادداشت آموزشی",
              body: body
            });
          }
        } else if (key.indexOf(progressPrefix) === 0) {
          try {
            var item = JSON.parse(localStorage.getItem(key));
            if (item && item.resource_key) progress.push(Object.assign({ user_id: userId }, item));
          } catch (ignored) {}
        }
      }
    } catch (error) {}
    var preferenceKey = STORE + "email-updates-consent:" + userId;
    var preferenceRaw = null;
    try { preferenceRaw = localStorage.getItem(preferenceKey); } catch (ignored) {}
    if (preferenceRaw !== null) {
      var preference = false;
      try { preference = JSON.parse(preferenceRaw) === true; } catch (ignored) {}
      var preferenceResult = await supabaseClient.from("profiles")
        .update({ product_updates_opt_in: preference }).eq("id", userId);
      if (preferenceResult.error) return false;
    }
    if (notes.length) {
      var noteResult = await supabaseClient.from("study_notes").upsert(notes, { onConflict: "user_id,note_key" });
      if (noteResult.error) return false;
    }
    if (progress.length) {
      var progressResult = await supabaseClient.from("learning_progress").upsert(progress, { onConflict: "user_id,resource_key" });
      if (progressResult.error) return false;
    }
    var events = safeRead("events:" + userId, []);
    var syncedCount = Number(safeRead("synced-event-count:" + userId, 0)) || 0;
    while (Array.isArray(events) && syncedCount < events.length) {
      var batch = events.slice(syncedCount, syncedCount + 40);
      var rows = batch.map(function (item) {
        return {
          user_id: userId,
          display_name: item.display_name || currentUser().name,
          event_type: item.event_type || "page_opened",
          resource_key: item.resource_key || "",
          title: item.title || "",
          page_url: item.page_url || "",
          details: item.details || {},
          client_timezone: item.client_timezone || "",
          client_occurred_at: item.client_occurred_at || null
        };
      });
      var eventResult = await supabaseClient.from("activity_events").insert(rows);
      if (eventResult.error) return false;
      syncedCount += batch.length;
      safeWrite("synced-event-count:" + userId, syncedCount);
    }
    return true;
  }

  function syncLocalDataOncePerTab(userId) {
    if (!userId) return;
    var key = "danafaraz-local-sync-v1:" + userId;
    try {
      var lastSync = Number(sessionStorage.getItem(key)) || 0;
      if (lastSync && Date.now() - lastSync < 10 * 60 * 1000) return;
      if (sessionStorage.getItem(key + ":running") === "1") return;
      sessionStorage.setItem(key + ":running", "1");
    } catch (ignored) {}
    syncLocalDataForUser(userId).then(function (ok) {
      try {
        sessionStorage.removeItem(key + ":running");
        if (ok) sessionStorage.setItem(key, String(Date.now()));
        else sessionStorage.removeItem(key);
      } catch (ignored) {}
    }).catch(function () {
      try {
        sessionStorage.removeItem(key + ":running");
        sessionStorage.removeItem(key);
      } catch (ignored) {}
    });
  }

  var upgradeRefreshInFlight = false;
  function refreshPendingUpgradeSession() {
    if (!supabaseClient || !activeSession || !activeSession.user ||
        !safeRead(upgradePendingKey(activeSession.user.id), false) || upgradeRefreshInFlight) return;
    upgradeRefreshInFlight = true;
    window.setTimeout(async function () {
      try {
        var refreshed = await supabaseClient.auth.refreshSession();
        if (refreshed && refreshed.data && refreshed.data.session) {
          activeSession = refreshed.data.session;
        }
        if (activeSession && activeSession.user && !isAnonymousAuthUser(activeSession.user)) {
          await syncLocalDataForUser(activeSession.user.id);
        }
      } catch (error) {}
      upgradeRefreshInFlight = false;
      updateAccountButton();
      updateAccountModal();
      loadDashboard();
    }, 0);
  }
  function isCloudReady() {
    return typeof CONFIG.supabaseUrl === "string" &&
      typeof CONFIG.supabaseAnonKey === "string" &&
      /^https:\/\/[a-z0-9-]+\.supabase\.co$/i.test(CONFIG.supabaseUrl) &&
      CONFIG.supabaseAnonKey.length > 20;
  }
  function scriptAssetRoot() {
    var scripts = Array.prototype.slice.call(document.scripts);
    var script = scripts.find(function (item) { return item.src && item.src.indexOf("auth-activity.js") !== -1; });
    if (!script) return "";
    return new URL("../", script.src).href;
  }
  function authRedirectUrl() {
    var root = assetRoot || scriptAssetRoot();
    return root ? new URL("../", root).href : new URL("./", location.href).href;
  }
  function resourceKey() {
    var params = Array.from(new URLSearchParams(location.search).entries()).sort(function (a, b) {
      return a[0].localeCompare(b[0]);
    });
    return location.pathname + (params.length ? "?" + new URLSearchParams(params).toString() : "");
  }
  function isLessonPage() {
    var p = new URLSearchParams(location.search);
    return p.has("g") && p.has("b") && p.has("unit");
  }
  function pageTitle() {
    var book = document.getElementById("bookTitle");
    var heading = document.querySelector("#chapterDetail h3");
    var parts = [];
    if (book && book.textContent.trim()) parts.push(book.textContent.trim());
    if (heading && heading.textContent.trim()) parts.push(heading.textContent.trim());
    return parts.join(" — ") || document.title || "صفحهٔ آموزشی";
  }
  function message(el, text, isError) {
    if (!el) return;
    el.textContent = text || "";
    el.classList.toggle("error", !!isError);
  }
  function eventRecord(type, details) {
    var user = currentUser();
    var row = {
      event_type: type,
      resource_key: resourceKey(),
      title: pageTitle(),
      page_url: location.href,
      details: details || {},
      client_timezone: (Intl.DateTimeFormat().resolvedOptions().timeZone || "unknown"),
      client_occurred_at: new Date().toISOString()
    };
    if (!hasCloudSession(user)) {
      var localEvents = safeRead("events:" + user.id, []);
      localEvents.push(Object.assign({ id: id(), display_name: user.name }, row));
      safeWrite("events:" + user.id, localEvents.slice(-500));
      return;
    }
    row.user_id = user.id;
    row.display_name = user.name;
    var pending = safeRead("pending-events:" + user.id, []);
    pending.push(Object.assign({ local_id: id() }, row));
    safeWrite("pending-events:" + user.id, pending.slice(-150));
    flushEvents();
  }
  async function flushEvents() {
    if (!supabaseClient || !activeSession || !activeSession.user) return;
    var userId = activeSession.user.id;
    var key = "pending-events:" + userId;
    var pending = safeRead(key, []);
    if (!pending.length) return;
    var batch = pending.slice(0, 40);
    var rows = batch.map(function (item) {
      return {
        user_id: userId,
        display_name: item.display_name,
        event_type: item.event_type,
        resource_key: item.resource_key,
        title: item.title,
        page_url: item.page_url,
        details: item.details || {},
        client_timezone: item.client_timezone,
        client_occurred_at: item.client_occurred_at
      };
    });
    var result = await supabaseClient.from("activity_events").insert(rows);
    if (!result.error) {
      var done = new Set(batch.map(function (item) { return item.local_id; }));
      safeWrite(key, pending.filter(function (item) { return !done.has(item.local_id); }));
      if (pending.length > batch.length) flushEvents();
    }
  }
  function localProgressKey(user, key) { return "progress:" + user.id + ":" + key; }
  function saveProgress(override) {
    if (!isLessonPage()) return;
    var user = currentUser();
    var maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    var data = {
      resource_key: resourceKey(),
      page_url: location.href,
      title: pageTitle(),
      scroll_y: Math.max(0, Math.round(window.scrollY || 0)),
      scroll_ratio: Math.max(0, Math.min(1, (window.scrollY || 0) / maxScroll)),
      last_interaction: override && override.last_interaction !== undefined ? override.last_interaction : lastInteraction,
      last_opened_at: new Date().toISOString()
    };
    safeWrite(localProgressKey(user, data.resource_key), data);
    safeWrite("last-progress:" + user.id, data);
    if (hasCloudSession(user)) {
      var row = Object.assign({ user_id: user.id }, data);
      supabaseClient.from("learning_progress")
        .upsert(row, { onConflict: "user_id,resource_key" })
        .then(function (result) {
          if (result && result.error) safeWrite("pending-progress:" + user.id + ":" + data.resource_key, data);
          else {
            try { localStorage.removeItem(STORE + "pending-progress:" + user.id + ":" + data.resource_key); } catch (ignored) {}
          }
        })
        .catch(function () { safeWrite("pending-progress:" + user.id + ":" + data.resource_key, data); });
    }
  }
  async function getSavedProgress(key) {
    var user = currentUser();
    var local = safeRead(localProgressKey(user, key), null);
    if (hasCloudSession(user)) {
      var result = await supabaseClient.from("learning_progress").select("*")
        .eq("user_id", user.id).eq("resource_key", key).maybeSingle();
      if (!result.error && result.data) return result.data;
    }
    return local;
  }
  async function loadNote(panel, key) {
    var user = currentUser();
    var area = panel.querySelector("textarea");
    var status = panel.querySelector(".rd-note-status");
    var local = safeRead("note:" + user.id + ":" + key, "");
    area.value = typeof local === "string" ? local : "";
    if (hasCloudSession(user)) {
      var result = await supabaseClient.from("study_notes").select("body,updated_at")
        .eq("user_id", user.id).eq("note_key", key).maybeSingle();
      if (!result.error && result.data) {
        area.value = result.data.body || "";
        safeWrite("note:" + user.id + ":" + key, area.value);
        message(status, "یادداشت از حساب ابری بازیابی شد · " + new Date(result.data.updated_at).toLocaleString("fa-IR"));
        return;
      }
    }
    message(status, local ? "یادداشت این درس روی همین مرورگر ذخیره شده است." : "یادداشت هنوز ثبت نشده است.");
  }
  async function saveNote(panel, trackEvent) {
    var user = currentUser();
    var area = panel.querySelector("textarea");
    var status = panel.querySelector(".rd-note-status");
    var key = panel.dataset.resourceKey;
    var body = area.value;
    safeWrite("note:" + user.id + ":" + key, body);
    if (hasCloudSession(user)) {
      var row = {
        user_id: user.id,
        note_key: key,
        page_url: location.href,
        title: pageTitle(),
        body: body
      };
      var result = await supabaseClient.from("study_notes").upsert(row, { onConflict: "user_id,note_key" });
      if (result.error) {
        message(status, "یادداشت روی این دستگاه ذخیره شد؛ همگام‌سازی ابری انجام نشد. اتصال را بررسی کن.", true);
      } else {
        message(status, "یادداشت در حساب کاربری ذخیره شد · " + new Date().toLocaleString("fa-IR"));
      }
    } else {
      message(status, "یادداشت روی همین مرورگر ذخیره شد. برای همگام‌سازی بین دستگاه‌ها، حساب ابری را فعال کن.");
    }
    if (trackEvent !== false) eventRecord("note_saved", { note_length: body.length });
  }
  function createNotesPanel(key, headingText, subText, extraClass) {
    var panel = document.createElement("section");
    panel.className = "rd-notes" + (extraClass ? " " + extraClass : "");
    panel.dataset.resourceKey = key;

    var heading = document.createElement("h4");
    heading.textContent = headingText;

    var sub = document.createElement("p");
    sub.textContent = subText;

    var area = document.createElement("textarea");
    area.setAttribute("aria-label", headingText);
    area.placeholder = "نکته‌ها، سؤال‌ها یا خلاصهٔ خودت را اینجا بنویس...";

    var footer = document.createElement("div");
    footer.className = "rd-notes-footer";

    var status = document.createElement("span");
    status.className = "rd-note-status";
    status.setAttribute("role", "status");

    var save = document.createElement("button");
    save.type = "button";
    save.className = "rd-note-save";
    save.textContent = "ذخیرهٔ یادداشت";

    var autosaveTimer = null;
    area.addEventListener("input", function () {
      var user = currentUser();
      safeWrite("note:" + user.id + ":" + key, area.value);
      message(status, "تغییرات روی این دستگاه ذخیره شد؛ همگام‌سازی در حال انجام است.");
      if (autosaveTimer) clearTimeout(autosaveTimer);
      autosaveTimer = setTimeout(function () { saveNote(panel, false); }, 800);
    });
    area.addEventListener("change", function () {
      if (autosaveTimer) clearTimeout(autosaveTimer);
      saveNote(panel, false);
    });
    save.addEventListener("click", function () {
      if (autosaveTimer) clearTimeout(autosaveTimer);
      saveNote(panel, true);
    });

    footer.append(status, save);
    panel.append(heading, sub, area, footer);
    return panel;
  }

  function mountNotesPanel() {
    var key = resourceKey();
    var detail = document.getElementById("chapterDetail");

    // یادداشت مخصوص یک فصل/درس: داخل انتهای همان درس‌نامه قرار می‌گیرد.
    if (detail && !detail.classList.contains("hidden") && detail.querySelector("h3")) {
      if (detail.dataset.rdNotesKey === key && detail.querySelector(".rd-notes")) return;
      var old = detail.querySelector(".rd-notes");
      if (old) old.remove();

      detail.dataset.rdNotesKey = key;
      var chapterPanel = createNotesPanel(
        key,
        "یادداشت‌های من برای این درس",
        "این یادداشت‌ها به همین فصل یا درس متصل‌اند؛ جدا از یادداشت‌های کلی کتاب ذخیره می‌شوند.",
        "rd-chapter-notes"
      );
      detail.appendChild(chapterPanel);
      loadNote(chapterPanel, key);
      return;
    }

    // یادداشت کلی کتاب/درس: در صفحهٔ فهرست، درست زیر فهرست فصل‌ها یا درس‌ها.
    var params = new URLSearchParams(location.search);
    var bookPath = location.pathname;
    if (bookPath.endsWith("index.html")) bookPath = bookPath.slice(0, -10);
    var isBookCatalog = bookPath.endsWith("/book/") && !params.has("unit");
    var chapterList = document.getElementById("chapterList");
    if (!isBookCatalog || !chapterList || !chapterList.parentNode) return;

    var existingBookPanel = document.querySelector(".rd-book-notes");
    if (existingBookPanel && existingBookPanel.dataset.resourceKey === key) return;
    if (existingBookPanel) existingBookPanel.remove();

    var bookName = (document.getElementById("bookTitle") || {}).textContent || "این درس";
    var bookPanel = createNotesPanel(
      key,
      "یادداشت‌های من برای این درس",
      "این بخش برای یادداشت‌های کلی «" + bookName.trim() + "» است. یادداشت‌های هر فصل یا درس نیز در صفحهٔ خودش جداگانه ذخیره می‌شوند.",
      "rd-book-notes"
    );
    chapterList.insertAdjacentElement("afterend", bookPanel);
    loadNote(bookPanel, key);
  }

  async function restoreLessonProgress() {
    if (!isLessonPage()) return;
    var saved = await getSavedProgress(resourceKey());
    if (!saved) return;
    lastInteraction = saved.last_interaction || "";
    window.setTimeout(function () {
      var summaries = Array.prototype.slice.call(document.querySelectorAll("#chapterDetail .lesson-check summary, #chapterDetail .deep-page-question summary"));
      if (lastInteraction) {
        var match = summaries.find(function (s) { return s.textContent.trim() === lastInteraction; });
        if (match) {
          match.parentElement.open = true;
          match.scrollIntoView({ behavior: "smooth", block: "center" });
          return;
        }
      }
      if (location.hash === "#rd-resume" && Number.isFinite(Number(saved.scroll_y))) {
        window.scrollTo({ top: Number(saved.scroll_y), behavior: "smooth" });
      }
    }, 350);
  }
  function addContinueCard(progress) {
    if (!progress || !progress.page_url || !document.querySelector(".hero") || isLessonPage()) return;
    if (document.querySelector(".rd-continue")) return;
    var box = document.createElement("section");
    box.className = "rd-continue";
    var title = document.createElement("strong");
    title.textContent = "ادامهٔ یادگیری";
    var line = document.createElement("p");
    line.textContent = "آخرین مسیر ذخیره‌شده: " + (progress.title || "درس آموزشی") +
      (progress.last_interaction ? " · آخرین بخش: " + progress.last_interaction : "");
    var link = document.createElement("a");
    link.href = progress.page_url.split("#")[0] + "#rd-resume";
    link.textContent = "بازگشت به آخرین محل مطالعه ←";
    box.append(title, line, link);
    var hero = document.querySelector(".hero");
    hero.insertAdjacentElement("afterend", box);
  }
  async function loadContinueCard() {
    if (isLessonPage() || document.getElementById("bookTitle") || document.querySelector(".course-breadcrumb") || !document.querySelector(".hero")) return;
    var user = currentUser();
    var progress = safeRead("last-progress:" + user.id, null);
    if (hasCloudSession(user)) {
      var result = await supabaseClient.from("learning_progress")
        .select("resource_key,title,page_url,last_opened_at,scroll_ratio")
        .eq("user_id", user.id).order("last_opened_at", { ascending: false }).limit(1).maybeSingle();
      if (!result.error && result.data) progress = result.data;
    }
    addContinueCard(progress);
  }

  function addAnnouncementStyles() {
    if (document.getElementById("rdNewsStyles")) return;
    var style = document.createElement("style");
    style.id = "rdNewsStyles";
    style.textContent =
      ".rd-news-strip{display:grid;gap:10px;margin:16px auto 22px;max-width:1080px}" +
      ".rd-news-heading{display:flex;align-items:center;gap:9px;font-size:14px;font-weight:900;color:var(--ink,#20364f)}" +
      ".rd-news-heading:before{content:'';width:9px;height:9px;border-radius:50%;background:#38bdf8;box-shadow:0 0 0 4px rgba(56,189,248,.13)}" +
      ".rd-news-item{padding:14px 16px;border:1px solid var(--line,#dce9f7);border-radius:16px;background:var(--paper,#fff);box-shadow:0 7px 22px rgba(25,70,110,.05)}" +
      ".rd-news-item strong{display:block;font-size:13px;margin-bottom:5px;color:var(--ink,#20364f)}" +
      ".rd-news-item p{margin:0;color:var(--muted,#647d98);font-size:12px;line-height:2}" +
      ".rd-news-item details{margin-top:8px;font-size:12px;line-height:2;color:var(--ink,#20364f)}" +
      ".rd-news-item summary{cursor:pointer;color:#0284c7;font-weight:800}" +
      ".rd-news-meta{display:block;margin-top:7px;font-size:10px;color:var(--muted,#647d98)}";
    document.head.appendChild(style);
  }

  async function loadAnnouncements() {
    if (!supabaseClient || document.querySelector(".rd-news-strip")) return;
    var anchor = document.querySelector(".hero") || document.querySelector("main");
    if (!anchor) return;
    try {
      var result = await supabaseClient.from("announcements")
        .select("id,title,summary,body,category,published_at")
        .eq("is_published", true)
        .lte("published_at", new Date().toISOString())
        .order("published_at", { ascending: false })
        .limit(3);
      if (result.error || !Array.isArray(result.data) || !result.data.length) return;
      addAnnouncementStyles();
      var section = document.createElement("section");
      section.className = "rd-news-strip";
      section.setAttribute("aria-label", "خبرها و اطلاعیه‌های دانافراز");
      var heading = document.createElement("div");
      heading.className = "rd-news-heading";
      heading.textContent = "خبرها و اطلاعیه‌های دانافراز";
      section.appendChild(heading);
      result.data.forEach(function (news) {
        var article = document.createElement("article");
        article.className = "rd-news-item";
        var title = document.createElement("strong");
        title.textContent = (news.category ? news.category + " · " : "") + (news.title || "اطلاعیه");
        article.appendChild(title);
        if (news.summary) {
          var summary = document.createElement("p");
          summary.textContent = news.summary;
          article.appendChild(summary);
        }
        if (news.body) {
          var details = document.createElement("details");
          var summaryLabel = document.createElement("summary");
          summaryLabel.textContent = "متن کامل خبر";
          var body = document.createElement("p");
          body.textContent = news.body;
          details.append(summaryLabel, body);
          article.appendChild(details);
        }
        var stamp = document.createElement("small");
        stamp.className = "rd-news-meta";
        stamp.textContent = dashboardDate(news.published_at);
        article.appendChild(stamp);
        section.appendChild(article);
      });
      anchor.insertAdjacentElement("afterend", section);
    } catch (error) {}
  }

  function dashboardEl(tag, className, value) {
    var el = document.createElement(tag);
    if (className) el.className = className;
    if (value !== undefined && value !== null) el.textContent = String(value);
    return el;
  }

  function dashboardDate(value) {
    if (!value) return "زمان نامشخص";
    var date = new Date(value);
    if (Number.isNaN(date.getTime())) return "زمان نامشخص";
    try {
      return date.toLocaleString("fa-IR", { dateStyle: "medium", timeStyle: "short" });
    } catch (error) {
      return date.toLocaleString("fa-IR");
    }
  }

  function dashboardSafeHref(value, resume) {
    if (!value) return "";
    try {
      var url = new URL(value, location.origin);
      if (url.origin !== location.origin) return "";
      if (resume) url.hash = "rd-resume";
      return url.href;
    } catch (error) {
      return "";
    }
  }

  function dashboardCard(title, subtitle) {
    var card = dashboardEl("section", "rd-dash-card");
    card.appendChild(dashboardEl("h2", "rd-dash-card-title", title));
    if (subtitle) card.appendChild(dashboardEl("p", "rd-dash-card-subtitle", subtitle));
    return card;
  }

  function dashboardEmpty(text) {
    return dashboardEl("p", "rd-dash-empty", text);
  }

  async function loadDashboard() {
    var root = document.getElementById("rdDashboardRoot");
    if (!root) return;
    root.replaceChildren();

    if (!supabaseClient || !activeSession || !activeSession.user) {
      var welcome = dashboardCard("وضعیت تحصیلی من", "برای مشاهدهٔ سابقهٔ مطالعه، یادداشت‌ها و فعالیت‌های خودت ابتدا وارد حساب کاربری شو.");
      var login = dashboardEl("button", "rd-primary-btn", "ورود / ثبت‌نام");
      login.type = "button";
      login.addEventListener("click", function () {
        var accountButton = document.getElementById("rdAccountBtn");
        if (accountButton) accountButton.click();
      });
      welcome.appendChild(login);
      root.appendChild(welcome);
      return;
    }
    var loading = dashboardCard("وضعیت تحصیلی من", "در حال دریافت سوابق مطالعه و فعالیت‌های حساب تو...");
    root.appendChild(loading);

    var userId = activeSession.user.id;
    var sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString();
    var results = await Promise.all([
      supabaseClient.from("profiles").select("display_name,created_at").eq("id", userId).maybeSingle(),
      supabaseClient.from("study_notes").select("note_key,title,body,page_url,updated_at", { count: "exact" }).eq("user_id", userId).order("updated_at", { ascending: false }).limit(8),
      supabaseClient.from("learning_progress").select("resource_key,title,page_url,last_interaction,last_opened_at,scroll_ratio", { count: "exact" }).eq("user_id", userId).order("last_opened_at", { ascending: false }).limit(8),
      supabaseClient.from("activity_events").select("event_type,title,page_url,details,created_at", { count: "exact" }).eq("user_id", userId).gte("created_at", sevenDaysAgo).order("created_at", { ascending: false }).limit(12)
    ]);

    var profileResult = results[0], notesResult = results[1], progressResult = results[2], eventsResult = results[3];
    var profile = profileResult && !profileResult.error ? profileResult.data : null;
    var notes = notesResult && !notesResult.error && Array.isArray(notesResult.data) ? notesResult.data : [];
    var progress = progressResult && !progressResult.error && Array.isArray(progressResult.data) ? progressResult.data : [];
    var events = eventsResult && !eventsResult.error && Array.isArray(eventsResult.data) ? eventsResult.data : [];
    var user = currentUser();
    var displayName = (profile && profile.display_name) || user.name || "دانش‌آموز";
    var noteCount = notesResult && !notesResult.error && Number.isFinite(notesResult.count) ? notesResult.count : notes.length;
    var progressCount = progressResult && !progressResult.error && Number.isFinite(progressResult.count) ? progressResult.count : progress.length;
    var weeklyEventCount = eventsResult && !eventsResult.error && Number.isFinite(eventsResult.count) ? eventsResult.count : events.length;

    root.replaceChildren();

    var anonymousAccount = isAnonymousAuthUser(activeSession.user);
    var top = dashboardCard("سلام " + displayName + "، خوش آمدی!",
      anonymousAccount
        ? "پیشرفت و یادداشت‌هایت در حساب ابری همین مرورگر ذخیره می‌شوند."
        : "اینجا می‌توانی سابقهٔ مطالعه، یادداشت‌ها و فعالیت‌های ثبت‌شدهٔ خودت را پیگیری کنی.");
    if (anonymousAccount) {
      top.appendChild(dashboardEl("p", "rd-dash-warning",
        "این حساب بدون ایمیل است؛ اگر داده‌های مرورگر پاک شود یا دستگاهت را عوض کنی، امکان بازیابی همین حساب وجود ندارد. برای حساب قابل‌بازیابی باید بعداً یک روش ورود دائمی پیوند بدهی."));
    }
    var meta = dashboardEl("div", "rd-dash-meta");
    meta.appendChild(dashboardEl("span", "", user.email || (anonymousAccount ? "ورود بدون ایمیل · همین مرورگر" : "حساب کاربری")));
    if (profile && profile.created_at) meta.appendChild(dashboardEl("span", "", "عضویت از " + dashboardDate(profile.created_at)));
    top.appendChild(meta);
    root.appendChild(top);

    var statusCard = dashboardCard("پیشرفت مطالعه", "آخرین درس‌نامه‌ها، محل مطالعه و فعالیت‌هایی که برای ادامه ذخیره شده‌اند.");
    if (progressResult && progressResult.error) {
      statusCard.appendChild(dashboardEmpty("دریافت آخرین وضعیت مطالعه با خطا روبه‌رو شد."));
    } else if (progress.length) {
      var latest = progress[0];
      var latestBox = dashboardEl("div", "rd-dash-status-main");
      latestBox.appendChild(dashboardEl("span", "rd-dash-status-label", "آخرین مسیر مطالعه"));
      latestBox.appendChild(dashboardEl("strong", "rd-dash-status-title", latest.title || "صفحهٔ آموزشی"));
      latestBox.appendChild(dashboardEl("small", "rd-dash-status-date", "آخرین ثبت: " + dashboardDate(latest.last_opened_at)));
      var ratio = Math.max(0, Math.min(1, Number(latest.scroll_ratio) || 0));
      latestBox.appendChild(dashboardEl("small", "rd-dash-status-detail", "موقعیت ذخیره‌شده در صفحه: " + Math.round(ratio * 100) + "٪"));
      if (latest.last_interaction) {
        latestBox.appendChild(dashboardEl("p", "rd-dash-status-detail", "آخرین بخش ثبت‌شده: " + latest.last_interaction));
      }
      var latestHref = dashboardSafeHref(latest.page_url, true);
      if (latestHref) {
        var latestLink = dashboardEl("a", "rd-dash-inline-link", "ادامهٔ مطالعه ←");
        latestLink.href = latestHref;
        latestBox.appendChild(latestLink);
      }
      statusCard.appendChild(latestBox);
    } else {
      statusCard.appendChild(dashboardEmpty("هنوز سابقه‌ای از باز کردن درس‌نامه‌ها در این حساب ثبت نشده است."));
    }
    statusCard.appendChild(dashboardEl("p", "rd-dash-data-note", "این اطلاعات بازدید و محل ثبت‌شده در صفحه را نشان می‌دهد؛ به‌تنهایی نمره، تکمیل درس یا میزان تسلط بر مبحث را اندازه‌گیری نمی‌کند."));
    root.appendChild(statusCard);

    var stats = dashboardEl("div", "rd-dash-stats");
    [
      { number: progressCount, label: "درس‌نامه‌های دارای سابقه" },
      { number: noteCount, label: "یادداشت‌های ذخیره‌شده" },
      { number: weeklyEventCount, label: "فعالیت‌های ۷ روز اخیر" }
    ].forEach(function (item) {
      var stat = dashboardEl("section", "rd-dash-stat");
      stat.appendChild(dashboardEl("strong", "", item.number));
      stat.appendChild(dashboardEl("span", "", item.label));
      stats.appendChild(stat);
    });
    root.appendChild(stats);

    var grid = dashboardEl("div", "rd-dash-grid");

    var notesCard = dashboardCard("یادداشت‌های من", "آخرین یادداشت‌هایی که در کتاب‌ها و فصل‌ها ذخیره کرده‌ای.");
    if (notesResult && notesResult.error) {
      notesCard.appendChild(dashboardEmpty("دریافت یادداشت‌ها با خطا روبه‌رو شد. اتصال یا سیاست دسترسی جدول را بررسی کن."));
    } else if (!notes.length) {
      notesCard.appendChild(dashboardEmpty("هنوز یادداشتی در این حساب ثبت نشده است."));
    } else {
      notes.forEach(function (note) {
        var item = dashboardEl("article", "rd-dash-item");
        item.appendChild(dashboardEl("strong", "", note.title || "یادداشت آموزشی"));
        var preview = (note.body || "").trim();
        if (preview.length > 150) preview = preview.slice(0, 150) + "…";
        item.appendChild(dashboardEl("p", "", preview || "این یادداشت هنوز متنی ندارد."));
        item.appendChild(dashboardEl("small", "", dashboardDate(note.updated_at)));
        var href = dashboardSafeHref(note.page_url, false);
        if (href) {
          var link = dashboardEl("a", "rd-dash-inline-link", "باز کردن صفحه");
          link.href = href;
          item.appendChild(link);
        }
        notesCard.appendChild(item);
      });
    }
    grid.appendChild(notesCard);

    var progressCard = dashboardCard("مسیرهای مطالعه", "آخرین درس‌نامه‌ها و محل‌هایی که برای ادامهٔ مطالعه ذخیره شده‌اند.");
    if (progressResult && progressResult.error) {
      progressCard.appendChild(dashboardEmpty("دریافت سوابق مطالعه با خطا روبه‌رو شد."));
    } else if (!progress.length) {
      progressCard.appendChild(dashboardEmpty("هنوز مسیر مطالعه‌ای ثبت نشده است."));
    } else {
      progress.forEach(function (entry) {
        var item = dashboardEl("article", "rd-dash-item");
        item.appendChild(dashboardEl("strong", "", entry.title || "صفحهٔ آموزشی"));
        if (entry.last_interaction) item.appendChild(dashboardEl("p", "", "آخرین بخش: " + entry.last_interaction));
        item.appendChild(dashboardEl("small", "", dashboardDate(entry.last_opened_at)));
        var href = dashboardSafeHref(entry.page_url, true);
        if (href) {
          var link = dashboardEl("a", "rd-dash-inline-link", "ادامهٔ مطالعه");
          link.href = href;
          item.appendChild(link);
        }
        progressCard.appendChild(item);
      });
    }
    grid.appendChild(progressCard);

    var activityCard = dashboardCard("فعالیت‌های هفت روز اخیر", "رویدادهایی که در یک هفتهٔ گذشته هنگام استفاده از دانافراز ثبت شده‌اند.");
    var labels = {
      page_opened: "بازدید از صفحه",
      grade_selected: "انتخاب پایه",
      book_selected: "انتخاب کتاب",
      chapter_selected: "انتخاب فصل",
      lesson_opened: "باز کردن درس‌نامه",
      question_opened: "باز کردن خودآزمایی",
      lesson_subsection_selected: "انتخاب زیرعنوان",
      note_saved: "ذخیرهٔ یادداشت",
      lesson_navigation: "جابجایی بین فصل‌ها",
      theme_changed: "تغییر رنگ صفحه"
    };
    if (eventsResult && eventsResult.error) {
      activityCard.appendChild(dashboardEmpty("دریافت فعالیت‌ها با خطا روبه‌رو شد."));
    } else if (!events.length) {
      activityCard.appendChild(dashboardEmpty("در هفت روز گذشته فعالیتی در این حساب ثبت نشده است."));
    } else {
      events.forEach(function (event) {
        var item = dashboardEl("article", "rd-dash-item rd-dash-activity");
        var description = labels[event.event_type] || "فعالیت آموزشی";
        if (event.details && event.details.label) description += " · " + event.details.label;
        if (event.details && event.details.question) description += " · " + event.details.question;
        if (event.details && event.details.subsection) description += " · " + event.details.subsection;
        item.appendChild(dashboardEl("strong", "", description));
        item.appendChild(dashboardEl("p", "", event.title || ""));
        item.appendChild(dashboardEl("small", "", dashboardDate(event.created_at)));
        activityCard.appendChild(item);
      });
    }
    grid.appendChild(activityCard);

    var accountCard = dashboardCard("حساب کاربری", "وضعیت حساب و راه‌های نگه‌داری از اطلاعات.");
    accountCard.appendChild(dashboardEl("p", "rd-dash-account-email", user.email || "حساب بدون ایمیل"));
    if (anonymousAccount) {
      accountCard.appendChild(dashboardEmpty("این نشست برای ذخیرهٔ ابری پیشرفت و یادداشت‌ها فعال است؛ از خروج از آن خودداری کن، چون حساب ناشناس قابل ورود مجدد نیست."));
    } else {
      var signOut = dashboardEl("button", "rd-secondary-btn rd-dash-signout", "خروج از حساب");
      signOut.type = "button";
      signOut.addEventListener("click", async function () {
        signOut.disabled = true;
        var result = await supabaseClient.auth.signOut();
        if (result && result.error) {
          signOut.disabled = false;
          accountCard.appendChild(dashboardEmpty("خروج انجام نشد. دوباره امتحان کن."));
        }
      });
      accountCard.appendChild(signOut);
    }
    grid.appendChild(accountCard);

    root.appendChild(grid);

    var errors = [];
    if (profileResult && profileResult.error) errors.push("مشخصات حساب");
    if (notesResult && notesResult.error) errors.push("یادداشت‌ها");
    if (progressResult && progressResult.error) errors.push("پیشرفت مطالعه");
    if (eventsResult && eventsResult.error) errors.push("فعالیت‌ها");
    if (errors.length) {
      root.appendChild(dashboardEl("p", "rd-dash-warning", "بخشی از اطلاعات دریافت نشد: " + errors.join("، ") + "."));
    }
  }

  function updateAccountButton() {
    var button = document.getElementById("rdAccountBtn");
    if (!button) return;
    var user = currentUser();
    if (activeSession && user.guest) button.textContent = "حساب بدون ایمیل";
    else if (activeSession) button.textContent = user.name;
    else button.textContent = "ورود / ثبت‌نام";
    button.title = activeSession ? "حساب کاربری" : "ورود یا ایجاد حساب کاربری";
    var dashboardLink = document.getElementById("rdDashboardLink");
    if (dashboardLink) dashboardLink.hidden = !activeSession;
  }
  function setAuthMode(mode) {
    authMode = mode === "signup" ? "signup" : "signin";
    var nameWrap = document.getElementById("rdNameWrap");
    var submit = document.getElementById("rdAuthSubmit");
    var signIn = document.getElementById("rdTabSignIn");
    var signUp = document.getElementById("rdTabSignUp");
    if (nameWrap) nameWrap.hidden = authMode !== "signup";
    if (submit) submit.textContent = authMode === "signup" ? "ساخت حساب کاربری" : "ورود به حساب";
    var resend = document.getElementById("rdResendConfirmation");
    var updatesWrap = document.getElementById("rdSignupUpdatesWrap");
    var emailInput = document.getElementById("rdEmail");
    var passwordInput = document.getElementById("rdPassword");
    var noEmailButton = document.getElementById("rdContinueWithoutEmail");
    if (emailInput) emailInput.required = authMode === "signin";
    if (passwordInput) passwordInput.required = authMode === "signin" || !!(emailInput && emailInput.value.trim());
    if (noEmailButton) noEmailButton.hidden = authMode !== "signup" || !!(emailInput && emailInput.value.trim());
    if (resend) resend.style.display = authMode === "signup" ? "block" : "none";
    if (updatesWrap) updatesWrap.hidden = authMode !== "signup";
    if (signIn) signIn.classList.toggle("active", authMode === "signin");
    if (signUp) signUp.classList.toggle("active", authMode === "signup");
    message(document.getElementById("rdAuthMessage"), "", false);
  }
  function buildAccountUI() {
    var nav = document.querySelector(".nav");
    if (!nav) return;
    var mark = nav.querySelector(".brand-mark");
    if (mark && logoUrl) {
      var img = document.createElement("img");
      img.src = logoUrl;
      img.alt = "نشان دانافراز";
      img.decoding = "async";
      mark.replaceChildren(img);
    }
    if (!document.getElementById("rdDashboardLink")) {
      var dashboardLink = document.createElement("a");
      dashboardLink.id = "rdDashboardLink";
      dashboardLink.className = "rd-dashboard-link";
      dashboardLink.href = new URL("../dashboard/", assetRoot).href;
      dashboardLink.textContent = "پنل من";
      dashboardLink.hidden = true;
      nav.appendChild(dashboardLink);
    }
    if (!document.getElementById("rdAccountBtn")) {
      var button = document.createElement("button");
      button.id = "rdAccountBtn";
      button.type = "button";
      button.className = "rd-account-btn";
      button.textContent = "ورود / ثبت‌نام";
      button.addEventListener("click", openAccountModal);
      nav.appendChild(button);
    }
    if (document.getElementById("rdAccountModal")) return;
    var modal = document.createElement("div");
    modal.id = "rdAccountModal";
    modal.className = "rd-modal";
    modal.setAttribute("aria-hidden", "true");
    modal.innerHTML =
      '<section class="rd-dialog" role="dialog" aria-modal="true" aria-labelledby="rdModalTitle">' +
        '<button class="rd-close" type="button" aria-label="بستن">×</button>' +
        '<div class="rd-dialog-top"><img class="rd-dialog-logo" src="' + logoUrl + '" alt=""><div><h2 id="rdModalTitle">حساب دانافراز</h2><p>پیشرفت و یادداشت‌هایت را نگه دار.</p></div></div>' +
        '<div class="rd-tabs"><button id="rdTabSignIn" type="button" class="active">ورود</button><button id="rdTabSignUp" type="button">ثبت‌نام</button></div>' +
        '<form id="rdAuthForm" novalidate>' +
          '<label class="rd-field" id="rdNameWrap" hidden>نام و نام خانوادگی<input id="rdDisplayName" autocomplete="name" maxlength="80" placeholder="مثلاً احمد آبکیان"></label>' +
          '<label class="rd-field">ایمیل (اختیاری)<input id="rdEmail" type="email" autocomplete="email" placeholder="name@example.com"></label>' +
          '<label class="rd-field">گذرواژه<input id="rdPassword" type="password" minlength="8" autocomplete="current-password" placeholder="حداقل ۸ نویسه"></label>' +
          '<label class="rd-consent" id="rdSignupUpdatesWrap" hidden><input id="rdSignupUpdatesOptIn" type="checkbox"><span>مایلم خبرهای آموزشی و به‌روزرسانی‌های دانافراز را با ایمیل دریافت کنم. این گزینه اختیاری است.</span></label>' +
          '<div id="rdAuthMessage" class="rd-auth-message" role="status"></div>' +
          '<button id="rdAuthSubmit" class="rd-primary-btn" type="submit" style="width:100%">ورود به حساب</button>' +
          '<button id="rdContinueWithoutEmail" class="rd-secondary-btn" type="button" style="margin-top:8px" hidden>ساخت حساب بدون ایمیل</button>' +
          '<button id="rdResendConfirmation" class="rd-secondary-btn" type="button" style="display:none;margin-top:8px">ارسال دوبارهٔ ایمیل فعال‌سازی</button>' +
        '</form>' +
        '<div class="rd-user-card" id="rdSignedIn" hidden></div>' +
        '<section class="rd-user-card" id="rdUpgradeBox" hidden>' +
          '<div id="rdUpgradeEmailStage">' +
            '<strong>فعال‌کردن امکانات بیشتر</strong>' +
            '<p>با تأیید ایمیل، حسابت دائمی می‌شود؛ می‌توانی سوابق را بین دستگاه‌ها همگام کنی و اعلان‌های مهم آموزشی و به‌روزرسانی‌ها را دریافت کنی.</p>' +
            '<form id="rdUpgradeEmailForm">' +
              '<label class="rd-field">نشانی ایمیل<input id="rdUpgradeEmail" type="email" required autocomplete="email" placeholder="name@example.com"></label>' +
              '<label class="rd-consent"><input id="rdUpgradeUpdatesOptIn" type="checkbox"><span>مایلم خبرهای آموزشی و به‌روزرسانی‌های دانافراز را با ایمیل دریافت کنم. این گزینه اختیاری است.</span></label>' +
              '<div id="rdUpgradeMessage" class="rd-auth-message" role="status"></div>' +
              '<button class="rd-primary-btn" type="submit" style="width:100%">ارسال پیوند تأیید ایمیل</button>' +
            '</form>' +
          '</div>' +
          '<div id="rdUpgradePasswordStage" hidden>' +
            '<strong>ایمیلت تأیید شد!</strong>' +
            '<p>برای اینکه بعداً بتوانی در دستگاه دیگری وارد همین حساب شوی، یک گذرواژه بساز.</p>' +
            '<form id="rdUpgradePasswordForm">' +
              '<label class="rd-field">گذرواژهٔ جدید<input id="rdNewPassword" type="password" minlength="8" required autocomplete="new-password" placeholder="حداقل ۸ نویسه"></label>' +
              '<label class="rd-field">تکرار گذرواژه<input id="rdConfirmPassword" type="password" minlength="8" required autocomplete="new-password" placeholder="تکرار گذرواژه"></label>' +
              '<div id="rdPasswordMessage" class="rd-auth-message" role="status"></div>' +
              '<button class="rd-primary-btn" type="submit" style="width:100%">ذخیرهٔ گذرواژه و فعال‌سازی حساب</button>' +
            '</form>' +
          '</div>' +
        '</section>' +
        '<div class="rd-cloud-hint" id="rdCloudHint">بدون ایمیل هم می‌توانی یک حساب ابری بسازی؛ این حساب به همین مرورگر وابسته است.</div>' +
        '<div class="rd-guest-box" id="rdGuestBox"><p>بدون ایمیل هم می‌توانی یک حساب ابری بسازی. پیشرفت و یادداشت‌ها روی سرور ذخیره می‌شوند، اما این حساب با پاک‌شدن داده‌های مرورگر یا تعویض دستگاه قابل بازیابی نیست.</p><label class="rd-field">نام نمایشی (اختیاری)<input id="rdGuestName" maxlength="80" placeholder="نامی که در سایت نمایش داده شود"></label><button class="rd-secondary-btn" id="rdContinueGuest" type="button">ساخت حساب بدون ایمیل</button></div>' +
        '<button class="rd-secondary-btn" id="rdSignOut" type="button" hidden>خروج از حساب</button>' +
      '</section>';
    document.body.appendChild(modal);
    modal.querySelector(".rd-close").addEventListener("click", closeAccountModal);
    modal.addEventListener("click", function (event) { if (event.target === modal) closeAccountModal(); });
    document.getElementById("rdTabSignIn").addEventListener("click", function () { setAuthMode("signin"); });
    document.getElementById("rdTabSignUp").addEventListener("click", function () { setAuthMode("signup"); });
    document.getElementById("rdAuthForm").addEventListener("submit", submitAuth);
    document.getElementById("rdEmail").addEventListener("input", function () {
      var passwordInput = document.getElementById("rdPassword");
      var noEmailButton = document.getElementById("rdContinueWithoutEmail");
      passwordInput.required = authMode === "signin" || !!this.value.trim();
      if (noEmailButton) noEmailButton.hidden = authMode !== "signup" || !!this.value.trim();
    });
    document.getElementById("rdContinueWithoutEmail").addEventListener("click", async function () {
      var name = document.getElementById("rdDisplayName").value.trim();
      if (!name) {
        message(document.getElementById("rdAuthMessage"), "ابتدا نام و نام خانوادگی را وارد کن.", true);
        document.getElementById("rdDisplayName").focus();
        return;
      }
      this.disabled = true;
      this.textContent = "در حال ساخت حساب ابری...";
      await startLimitedSession(name);
      this.disabled = false;
      this.textContent = "ساخت حساب بدون ایمیل";
    });
    document.getElementById("rdResendConfirmation").addEventListener("click", resendSignupConfirmation);
    document.getElementById("rdUpgradeEmailForm").addEventListener("submit", submitUpgradeEmail);
    document.getElementById("rdUpgradePasswordForm").addEventListener("submit", submitUpgradePassword);
    document.getElementById("rdContinueGuest").addEventListener("click", startLimitedSession);
    document.getElementById("rdSignOut").addEventListener("click", async function () {
      if (supabaseClient) {
        var result = await supabaseClient.auth.signOut();
        if (result.error) message(document.getElementById("rdAuthMessage"), friendlyAuthError(result.error), true);
      }
    });
    updateAccountModal();
  }
  function openAccountModal() {
    var modal = document.getElementById("rdAccountModal");
    if (!modal) return;
    updateAccountModal();
    modal.classList.add("open");
    modal.setAttribute("aria-hidden", "false");
    var first = modal.querySelector("input:not([type=hidden])");
    if (first) first.focus();
  }
  function closeAccountModal() {
    var modal = document.getElementById("rdAccountModal");
    if (!modal) return;
    modal.classList.remove("open");
    modal.setAttribute("aria-hidden", "true");
  }
  function updateAccountModal() {
    var form = document.getElementById("rdAuthForm");
    var tabs = document.querySelector(".rd-tabs");
    var signed = document.getElementById("rdSignedIn");
    var upgradeBox = document.getElementById("rdUpgradeBox");
    var emailStage = document.getElementById("rdUpgradeEmailStage");
    var passwordStage = document.getElementById("rdUpgradePasswordStage");
    var signOut = document.getElementById("rdSignOut");
    var guestBox = document.getElementById("rdGuestBox");
    var hint = document.getElementById("rdCloudHint");
    if (!form) return;
    var user = currentUser();
    var cloudConfigured = !!supabaseClient;
    var hasSession = !!(activeSession && activeSession.user);
    var isAnonymous = hasSession && isAnonymousAuthUser(activeSession.user);
    var pendingUpgrade = hasSession && safeRead(upgradePendingKey(activeSession.user.id), false);
    if (hasSession && !isAnonymous) {
      form.hidden = true;
      tabs.hidden = true;
      guestBox.hidden = true;
      hint.hidden = true;
      signed.hidden = false;
      upgradeBox.hidden = !!pendingUpgrade ? false : true;
      emailStage.hidden = true;
      passwordStage.hidden = !pendingUpgrade;
      signOut.hidden = false;
      signed.innerHTML = "";
      var strong = document.createElement("strong");
      strong.textContent = user.name;
      var email = document.createElement("span");
      email.textContent = (user.email || "") + (activeSession.user.email_confirmed_at ? " · ایمیل تأییدشده" : " · حساب کاربری");
      var dashboardAction = document.createElement("a");
      dashboardAction.className = "rd-dashboard-link rd-signed-dashboard-link";
      dashboardAction.href = new URL("../dashboard/", assetRoot).href;
      dashboardAction.textContent = "مشاهدهٔ مشخصات و فعالیت‌ها";
      signed.append(strong, email, dashboardAction);
    } else if (isAnonymous) {
      form.hidden = true;
      tabs.hidden = true;
      guestBox.hidden = true;
      hint.hidden = true;
      signed.hidden = false;
      upgradeBox.hidden = false;
      emailStage.hidden = false;
      passwordStage.hidden = true;
      signOut.hidden = true;
      signed.innerHTML = "";
      var anonName = document.createElement("strong");
      anonName.textContent = user.name + " · حساب بدون ایمیل";
      var anonInfo = document.createElement("span");
      anonInfo.textContent = "پیشرفت و یادداشت‌ها در حساب ابری همین مرورگر ذخیره می‌شوند. برای بازیابی حساب روی دستگاه دیگر، بعداً باید یک روش ورود دائمی به آن پیوند بدهی.";
      signed.append(anonName, anonInfo);
      if (pendingUpgrade) {
        message(document.getElementById("rdUpgradeMessage"), "درخواست پیوند حساب ثبت شده است. ایمیل تأیید را در همین مرورگر باز کن تا سابقهٔ فعلی حفظ شود.", false);
      } else {
        message(document.getElementById("rdUpgradeMessage"), "", false);
      }
    } else {
      form.hidden = false;
      tabs.hidden = false;
      guestBox.hidden = false;
      hint.hidden = false;
      signed.hidden = true;
      upgradeBox.hidden = true;
      signOut.hidden = true;
      hint.textContent = cloudConfigured
        ? "می‌توانی با ایمیل یا بدون ایمیل وارد شوی. حساب بدون ایمیل هم پیشرفت و یادداشت‌ها را در فضای ابری همین مرورگر ذخیره می‌کند؛ اما پس از پاک‌شدن داده‌های مرورگر یا تعویض دستگاه قابل بازیابی نیست."
        : "اتصال حساب کاربری هنوز آماده نیست. می‌توانی از محتوای آموزشی استفاده کنی؛ یادداشت‌ها در همین مرورگر نگه‌داری می‌شوند.";
      setAuthMode(authMode);
    }
    var guestName = document.getElementById("rdGuestName");
    if (guestName && !guestName.value) guestName.value = guestProfile().name === "کاربر مهمان" ? "" : guestProfile().name;
  }
  async function resendSignupConfirmation() {
    var status = document.getElementById("rdAuthMessage");
    var emailInput = document.getElementById("rdEmail");
    var email = emailInput ? emailInput.value.trim() : "";
    var button = document.getElementById("rdResendConfirmation");
    if (!supabaseClient) {
      message(status, "اتصال به حساب ابری برقرار نیست؛ صفحه را تازه‌سازی کن و دوباره امتحان کن.", true);
      return;
    }
    if (!email || !emailInput.checkValidity()) {
      message(status, "ابتدا ایمیل حساب ثبت‌شده را درست وارد کن.", true);
      if (emailInput) emailInput.focus();
      return;
    }
    button.disabled = true;
    button.textContent = "در حال ارسال...";
    var result;
    try {
      result = await supabaseClient.auth.resend({
        type: "signup",
        email: email,
        options: { emailRedirectTo: authRedirectUrl() }
      });
    } catch (error) {
      result = { error: error };
    }
    button.disabled = false;
    button.textContent = "ارسال دوبارهٔ ایمیل تأیید";
    if (result && result.error) {
      var errorText = result.error.message || "خطای نامشخص";
      if (/rate.?limit|too many|over_email_send_rate_limit/i.test(errorText)) {
        message(status, "محدودیت ارسال ایمیل فعال شده است. فعلاً درخواست تازه نزن و بعداً دوباره امتحان کن.", true);
      } else {
        message(status, friendlyAuthError(result.error), true);
      }
    } else {
      message(status, "پیوند فعال‌سازی به ایمیلت فرستاده شد. صندوق ورودی و پوشهٔ هرزنامه را بررسی کن.", false);
    }
  }

  function friendlyAuthError(error) {
    var raw = error && error.message ? String(error.message) : "";
    if (/invalid login credentials|invalid email or password/i.test(raw)) return "ایمیل یا گذرواژه درست نیست.";
    if (/user already registered|email_exists|already been registered/i.test(raw)) return "این ایمیل قبلاً برای حسابی ثبت شده است. از بخش ورود استفاده کن.";
    if (/rate.?limit|too many|over_email_send_rate_limit/i.test(raw)) return "تعداد درخواست‌ها زیاد شده است. کمی بعد دوباره امتحان کن.";
    if (/email not confirmed|email_not_confirmed/i.test(raw)) return "ابتدا ایمیلت را از پیوند ارسال‌شده تأیید کن.";
    if (/anonymous_provider_disabled|anonymous sign.?ins.*disabled/i.test(raw)) return "ورود بدون ایمیل هنوز در تنظیمات حساب فعال نشده است.";
    if (/weak password|password should be/i.test(raw)) return "گذرواژه ضعیف است؛ یک گذرواژهٔ قوی‌تر با دست‌کم ۸ نویسه انتخاب کن.";
    if (/invalid email|email address is invalid/i.test(raw)) return "نشانی ایمیل معتبر نیست.";
    return "عملیات انجام نشد. اطلاعات را بررسی کن و دوباره تلاش کن.";
  }

  async function startLimitedSession(displayNameOverride) {
    var status = document.getElementById("rdAuthMessage");
    var button = document.getElementById("rdContinueGuest");
    var oldGuest = guestProfile();
    var requestedName = typeof displayNameOverride === "string" ? displayNameOverride : "";
    var guestNameInput = document.getElementById("rdGuestName");
    var displayName = (requestedName || (guestNameInput && guestNameInput.value) || "").trim() || "دانش‌آموز";
    if (!supabaseClient) {
      message(status, "اتصال حساب موقت هنوز آماده نیست. فعلاً از درس‌ها استفاده کن و بعداً دوباره امتحان کن.", true);
      return;
    }
    button.disabled = true;
    button.textContent = "در حال ورود...";
    var result;
    try {
      result = await supabaseClient.auth.signInAnonymously({
        options: { data: { display_name: displayName } }
      });
    } catch (error) {
      result = { error: error };
    }
    button.disabled = false;
    button.textContent = "ساخت حساب بدون ایمیل";
    if (result && result.error) {
      message(status, friendlyAuthError(result.error), true);
      return;
    }
    if (!result || !result.data || !result.data.session || !result.data.user) {
      message(status, "ورود بدون ایمیل کامل نشد. دوباره تلاش کن.", true);
      return;
    }
    migrateLocalGuestData(oldGuest.id, result.data.user.id);
    safeWrite("guest-profile", { id: result.data.user.id, name: displayName, guest: true });
    activeSession = result.data.session;
    await syncLocalDataForUser(result.data.user.id);
    updateAccountButton();
    updateAccountModal();
    closeAccountModal();
    loadDashboard();
    loadContinueCard();
  }

  async function submitUpgradeEmail(event) {
    event.preventDefault();
    var status = document.getElementById("rdUpgradeMessage");
    var emailInput = document.getElementById("rdUpgradeEmail");
    var email = emailInput.value.trim();
    var updatesOptIn = !!document.getElementById("rdUpgradeUpdatesOptIn").checked;
    var user = activeSession && activeSession.user;
    if (!supabaseClient || !user || !isAnonymousAuthUser(user)) {
      message(status, "برای تکمیل حساب، ابتدا وارد حالت محدود شو.", true);
      return;
    }
    if (!email || !emailInput.checkValidity()) {
      message(status, "یک نشانی ایمیل معتبر وارد کن.", true);
      emailInput.focus();
      return;
    }
    var button = document.querySelector("#rdUpgradeEmailForm button[type=submit]");
    button.disabled = true;
    button.textContent = "در حال ارسال...";
    var result;
    try {
      result = await supabaseClient.auth.updateUser(
        { email: email },
        { emailRedirectTo: authRedirectUrl() }
      );
    } catch (error) {
      result = { error: error };
    }
    button.disabled = false;
    button.textContent = "ارسال پیوند تأیید ایمیل";
    if (result && result.error) {
      message(status, friendlyAuthError(result.error), true);
      return;
    }
    safeWrite(upgradePendingKey(user.id), true);
    safeWrite("email-updates-consent:" + user.id, updatesOptIn);
    message(status, "پیوند تأیید برایت فرستاده شد. آن را در همین مرورگر باز کن؛ با این کار حساب موقت و سوابق فعلی‌ات حفظ می‌شود. دریافت خبرهای آموزشی فقط در صورت انتخاب گزینهٔ اختیاری فعال خواهد شد.", false);
    refreshPendingUpgradeSession();
  }

  async function submitUpgradePassword(event) {
    event.preventDefault();
    var status = document.getElementById("rdPasswordMessage");
    var password = document.getElementById("rdNewPassword").value;
    var confirm = document.getElementById("rdConfirmPassword").value;
    var user = activeSession && activeSession.user;
    if (!supabaseClient || !user || isAnonymousAuthUser(user)) {
      message(status, "ابتدا پیوند تأیید ایمیل را باز کن.", true);
      return;
    }
    if (password.length < 8) {
      message(status, "گذرواژه باید دست‌کم ۸ نویسه داشته باشد.", true);
      return;
    }
    if (password !== confirm) {
      message(status, "دو گذرواژه با هم یکسان نیستند.", true);
      return;
    }
    var button = document.querySelector("#rdUpgradePasswordForm button[type=submit]");
    button.disabled = true;
    button.textContent = "در حال ذخیره...";
    var result;
    try {
      result = await supabaseClient.auth.updateUser({ password: password });
    } catch (error) {
      result = { error: error };
    }
    button.disabled = false;
    button.textContent = "ذخیرهٔ گذرواژه و فعال‌سازی حساب";
    if (result && result.error) {
      message(status, friendlyAuthError(result.error), true);
      return;
    }
    var userId = user.id;
    try { localStorage.removeItem(STORE + upgradePendingKey(userId)); } catch (ignored) {}
    try {
      var refreshed = await supabaseClient.auth.refreshSession();
      if (refreshed && refreshed.data && refreshed.data.session) activeSession = refreshed.data.session;
    } catch (ignored) {}
    await syncLocalDataForUser(userId);
    updateAccountButton();
    updateAccountModal();
    loadDashboard();
    flushEvents();
    message(status, "حسابت فعال شد. از این پس می‌توانی در دستگاه‌های دیگر هم وارد شوی.", false);
  }

  async function submitAuth(event) {
    event.preventDefault();
    var status = document.getElementById("rdAuthMessage");
    var email = document.getElementById("rdEmail").value.trim();
    var password = document.getElementById("rdPassword").value;
    if (authMode === "signup" && !email) {
      var anonymousDisplayName = document.getElementById("rdDisplayName").value.trim();
      if (!anonymousDisplayName) {
        message(status, "برای ساخت حساب محدود، نام نمایشی را وارد کن.", true);
        document.getElementById("rdDisplayName").focus();
        return;
      }
      var anonymousSubmit = document.getElementById("rdAuthSubmit");
      anonymousSubmit.disabled = true;
      anonymousSubmit.textContent = "در حال ساخت حساب محدود...";
      await startLimitedSession(anonymousDisplayName);
      anonymousSubmit.disabled = false;
      anonymousSubmit.textContent = "ساخت حساب کاربری";
      return;
    }
    if (!email) {
      message(status, "برای ورود به حساب قبلی، ایمیل را وارد کن؛ برای ثبت‌نام می‌توانی ایمیل را خالی بگذاری.", true);
      document.getElementById("rdEmail").focus();
      return;
    }
    if (!document.getElementById("rdEmail").checkValidity()) {
      message(status, "نشانی ایمیل واردشده معتبر نیست.", true);
      document.getElementById("rdEmail").focus();
      return;
    }
    if (!password) {
      message(status, "گذرواژه را وارد کن.", true);
      document.getElementById("rdPassword").focus();
      return;
    }
    if (password.length < 8) {
      message(status, "گذرواژه باید دست‌کم ۸ نویسه داشته باشد.", true);
      document.getElementById("rdPassword").focus();
      return;
    }
    if (!supabaseClient) {
      message(status, "ورود با ایمیل فعلاً آماده نیست. می‌توانی از محتوای آموزشی استفاده کنی و بعداً دوباره برای ساخت حساب تلاش کنی.", true);
      return;
    }
    var result;
    var submit = document.getElementById("rdAuthSubmit");
    submit.disabled = true;
    submit.textContent = "در حال بررسی...";
    try {
      if (authMode === "signup") {
        var displayName = document.getElementById("rdDisplayName").value.trim();
        if (!displayName) {
          message(status, "نام و نام خانوادگی را وارد کن.", true);
          submit.disabled = false;
          submit.textContent = "ساخت حساب کاربری";
          return;
        }
        result = await supabaseClient.auth.signUp({
          email: email,
          password: password,
          options: {
            data: {
              display_name: displayName,
              product_updates_opt_in: !!document.getElementById("rdSignupUpdatesOptIn").checked
            },
            emailRedirectTo: authRedirectUrl()
          }
        });
        if (!result.error && !result.data.session) {
          message(status, "ثبت‌نام انجام شد. برای فعال‌کردن حساب، پیوندی را که به ایمیلت فرستاده‌ایم باز کن؛ سپس با ایمیل و گذرواژه وارد شو.", false);
        }
      } else {
        result = await supabaseClient.auth.signInWithPassword({ email: email, password: password });
      }
    } catch (error) {
      result = { error: error };
    }
    submit.disabled = false;
    submit.textContent = authMode === "signup" ? "ساخت حساب کاربری" : "ورود به حساب";
    if (result && result.error) {
      message(status, friendlyAuthError(result.error), true);
    } else if (result && result.data && result.data.session) {
      var oldGuest = guestProfile();
      activeSession = result.data.session;
      if (activeSession.user && !isAnonymousAuthUser(activeSession.user)) {
        migrateLocalGuestData(oldGuest.id, activeSession.user.id);
        await syncLocalDataForUser(activeSession.user.id);
      }
      updateAccountButton();
      updateAccountModal();
      closeAccountModal();
      flushEvents();
      saveProgress();
      loadContinueCard();
    }
  }
  async function initSupabase() {
    if (!isCloudReady()) return;
    try {
      if (!window.supabase) {
        await new Promise(function (resolve, reject) {
          var script = document.createElement("script");
          script.src = "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2";
          script.onload = resolve;
          script.onerror = reject;
          document.head.appendChild(script);
        });
      }
      supabaseClient = window.supabase.createClient(CONFIG.supabaseUrl, CONFIG.supabaseAnonKey);
      loadAnnouncements();
      var result = await supabaseClient.auth.getSession();
      if (result.data) activeSession = result.data.session;
      supabaseClient.auth.onAuthStateChange(function (_event, session) {
        activeSession = session;
        if (activeSession && activeSession.user) syncLocalDataOncePerTab(activeSession.user.id);
        updateAccountButton();
        updateAccountModal();
        loadDashboard();
        refreshPendingUpgradeSession();
        if (activeSession) {
          flushEvents();
          saveProgress();
          loadContinueCard();
          mountNotesPanel();
          restoreLessonProgress();
        }
      });
      updateAccountButton();
      updateAccountModal();
      loadDashboard();
      if (activeSession && activeSession.user) syncLocalDataOncePerTab(activeSession.user.id);
      refreshPendingUpgradeSession();
      if (activeSession) {
        flushEvents();
        saveProgress();
        loadContinueCard();
        restoreLessonProgress();
        mountNotesPanel();
      }
    } catch (error) {
      supabaseClient = null;
      var status = document.getElementById("rdAuthMessage");
      message(status, "اتصال به سرویس حساب کاربری برقرار نشد. یادداشت‌ها همچنان روی مرورگر حفظ می‌شوند.", true);
      updateAccountModal();
      loadDashboard();
    }
  }
  function handleTrackedClick(event) {
    var target = event.target;
    if (!target || !target.closest) return;
    var grade = target.closest(".grade-btn");
    if (grade) eventRecord("grade_selected", { label: grade.innerText.trim(), href: grade.href || "" });
    var book = target.closest(".book-card");
    if (book) eventRecord("book_selected", { label: book.innerText.trim() });
    var chapter = target.closest(".chapter-btn");
    if (chapter) {
      var all = Array.prototype.slice.call(document.querySelectorAll(".chapter-btn"));
      var index = all.indexOf(chapter);
      var params = new URLSearchParams(location.search);
      params.set("unit", String(index + 1));
      var targetUrl = location.pathname + "?" + params.toString();
      var upcoming = {
        resource_key: location.pathname + "?" + Array.from(params.entries()).sort().map(function (p) { return p[0] + "=" + p[1]; }).join("&"),
        page_url: targetUrl,
        title: chapter.textContent.trim(),
        scroll_y: 0,
        scroll_ratio: 0,
        last_interaction: "",
        last_opened_at: new Date().toISOString()
      };
      var user = currentUser();
      safeWrite(localProgressKey(user, upcoming.resource_key), upcoming);
      safeWrite("last-progress:" + user.id, upcoming);
      eventRecord("chapter_selected", { label: chapter.textContent.trim(), unit: index + 1 });
    }
    var question = target.closest(".lesson-check summary, .deep-page-question summary");
    if (question && !question.parentElement.open) {
      lastInteraction = question.textContent.trim();
      eventRecord("question_opened", { question: lastInteraction });
      saveProgress({ last_interaction: lastInteraction });
    }
    var subsection = target.closest(".lesson-toc button");
    if (subsection) {
      lastInteraction = subsection.textContent.trim();
      eventRecord("lesson_subsection_selected", { subsection: lastInteraction });
      saveProgress({ last_interaction: lastInteraction });
    }
    var nav = target.closest(".lesson-navigation button");
    if (nav) eventRecord("lesson_navigation", { action: nav.textContent.trim() });
    var theme = target.closest("[data-theme-choice]");
    if (theme) eventRecord("theme_changed", { theme: theme.dataset.themeChoice });
  }
  function init() {
    assetRoot = scriptAssetRoot();
    logoUrl = new URL("images/danafaraz-logo.jpg?v=20261224-logo-jpg-6", assetRoot).href;
    buildAccountUI();
    updateAccountButton();
    document.addEventListener("click", handleTrackedClick);
    if (window.MutationObserver) {
      noteObserver = new MutationObserver(function () { mountNotesPanel(); });
      var detail = document.getElementById("chapterDetail");
      if (detail) noteObserver.observe(detail, { childList: true, subtree: true });
    }

    // ابتدا نشست حساب را بازیابی می‌کنیم تا رویداد نخست به کاربر درست نسبت داده شود.
    initSupabase().then(function () {
      mountNotesPanel();
      if (isLessonPage()) {
        eventRecord("lesson_opened", { unit: new URLSearchParams(location.search).get("unit") });
        saveProgress();
        restoreLessonProgress();
        var scrollTimer = null;
        window.addEventListener("scroll", function () {
          if (scrollTimer) clearTimeout(scrollTimer);
          scrollTimer = setTimeout(function () { saveProgress(); }, 900);
        }, { passive: true });
        window.addEventListener("pagehide", function () { saveProgress(); });
        document.addEventListener("visibilitychange", function () { if (document.visibilityState === "hidden") saveProgress(); });
      } else {
        eventRecord("page_opened", { page: location.pathname });
      }
      loadContinueCard();
    }).catch(function () {
      // حتی در صورت خطای بازیابی نشست، حالت مهمان باید قابل استفاده بماند.
      mountNotesPanel();
      eventRecord(isLessonPage() ? "lesson_opened" : "page_opened", { page: location.pathname });
      loadContinueCard();
    });
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();