// The drawing of the Claude streak widget, shared by the home screen in Builds and by toys/widget.html
const Streak = (() => {
// A year as 365 points of light in 1 sunflower spiral, like an instrument display behind black glass.
// Composition: 1 number in still black space. The spiral starts at its edge on day 1 and grows outward, so the year is always whole.
// Light: the points are the only light. Longer days are larger and nearer to white mint, never merely another hue.
// Lettering: the system face, white for the number, gray for its name, green for today. Nothing is written twice.
// Details: 1. exact golden angle, 1 pitch in the whole field. 2. points shrink toward the glass edge, as under a lens.
// 3. days to come are fine graphite, in faint arms. 4. a missed day is an open hairline ring, today a green point in a fine white one.
// 5. from day 50 of a streak each day is a little more golden, and from day 100 on it is bright gold. A break is green again.
const GROUND = "#050706";
const TAU = Math.PI * 2, GOLDEN = Math.PI * (3 - Math.sqrt(5));
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), mix = (a, b, f) => a + (b - a) * f;
const smooth = (a, b, v) => { const f = clamp((v - a) / (b - a)); return f * f * (3 - 2 * f); };
const rgb = s => [1, 3, 5].map(i => parseInt(s.slice(i, i + 2), 16));
const tone = (stops, v) => { const x = clamp(v, 0, 0.9999) * (stops.length - 1), i = Math.floor(x); return "rgb(" + stops[i].map((a, k) => Math.round(mix(a, stops[i + 1][k], x - i))).join(",") + ")"; };
const GREEN = ["#0B4A31", "#12804F", "#1FBF76", "#5CF0A8", "#D2FFE8"].map(rgb), ALERT = ["#7A1C14", "#FF5B4A", "#FFB3A6"].map(rgb);

// signed distance to a box with round corners
const box = (x, y, cx, cy, hw, hh, r) => { const qx = Math.abs(x - cx) - hw + r, qy = Math.abs(y - cy) - hh + r; return Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - r; };

// F is the field { x, y, hw, hh, r }, H the still space in it { x, y, hw, hh, r }: the first 365 seats of the spiral that lie between them
const fields = new Map(); let seats = null;
function field(F, H) {
  const key = JSON.stringify([F, H]); if (!fields.has(key)) fields.set(key, grow(F, H)); return fields.get(key);
}
function grow(F, H) {
  const far = Math.max(...[-1, 1].flatMap(i => [-1, 1].map(j => Math.hypot(F.x + i * F.hw - H.x, F.y + j * F.hh - H.y))));
  const lay = p => {
    const out = [], end = (far / p) ** 2 * Math.PI;
    for (let n = 1; n < end && out.length < 365; n++) {
      const r = p * Math.sqrt(n / Math.PI), a = n * GOLDEN, x = H.x + r * Math.cos(a), y = H.y + r * Math.sin(a);
      if (box(x, y, H.x, H.y, H.hw, H.hh, H.r) < p * 0.5) continue;
      const edge = -box(x, y, F.x, F.y, F.hw, F.hh, F.r);
      if (edge < p * 0.2) continue;
      out.push({ x, y, r, a: Math.atan2(y - H.y, x - H.x), lens: mix(0.42, 1, smooth(0, p * 2.6, edge)) });
    }
    return out;
  };
  let lo = 2, hi = 40;
  for (let i = 0; i < 13; i++) { const mid = (lo + hi) / 2; if (lay(mid).length >= 365) lo = mid; else hi = mid; }
  return { list: lay(lo), R: lo * 0.45 };
}

// how golden a day is, by its place in the streak: 0 on day 50, 1 from day 100 on, null while it is still green
const GOLD = ["#FFF08F", "#FFD84D", "#FFB90F"].map(rgb), warm = n => (n >= 50 ? clamp((n - 50) / 50) : null);
const gold = (t, by) => { const x = clamp(t) * 1.9999, i = Math.floor(x); return "rgb(" + GOLD[i].map((v, k) => Math.round(clamp(mix(v, GOLD[i + 1][k], x - i) * by, 0, 255))).join(",") + ")"; };

function year(c, w, h, F, H, d) {
  const g = c.createRadialGradient(H.x, H.y, 0, H.x, H.y, Math.max(w, h) * 0.75);
  g.addColorStop(0, "#0C1512"); g.addColorStop(0.5, "#080C0B"); g.addColorStop(1, GROUND);
  c.fillStyle = GROUND; c.fillRect(-12, 0, w + 24, h); c.fillStyle = g; c.fillRect(-12, 0, w + 24, h);

  const { list, R } = field(F, H); if (w > 300) seats = list; const last = d.stones.length - 1, runs = d.runs ?? [], big = n => n === 50 || n === 100;
  const quiet = Array.from({ length: 7 }, () => new Path2D()), lit = [], open = new Path2D();
  list.forEach((s, i) => {
    const m = d.stones[i];
    if (i > last || (i === last && !(m > 0))) { // to come
      const arm = 0.5 + 0.5 * Math.cos(2 * s.a - s.r / (R * 5.2)), r = R * s.lens * mix(0.30, 0.50, arm), p = quiet[Math.min(6, Math.floor(arm * 7))];
      if (i !== last) { p.moveTo(s.x + r, s.y); p.arc(s.x, s.y, r, 0, TAU); }
    } else if (m <= 0) { const r = R * s.lens * 0.52; open.moveTo(s.x + r, s.y); open.arc(s.x, s.y, r, 0, TAU); }
    else { const won = m >= d.goal, f = won ? smooth(0, 1, (m - d.goal) / Math.max(30, 90 - d.goal)) : 0; const g = won ? warm(runs[i]) : null, top = won && big(runs[i]); if (i !== last) lit.push({ s, r: R * (top ? 1.12 * Math.max(0.8, s.lens) : s.lens * (won ? mix(0.70, 1.0, f) : 0.5)), v: won ? mix(0.42, 0.80, f) : 0.16, f, g, top }); }
  });
  quiet.forEach((p, k) => { c.fillStyle = "rgba(214,232,224," + mix(0.15, 0.46, k / 6).toFixed(3) + ")"; c.fill(p); });
  c.strokeStyle = "rgba(214,232,224,0.42)"; c.lineWidth = Math.max(0.6, R * 0.13); c.stroke(open);

  // a close, low halo, only from long days
  if (lit.some(p => p.f > 0.3 && p.g == null)) glow(c, w, h, R, 0.42, c => { const p = new Path2D(); lit.forEach(({ s, r, f, g }) => { if (f > 0.3 && g == null) { p.moveTo(s.x + r, s.y); p.arc(s.x, s.y, r * 1.12, 0, TAU); } }); c.fillStyle = "#1FD586"; c.fill(p); });
  const sun = lit.filter(p => p.g != null && (p.top || p.f > 0.3));
  if (sun.length) glow(c, w, h, R, 0.5, c => { for (const { s, r, g, top } of sun) { c.fillStyle = gold(g, 0.92); c.beginPath(); c.arc(s.x, s.y, r * (top ? 1.3 : 1.1), 0, TAU); c.fill(); } });
  // each point: 1 calm gradient, lighter where it faces up
  for (const { s, r, v, g } of lit) {
    const b = c.createLinearGradient(0, s.y - r, 0, s.y + r); b.addColorStop(0, g == null ? tone(GREEN, v + 0.13) : gold(g, 1.08)); b.addColorStop(1, g == null ? tone(GREEN, v - 0.1) : gold(g, 0.93));
    c.fillStyle = b; c.beginPath(); c.arc(s.x, s.y, r, 0, TAU); c.fill();
  }
  // today
  const s = list[last];
  if (s) {
    const met = d.min >= d.goal, r = R * 0.62;
    c.fillStyle = GROUND; c.beginPath(); c.arc(s.x, s.y, R * 1.32, 0, TAU); c.fill();
    c.strokeStyle = met ? "#FFFFFF" : "rgba(255,255,255,0.75)"; c.lineWidth = Math.max(0.8, R * 0.16); c.beginPath(); c.arc(s.x, s.y, R * 1.1, 0, TAU); c.stroke();
    if (d.min > 0) { const g = met ? warm(runs[last]) : null; c.fillStyle = g == null ? tone(GREEN, met ? 0.78 : 0.6) : gold(g, 1); c.beginPath(); c.arc(s.x, s.y, r, 0, TAU); c.fill(); }
  }
}

// today's way to the goal, as 1 fine line round the number. It starts at the top
function ring(c, H, by, width, d) {
  const hw = H.hw - by, hh = H.hh - by, r = Math.min(H.r - by, hw, hh), x = H.x, y = H.y, total = 4 * (hw - r + hh - r) + TAU * r, done = d.min == null ? 0 : clamp(d.min / d.goal);
  const path = () => { c.beginPath(); c.moveTo(x, y - hh); c.lineTo(x + hw - r, y - hh); c.arc(x + hw - r, y - hh + r, r, -TAU / 4, 0); c.lineTo(x + hw, y + hh - r); c.arc(x + hw - r, y + hh - r, r, 0, TAU / 4); c.lineTo(x - hw + r, y + hh); c.arc(x - hw + r, y + hh - r, r, TAU / 4, TAU / 2); c.lineTo(x - hw, y - hh + r); c.arc(x - hw + r, y - hh + r, r, TAU / 2, TAU * 0.75); c.lineTo(x, y - hh); };
  c.save(); c.lineWidth = width; c.lineCap = "round"; c.strokeStyle = d.late ? "rgba(255,122,51,0.32)" : "rgba(220,240,230,0.17)"; path(); c.stroke();
  const f = d.warn ? 1 : done;
  if (f > 0) {
    const g = c.createConicGradient(-TAU / 4, x, y), set = d.warn ? ["#FF7A66", "#FF4D3D", "#FF7A66"] : d.late ? ["#FFA873", "#FF7A33", "#FFA873"] : ["#7DF7BD", "#22C97C", "#7DF7BD"];
    set.forEach((s, i) => g.addColorStop(i / 2, s)); c.strokeStyle = g;
    if (f < 1) c.setLineDash([total * f, total * 2]);
    path(); c.stroke();
  }
  c.restore();
}

const say = (c, text, x, y, size, weight, color, width, space = 0, align = "center") => { c.font = weight + " " + size + "px system-ui"; c.textAlign = align; c.textBaseline = "alphabetic"; c.letterSpacing = space + "px"; c.fillStyle = color; c.fillText(text, x, y, width); c.letterSpacing = "0px"; };
const WHITE = "#FFFFFF", GRAY = "#A3AFA9", MINT = "#5CF0A8", RED = "#FF8375", AMBER = "#FF9A5C";
const words = d => ({
  n: d.streak == null ? "–" : String(d.streak), days: d.streak === 1 ? "day" : "days",
  today: d.warn || (d.late ? d.goal - d.min + " min to go" : d.min == null ? "No data yet" : d.min >= d.goal ? d.min + " min today" : d.min + " of " + d.goal + " min"),
  short: d.warn || (d.late ? d.goal - d.min + " min left" : d.min == null ? "No data" : d.min >= d.goal ? d.min + " min" : d.min + "/" + d.goal + " min"),
  color: d.warn ? RED : d.late ? AMBER : d.min == null ? GRAY : MINT,
});

const span = m => (m < 100 ? m + " min" : Math.floor(m / 60) + "h " + (m % 60) + "m");
const race = d => (d.vs == null ? [span(d.week) + " this week", GRAY] : d.vs === 0 ? ["Same as last week", GRAY] : [(d.vs > 0 ? "+" : "\u2212") + span(Math.abs(d.vs)) + " vs last week", d.vs > 0 ? MINT : GRAY]);
// where the last 7 days were built: 1 fine line, iPhone from the left, Mac from the right
function split(c, x0, x1, y, size, d) {
  const [a, b] = d.split ?? [0, 0], all = a + b, ICE = "#E9F3EE", OFF = "#7F8B86";
  say(c, "iPhone", x0, y, size, 500, a > 0 ? MINT : OFF, 100, 0, "left"); const l = x0 + c.measureText("iPhone").width + size * 0.8;
  say(c, "Mac", x1, y, size, 500, b > 0 ? ICE : OFF, 100, 0, "right"); const r = x1 - c.measureText("Mac").width - size * 0.8;
  const t = size * 0.24, top = y - size * 0.36 - t / 2, bar = (x, w, f) => { if (w <= 0) return; c.fillStyle = f; c.beginPath(); c.roundRect(x, top, w, t, t / 2); c.fill(); };
  if (!(all > 0)) return bar(l, r - l, "rgba(220,240,230,0.17)");
  const gap = a > 0 && b > 0 ? t * 1.3 : 0, room = r - l - gap, w = a > 0 ? (b > 0 ? Math.max(t, Math.min(room - t, room * a / all)) : room) : 0;
  const g = c.createLinearGradient(l, 0, l + w, 0); g.addColorStop(0, "#22C97C"); g.addColorStop(1, "#7DF7BD");
  bar(l, w, g); bar(l + w + gap, room - w, ICE);
}
function foot(c, w, h, d, pad, size, up, down) {
  if (d.best == null) return;
  const [text, color] = race(d);
  say(c, "Best " + d.best, pad, h - up, size, 500, GRAY, 110, 0, "left"); say(c, text, w - pad, h - up, size, 500, color, w - 2 * pad - 100, 0, "right");
  split(c, pad, w - pad, h - down, size, d);
}

function big(c, w, h, d, H, foot) {
  const t = words(d), side = Math.min(w / 2 - 9, (h - foot) / 2 - 7), cy = (h - foot) / 2 + 2;
  H = { ...H, x: w / 2, y: cy };
  year(c, w, h, { x: w / 2, y: cy, hw: w / 2 - 9, hh: (h - foot) / 2 - 7, r: side }, H, d); ring(c, H, 2.6, 2.6, d);
  return { t, H };
}
function large(c, w, h, d) {
  const { t, H } = big(c, w, h, d, { hw: 70, hh: 70, r: 70 }, 54);
  say(c, t.n, H.x, H.y + 4, 64, 500, WHITE, 112, -2.6);
  say(c, "day streak", H.x, H.y + 24, 15, 500, GRAY, 116);
  say(c, t.today, H.x, H.y + 43, 13, 600, t.color, 94);
  foot(c, w, h, d, 22, 13, 43, 20);
}

// a soft halo without canvas filters, so that it works on every phone. The two small canvases are kept
const pads = [0, 1].map(() => document.createElement("canvas"));
function glow(c, w, h, R, alpha, paint) {
  const s = 1.2 / R, [a, b] = pads;
  a.width = Math.ceil(w * s); a.height = Math.ceil(h * s); b.width = a.width * 4; b.height = a.height * 4;
  const p = a.getContext("2d"), q = b.getContext("2d"); p.scale(a.width / w, a.height / h); paint(p);
  q.imageSmoothingQuality = "high"; q.drawImage(a, 0, 0, b.width, b.height);
  c.save(); c.globalAlpha = alpha; c.imageSmoothingQuality = "high"; c.drawImage(b, 0, 0, w, h); c.restore();
}

return { GROUND, year, ring, say, large, seats: () => seats };
})();
