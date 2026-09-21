/* ─────────────────────────────────────────────
   Mark Pais 95 — window manager. No dependencies.
   ───────────────────────────────────────────── */

(function () {
  "use strict";

  var desktop = document.getElementById("desktop");
  var tasks = document.getElementById("tasks");
  var startBtn = document.querySelector(".start-btn");
  var startMenu = document.getElementById("start-menu");
  var mobile = function () { return window.matchMedia("(max-width: 720px)").matches; };
  var touch = function () { return window.matchMedia("(hover: none), (pointer: coarse)").matches; };

  var z = 10;
  var windows = {};

  /* ── register every window ─────────────────────────────────── */

  [].forEach.call(document.querySelectorAll("[data-window]"), function (el) {
    var id = el.id.replace(/^win-/, "");
    windows[id] = {
      id: id,
      el: el,
      title: el.querySelector(".title-bar__text").textContent.trim(),
      iconHref: (el.querySelector(".title-bar__icon use") || {}).getAttribute
        ? el.querySelector(".title-bar__icon use").getAttribute("href")
        : "#ico-computer",
      task: null,
      open: false,
      maximised: false,
      placed: false
    };
  });

  function place(w) {
    if (w.placed || mobile()) return;
    var el = w.el;
    var x = parseInt(el.dataset.x || "80", 10);
    var y = parseInt(el.dataset.y || "60", 10);
    var width = parseInt(el.dataset.w || "420", 10);

    // keep the window on screen on smaller desktops
    var maxX = Math.max(8, desktop.clientWidth - width - 8);
    var maxY = Math.max(8, desktop.clientHeight - 200);
    el.style.width = Math.min(width, desktop.clientWidth - 16) + "px";
    el.style.left = Math.min(x, maxX) + "px";
    el.style.top = Math.min(y, maxY) + "px";
    w.placed = true;
  }

  function focusWindow(w) {
    Object.keys(windows).forEach(function (k) {
      windows[k].el.classList.toggle("is-active", k === w.id);
      if (windows[k].task) windows[k].task.classList.toggle("is-active", k === w.id);
    });
    w.el.style.zIndex = ++z;
  }

  function openWindow(id) {
    var w = windows[id];
    if (!w) return;
    place(w);
    w.el.hidden = false;
    w.open = true;
    if (!w.task) addTask(w);
    w.task.hidden = false;
    focusWindow(w);
    closeStart();
  }

  function closeWindow(w) {
    w.el.hidden = true;
    w.open = false;
    if (w.task) { w.task.remove(); w.task = null; }
    focusTopmost();
  }

  function minimise(w) {
    w.el.hidden = true;
    if (w.task) w.task.classList.remove("is-active");
    focusTopmost();
  }

  function toggleMax(w) {
    if (mobile()) return;
    w.maximised = !w.maximised;
    var el = w.el;
    if (w.maximised) {
      w.restore = { left: el.style.left, top: el.style.top, width: el.style.width };
      el.style.left = "0px";
      el.style.top = "0px";
      el.style.width = desktop.clientWidth + "px";
      el.style.height = desktop.clientHeight + "px";
    } else {
      el.style.left = w.restore.left;
      el.style.top = w.restore.top;
      el.style.width = w.restore.width;
      el.style.height = "";
    }
  }

  function focusTopmost() {
    var best = null;
    Object.keys(windows).forEach(function (k) {
      var w = windows[k];
      if (w.el.hidden) return;
      if (!best || +w.el.style.zIndex > +best.el.style.zIndex) best = w;
    });
    if (best) focusWindow(best);
  }

  /* ── taskbar ───────────────────────────────────────────────── */

  function addTask(w) {
    var b = document.createElement("button");
    b.type = "button";
    b.className = "task";
    b.innerHTML =
      '<svg aria-hidden="true"><use href="' + w.iconHref + '"></use></svg><span></span>';
    b.querySelector("span").textContent = w.title;
    b.addEventListener("click", function () {
      if (w.el.hidden) { w.el.hidden = false; focusWindow(w); }
      else if (w.el.classList.contains("is-active")) minimise(w);
      else focusWindow(w);
    });
    tasks.appendChild(b);
    w.task = b;
  }

  /* ── window chrome events ──────────────────────────────────── */

  Object.keys(windows).forEach(function (k) {
    var w = windows[k];

    w.el.addEventListener("mousedown", function () { focusWindow(w); });
    w.el.addEventListener("focusin", function () { focusWindow(w); });

    var close = w.el.querySelectorAll("[data-close]");
    [].forEach.call(close, function (b) {
      b.addEventListener("click", function (e) { e.stopPropagation(); closeWindow(w); });
    });
    var min = w.el.querySelector("[data-min]");
    if (min) min.addEventListener("click", function (e) { e.stopPropagation(); minimise(w); });
    var max = w.el.querySelector("[data-max]");
    if (max) max.addEventListener("click", function (e) { e.stopPropagation(); toggleMax(w); });

    var bar = w.el.querySelector("[data-drag]");
    if (bar) {
      bar.addEventListener("dblclick", function (e) {
        if (e.target.closest("button")) return;
        toggleMax(w);
      });
      dragify(w, bar);
    }
  });

  /* ── dragging ──────────────────────────────────────────────── */

  function dragify(w, handle) {
    handle.addEventListener("pointerdown", function (e) {
      if (mobile() || w.maximised) return;
      if (e.target.closest("button")) return;
      if (e.button !== 0) return;

      var rect = w.el.getBoundingClientRect();
      var offX = e.clientX - rect.left;
      var offY = e.clientY - rect.top;
      focusWindow(w);
      handle.setPointerCapture(e.pointerId);

      function move(ev) {
        var x = ev.clientX - offX;
        var y = ev.clientY - offY;
        // keep the title bar reachable
        x = Math.max(-rect.width + 80, Math.min(x, desktop.clientWidth - 60));
        y = Math.max(0, Math.min(y, desktop.clientHeight - 24));
        w.el.style.left = x + "px";
        w.el.style.top = y + "px";
      }
      function up(ev) {
        handle.releasePointerCapture(ev.pointerId);
        handle.removeEventListener("pointermove", move);
        handle.removeEventListener("pointerup", up);
      }
      handle.addEventListener("pointermove", move);
      handle.addEventListener("pointerup", up);
      e.preventDefault();
    });
  }

  /* ── icons ─────────────────────────────────────────────────── */

  [].forEach.call(document.querySelectorAll("[data-open]"), function (btn) {
    var id = btn.getAttribute("data-open");

    // Double-click to open is the authentic gesture, but it's miserable on a
    // touchscreen — there, one tap opens.
    if (btn.classList.contains("icon")) {
      btn.addEventListener("click", function (e) {
        if (touch()) { openWindow(id); return; }
        if (e.detail > 1) return;
        select(btn);
      });
      btn.addEventListener("dblclick", function () { openWindow(id); });
      btn.addEventListener("keydown", function (e) {
        if (e.key === "Enter" || e.key === " ") { e.preventDefault(); openWindow(id); }
      });
    } else {
      btn.addEventListener("click", function () { openWindow(id); });
    }
  });

  function select(btn) {
    [].forEach.call(document.querySelectorAll(".icon"), function (i) {
      i.classList.toggle("is-selected", i === btn);
    });
  }

  desktop.addEventListener("mousedown", function (e) {
    if (e.target === desktop || e.target.closest(".icons") === null) {
      if (!e.target.closest(".icon")) select(null);
    }
  });

  /* ── start menu ────────────────────────────────────────────── */

  function closeStart() {
    startMenu.hidden = true;
    startBtn.setAttribute("aria-expanded", "false");
  }
  startBtn.addEventListener("click", function (e) {
    e.stopPropagation();
    var open = startMenu.hidden;
    startMenu.hidden = !open;
    startBtn.setAttribute("aria-expanded", String(open));
  });
  document.addEventListener("click", function (e) {
    if (!startMenu.hidden && !e.target.closest(".start-menu") && !e.target.closest(".start-btn")) {
      closeStart();
    }
  });
  document.addEventListener("keydown", function (e) {
    if (e.key !== "Escape") return;
    if (!startMenu.hidden) { closeStart(); return; }
    var top = document.querySelector(".window.is-active");
    if (top && !top.hidden) closeWindow(windows[top.id.replace(/^win-/, "")]);
  });

  /* ── clock ─────────────────────────────────────────────────── */

  var clock = document.querySelector("[data-clock]");
  function tick() {
    if (!clock) return;
    try {
      clock.textContent = new Intl.DateTimeFormat("en-US", {
        timeZone: "America/Detroit", hour: "numeric", minute: "2-digit"
      }).format(new Date());
    } catch (err) { clock.textContent = ""; }
  }
  tick();
  setInterval(tick, 20000);

  /* ── reflow on resize ──────────────────────────────────────── */

  var t;
  window.addEventListener("resize", function () {
    clearTimeout(t);
    t = setTimeout(function () {
      Object.keys(windows).forEach(function (k) {
        var w = windows[k];
        if (mobile() || !w.placed || w.maximised) return;
        var el = w.el;
        var left = parseInt(el.style.left, 10) || 0;
        var top = parseInt(el.style.top, 10) || 0;
        el.style.left = Math.min(left, Math.max(8, desktop.clientWidth - 120)) + "px";
        el.style.top = Math.min(top, Math.max(8, desktop.clientHeight - 40)) + "px";
      });
    }, 150);
  });

  /* ── open the front door ───────────────────────────────────────
     On a phone a window covers the whole screen, so opening one on
     load would hide the icons entirely. There, the desktop is the
     landing page.                                                 */

  if (!mobile()) openWindow("readme");
})();
