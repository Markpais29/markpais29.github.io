/* Mark Pais — the climb. No dependencies; the 3D hall lives in hall.js. */
(function () {
  "use strict";

  var root = document.documentElement;
  root.classList.add("js");
  var reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ── the tower map follows the scroll ──────────────────────── */

  var floors = [].slice.call(document.querySelectorAll("[data-floor]"));
  var links = [].slice.call(document.querySelectorAll(".tower__floors a"));
  var readout = document.querySelector("[data-readout]");
  var hall = document.getElementById("hall");

  var tops = [];
  var docH = 0;
  var hallH = 0;
  var lastFloor = -1;
  var pastHall = null;
  var queued = false;

  // all layout reads live here, never in the scroll path
  function measure() {
    tops = floors.map(function (f) { return f.getBoundingClientRect().top + window.scrollY; });
    docH = document.documentElement.scrollHeight;
    hallH = hall ? hall.offsetHeight : 0;
    update();
  }

  function update() {
    queued = false;
    if (!tops.length) return;
    var y = window.scrollY;
    var probe = y + window.innerHeight * 0.4;
    var i = 0;
    while (i < tops.length - 1 && probe >= tops[i + 1]) i++;
    if (y + window.innerHeight >= docH - 4) i = tops.length - 1;

    if (i !== lastFloor) {
      links.forEach(function (a, k) {
        if (k === i) a.setAttribute("aria-current", "location");
        else a.removeAttribute("aria-current");
      });
      readout.textContent = floors[i].getAttribute("data-name");
      lastFloor = i;
    }

    var past = y > hallH * 0.6;
    if (past !== pastHall) {
      document.body.classList.toggle("past-hall", past);
      pastHall = past;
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
      var say = function (msg) {
        copyBtn.textContent = msg;
        setTimeout(function () { copyBtn.textContent = "Copy"; }, 1800);
      };
      var fallback = function () {
        var range = document.createRange();
        range.selectNodeContents(document.querySelector(".email__addr"));
        var sel = window.getSelection();
        sel.removeAllRanges();
        sel.addRange(range);
        say("Selected");
      };
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(function () { say("Copied"); }, fallback);
      } else {
        fallback();
      }
    });
  }

  var year = document.querySelector("[data-year]");
  if (year) year.textContent = String(new Date().getFullYear());
})();
