// The Claude streak widget on the home screen in Builds: 365 dots, one a day. Needs streak-art.js
{
// ---------- a sample year
const $ = id => document.getElementById(id), still = matchMedia("(prefers-reduced-motion:reduce)").matches;
const cv = $("streak"), day = $("sday"), GOAL = 15;
const rand = (i, a, b) => { const x = Math.sin(i * a + b) * 43758.5453; return x - Math.floor(x); };
const MIN = Array.from({ length: 365 }, (_, i) => Math.round(16 + rand(i, 12.9898, 4.1) ** 2 * 96)), phone = i => 0.45 + 0.4 * rand(i, 7.31, 0);
const state = n => {
  const stones = MIN.slice(0, n), runs = [];
  stones.forEach((m, i) => runs.push(m >= GOAL ? (runs[i - 1] ?? 0) + 1 : 0));
  const sum = (a, b, f = () => 1) => stones.slice(Math.max(0, a), Math.max(0, b)).reduce((t, m, i) => t + m * f(Math.max(0, a) + i), 0);
  const week = sum(n - 7, n), ph = Math.round(sum(n - 7, n, phone));
  return { stones, runs, goal: GOAL, min: stones[n - 1], streak: runs[n - 1] || runs[n - 2] || 0, best: Math.max(...runs), week, vs: n >= 14 ? week - sum(n - 14, n - 7) : null, split: [ph, week - ph], late: false, warn: "" };
};
const date = n => new Date(2026, 11, 23 + n).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" });
let run = 0;
function show() {
  const k = Math.min(3, devicePixelRatio || 1) * Math.max(1, cv.clientWidth / 342), w = Math.round(342 * k), h = Math.round(358 * k);
  if (cv.width !== w) { cv.width = w; cv.height = h; }
  const c = cv.getContext("2d"); c.setTransform(k, 0, 0, k, 0, 0); Streak.large(c, 342, 358, state(+day.value));
}
const label = (a, b) => { $("sd").textContent = a; $("sw").textContent = b; };
function rest() {
  const n = +day.value; show(); label("Day " + n, date(n));
  day.setAttribute("aria-valuetext", "Day " + n + ", " + date(n)); cv.setAttribute("aria-label", "Claude streak widget: a spiral of 365 dots, " + n + " day streak");
}
const stop = () => { cancelAnimationFrame(run); run = 0; };
function play() {
  stop(); const t0 = performance.now(), T = 7500;
  const step = t => { const f = Math.min(1, (t - t0) / T), n = Math.max(1, Math.round(365 * f * f * (3 - 2 * f))); if (n !== +day.value) { day.value = n; rest(); } run = f < 1 ? requestAnimationFrame(step) : 0; };
  day.value = 1; rest(); run = requestAnimationFrame(step);
}

day.oninput = () => { stop(); rest(); };
// the other apps open what they show
$("sapps").onclick = e => { const b = e.target.closest("button"); if (b) document.querySelector(b.dataset.go).click(); };
let wide = 0; const fit = () => { if (cv.clientWidth !== wide) { wide = cv.clientWidth; run || rest(); } };
addEventListener("resize", fit);
if (still) day.value = 365;
fit();
// the year fills itself the first time it's seen
if (!still) { const seen = new IntersectionObserver(es => { if (es.some(x => x.isIntersecting)) { seen.disconnect(); setTimeout(() => { if (+day.value === 1 && !run) play(); }, 500); } }, { threshold: .8 }); seen.observe(cv); }
}
