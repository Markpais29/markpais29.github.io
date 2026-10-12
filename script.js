/* Mark Pais — the elevator. No dependencies. */
(function () {
  "use strict";

  var root = document.documentElement;
  root.classList.add("js");
  var reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ── the floor dial follows the scroll ─────────────────────── */

  var floors = [].slice.call(document.querySelectorAll("[data-floor]"));
  var links = [].slice.call(document.querySelectorAll(".dial__floors a"));
  var needle = document.querySelector(".dial__needle");
  var readout = document.querySelector("[data-readout]");
  var angles = links.map(function (a) {
    return parseFloat(a.parentNode.style.getPropertyValue("--a")) || 0;
  });

  var tops = [];
  var docH = 0;
  var lastFloor = -1;
  var lastAngle = null;
  var queued = false;

  // all layout reads live here, never in the scroll path
  function measure() {
    tops = floors.map(function (f) { return f.getBoundingClientRect().top + window.scrollY; });
    docH = document.documentElement.scrollHeight;
    update();
  }

  function update() {
    queued = false;
    if (!tops.length) return;
    var probe = window.scrollY + window.innerHeight * 0.4;
    var i = 0;
    while (i < tops.length - 1 && probe >= tops[i + 1]) i++;

    var atBottom = window.scrollY + window.innerHeight >= docH - 4;
    if (atBottom) i = tops.length - 1;

    var start = tops[i];
    var end = i < tops.length - 1 ? tops[i + 1] : docH;
    var f = atBottom ? 0 : Math.min(1, Math.max(0, (probe - start) / (end - start)));
    var next = i < angles.length - 1 ? angles[i + 1] : angles[i];
    var angle = Math.round((angles[i] + (next - angles[i]) * f) * 10) / 10;

    if (angle !== lastAngle) {
      needle.style.setProperty("--needle", angle + "deg");
      lastAngle = angle;
    }
    if (i !== lastFloor) {
      links.forEach(function (a, k) {
        if (k === i) a.setAttribute("aria-current", "location");
        else a.removeAttribute("aria-current");
      });
      readout.textContent = floors[i].getAttribute("data-name");
      if (lastFloor !== -1 && !reduced) {
        readout.classList.add("ding");
        setTimeout(function () { readout.classList.remove("ding"); }, 60);
      }
      lastFloor = i;
    }
  }

  window.addEventListener("scroll", function () {
    if (queued) return;
    queued = true;
    requestAnimationFrame(update);
  }, { passive: true });

  var resizeTimer;
  window.addEventListener("resize", function () {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(measure, 150);
  });
  window.addEventListener("load", measure);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(measure);
  measure();

  /* ── ambient motion only runs on floors in view ────────────── */

  if ("IntersectionObserver" in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) { e.target.classList.toggle("is-on", e.isIntersecting); });
    }, { rootMargin: "120px 0px" });
    floors.forEach(function (f) { io.observe(f); });
  } else {
    floors.forEach(function (f) { f.classList.add("is-on"); });
  }

  // SMIL orbits don't honour reduced motion on their own
  if (reduced) {
    [].forEach.call(document.querySelectorAll(".orrery svg"), function (s) {
      if (s.pauseAnimations) s.pauseAnimations();
    });
  }

  /* ── copy the email address ────────────────────────────────── */

  var copyBtn = document.getElementById("copy-email");
  if (copyBtn) {
    copyBtn.addEventListener("click", function () {
      var text = copyBtn.getAttribute("data-copy");
      var done = function () {
        copyBtn.textContent = "Copied";
        setTimeout(function () { copyBtn.textContent = "Copy"; }, 1800);
      };
      var fallback = function () {
        var addr = document.querySelector(".email__addr");
        var range = document.createRange();
        range.selectNodeContents(addr);
        var sel = window.getSelection();
        sel.removeAllRanges();
        sel.addRange(range);
        copyBtn.textContent = "Selected";
        setTimeout(function () { copyBtn.textContent = "Copy"; }, 1800);
      };
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(done, fallback);
      } else {
        fallback();
      }
    });
  }

  var year = document.querySelector("[data-year]");
  if (year) year.textContent = String(new Date().getFullYear());
})();
