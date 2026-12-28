// 世界生成：高度、河流、氣候、州（省份）劃分。純計算，不碰畫面，同一種子結果相同。
(function (G) {
'use strict';
const W = 384, H = 240, N = W * H;

function makeRng(seed) { // 狀態可存檔的亂數
  const r = { s: seed >>> 0 };
  r.f = () => { r.s = (r.s + 0x6D2B79F5) >>> 0; let t = r.s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  r.i = n => (r.f() * n) | 0;
  r.r = (a, b) => a + (b - a) * r.f();
  r.pick = a => a[(r.f() * a.length) | 0];
  r.chance = p => r.f() < p;
  return r;
}
function makeNoise(rng) {
  const P = new Uint8Array(512), p = [...Array(256).keys()];
  for (let i = 255; i > 0; i--) { const j = rng.i(i + 1);[p[i], p[j]] = [p[j], p[i]]; }
  for (let i = 0; i < 512; i++) P[i] = p[i & 255];
  const gx = new Float32Array(256), gy = new Float32Array(256);
  for (let i = 0; i < 256; i++) { const a = rng.f() * 6.28318; gx[i] = Math.cos(a); gy[i] = Math.sin(a); }
  const n2 = (x, y) => {
    const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi, X = xi & 255, Y = yi & 255;
    const u = xf * xf * xf * (xf * (xf * 6 - 15) + 10), v = yf * yf * yf * (yf * (yf * 6 - 15) + 10);
    const a = P[P[X] + Y], b = P[P[X + 1] + Y], c = P[P[X] + Y + 1], d = P[P[X + 1] + Y + 1];
    const q = (g, dx, dy) => gx[g] * dx + gy[g] * dy;
    const l = q(a, xf, yf), m = q(b, xf - 1, yf), n = q(c, xf, yf - 1), o = q(d, xf - 1, yf - 1);
    return (l + (m - l) * u + (n + (o - n) * u - l - (m - l) * u) * v) * 1.5;
  };
  const fbm = (x, y, o) => { let s = 0, a = .5, t = 0; for (let i = 0; i < o; i++) { s += a * n2(x, y); t += a; a *= .5; x = x * 2.03 + 17.1; y = y * 2.03 + 9.7; } return s / t; };
  const ridge = (x, y, o) => { let s = 0, a = .5, t = 0, w = 1; for (let i = 0; i < o; i++) { let n = 1 - Math.abs(n2(x, y)) * 1.6; if (n < 0) n = 0; n *= n; s += a * n * w; t += a; w = n; a *= .5; x = x * 2.1 + 5.3; y = y * 2.1 + 1.7; } return s / t; };
  return { n2, fbm, ridge };
}
class Heap { // 最小堆（鍵、值）
  constructor(n) { this.k = new Float32Array(n); this.v = new Int32Array(n); this.n = 0; }
  push(k, v) { let i = this.n++; if (i >= this.k.length) { const a = new Float32Array(i * 2), b = new Int32Array(i * 2); a.set(this.k); b.set(this.v); this.k = a; this.v = b; } while (i > 0) { const p = (i - 1) >> 1; if (this.k[p] <= k) break; this.k[i] = this.k[p]; this.v[i] = this.v[p]; i = p; } this.k[i] = k; this.v[i] = v; }
  pop() { const r = this.v[0]; this.key = this.k[0]; const n = --this.n; if (n > 0) { const k = this.k[n], v = this.v[n]; let i = 0; for (; ;) { let c = i * 2 + 1; if (c >= n) break; if (c + 1 < n && this.k[c + 1] < this.k[c]) c++; if (this.k[c] >= k) break; this.k[i] = this.k[c]; this.v[i] = this.v[c]; i = c; } this.k[i] = k; this.v[i] = v; } return r; }
}
const smooth = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
const DX = [1, -1, 0, 0, 1, 1, -1, -1], DY = [0, 0, 1, -1, 1, -1, 1, -1];

function generate(seed) {
  const rng = makeRng(seed), nz = makeNoise(rng);
  const h = new Float32Array(N), kind = seed % 4; // 0 大陸 1 雙陸 2 群島 3 內海
  // --- 高度 ---
  const blobs = [];
  if (kind === 0) for (let i = 0; i < 6; i++) blobs.push([.5 + rng.r(-.24, .24), .5 + rng.r(-.2, .2), rng.r(.2, .32)]);
  if (kind === 1) { for (let i = 0; i < 4; i++) blobs.push([.26 + rng.r(-.09, .09), .5 + rng.r(-.26, .26), rng.r(.17, .24)]); for (let i = 0; i < 4; i++) blobs.push([.74 + rng.r(-.09, .09), .5 + rng.r(-.26, .26), rng.r(.17, .24)]); blobs.push([.5, rng.r(.3, .7), .1]); }
  if (kind === 2) for (let i = 0; i < 15; i++) blobs.push([rng.r(.13, .87), rng.r(.17, .83), rng.r(.1, .17)]);
  if (kind === 3) { const a0 = rng.f() * 6.28; for (let i = 0; i < 10; i++) { const a = a0 + i * .59; blobs.push([.5 + Math.cos(a) * .29, .5 + Math.sin(a) * .28, rng.r(.15, .2)]); } }
  const land = new Float32Array(N);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const wx = x + nz.fbm(x * .02, y * .02, 3) * 34, wy = y + nz.fbm(x * .02 + 40, y * .02 + 70, 3) * 34;
    let c = 0; for (const b of blobs) { const dx = (wx / W - b[0]) * 1.5, dy = wy / H - b[1], d = Math.sqrt(dx * dx + dy * dy) / (b[2] * 1.35); if (d < 1) c = Math.max(c, 1 - d * d) + .12 * (1 - d); }
    const ed = Math.min(x, W - 1 - x, y, H - 1 - y);
    land[y * W + x] = c - .42 + nz.fbm(x * .03, y * .03, 5) * .5 - (1 - smooth(4, 26, ed)) * 1.1;
  }
  // 陸地比例固定，避免某些種子只剩小島
  { const s = Float32Array.from(land).sort(), th = s[(N * (kind === 2 ? .67 : .6)) | 0]; for (let i = 0; i < N; i++)land[i] -= th; }
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = y * W + x, l = land[i];
    if (l <= 0) { h[i] = Math.max(-9, l * 17 - .25); continue; }
    const mm = smooth(-.02, .34, nz.fbm(x * .013 + 90, y * .013 + 30, 3)), r = nz.ridge(x * .021 + 7, y * .021 + 3, 5);
    const inl = smooth(0, .3, l);
    h[i] = .28 + inl * .8 + (nz.fbm(x * .05, y * .05, 4) + .35) * 1.1 * inl + Math.pow(r, 1.6) * mm * 23 * smooth(.03, .3, l) + Math.max(0, nz.fbm(x * .035 + 200, y * .035, 3)) * 3 * inl;
    if (h[i] < .22) h[i] = .22;
  }
  // --- 填窪並取流向 ---
  const par = new Int32Array(N).fill(-1), order = new Int32Array(N), seen = new Uint8Array(N), fill = Float32Array.from(h), hp = new Heap(N);
  let on = 0;
  for (let i = 0; i < N; i++) if (h[i] < 0) { const x = i % W, y = (i / W) | 0; let co = false; for (let d = 0; d < 8; d++) { const X = x + DX[d], Y = y + DY[d]; if (X >= 0 && Y >= 0 && X < W && Y < H && h[Y * W + X] >= 0) co = true; } seen[i] = 1; if (co) hp.push(h[i], i); }
  while (hp.n) { const i = hp.pop(); order[on++] = i; const x = i % W, y = (i / W) | 0; for (let d = 0; d < 8; d++) { const X = x + DX[d], Y = y + DY[d]; if (X < 0 || Y < 0 || X >= W || Y >= H) continue; const j = Y * W + X; if (seen[j]) continue; seen[j] = 1; par[j] = i; fill[j] = Math.max(h[j], fill[i] + .002 + (d > 3 ? .001 : 0)); hp.push(fill[j] + nz.n2(X * .3, Y * .3) * .05, j); } }
  // --- 氣候 ---
  const temp = new Float32Array(N), moist = new Float32Array(N), sea = new Float32Array(N).fill(99);
  for (let p = 0; p < 2; p++) { const f = p === 0; for (let k = 0; k < N; k++) { const i = f ? k : N - 1 - k; if (h[i] < 0) { sea[i] = 0; continue; } const x = i % W, y = (i / W) | 0, s = f ? -1 : 1; if (x + s >= 0 && x + s < W) sea[i] = Math.min(sea[i], sea[i + s] + 1); if (y + s >= 0 && y + s < H) sea[i] = Math.min(sea[i], sea[i + s * W] + 1); } }
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = y * W + x, lat = y / H;
    temp[i] = Math.min(1, Math.max(0, .12 + lat * .95 + nz.fbm(x * .015, y * .015 + 300, 3) * .22 - Math.max(0, h[i] - 2) * .045));
    moist[i] = Math.min(1, Math.max(0, .56 + nz.fbm(x * .017 + 500, y * .017, 4) * .85 - smooth(8, 60, sea[i]) * .22 - smooth(.62, .95, temp[i]) * .14));
  }
  // --- 河 ---
  const acc = new Float32Array(N);
  for (let k = on - 1; k >= 0; k--) { const i = order[k]; if (h[i] >= 0) acc[i] += .3 + moist[i]; if (par[i] >= 0) acc[par[i]] += acc[i]; }
  const RT = 95, river = new Uint8Array(N);
  for (let i = 0; i < N; i++) if (h[i] >= 0 && acc[i] > RT) { river[i] = 1; h[i] = Math.max(.12, Math.min(h[i], fill[i]) - Math.min(.9, .18 + Math.sqrt(acc[i]) * .012)); }
  for (let k = 0; k < on; k++) { const i = order[k]; if (river[i] && par[i] >= 0 && h[par[i]] > h[i]) h[i] = h[par[i]] + .003; }
  const rivers = []; // 每條折線 [[x,y,寬]...]
  { const used = new Uint8Array(N), src = []; for (let i = 0; i < N; i++) if (river[i]) { const x = i % W, y = (i / W) | 0; let up = false; for (let d = 0; d < 8; d++) { const X = x + DX[d], Y = y + DY[d]; if (X >= 0 && Y >= 0 && X < W && Y < H) { const j = Y * W + X; if (river[j] && par[j] === i) up = true; } } if (!up) src.push(i); }
    src.sort((a, b) => fill[b] - fill[a]);
    for (let i of src) { const l = []; while (i >= 0) { l.push([i % W + .5, ((i / W) | 0) + .5, Math.min(2.1, Math.sqrt(acc[i]) * .034)]); if (used[i] || h[i] < 0) break; used[i] = 1; i = par[i]; } if (l.length > 4) rivers.push(l); } }
  // 近河濕潤
  const wet = new Float32Array(N); for (let i = 0; i < N; i++) if (river[i]) { const x = i % W, y = (i / W) | 0; for (let b = -4; b <= 4; b++) for (let a = -4; a <= 4; a++) { const X = x + a, Y = y + b; if (X < 0 || Y < 0 || X >= W || Y >= H) continue; const v = 1 - Math.hypot(a, b) / 5; if (v > wet[Y * W + X]) wet[Y * W + X] = v; } }
  // --- 州劃分：最遠點取樣，再依地形成本擴張（邊界會落在山脊與河上）---
  const fertC = i => { if (h[i] < 0) return 0; const t = temp[i], m = Math.min(1, moist[i] + wet[i] * .5); return Math.max(.04, (1 - Math.abs(t - .6) * 1.25) * (.18 + m) * (1 - smooth(3, 8, h[i]))); };
  // 只在夠大的陸塊放州
  const isl = new Int32Array(N).fill(-1), islN = []; { const st = []; for (let s = 0; s < N; s++) if (h[s] >= 0 && isl[s] < 0) { const id = islN.length; let c = 0; st.push(s); isl[s] = id; while (st.length) { const i = st.pop(); c++; const x = i % W, y = (i / W) | 0; for (let d = 0; d < 4; d++) { const X = x + DX[d], Y = y + DY[d]; if (X < 0 || Y < 0 || X >= W || Y >= H) continue; const j = Y * W + X; if (h[j] >= 0 && isl[j] < 0) { isl[j] = id; st.push(j); } } } islN.push(c); } }
  const cand = []; for (let t = 0; t < 9000; t++) { const i = rng.i(N); if (h[i] > .2 && h[i] < 7 && islN[isl[i]] > 45) cand.push([i, fertC(i) + rng.f() * .3 + (river[i] ? .25 : 0) + (sea[i] < 5 ? .12 : 0)]); }
  cand.sort((a, b) => b[1] - a[1]);
  const seeds = []; for (const R of [15, 12.5]) for (const c of cand) { const x = c[0] % W, y = (c[0] / W) | 0, f = fertC(c[0]); const rr = R * (1.25 - Math.min(.35, f * .35)); let ok = true; for (const s of seeds) { const dx = s[0] - x, dy = s[1] - y; if (dx * dx + dy * dy < rr * rr) { ok = false; break; } } if (ok) seeds.push([x, y]); }
  const pid = new Int16Array(N).fill(-1), q = new Heap(N), dist = new Float32Array(N).fill(1e9);
  seeds.forEach((s, k) => { const i = s[1] * W + s[0]; dist[i] = 0; pid[i] = k; q.push(0, i); });
  while (q.n) { const i = q.pop(), k = q.key; if (k > dist[i] + 1e-4) continue; const x = i % W, y = (i / W) | 0; for (let d = 0; d < 8; d++) { const X = x + DX[d], Y = y + DY[d]; if (X < 0 || Y < 0 || X >= W || Y >= H) continue; const j = Y * W + X; if (h[j] < 0) continue; const c = (d > 3 ? 1.41 : 1) * (1 + Math.abs(h[j] - h[i]) * 1.6 + Math.max(0, h[j] - 4) * .3 + (river[j] ? 2.4 : 0) + (nz.n2(X * .13, Y * .13) + .8) * 1.1); if (k + c < dist[j]) { dist[j] = k + c; pid[j] = pid[i]; q.push(k + c, j); } } }
  // --- 州資料 ---
  const provs = seeds.map((s, k) => ({ id: k, x: s[0] + .5, y: s[1] + .5, area: 0, fert: 0, mt: 0, wood: 0, dry: 0, cold: 0, coast: 0, ore: 0, nb: [], sea: [], riv: 0, cells: [] }));
  const nbm = new Map();
  for (let i = 0; i < N; i++) { const k = pid[i]; if (k < 0) continue; const p = provs[k], x = i % W, y = (i / W) | 0; p.area++; p.fert += fertC(i); p.cells.push(i); if (h[i] > 5) p.mt++; if (moist[i] > .55 && h[i] < 6) p.wood++; if (moist[i] < .3) p.dry++; if (temp[i] < .25) p.cold++; if (river[i]) p.riv++;
    for (let d = 0; d < 4; d++) { const X = x + DX[d], Y = y + DY[d]; if (X < 0 || Y < 0 || X >= W || Y >= H) continue; const j = Y * W + X; if (h[j] < 0) p.coast++; else if (pid[j] >= 0 && pid[j] !== k) { const key = k * 1000 + pid[j], e = nbm.get(key) || { n: 0, c: 0 }; e.n++; e.c += Math.max(0, Math.max(h[i], h[j]) - 3) + (river[i] || river[j] ? .8 : 0); nbm.set(key, e); } } }
  for (const [key, e] of nbm) { const a = (key / 1000) | 0, b = key % 1000; if (e.n >= 2) provs[a].nb.push({ id: b, len: e.n, hard: e.c / e.n }); }
  for (const p of provs) { p.fert /= p.area; p.mt /= p.area; p.wood /= p.area; p.dry /= p.area; p.cold /= p.area; p.ore = rng.f() < .16 + p.mt ? rng.r(.5, 1) : 0; p.coastal = p.coast >= 4; }
  // 海路：由各州海岸同時在水面擴散，相遇即成航線
  { const own = new Int16Array(N).fill(-1), dd = new Int16Array(N), qu = []; for (let i = 0; i < N; i++) if (h[i] < 0) { const x = i % W, y = (i / W) | 0; for (let d = 0; d < 4; d++) { const X = x + DX[d], Y = y + DY[d]; if (X >= 0 && Y >= 0 && X < W && Y < H) { const k = pid[Y * W + X]; if (k >= 0 && own[i] < 0) { own[i] = k; dd[i] = 1; qu.push(i); } } } }
    const lk = new Map(); for (let a = 0; a < qu.length; a++) { const i = qu[a], x = i % W, y = (i / W) | 0; for (let d = 0; d < 4; d++) { const X = x + DX[d], Y = y + DY[d]; if (X < 0 || Y < 0 || X >= W || Y >= H) continue; const j = Y * W + X; if (h[j] >= 0) continue; if (own[j] < 0) { own[j] = own[i]; dd[j] = dd[i] + 1; qu.push(j); } else if (own[j] !== own[i]) { const A = Math.min(own[i], own[j]), B = Math.max(own[i], own[j]), D = dd[i] + dd[j], key = A * 1000 + B; if (!lk.has(key) || lk.get(key) > D) lk.set(key, D); } } }
    for (const [key, D] of lk) { const a = provs[(key / 1000) | 0], b = provs[key % 1000]; if (a.nb.some(n => n.id === b.id) || D > 90) continue; a.sea.push({ id: b.id, d: D }); b.sea.push({ id: a.id, d: D }); } }
  return { seed, kind, W, H, h, temp, moist, river, rivers, wet, pid, provs, sea };
}
const rD = new Float32Array(N), rF = new Int32Array(N), rS = new Uint16Array(N), rQ = new Heap(4096); let rId = 0;
// 兩州之間的實際路徑（格）。water=true 走海路。
function route(w, a, b, water) {
  const A = w.provs[a], B = w.provs[b], x0 = Math.min(A.x, B.x) - (water ? 60 : 16) | 0, x1 = Math.max(A.x, B.x) + (water ? 60 : 16) | 0, y0 = Math.min(A.y, B.y) - (water ? 60 : 16) | 0, y1 = Math.max(A.y, B.y) + (water ? 60 : 16) | 0;
  const s = (A.y | 0) * W + (A.x | 0), t = (B.y | 0) * W + (B.x | 0), D = rD, F = rF, S = rS, q = rQ; q.n = 0; if (++rId > 65000) { S.fill(0); rId = 1; } S[s] = rId; D[s] = 0; F[s] = -1; q.push(0, s);
  while (q.n) { const i = q.pop(); if (i === t) break; const x = i % W, y = (i / W) | 0, g = D[i], h0 = w.h[i]; for (let d = 0; d < 8; d++) { const X = x + DX[d], Y = y + DY[d]; if (X < x0 || Y < y0 || X > x1 || Y > y1 || X < 1 || Y < 1 || X >= W - 1 || Y >= H - 1) continue; const j = Y * W + X, hh = w.h[j]; let c = d > 3 ? 1.41 : 1; if (hh < 0) c *= water ? .8 : 14; else c *= (water ? 3.5 : 1) + Math.abs(hh - h0) * 1.6 + Math.max(0, hh - 3) * .35; const n = g + c; if (S[j] !== rId || n < D[j] - 1e-4) { S[j] = rId; D[j] = n; F[j] = i; const ex = X - B.x, ey = Y - B.y; q.push(n + Math.sqrt(ex * ex + ey * ey) * .8, j); } } }
  const p = []; for (let i = S[t] === rId ? t : -1; i >= 0; i = F[i]) { p.push([i % W + .5, ((i / W) | 0) + .5]); if (i === s) break; }
  p.reverse(); const o = []; for (let i = 0; i < p.length; i++) { let sx = 0, sy = 0, n = 0; for (let k = -2; k <= 2; k++) { const e = p[Math.min(p.length - 1, Math.max(0, i + k))]; sx += e[0]; sy += e[1]; n++; } o.push(sx / n, sy / n); }
  if (o.length < 4) return [A.x, A.y, B.x, B.y]; return o;
}
G.World = { W, H, generate, route, makeRng, makeNoise, smooth };
})(globalThis);
