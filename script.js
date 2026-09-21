/* ─────────────────────────────────────────────
   Mark Pais — interactions. No dependencies.
   ───────────────────────────────────────────── */

(function () {
  "use strict";

  var root = document.documentElement;
  var reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var fine = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  var clamp = function (v, a, b) { return Math.max(a, Math.min(b, v)); };

  if (!reduced) root.classList.add("js");

  /* ── shared render loop ────────────────────────────────────── */

  var frameTasks = [];
  function onFrame(fn) { frameTasks.push(fn); }
  (function tick() {
    for (var i = 0; i < frameTasks.length; i++) frameTasks[i]();
    requestAnimationFrame(tick);
  })();

  /* ── scrolling ───────────────────────────────────────────────
     Trackpads already emit pixel-level inertial momentum, so we stay
     out of their way: no easing on top of theirs, and no non-passive
     wheel listener (one alone would force every scroll off the
     compositor and onto the main thread). Only a classic mouse wheel,
     which really does arrive in coarse steps, gets eased.          */

  var docMax = 1;
  function refreshMetrics() {
    docMax = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
  }
  refreshMetrics();

  var wheelEase = null;
  var menuLocked = false;

  function wheelKind(e) {
    if (e.deltaMode !== 0) return "mouse";
    var d = Math.abs(e.deltaY);
    if (!d) return null;
    if (d < 50 || e.deltaY % 1 !== 0) return "trackpad";
    return "mouse";
  }

  function easeMouseWheel() {
    wheelEase = { target: window.scrollY, current: window.scrollY, running: false };

    window.addEventListener("wheel", function (e) {
      if (menuLocked || e.ctrlKey) return;
      if (wheelKind(e) !== "mouse") { wheelEase.running = false; return; }
      e.preventDefault();
      var delta = e.deltaY;
      if (e.deltaMode === 1) delta *= 16;
      else if (e.deltaMode === 2) delta *= window.innerHeight;
      var from = wheelEase.running ? wheelEase.target : window.scrollY;
      if (!wheelEase.running) wheelEase.current = window.scrollY;
      wheelEase.target = clamp(from + delta, 0, docMax);
      wheelEase.running = true;
    }, { passive: false });

    onFrame(function () {
      if (!wheelEase.running) return;
      var next = wheelEase.current + (wheelEase.target - wheelEase.current) * 0.18;
      if (Math.abs(wheelEase.target - next) < 0.5) {
        next = wheelEase.target;
        wheelEase.running = false;
      }
      wheelEase.current = next;
      window.scrollTo(0, next);
    });
  }

  if (fine && !reduced) {
    var sniff = function (e) {
      if (wheelKind(e) !== "mouse") return;
      window.removeEventListener("wheel", sniff);
      easeMouseWheel();
    };
    window.addEventListener("wheel", sniff, { passive: true });
  }

  function scrollToY(y) {
    if (wheelEase) wheelEase.running = false;
    window.scrollTo({ top: clamp(y, 0, docMax), behavior: reduced ? "auto" : "smooth" });
  }

  /* ── split headings into masked words ──────────────────────── */

  function splitWords(node) {
    var kids = Array.prototype.slice.call(node.childNodes);
    kids.forEach(function (child) {
      if (child.nodeType === 3) {
        if (!child.textContent.trim()) return;
        var frag = document.createDocumentFragment();
        child.textContent.split(/(\s+)/).forEach(function (chunk) {
          if (!chunk) return;
          if (/^\s+$/.test(chunk)) { frag.appendChild(document.createTextNode(" ")); return; }
          var mask = document.createElement("span");
          mask.className = "split__mask";
          var word = document.createElement("span");
          word.className = "split__word";
          word.textContent = chunk;
          mask.appendChild(word);
          frag.appendChild(mask);
        });
        node.replaceChild(frag, child);
      } else if (child.nodeType === 1) {
        splitWords(child);
      }
    });
  }

  if (!reduced) {
    document.querySelectorAll("[data-split]").forEach(function (el) {
      splitWords(el);
      el.querySelectorAll(".split__word").forEach(function (w, i) {
        w.style.transitionDelay = Math.min(i * 0.035, 0.7) + "s";
      });
    });

    document.querySelectorAll("[data-stagger]").forEach(function (list) {
      Array.prototype.forEach.call(list.children, function (child, i) {
        child.style.transitionDelay = Math.min(i * 0.07, 0.6) + "s";
      });
    });
  }

  /* ── reveal on scroll ──────────────────────────────────────── */

  if (!reduced && "IntersectionObserver" in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        entry.target.classList.add("is-in");
        io.unobserve(entry.target);
      });
    }, { rootMargin: "0px 0px -12% 0px", threshold: 0.08 });

    document.querySelectorAll("[data-split], [data-reveal], [data-stagger]").forEach(function (el) {
      if (el.closest(".hero")) return; // hero plays on load, behind the loader
      io.observe(el);
    });
  }

  // hero: reveal once the loader curtain lifts
  var heroDelay = reduced ? 0 : 1500;
  setTimeout(function () {
    document.querySelectorAll(".hero [data-split], .hero [data-reveal]").forEach(function (el) {
      el.classList.add("is-in");
    });
  }, heroDelay);

  /* ── horizontal pinned section ─────────────────────────────── */

  var pin = document.querySelector("[data-pin]");
  var track = document.querySelector("[data-track]");
  var things = document.querySelector(".things");
  var rail = document.querySelector("[data-rail]");
  var pinned = false;
  var travel = 0;
  var pinTop = 0;
  var pinRange = 1;
  var cards = [];

  // All layout reads happen here, never in the frame loop.
  function layoutPin() {
    refreshMetrics();
    if (!pin || !track || !things) return;
    cards = [].slice.call(document.querySelectorAll("[data-card]"));
    var wide = window.matchMedia("(min-width: 900px)").matches && !reduced;

    if (!wide) {
      pinned = false;
      things.style.height = "";
      track.style.transform = "";
      pin.classList.remove("is-pinned");
      cards.forEach(function (c) { c.classList.add("is-in"); });
      return;
    }

    pinned = true;
    pin.classList.add("is-pinned");
    track.style.transform = "translate3d(0,0,0)";
    travel = Math.max(0, track.scrollWidth - window.innerWidth);
    // extra viewport height so the last card gets a beat before the section releases
    things.style.height = (window.innerHeight + travel + window.innerHeight * 0.35) + "px";
    pinTop = things.offsetTop;
    pinRange = Math.max(1, things.offsetHeight - window.innerHeight);
    cards.forEach(function (c) { c.left = c.offsetLeft; });
    refreshMetrics();
  }

  var lastProgress = -1;
  var allCardsShown = false;

  function updatePin(y) {
    if (!pinned) return;
    var progress = clamp((y - pinTop) / pinRange, 0, 1);
    if (Math.abs(progress - lastProgress) < 0.0004) return;
    lastProgress = progress;

    var x = -progress * travel;
    track.style.transform = "translate3d(" + x.toFixed(1) + "px,0,0)";
    if (rail) rail.style.transform = "scaleX(" + progress.toFixed(3) + ")";

    if (allCardsShown) return;
    var edge = window.innerWidth * 0.92;
    var pending = 0;
    for (var i = 0; i < cards.length; i++) {
      if (cards[i].shown) continue;
      if (cards[i].left + x < edge) {
        cards[i].classList.add("is-in");
        cards[i].shown = true;
      } else pending++;
    }
    allCardsShown = pending === 0;
  }

  layoutPin();

  var resizeTimer;
  window.addEventListener("resize", function () {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(layoutPin, 150);
  });

  /* ── hero parallax, marquee velocity, progress, nav hiding ─── */

  var heroName = document.querySelector(".hero__name");
  var marquee = document.querySelector(".marquee__track");
  var progressBar = document.querySelector("[data-progress-bar]");
  var lastDir = 1;
  var lastNavY = window.scrollY;
  var prevY = window.scrollY;
  var heroWasVisible = true;
  var lastPct = -1;
  var lastHeroP = -1;
  var lastDur = -1;
  var navHidden = false;

  if (!reduced) {
    onFrame(function () {
      var y = window.scrollY;
      if (y === prevY) return;          // nothing moved: do no work at all
      var velocity = y - prevY;
      prevY = y;

      updatePin(y);

      // Every write below is guarded: an unchanged value costs a style
      // recalc for nothing, 60 times a second.
      if (progressBar) {
        var pct = Math.round((y / docMax) * 1000) / 1000;
        if (pct !== lastPct) {
          progressBar.style.transform = "scaleX(" + pct + ")";
          lastPct = pct;
        }
      }

      if (Math.abs(y - lastNavY) > 4) {
        var hide = y > lastNavY && y > window.innerHeight * 0.6;
        if (hide !== navHidden) {
          document.body.classList.toggle("nav-hidden", hide);
          navHidden = hide;
        }
        lastNavY = y;
      }

      var heroVisible = y < window.innerHeight * 1.2;
      if (heroName && (heroVisible || heroWasVisible)) {
        var p = Math.round(clamp(y / window.innerHeight, 0, 1) * 500) / 500;
        if (p !== lastHeroP) {
          heroName.style.transform = "translate3d(0," + (-p * 14) + "%,0)";
          heroName.style.opacity = String(1 - p * 0.72);
          lastHeroP = p;
        }
        heroWasVisible = heroVisible;
      }

      if (marquee) {
        var dir = velocity < -0.4 ? -1 : velocity > 0.4 ? 1 : lastDir;
        if (dir !== lastDir) {
          marquee.style.animationDirection = dir === 1 ? "normal" : "reverse";
          lastDir = dir;
        }
        // quantised hard: restyling a 24-span marquee every frame is not free
        var boost = clamp(Math.abs(velocity) / 26, 0, 2.6);
        var dur = Math.round((34 / (1 + boost)) * 4) / 4;
        if (dur !== lastDur) {
          marquee.style.animationDuration = dur + "s";
          lastDur = dur;
        }
      }
    });
  }

  /* ── menu ──────────────────────────────────────────────────── */

  var menuBtn = document.querySelector(".menu-btn");
  var menu = document.getElementById("menu");

  function setMenu(open) {
    document.body.classList.toggle("menu-open", open);
    if (menuBtn) menuBtn.setAttribute("aria-expanded", String(open));
    if (menu) menu.setAttribute("aria-hidden", String(!open));
    menuLocked = open;
  }

  if (menuBtn) {
    menuBtn.addEventListener("click", function () {
      setMenu(!document.body.classList.contains("menu-open"));
    });
  }
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape") setMenu(false);
  });

  /* ── anchor links ──────────────────────────────────────────── */

  document.querySelectorAll('a[href^="#"]').forEach(function (link) {
    link.addEventListener("click", function (e) {
      var id = link.getAttribute("href");
      if (!id || id === "#") return;
      var target = id === "#top" ? document.body : document.querySelector(id);
      if (!target) return;
      e.preventDefault();
      var wasOpen = document.body.classList.contains("menu-open");
      setMenu(false);
      var go = function () {
        var y = id === "#top" ? 0 : target.getBoundingClientRect().top + window.scrollY;
        scrollToY(y);
      };
      wasOpen ? setTimeout(go, 420) : go();
    });
  });

  /* ── custom cursor ─────────────────────────────────────────── */

  if (fine && !reduced) {
    var dot = document.querySelector(".cursor");
    var ring = document.querySelector(".cursor-ring");
    var label = document.querySelector(".cursor__label");
    var mx = window.innerWidth / 2, my = window.innerHeight / 2;
    var rx = mx, ry = my, scale = 1, scaleTarget = 1;

    window.addEventListener("mousemove", function (e) {
      mx = e.clientX; my = e.clientY;
      dot.style.opacity = "1";
      ring.style.opacity = "1";
      dot.style.transform = "translate3d(" + mx + "px," + my + "px,0) translate(-50%,-50%)";
    }, { passive: true });

    document.addEventListener("mouseleave", function () {
      dot.style.opacity = "0";
      ring.style.opacity = "0";
    });

    onFrame(function () {
      rx += (mx - rx) * 0.15;
      ry += (my - ry) * 0.15;
      scale += (scaleTarget - scale) * 0.15;
      ring.style.transform = "translate3d(" + rx.toFixed(1) + "px," + ry.toFixed(1) + "px,0) translate(-50%,-50%) scale(" + scale.toFixed(3) + ")";
    });

    document.querySelectorAll("a, button, [data-card], .facts li, .now__list li").forEach(function (el) {
      el.addEventListener("mouseenter", function () {
        var text = el.getAttribute("data-cursor");
        if (text) {
          label.textContent = text;
          dot.classList.add("is-active");
          scaleTarget = 0.4;
        } else {
          scaleTarget = 1.7;
        }
      });
      el.addEventListener("mouseleave", function () {
        dot.classList.remove("is-active");
        label.textContent = "";
        scaleTarget = 1;
      });
    });
  }

  /* ── magnetic elements ─────────────────────────────────────── */

  if (fine && !reduced) {
    document.querySelectorAll("[data-magnetic]").forEach(function (el) {
      el.addEventListener("mousemove", function (e) {
        var r = el.getBoundingClientRect();
        var x = (e.clientX - (r.left + r.width / 2)) * 0.28;
        var y = (e.clientY - (r.top + r.height / 2)) * 0.34;
        el.style.transition = "transform 0.12s ease-out";
        el.style.transform = "translate(" + x.toFixed(1) + "px," + y.toFixed(1) + "px)";
      });
      el.addEventListener("mouseleave", function () {
        el.style.transition = "transform 0.6s cubic-bezier(0.22,1,0.36,1)";
        el.style.transform = "translate(0,0)";
      });
    });
  }

  /* ── odds and ends ─────────────────────────────────────────── */

  var yearEl = document.querySelector("[data-year]");
  if (yearEl) yearEl.textContent = String(new Date().getFullYear());

  var clockEl = document.querySelector("[data-clock]");
  function tickClock() {
    if (!clockEl) return;
    try {
      clockEl.textContent = new Intl.DateTimeFormat("en-US", {
        timeZone: "America/Detroit", hour: "2-digit", minute: "2-digit", hour12: false
      }).format(new Date()) + " local";
    } catch (e) { clockEl.textContent = ""; }
  }
  tickClock();
  setInterval(tickClock, 20000);

  window.addEventListener("load", function () { setTimeout(layoutPin, 60); });
})();
