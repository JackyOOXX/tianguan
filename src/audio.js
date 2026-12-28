// 音效：全部即時合成；背景音樂為 bgm.mp3
(function (G) {
'use strict';
let ac, out, nb, bgm, vS = .7, vM = .5, last = {}, want = false;
const A = {
  init() { if (ac) { if (ac.state === 'suspended') ac.resume(); return; } try { ac = new (window.AudioContext || window.webkitAudioContext)(); out = ac.createGain(); out.gain.value = vS; const c = ac.createDynamicsCompressor(); out.connect(c); c.connect(ac.destination); nb = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate); const d = nb.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; } catch (e) { ac = null; } want = true; A.music(); },
  music() { if (!bgm) { bgm = new Audio('bgm.mp3'); bgm.loop = true; bgm.preload = 'auto'; } bgm.volume = vM * .8; if (vM > 0 && want && !document.hidden) bgm.play().catch(() => { }); else bgm.pause(); },
  vol(s, m) { vS = s; vM = m; if (out) out.gain.value = s; if (want) A.music(); }, get v() { return [vS, vM]; }, get playing() { return !!bgm && !bgm.paused && bgm.currentTime > 0 && !bgm.error; }
};
document.addEventListener('visibilitychange', () => { if (!bgm) return; if (document.hidden) bgm.pause(); else A.music(); });
const noise = (t, d, f0, f1, g, q, type) => { const s = ac.createBufferSource(); s.buffer = nb; s.loop = true; const f = ac.createBiquadFilter(); f.type = type || 'lowpass'; f.Q.value = q || .7; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + d); const a = ac.createGain(); a.gain.setValueAtTime(.0001, t); a.gain.exponentialRampToValueAtTime(g, t + Math.min(.03, d * .2)); a.gain.exponentialRampToValueAtTime(.0001, t + d); s.connect(f); f.connect(a); a.connect(out); s.start(t, Math.random()); s.stop(t + d + .05); };
const tone = (t, d, f0, f1, g, type) => { const o = ac.createOscillator(), a = ac.createGain(); o.type = type || 'sine'; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + d); a.gain.setValueAtTime(.0001, t); a.gain.exponentialRampToValueAtTime(g, t + .015); a.gain.exponentialRampToValueAtTime(.0001, t + d); o.connect(a); a.connect(out); o.start(t); o.stop(t + d + .05); };
const bell = (t, f, g, d = 2.2) => { for (const [m, a] of [[1, 1], [2.01, .5], [2.76, .35], [5.4, .15]]) tone(t, d / Math.sqrt(m), f * m, f * m * .999, g * a); };
const S = {
  tap(t) { tone(t, .07, 900, 520, .12, 'triangle'); }, no(t) { tone(t, .16, 210, 150, .16, 'square'); },
  good(t) { [523, 659, 784, 1047].forEach((f, i) => bell(t + i * .09, f, .11, 1.6)); }, rain(t) { noise(t, 4.6, 2600, 1500, .17, .4, 'highpass'); noise(t + .2, 1.8, 180, 60, .3); },
  bolt(t) { noise(t, .16, 9000, 900, .9, .3, 'highpass'); noise(t + .03, 2.6, 700, 50, 1.1); }, quake(t) { noise(t, 3, 130, 45, 1.3); tone(t, 2.6, 46, 30, .5); }, meteor(t) { noise(t, 3.6, 900, 40, 1.5); tone(t, 1.8, 90, 24, .9); }, fall(t) { noise(t, 1.5, 300, 3800, .3, 2, 'bandpass'); },
  flood(t) { noise(t, 3.4, 300, 900, .5, .5); noise(t + .4, 2.6, 1800, 500, .2, .5, 'bandpass'); }, dry(t) { noise(t, 2.8, 500, 1500, .16, 5, 'bandpass'); tone(t, 2.4, 190, 170, .05, 'sawtooth'); }, buzz(t) { for (let i = 0; i < 4; i++) tone(t + i * .12, 1.8, 150 + i * 23, 175 + i * 19, .035, 'sawtooth'); }, plague(t) { tone(t, 2.2, 196, 92, .16, 'triangle'); tone(t, 2.2, 207, 98, .13, 'triangle'); }, mount(t) { noise(t, 2.8, 70, 260, 1.3); }, winter(t) { noise(t, 4, 700, 1900, .22, 6, 'bandpass'); bell(t + .3, 1318, .06, 3); },
  battle(t) { for (let i = 0; i < 3; i++) { const u = t + i * .11 + Math.random() * .05; tone(u, .16, 1700 + Math.random() * 1600, 1300, .045, 'square'); } noise(t, .5, 400, 120, .22); }, war(t) { for (let i = 0; i < 4; i++) { tone(t + i * .2, .3, 105, 52, .5); noise(t + i * .2, .12, 300, 90, .22); } }, annex(t) { bell(t, 196, .28, 3.4); bell(t + .02, 98, .3, 4); }, horn(t) { for (const f of [147, 220, 294]) tone(t, 1.6, f, f * 1.003, .075, 'sawtooth'); }, pray(t) { bell(t, 880, .07, 1.4); bell(t + .16, 1175, .06, 1.4); }, unify(t) { [196, 247, 294, 392, 494, 587].forEach((f, i) => bell(t + i * .17, f, .16, 3.4)); }
};
A.play = (k, gap) => { if (!ac || !S[k] || vS <= 0 || document.hidden) return; const n = ac.currentTime; if (last[k] && n - last[k] < (gap || .05)) return; last[k] = n; S[k](n + .005); };
G.Snd = A;
})(globalThis);
