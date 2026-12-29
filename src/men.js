// 鬼谷門下：玩家只收徒與派遣；弟子出山後自行其是，同門之間自己通書信。只用自己的亂數，沒派弟子時世界演進不受影響
(function (G) {
'use strict';
const { Sim, SimData } = G, { CUL } = SimData, S = Sim.prototype, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const SCH = {
  兵: { n: '兵家', d: '領軍作戰，以少勝多', rk: ['裨將', '將軍', '上將', '大將軍'] },
  法: { n: '法家', d: '變法圖強，國富但民怨', rk: ['客卿', '大夫', '左庶長', '相國'] },
  縱: { n: '縱橫家', d: '結盟離間，挑動列國', rk: ['說客', '行人', '上卿', '相國'] },
  農: { n: '農墨家', d: '囤糧築城，安民守國', rk: ['小吏', '司農', '司空', '相國'] },
  俠: { n: '豪俠', d: '潛入民間，聚眾起義', rk: ['遊俠', '豪帥', '渠帥', '大渠帥'] }
};
const NEED = [9, 28, 62], SLOT = [0, 0, 0, 50, 150, 330, 600], AMB = ['', '淡泊', '有志', '野心勃勃'], LOY = ['', '寡情', '守信', '重義'];
const nm = n => `{n${n.id}}`;
S.menInit = function () { this.men = []; this.cand = null; this.candT = 0; this.bond = {}; this.mt = {}; this.cut = {}; this.fame = 0; this.manId = 1; this.mr = G.World.makeRng(this.seed ^ 0x2f6e2b1); };
S.slots = function () { let k = 0; for (const f of SLOT) if (this.fame >= f) k++; return k; };
S.liveMen = function () { return this.men.filter(m => m.st !== 'dead'); };
S.manAge = function (m) { return Math.floor((this.t - m.born) / 4); };
S.rankOf = function (m) { return m.st === 'king' ? '國君' : m.st === 'home' ? '在谷中' : m.st === 'dead' ? '已故' : SCH[m.sch].rk[m.rank]; };
S.newCand = function () {
  const r = this.mr, ks = Object.keys(SCH), out = []; for (let i = 0; i < 3; i++) { const k = ks.splice(r.i(ks.length), 1)[0], C = r.chance(.6) ? CUL[0] : r.pick(CUL), used = new Set(this.men.map(m => m.name)); let name; for (let j = 0; j < 20; j++) { name = r.pick(C.sur) + r.pick(C.giv); if (!used.has(name) && !out.some(o => o.name === name)) break; }
    out.push({ name, sch: k, tal: clamp(.75 + r.f() * .5 + Math.min(.25, this.fame * .004), .75, 1.5), amb: 1 + r.i(3), loy: 1 + r.i(3), age: 17 + r.i(8) }); } this.cand = out;
};
S.takeCand = function (i) { // 導引養生，弟子壽逾百歲，才跟得上天下的節奏
  if (!this.cand || this.liveMen().length >= this.slots()) return null; const c = this.cand[i], m = { id: this.manId++, name: c.name, sch: c.sch, tal: c.tal, amb: c.amb, loy: c.loy, born: this.t - c.age * 4, end: this.t + (75 + this.mr.i(45)) * 4, st: 'home', nat: -1, rank: 0, merit: 0, fame: 0, feats: [], lt: this.t, np: 0, p: -1 };
  this.men.push(m); this.cand = null; this.candT = this.t + 40; this.feat(m, '入鬼谷，拜師學藝。'); return m;
};
S.feat = function (m, text, fame, imp) { m.feats.push([this.t, text]); if (m.feats.length > 40) m.feats.splice(1, 1); if (fame) { m.fame += fame; this.fame += fame; } if (imp) this.say('man', `${m.name}${text}`, { imp, n: m.nat >= 0 ? m.nat : undefined, p: this.manAt(m), man: m.id }); };
S.manAt = function (m) { if (m.nat < 0 || !this.nats[m.nat].alive) return undefined; if (m.sch === '俠' && m.st === 'out' && m.p >= 0) return m.p; return this.nats[m.nat].capital; };
S.manArmy = function (m) { return m.st === 'out' && m.sch === '兵' && m.nat >= 0 ? this.nats[m.nat].armies.find(a => a.gen.man === m.id) : null; };
S.sendMan = function (m, nid) {
  const n = this.nats[nid]; if (!n || !n.alive || m.st !== 'home') return false; m.st = 'out'; m.nat = nid; m.rank = 0; m.merit = 0; m.np = n.np; m.p = -1; m.lt = this.t - 40; m.since = this.t; this.feat(m, `出谷，入${nm(n)}為${SCH[m.sch].rk[0]}。`, 0, 1); this.serve(m, n, true); return true;
};
S.leave = function (m) { const a = m.nat >= 0 && this.nats[m.nat].armies.find(x => x.gen.man === m.id); if (a) { a.gen = { name: this.genNameM(this.nats[m.nat]), sk: 1, hero: 0 }; } };
S.genNameM = function (n) { const C = CUL[n.cul]; return this.mr.pick(C.sur) + this.mr.pick(C.giv); };
S.manDie = function (m, text, fame) { this.leave(m); this.feat(m, text, fame || 0, 2); m.st = 'dead'; m.died = this.t; this.fx.push({ k: 'mandie', m: m.id }); this.candT = Math.min(this.candT, this.t + 16); };
S.rise = function (m, v) { m.merit += v; if (m.st === 'out' && m.rank < 3 && m.merit >= NEED[m.rank]) { m.rank++; this.feat(m, `${m.rank === 3 ? '拜' : '擢'}${nm(this.nats[m.nat])}${SCH[m.sch].rk[m.rank]}。`, m.rank * 2, m.rank === 3 ? 2 : 1); } };
S.crown = function (m, n, text) { this.leave(m); m.st = 'king'; m.nat = n.id; m.rank = 3; n.sur = null; n.dyn = this.t; n.ruler = { name: m.name, age: this.manAge(m), life: this.manAge(m) + Math.max(12, Math.round((m.end - this.t) / 4)), trait: m.sch === '兵' ? '雄略' : m.sch === '法' ? '崇學' : m.sch === '縱' ? '善交' : m.sch === '農' ? '仁厚' : '好戰', mar: 1 + m.tal * .22, since: this.t, man: m.id }; m.kend = n.ruler.life; n.mand = Math.max(n.mand, 62); this.feat(m, text, 15, 3); this.fx.push({ k: 'king', m: m.id, n: n.id }); };
// 每年在任上做的事
S.serve = function (m, n, first) {
  const r = this.mr, q = m.tal * (1 + m.rank * .35), P = this.P;
  if (m.sch === '兵') { let a = this.manArmy(m); if (!a) { a = n.armies.filter(x => !x.gen.man).sort((x, y) => y.str - x.str)[0]; if (!a) { const s = Math.min(n.man, n.pop * .04) + 1.5; n.man = Math.max(0, n.man - s); a = this.newArmyM(n, s); } a.gen = { name: m.name, sk: 1, hero: 1, man: m.id }; } a.gen.sk = 1.15 + m.tal * .4 + m.rank * .16; a.gen.hero = 1; a.mor = Math.min(1, a.mor + .15); a.str += n.pop * .0025 * q; a.max = Math.max(a.max, a.str); }
  else if (m.sch === '法') { n.tech = Math.min(6.99, n.tech + .0005 * q); n.gold += n.isum * .12 * q; n.man += n.pop * .005 * q; for (const a of n.armies) a.str += n.pop * .0012 * q; n.mand = Math.min(100, n.mand + .5 * q); for (const p of P) if (p.own === n.id && p.unrest < 95) p.unrest += .45; }
  else if (m.sch === '農') { n.grain = Math.min(36, n.grain + 1.6 * q); n.mand = Math.min(100, n.mand + .5 * q); for (const p of P) if (p.own === n.id) { p.pop *= 1 + .0035 * q; p.unrest = Math.max(0, p.unrest - .8 * q); p.fort = Math.min(1.45, p.fort + .035 * q); p.ruin = Math.max(0, p.ruin - .03); } }
  else if (m.sch === '縱') { for (const k in n.nb || {}) { const o = this.nats[k]; if (o.alive) this.addRel(n, o, 2.4 * q); } n.mand = Math.min(100, n.mand + .3 * q); const f = Object.keys(n.nb || {}).map(k => this.nats[k]).filter(o => o.alive && !this.atWar(n.id, o.id) && (n.truce[o.id] || 0) < this.t + 8).sort((x, y) => this.might(y) - this.might(x))[0]; if (f && this.might(f) > this.might(n) * .8 && r.chance(.045 * q)) { n.truce[f.id] = f.truce[n.id] = this.t + 60; this.feat(m, `出使${nm(f)}，為${nm(n)}說得十五年不戰。`, 1, 1); this.rise(m, 3); } }
  else if (m.sch === '俠') { let p = m.p >= 0 ? P[m.p] : null; if (!p || p.own !== n.id || p.id === n.capital) { p = P.filter(x => x.own === n.id && x.id !== n.capital).sort((x, y) => y.unrest + y.pop * .2 - x.unrest - x.pop * .2)[0]; m.p = p ? p.id : -1; } if (p) { p.unrest = Math.min(99, p.unrest + 5 * q); for (const e of this.w.provs[p.id].nb) { const o = P[e.id]; if (o.own === n.id && o.id !== n.capital) o.unrest = Math.min(95, o.unrest + 3.6 * q); } if (p.band > 0) { for (const o of P) if (o.own === n.id && o.band > 0 && o.br === p.br) o.lead = m.name; if (!m.led) { m.led = 1; this.feat(m, `於${p.name}聚眾，得眾${p.band.toFixed(1)}萬。`, 1, 1); } p.band = Math.min(p.pop * .14, p.band * 1.08); this.rise(m, 1.2); } else m.led = 0; } }
  if (!first) { this.rise(m, .22 * q + Math.max(0, n.np - m.np) * .5); m.np = n.np; }
};
S.newArmyM = function (n, s) { const a = { id: this.nextArmy++, nat: n.id, str: s, max: s, at: n.capital, to: -1, sea: 0, prog: 0, len: 1, path: null, mor: 1, gen: { name: '', sk: 1, hero: 0 }, fight: 0, idle: 0, ret: 0 }; n.armies.push(a); return a; };
// ---- 自己拿主意：看情勢列出可做的事，依才具心志二選一 ----
S.act = function (m) {
  const r = this.mr, n = this.nats[m.nat], L = [], nb = Object.keys(n.nb || {}).map(k => this.nats[k]).filter(o => o.alive), war = this.warsOf(n.id), my = this.might(n), add = (k, w, o) => L.push([w, Object.assign({ k }, o)]);
  const foes = war.map(w => this.nats[w.a === n.id ? w.b : w.a]), bigF = foes.sort((a, b) => this.might(b) - this.might(a))[0];
  if (m.sch !== '俠') {
    if (bigF && this.might(bigF) > my * 1.6 && n.np < 14) add('last', 5, { a: bigF.id });
    for (const w of war) { const f = this.nats[w.a === n.id ? w.b : w.a], x = this.men.find(z => z.st === 'out' && z.nat === f.id && z.sch !== '俠'); if (x) add('peer', 4, { a: f.id, b: x.id }); }
    if (m.rank === 3 && m.amb >= 2 && n.mand < 62) add('usurp', 3, {});
    const t = nb.filter(o => !this.atWar(n.id, o.id) && !n.ally[o.id] && (n.truce[o.id] || 0) < this.t).sort((a, b) => this.might(a) - this.might(b))[0]; if (t && !war.length && (m.sch === '兵' || m.sch === '縱') && this.year > 14) { const k = my / (this.might(t) + .1); add('attack', 2.4, { a: t.id, pk: k }); }
  }
  if (m.sch === '縱') { const c = []; for (const a of nb) for (const b of this.alive()) if (a !== b && b !== n && a.nb && a.nb[b.id] && !this.atWar(a.id, b.id)) c.push([a, b]); if (c.length) { const [a, b] = r.pick(c); add('sow', 3.4, { a: a.id, b: b.id }); } }
  if (m.sch === '法') add('law', 3, {});
  if (m.sch === '農') { const f = nb.slice().sort((a, b) => this.might(b) - this.might(a))[0], k = f ? this.might(f) / (my + .1) : 0; add('farm', k > 1.3 || n.grain < 12 ? 2.6 : 1.2, { pk: k }); }
  if (m.sch === '俠' && m.p >= 0 && this.P[m.p].band > 0) add('rise', 5, {});
  // 玩家在位的國家，和戰由玩家決定，臣子只能做分內事（或謀反）
  if (n.id === this.me) for (let i = L.length - 1; i >= 0; i--) if (!['usurp', 'law', 'farm', 'rise', 'sow'].includes(L[i][1].k)) L.splice(i, 1);
  if (!L.length) return false; let s = L.reduce((a, b) => a + b[0], 0) * r.f(), q = L[0][1]; for (const x of L) { s -= x[0]; if (s <= 0) { q = x[1]; break; } } m.lt = this.t; const base = [0, .28, .52, .8][m.amb], pr = q.k === 'last' ? [0, .25, .5, .85][m.loy] : q.k === 'peer' ? (this.isCut(m, this.men.find(x => x.id === q.b)) ? 9 : this.bondOf(m, this.men.find(x => x.id === q.b)) < 0 ? .92 : 1 - m.loy * .27) : q.k === 'usurp' ? base - m.loy * .14 : q.k === 'farm' ? (q.pk > 1.3 ? .2 : .8) : q.k === 'attack' ? (q.pk > .85 ? base + .2 : base - .25) : base; this.decide(m, q, r.chance(pr > 1.5 ? 1 : clamp(pr, .05, .95)) ? 0 : 1); return true;
};
S.decide = function (m, L, i) {
  if ((L.k === 'last' || L.k === 'peer') && L.a === this.me && this.me >= 0) i = 0; // 與玩家的戰事，只有玩家能點頭罷兵
  const r = this.mr; if (!m || m.st !== 'out') return ''; const n = this.nats[m.nat], A = L.a !== undefined ? this.nats[L.a] : null, q = m.tal * (1 + m.rank * .2), F = (t, f, p) => this.feat(m, t, f, p || 2), own = f => { for (const p of this.P) if (p.own === n.id) f(p); };
  if (L.k === 'last') { if (i === 0) { m.oath = 1; own(p => { p.fort = Math.min(1.6, p.fort + .55); p.unrest = Math.max(0, p.unrest - 25); }); for (const a of n.armies) { a.str = a.str * 1.35 + n.pop * .02; a.mor = 1; } n.man += n.pop * .05; F(`誓與${nm(n)}共存亡，國人感奮。`, 3); this.rise(m, 5); } else { const w = this.warsOf(n.id).find(w => w.a === L.a || w.b === L.a); if (w && A.alive) { const ps = this.P.filter(p => p.own === n.id && p.id !== n.capital && this.w.provs[p.id].nb.some(e => this.P[e.id].own === A.id)).slice(0, 2); for (const p of ps) this.take(p, A); this.endWar(w, true); this.recount(); F(`勸${nm(n)}${ps.length ? `割${ps.length}州` : ''}與${nm(A)}議和，社稷得存。`, 1); } } }
  if (L.k === 'peer') { const x = this.men.find(z => z.id === L.b), w = this.warsOf(n.id).find(w => w.a === L.a || w.b === L.a); if (!w || !x || x.st !== 'out') return ''; if (i === 0) { for (const a of n.armies.concat(A.armies)) { a.mor = 1; a.str *= 1.12; } F(`與同門${x.name}各為其主，誓決高下。`, 2); } else { this.endWar(w, true); F(`與同門${x.name}合力，令${nm(n)}、${nm(A)}罷兵。`, 4); this.rise(m, 3); this.rise(x, 3); } }
  if (L.k === 'usurp') { if (i === 0) { const o = n.ruler.name; if (r.chance(clamp(.26 + m.tal * .2 + (62 - n.mand) * .008, .25, .85))) this.crown(m, n, `廢${o}，自立為${nm(n)}之主！`); else { own(p => { p.unrest = Math.min(95, p.unrest + 14); }); this.manDie(m, `謀廢${nm(n)}${o}，事敗被誅。`, 3); } } else { n.mand = Math.min(100, n.mand + 14); F(`功高不居，${nm(n)}上下歸心。`, 4); } }
  if (L.k === 'attack') { if (i === 0) { if (!A.alive || !this.war(n, A, '弟子獻策')) return ''; for (const a of n.armies) a.mor = 1; this.fx.push({ k: 'war', a: n.id, b: A.id }); F(`力主伐${nm(A)}，${nm(n)}遂興兵。`, 1); this.rise(m, 2); } else { n.grain = Math.min(36, n.grain + 8); n.mand = Math.min(100, n.mand + 5); n.ex = Math.max(0, n.ex - 4); F(`勸${nm(n)}休兵息民。`, 0, 1); } }
  if (L.k === 'sow') { const B = this.nats[L.b]; if (!A.alive || !B.alive) return ''; if (i === 0) { if (r.chance(.5 + q * .2)) { delete A.truce[B.id]; delete B.truce[A.id]; if (!this.war(A, B, '受人挑撥')) return ''; this.fx.push({ k: 'war', a: A.id, b: B.id }); F(`一言令${nm(A)}與${nm(B)}反目相攻。`, 5); this.rise(m, 5); } else { this.addRel(n, A, -40); this.addRel(n, B, -25); if (r.chance(.35)) this.manDie(m, `離間${nm(A)}事洩，為刺客所殺。`, 1); else F(`離間${nm(A)}事洩，幸得脫身。`, 0); } } else { if (this.atWar(n.id, A.id) || n.id === this.me || A.id === this.me) return ''; n.ally[A.id] = A.ally[n.id] = 1; this.addRel(n, A, 60); F(`說${nm(A)}與${nm(n)}歃血為盟。`, 2); this.rise(m, 3); } }
  if (L.k === 'law') { if (i === 0) { if (r.chance(.3 + q * .22)) { n.tech = Math.min(6.99, n.tech + .06); n.gold += 60; for (const a of n.armies) a.str *= 1.2; n.mand = Math.min(100, n.mand + 8); n.man += n.pop * .03; own(p => { p.unrest = Math.min(95, p.unrest + 12); p.dev = Math.min(1, p.dev + .15); }); F(`於${nm(n)}行新法，國勢大振。`, 5); this.rise(m, 6); } else { own(p => { p.unrest = Math.min(95, p.unrest + 16); }); if (r.chance(.45)) this.manDie(m, `在${nm(n)}變法觸怒舊族，被車裂於市。`, 4); else { m.rank = Math.max(0, m.rank - 1); m.merit *= .5; F(`在${nm(n)}變法受阻，遭貶。`, 0); } } } else { n.tech = Math.min(6.99, n.tech + .01); own(p => { p.unrest = Math.max(0, p.unrest - 6); }); F(`於${nm(n)}徐行新政，朝野相安。`, 1, 1); this.rise(m, 2); } }
  if (L.k === 'farm') { if (i === 0) { n.grain = 36; own(p => { p.pop *= 1.14; p.unrest = Math.max(0, p.unrest - 15); p.fort *= .75; }); n.man += n.pop * .03; F(`使${nm(n)}倉廩充盈。`, 1, 1); } else { n.grain = Math.max(0, n.grain - 8); own(p => { p.fort = Math.min(1.9, p.fort + .75); p.unrest = Math.min(90, p.unrest + 6); }); F(`為${nm(n)}修築堅城。`, 1, 1); } this.rise(m, 2.5); }
  if (L.k === 'rise') { const p = this.P[m.p]; if (!p || !(p.band > 0) || p.own !== n.id) return ''; if (i === 0) { for (const e of this.w.provs[p.id].nb) { const o = this.P[e.id]; if (o.own === n.id && o.id !== n.capital) o.unrest = Math.max(o.unrest, 62); } p.lead = m.name; p.bt = this.t - 40; p.unrest = 99; p.orig = -1; m.go = this.t; n.mand = Math.min(n.mand, 38); F(`於${p.name}豎旗舉事！`, 2); this.revolt(p, n); this.recount(); } else { for (const o of this.P) if (o.own === n.id && o.band > 0 && o.br === p.br) o.band = Math.min(o.pop * .16, o.band * 1.6); F(`於${p.name}暗中招兵。`, 0, 1); } }
  this.recount();
};
// ---- 掛進主流程 ----
const wrap = (k, f) => { const o = S[k]; S[k] = function (...a) { return f.call(this, o, ...a); }; };
wrap('tick', function (o) { o.call(this); this.stepMen(); });
S.stepMen = function () {
  if (!this.men) this.menInit(); const r = this.mr;
  if (this.me < 0 && !this.cand && this.t >= this.candT && this.liveMen().length < this.slots()) { this.newCand(); this.fx.push({ k: 'cand' }); }
  if ((this.t & 3) !== 3) return;
  for (const m of this.men) {
    if (m.st === 'dead') continue; const n = m.nat >= 0 ? this.nats[m.nat] : null;
    if (m.st === 'king') { if (!n.alive) this.manDie(m, `國破，殉${nm(n)}。`, 3); else if (n.ruler.man !== m.id) this.manDie(m, this.manAge(m) >= (m.kend || 0) - 2 ? `崩於${nm(n)}，享年${this.manAge(m)}。` : `失位於${nm(n)}，為國人所殺。`, 6); continue; }
    if (this.t >= m.end) { this.manDie(m, m.st === 'home' ? `終老鬼谷，享年${this.manAge(m)}。` : `卒於${nm(n)}${SCH[m.sch].rk[m.rank]}任上，享年${this.manAge(m)}。`, m.rank * 2); continue; }
    if (m.st !== 'out') continue; if (!n.alive) { this.fallen(m, n); if (m.st !== 'out') continue; }
    this.serve(m, this.nats[m.nat]);
  }
  for (const m of this.men) if (m.st === 'out' && this.t - m.lt > (m.sch === '俠' ? 20 : 60) && r.chance(.3)) this.act(m);
  this.mail();
};
// 出山後不再回谷：國亡、被逐都自尋去處，有交情的同門會收留
S.wander = function (m, text) {
  const r = this.mr, al = this.alive().filter(n => n.id !== m.nat), pal = this.men.filter(x => x !== m && (x.st === 'out' || x.st === 'king') && x.sch !== '俠' && x.nat !== m.nat && this.nats[x.nat].alive && this.bondOf(m, x) > 25).sort((x, y) => this.bondOf(m, y) - this.bondOf(m, x))[0], n = pal ? this.nats[pal.nat] : al.length ? r.pick(al) : this.nats[m.nat]; if (!n || !n.alive) return this.manDie(m, `${text}，不知所終。`, 0);
  const from = this.nats[m.nat].capital; this.leave(m); m.st = 'out'; m.nat = n.id; m.rank = pal ? Math.min(2, Math.max(1, m.rank - 1)) : 0; m.merit = 0; m.np = n.np; m.p = -1; m.led = 0; m.oath = 0; this.feat(m, pal ? `${text}，投奔同門${pal.name}，入${nm(n)}為${SCH[m.sch].rk[m.rank]}。` : `${text}，輾轉入${nm(n)}。`, 0, 2); if (pal) this.post(m, pal, 0, '投奔', from);
};
S.fallen = function (m, n) { const r = this.mr, by = n.eater !== undefined ? this.nats[n.eater] : null; if (m.sch === '俠' && by && by.alive) { m.nat = by.id; m.p = -1; m.led = 0; return; } if (m.oath || r.chance(.28)) { m.kill = by ? by.id : -1; this.manDie(m, `${nm(n)}亡，${m.oath ? '踐誓殉國' : '歿於亂軍'}。`, m.oath ? 6 : 1); } else if (m.loy === 1 && by && by.alive && r.chance(.6)) { m.nat = by.id; m.rank = Math.max(0, m.rank - 1); m.merit = 0; m.np = by.np; m.oath = 0; this.feat(m, `${nm(n)}亡，改事${nm(by)}。`, 0, 2); } else this.wander(m, `${nm(n)}亡`); };
// ---- 同門之間 ----
const key = (a, b) => a.id < b.id ? a.id + '-' + b.id : b.id + '-' + a.id;
S.bondOf = function (a, b) { const k = key(a, b); if (this.bond[k] === undefined) this.bond[k] = Math.round((a.loy + b.loy) * 8 - 14 + (this.mr.f() - .5) * 44 - (a.amb === 3 && b.amb === 3 ? 18 : 0) - (a.sch === b.sch ? 8 : 0)); return this.bond[k]; };
S.addBond = function (a, b, v) { this.bond[key(a, b)] = clamp(this.bondOf(a, b) + v, -100, this.isCut(a, b) ? -30 : 100); };
// 決裂是狀態，不只是扣分：cut＝決裂的時刻，-1＝已和解（不會再絕交第二次）。決裂期間不再有任何友好往來
S.isCut = function (a, b) { return this.cut[key(a, b)] > 0; };
S.breakUp = function (a, b, v) { if (!this.isCut(a, b)) this.cut[key(a, b)] = this.t; this.addBond(a, b, v); };
S.post = function (a, b, bad, kind, from) { const q = this.stats.mail || (this.stats.mail = {}); q[kind] = (q[kind] || 0) + 1; this.fx.push({ k: 'mail', a: a.id, b: b.id, bad, kind, pa: from !== undefined ? from : this.manAt(a), pb: this.manAt(b) }); };
S.mail = function () {
  const r = this.mr, L = this.men.filter(m => (m.st === 'out' || m.st === 'king') && this.nats[m.nat].alive); if (L.length < 2 || !r.chance(.34)) return; const a = r.pick(L), b = r.pick(L); if (a === b || this.t - (this.mt[key(a, b)] || -99) < 36) return; this.mt[key(a, b)] = this.t;
  const A = this.nats[a.nat], B = this.nats[b.nat], g = this.bondOf(a, b), pw = m => m.nat !== this.me && (m.st === 'king' || (m.sch !== '俠' && m.rank >= 1)), O = [], add = (w, f) => O.push([w, f]), both = (t, u, f) => { this.feat(a, t, f || 1, 2); this.feat(b, u, f || 1); }, war = this.atWar(A.id, B.id), same = A === B;
  if (g > -10) add(.3, () => { this.post(a, b, 0, '論學'); a.tal = Math.min(1.6, a.tal + .03); b.tal = Math.min(1.6, b.tal + .03); if (!same) { const lo = A.tech < B.tech ? A : B; lo.tech = Math.min(6.99, lo.tech + Math.min(.01, Math.abs(A.tech - B.tech) * .05)); } this.addBond(a, b, 9); both(`與同門${b.name}書信論學，各有所得。`, `與同門${a.name}書信論學，各有所得。`); });
  if (g > 10 && !same && !war && pw(a) && pw(b)) {
    if (!A.ally[B.id]) add(2, () => { this.post(a, b, 0, '結盟'); A.ally[B.id] = B.ally[A.id] = 1; this.addRel(A, B, 60); this.addBond(a, b, 10); both(`致書同門${b.name}，促成${nm(A)}與${nm(B)}結盟。`, `應同門${a.name}之約，使${nm(B)}與${nm(A)}結盟。`, 3); this.rise(a, 3); this.rise(b, 3); });
    const c = Object.keys(A.nb || {}).map(k => this.nats[k]).filter(n => n.alive && n !== B && B.nb && B.nb[n.id] && !A.ally[n.id] && !B.ally[n.id] && !this.atWar(A.id, n.id) && !this.atWar(B.id, n.id)).sort((x, y) => this.might(x) - this.might(y))[0];
    if (c && this.year > 14 && this.might(A) + this.might(B) > this.might(c) * 1.1) add(2.4, () => { this.post(a, b, 0, '夾攻'); for (const n of [A, B]) { delete n.truce[c.id]; delete c.truce[n.id]; if (this.war(n, c, '同門相約')) this.fx.push({ k: 'war', a: n.id, b: c.id }); for (const x of n.armies) x.mor = 1; } this.addBond(a, b, 8); both(`密約同門${b.name}，${nm(A)}、${nm(B)}夾攻${nm(c)}！`, `應同門${a.name}密約，共伐${nm(c)}。`, 4); this.rise(a, 3); this.rise(b, 3); });
  }
  if (g > 10 && !same && pw(a) && (a.rank >= 2 || a.st === 'king') && b.st === 'out' && b.rank <= 1 && b.sch !== '俠') add(1.5, () => { this.post(a, b, 0, '招攬'); this.leave(b); b.nat = A.id; b.rank = Math.min(2, b.rank + 1); b.merit = 0; b.np = A.np; b.oath = 0; this.addBond(a, b, 15); both(`薦同門${b.name}入${nm(A)}，共輔一國。`, `應同門${a.name}之邀，去${nm(B)}入${nm(A)}。`, 2); });
  if (war && g > 5 && pw(a) && pw(b)) add(2.2, () => { const w = this.wars.find(w => (w.a === A.id && w.b === B.id) || (w.a === B.id && w.b === A.id)); this.post(a, b, 0, '勸和'); this.endWar(w, true); both(`致書陣前同門${b.name}，兩國罷兵。`, `得同門${a.name}書，勸${nm(B)}罷兵。`, 3); });
  const u = a.sch === '俠' ? a : b.sch === '俠' ? b : null, v = u === a ? b : a; if (u && v.sch !== '俠' && pw(v) && g > 0 && !same && u.st === 'out' && u.p >= 0) { const U = this.nats[u.nat], V = this.nats[v.nat]; if (V.nb && V.nb[U.id]) add(3, () => { this.post(v, u, 0, '內應'); for (const e of [{ id: u.p }].concat(this.w.provs[u.p].nb)) { const p = this.P[e.id]; if (p.own === U.id) { p.fort *= .45; if (p.id !== U.capital) p.unrest = Math.min(97, p.unrest + 26); } } delete U.truce[V.id]; delete V.truce[U.id]; if (!this.atWar(U.id, V.id) && this.might(V) > this.might(U) * .7) { this.war(V, U, '裡應外合'); this.fx.push({ k: 'war', a: V.id, b: U.id }); } this.feat(v, `約同門${u.name}為內應，圖取${nm(U)}。`, 3, 2); this.feat(u, `為同門${v.name}內應，亂${nm(U)}腹地。`, 3); this.addBond(a, b, 10); }); }
  if (g < 0 || (a.loy === 1 && a.amb === 3)) {
    const ct = this.cut[key(a, b)];
    if (ct > 0 && this.t - ct > 60 && r.chance(.2)) add(1.5, () => { this.post(a, b, 0, '和解'); this.cut[key(a, b)] = -1; this.addBond(a, b, 12 - g); both(`致書同門${b.name}，捐棄前嫌，言歸於好。`, `得同門${a.name}書，前嫌盡釋。`, 2); });
    if (!ct) add(1.3, () => { this.post(a, b, 1, '絕交'); this.breakUp(a, b, -25); if (!same) this.addRel(A, B, -22); both(`致書同門${b.name}，割席絕交。`, `與同門${a.name}反目。`); });
    if (b.st === 'out' && b.sch !== '俠' && pw(a)) add(2.2, () => { this.post(a, b, 1, '陷害'); this.breakUp(a, b, -45); if (r.chance(.45 + (a.tal - b.tal) * .4)) { this.feat(a, `忌同門${b.name}之才，使人構陷。`, 2, 2); if (r.chance(.4)) this.manDie(b, `為同門${a.name}構陷，${nm(B)}賜死。`, 2); else this.wander(b, `為同門${a.name}構陷，逃出${nm(B)}`); } else { a.rank = Math.max(0, a.rank - 1); a.merit = 0; this.feat(a, `構陷同門${b.name}事敗，${a.st === 'king' ? '為天下笑' : '遭貶'}。`, 0, 2); this.feat(b, `識破同門${a.name}構陷。`, 2); } });
  }
  if (!O.length || (O.length === 1 && g > -10 && r.chance(.6))) return; let q = O.reduce((x, y) => x + y[0], 0) * r.f(); for (const o of O) { q -= o[0]; if (q <= 0) { o[1](); break; } } this.recount();
};
wrap('manDie', function (o, m, text, fame) {
  const out = m.st !== 'home'; o.call(this, m, text, fame); if (!out) return; const K = m.kill >= 0 ? this.nats[m.kill] : null; for (const x of this.men) { if ((x.st !== 'out' && x.st !== 'king') || this.bondOf(m, x) < 32) continue; const n = this.nats[x.nat]; if (K && K.alive && n.alive && n !== K && x.sch !== '俠' && (x.st === 'king' || x.rank >= 2) && n.nb && n.nb[K.id] && !this.atWar(n.id, K.id) && this.mr.chance(.6)) { delete n.ally[K.id]; delete K.ally[n.id]; if (this.war(n, K, '為同門復仇')) { this.fx.push({ k: 'war', a: n.id, b: K.id }); const q = this.stats.mail || (this.stats.mail = {}); q.復仇 = (q.復仇 || 0) + 1; this.fx.push({ k: 'revenge', a: x.id, b: m.id, n: K.id }); this.feat(x, `為同門${m.name}復仇，舉${nm(n)}之兵伐${nm(K)}！`, 4, 3); return; } } if (this.mr.chance(.5)) this.feat(x, `聞同門${m.name}死訊，遙祭之。`, 0); }
});
wrap('battle', function (o, a, b, A, B, w) {
  const s = w.score, gx = a.gen, gy = b.gen; o.call(this, a, b, A, B, w); if (!gx.man && !gy.man) return; const aw = w.score > s, W = aw ? gx : gy, L = aw ? gy : gx, WN = aw ? A : B, LN = aw ? B : A, la = aw ? b : a, x = W.man && this.men.find(m => m.id === W.man && m.st === 'out'), y = L.man && this.men.find(m => m.id === L.man && m.st === 'out'), at = this.P[a.to < 0 ? a.at : b.to < 0 ? b.at : a.to].name;
  if (x) { x.wins = (x.wins || 0) + 1; this.rise(x, 1.4); if (y) { if (this.t - (x.dt || -99) > 10) { x.dt = this.t; this.addBond(x, y, -22); this.feat(x, `於${at}大破同門${y.name}。`, 4, 3); this.fx.push({ k: 'duel', a: x.id, b: y.id, p: at }); } } else if (x.wins === 1 || x.wins % 5 === 0) this.feat(x, `${x.wins === 1 ? '初陣' : `第${x.wins}捷`}，於${at}破${nm(LN)}軍。`, x.wins > 5 ? 2 : 1, 1); }
  if (y && la.str < 1.2 + LN.pop * .003 && this.mr.chance(y.oath ? .5 : x ? .4 : .22)) { y.kill = WN.id; this.manDie(y, `於${at}力戰${nm(WN)}，歿於陣中。`, 3); }
});
wrap('revolt', function (o, p, n) {
  const m = this.men && this.men.find(x => x.st === 'out' && x.sch === '俠' && x.nat === n.id && x.name === p.lead); const k = this.nats.length; o.call(this, p, n); if (!m) return; const N = this.nats.slice(k).find(x => x.ruler.name === m.name) || (n.ruler.name === m.name ? n : null);
  if (N) { this.crown(m, N, N === n ? `攻入都城，取${nm(n)}而代之！` : `起義功成，建${nm(N)}稱王！`); for (const a of N.armies) a.str *= 1.25; } else { m.led = 0; m.p = -1; if (this.mr.chance(.25)) this.manDie(m, `起義於${p.name}，兵敗就義。`, 3); else this.feat(m, `起義於${p.name}未成，再入江湖。`, 1, 2); }
});
wrap('save', function (o) { const j = JSON.parse(o.call(this)); for (const k of ['men', 'cand', 'candT', 'bond', 'mt', 'cut', 'fame', 'manId']) j[k] = this[k]; j.mrs = this.mr.s; return JSON.stringify(j, (k, v) => typeof v === 'number' && !Number.isInteger(v) ? +v.toFixed(4) : v); });
const ld = Sim.load; Sim.load = function (str) { const s = ld.call(Sim, str), q = s.mrs, had = str.includes('"mrs"'); if (!had) s.menInit(); else { s.mr = G.World.makeRng(1); s.mr.s = q; } delete s.mrs;
  // 舊存檔沒有決裂紀錄：從列傳補回來
  if (had && !str.includes('"cut":')) { s.cut = {}; for (const m of s.men) for (const [t, x] of m.feats) for (const o of s.men) if (o !== m && [`${o.name}，割席絕交`, `${o.name}反目。`, `${o.name}之才，使人構陷`, `${o.name}構陷`, `構陷同門${o.name}事敗`].some(q => x.includes(q))) s.breakUp(m, o, 0); }
  return s; };
wrap('fall', function (o, n, by, p) { const was = n.alive; o.call(this, n, by, p); if (!was || n.alive || !by || !this.men) return; for (const m of this.men) if (m.nat === by.id && (m.st === 'king' || (m.st === 'out' && m.sch !== '俠'))) { this.feat(m, m.st === 'king' ? `滅${nm(n)}。` : `佐${nm(by)}滅${nm(n)}。`, 3, 1); this.rise(m, 4); } });
G.MEN = { SCH, AMB, LOY, SLOT, NEED };
})(globalThis);
