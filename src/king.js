// 王權：玩家入世為一國之君。入世即無神力，也不再收徒；改用「王權」下令，王權多寡看威望。
// 沒有入世時（me = -1）不用任何亂數、不改任何規則，世界演進必須完全不變。
(function (G) {
'use strict';
const S = G.Sim.prototype, { TRAITS, CUL } = G.SimData, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), nm = n => `{n${n.id}}`;
const wrap = (k, f) => { const o = S[k]; S[k] = function (...a) { return f.call(this, o, ...a); }; };
// g: 0 內政 1 軍國；nat: 對一國下令；own: 對自己的州；all: 不需選地點；once: 下令後取消選取
const ORD = {
  relief: { n: '賑濟', y: '賑', c: 12, g: 0, own: 1, d: '開倉安民，該州一帶民怨大降，耗存糧；國越大賑得越廣' },
  wall: { n: '築城', y: '築', c: 12, g: 0, own: 1, d: '大修城防，耗國庫' },
  reform: { n: '變法', y: '變', c: 32, g: 0, all: 1, once: 1, d: '選一門新政，可能為舊族所阻' },
  general: { n: '拜將', y: '將', c: 22, g: 0, all: 1, once: 1, d: '以重金聘良將，領最弱將領的那一軍' },
  levy: { n: '急徵', y: '徵', c: 18, g: 0, all: 1, once: 1, d: '即刻得兵補滿各軍，全國民怨上升' },
  move: { n: '遷都', y: '遷', c: 34, g: 0, own: 1, once: 1, d: '遷至一州，都城最不易叛，近都亦易治' },
  army: { n: '調兵', y: '調', c: 4, g: 1, r: 5, d: '遣最近的一軍前往；到義軍處即鎮壓' },
  lead: { n: '親征', y: '親', c: 16, g: 1, r: 5, once: 1, d: '你親領主力前往，士氣大振，戰敗可能身死' },
  war: { n: '宣戰', y: '戰', c: 24, g: 1, nat: 1, once: 1, d: '師出無名則損威望' },
  parley: { n: '議和', y: '和', c: 8, g: 1, nat: 1, once: 1, d: '以現狀罷兵；戰況不利則須割地' },
  ally: { n: '結盟', y: '盟', c: 16, g: 1, nat: 1, once: 1, d: '交情夠好，或有共同之敵，方肯結盟' },
  gift: { n: '贈禮', y: '禮', c: 6, g: 1, nat: 1, d: '遣使厚贈，增進邦交' }
};
const FOC = { 農: ['墾殖', '增產糧食，拓荒更快'], 兵: ['強兵', '兵甲精良，戰力提高'], 商: ['通商', '國庫收入增加'], 學: ['崇學', '科技進步更快'], 民: ['安民', '民怨消退'], 城: ['築防', '各州城防漸固'] };
const TAX = ['輕徭薄賦', '常賦', '重稅'], LEV = ['少養兵', '常備', '厚養兵'], STA = ['固守國境', '諸將進取'], REF = { 精耕: '糧食增產', 冶煉: '少量鐵便夠用', 通商: '收入增加', 軍制: '諸將善戰，得新兵', 遠航: '可渡更遠的海' };
G.KING = { ORD, FOC, TAX, LEV, STA, REF, TRA: { 雄略: '善戰，略好武', 好戰: '崇尚征伐', 仁厚: '民怨少，得人心', 勤政: '威望漸增', 重農: '糧產較豐', 重商: '國庫較足', 崇學: '科技較快', 善交: '邦交較易' } };

S.kingInit = function () { this.me = -1; this.king = null; this.kr = G.World.makeRng(this.seed ^ 0x51c3a77); };
S.myNat = function () { return this.me >= 0 ? this.nats[this.me] : null; };
S.enthrone = function (nid, name, trait) {
  const n = this.nats[nid]; if (!n || !n.alive || this.me >= 0) return false; const r = this.kr, C = CUL[n.cul], o = n.ruler.name; name = String(name || '').replace(/[<>&"'{}\\\/]/g, '').trim().slice(0, 8) || r.pick(C.sur) + r.pick(C.giv); if (!TRAITS[trait]) trait = '雄略';
  this.me = nid; n.sur = /^[\u4e00-\u9fff]/.test(name) ? name[0] : r.pick(C.sur); n.ruler = this._kr = { name, age: 20, life: 56 + r.i(20), trait, mar: 1.06 + (TRAITS[trait].mar || 0), since: this.t }; n.dyn = this.t; n.mand = Math.max(n.mand, 58); n.pol = { f: '農', tax: 1, levy: 1, war: 1 };
  this.king = { auth: 60, start: this.t, kings: [{ n: name, t: trait, a: this.t }], peak: n.np, ate: n.ate.length, ev: null }; this.cand = null;
  for (const m of this.men || []) if (m.st === 'home') this.sendMan(m, r.pick(this.alive()).id); // 谷中無師，弟子各自出山
  this.say('ruler', this.t < 8 ? `${name}受推為${nm(n)}之主。` : `${o}讓位，${name}登基，君臨${nm(n)}。`, { imp: 3, n: nid, p: n.capital }); return true;
};
S.freeKing = function (n) { for (const a of n.armies) if (a.gen.king) { a.gen = a.gen0 || { name: this.genName(n), sk: 1, hero: 0 }; delete a.gen0; } };
// 失去王位：why 供玩家看；之後可復國、另擇一國，或回到天外旁觀
S.dethrone = function (why, quiet) {
  const n = this.myNat(), K = this.king; if (!n) return; this.freeKing(n); delete n.pol; for (const a of n.armies) { delete a.ord; delete a.hold; } const l = K.kings[K.kings.length - 1]; if (!l.b) l.b = this.t;
  this.me = -1; this._kr = null; K.ev = { k: 'lost', why, nat: n.id, years: Math.max(1, Math.round((this.t - K.start) / 4)), kings: K.kings, peak: K.peak, ate: n.ate.length - K.ate, quiet: quiet ? 1 : 0 }; this.power = Math.min(this.power, 40); this.candT = this.t + 12; this.fx.push({ k: 'klost' });
};
S.abdicate = function () { const n = this.myNat(); if (!n) return; const o = n.ruler.name; n.ruler = this.mkRuler(n, true); this.say('ruler', `${nm(n)}${o}禪位於${n.ruler.name}，飄然而去。`, { imp: 2, n: n.id, p: n.capital }); this.dethrone('你禪位而去', true); };
// 復國／奪位：找舊地或故國民怨最重的一帶起兵
S.restoreSpot = function (id) {
  const o = this.nats[id], W = this.w.provs; let b = null, bs = -1; for (const p of this.P) { if (p.own < 0 || p.id === this.nats[p.own].capital || this.nats[p.own].np < 4) continue; if (o.alive ? p.own !== id : p.orig !== id && p.cul !== o.cul) continue; const s = p.unrest + p.pop * .3 + (p.orig === id ? 40 : 0) + W[p.id].nb.filter(e => this.P[e.id].own === p.own).length * 4; if (s > bs) { bs = s; b = p; } } return b;
};
S.restore = function (id, name, trait) {
  const o = this.nats[id], p = this.restoreSpot(id); if (!p || this.me >= 0) return false; const h = this.nats[p.own], T = [p]; for (let i = 0; i < T.length && T.length < 5; i++) for (const e of this.w.provs[T[i].id].nb) { const q = this.P[e.id]; if (q.own === h.id && q.id !== h.capital && !T.includes(q) && T.length < Math.min(5, h.np - 2)) T.push(q); }
  const m = this.birth(T, h, p.cul); if (!o.alive) { m.name = '—'; m.name = this.uniq('後' + o.name.replace(/^(後|再興|中興|新)/, '')); } if (m.armies[0]) { m.armies[0].str += 3 + m.pop * .05; m.armies[0].max = m.armies[0].str; } m.grain = 30; this.recount(); this.enthrone(m.id, name, trait); this.say('revolt', `${m.ruler.name}起兵於${p.name}，${o.alive ? `立${nm(m)}，誓奪故國` : `${nm(m)}復國`}！`, { imp: 3, p: p.id, n: m.id }); this.war(h, m, '平叛'); m.nb = this.neighbors(m); return true;
};
// ---- 繼承 ----
S.kHeir = function (n, text, d) {
  const r = this.kr, K = this.king, o = n.ruler.name; K.kings[K.kings.length - 1].b = this.t; this.freeKing(n); n.mand = Math.max(0, n.mand + (d || 0)); this.say('ruler', `${nm(n)}${o}${text}。`, { imp: 3, n: n.id, p: n.capital });
  if (n.mand < 24 && r.chance(.45)) { n.sur = null; n.ruler = this.mkRuler(n); n.mand = 58; n.dyn = this.t; this.say('dyn', `${o}身後，權臣${n.ruler.name}篡${nm(n)}自立。`, { imp: 3, n: n.id, p: n.capital }); this.dethrone(`威望掃地，${o}身後權臣${n.ruler.name}篡位`); return; }
  const c = []; let bad = 0; for (let i = 0; i < 3; i++) { const x = this.mkRuler(n, true); if (c.some(y => y.name === x.name) || K.kings.some(y => y.n === x.name)) { if (++bad < 60) { i--; continue; } const base = x.name; let z = 2; while (K.kings.some(y => y.n === x.name) || c.some(y => y.name === x.name)) x.name = base + (z < 11 ? '二三四五六七八九十'[z++ - 2] : z++) + '世'; } x.age = 26 - i * 3 + r.i(3); x.life = x.age + 32 + r.i(26); c.push(x); } n.ruler = this._kr = c[0]; K.ev = { k: 'heir', old: o, text, c };
  if (n.mand < 33 && n.np > 9 && r.chance(.6)) this.split(n, `${o}身後，諸子爭位`);
};
S.pickHeir = function (i) { const n = this.myNat(), K = this.king; if (!n || !K.ev || K.ev.k !== 'heir') return; const c = K.ev.c[i] || K.ev.c[0]; c.since = this.t; n.ruler = this._kr = c; if (i > 0) n.mand = Math.max(0, n.mand - 7); K.kings.push({ n: c.name, t: c.trait, a: this.t }); K.ev = null; this.say('ruler', `${c.name}繼位為${nm(n)}之君，性${c.trait}。`, { imp: 2, n: n.id, p: n.capital }); };
wrap('succession', function (o, n) { if (n.id !== this.me) return o.call(this, n); this.kHeir(n, `崩，享年 ${n.ruler.age}`); });
wrap('battle', function (o, a, b, A, B, w) {
  const k = a.gen.king ? a : b.gen.king ? b : null, s = w.score, at = a.to < 0 ? a.at : b.to < 0 ? b.at : a.to; o.call(this, a, b, A, B, w); if (!k || this.me < 0) return; const n = this.nats[k.nat], win = (k === a) === (w.score > s);
  if (win) { n.mand = Math.min(100, n.mand + 2); this.king.auth = Math.min(100, this.king.auth + 4); } else if (this.kr.chance(.13 + (k.str < 1.5 ? .4 : 0))) this.kHeir(n, `親征，戰歿於${this.P[at].name}`, -6);
});
// ---- 和戰：你的國家只聽你的 ----
S.kAct = function (f) { this.kact = 1; try { return f(); } finally { this.kact = 0; } };
wrap('war', function (o, a, b, why) {
  if (this.me < 0) return o.call(this, a, b, why); if (a.id === this.me && !this.kact && why !== '平叛') return null; const al = b.ally[this.me], w = o.call(this, a, b, why); if (!w) return w;
  if (b.id === this.me) this.fx.push({ k: 'kwar', a: a.id, why }); else if (al && a.id !== this.me) this.fx.push({ k: 'kally', a: a.id, b: b.id }); return w;
});
wrap('endWar', function (o, w, forced) {
  if (this.me >= 0 && !this.kact && (w.a === this.me || w.b === this.me)) { const e = this.nats[w.a === this.me ? w.b : w.a], n = this.myNat(); if (e.alive && n.nb && n.nb[e.id] && this.t - w.t < 120) { if (!w.offer || this.t - w.offer > 24) { w.offer = this.t; this.fx.push({ k: 'koffer', a: e.id }); } return; } }
  o.call(this, w, forced);
});
S.casus = function (n, m) {
  if (n.ally[m.id]) return ['背盟', -14]; if ((n.truce[m.id] || 0) > this.t) return ['毀約', -11]; if (m.mand < 22) return ['伐無道', 3]; for (const p of this.P) if (p.own === m.id && p.orig === n.id) return ['收復故土', 1]; if (this.rel(n, m) < -45) return ['宿怨', 0]; if (this.share(n) >= .4) return ['混一天下', -2]; if (n.need.includes('糧')) return ['爭糧', -3]; if (n.need.includes('鐵')) return ['奪礦', -3]; return ['無名之師', -7];
};
// 對方肯不肯和：0 肯；1~4 須割幾州；-1 不肯
S.peaceAsk = function (n, m) {
  const w = this.warsOf(n.id).find(w => w.a === m.id || w.b === m.id); if (!w) return -1; const s = w.a === n.id ? w.score : -w.score, y = (this.t - w.t) / 4, k = this.might(n) / (this.might(m) + .1); if ((w.offer && this.t - w.offer <= 24) || (y > 1 && ((s > 0 && k > .8) || (s > -6 && k > 1.3) || this.warsOf(m.id).length > 1 && s > -10 || (y > 8 && s > -8)))) return 0;
  if (y < 1) return -1; const c = clamp(1 + Math.round(Math.max(0, -s) / 16 + (k < .6 ? 1 : 0)), 1, 4); return n.np > c + 1 && this.cedeList(n, m, c).length === c ? c : -1;
};
S.gainT = function (n, m) { const w = this.warsOf(n.id).find(w => w.a === m.id || w.b === m.id), d = !w ? 0 : w.a === n.id ? w.ta - w.tb : w.tb - w.ta; return d > 0 ? `保有此戰所得 ${d} 州` : d < 0 ? `此戰失去的 ${-d} 州歸對方` : '疆界不變'; };
S.warState = function (n, m) { const w = this.warsOf(n.id).find(w => w.a === m.id || w.b === m.id); if (!w) return ''; const v = (w.a === n.id ? w.score : -w.score) + Math.log(this.might(n) / (this.might(m) + .1) + .01) * 14; return v > 12 ? '我方優勢' : v < -12 ? '我方劣勢' : '膠著'; };
S.cedeList = function (n, m, c) { return this.P.filter(p => p.own === n.id && p.id !== n.capital && this.w.provs[p.id].nb.some(e => this.P[e.id].own === m.id)).sort((a, b) => a.pop - b.pop).slice(0, c); };
S.allyWill = function (n, m) { let v = this.rel(n, m); for (const w of this.warsOf(n.id)) { const e = w.a === n.id ? w.b : w.a; if (this.atWar(m.id, e)) v += 45; else if (this.rel(m, this.nats[e]) < -30) v += 14; } if (this.big && this.big !== n && this.big !== m && this.big.np > this.tot * .36) v += 16; if (n.ruler.trait === '善交') v += 8; return v - 32 - Object.keys(m.ally).length * 10; };
S.kCost = function (k) { const n = this.myNat(), i = n.isum || n.pop * .06; return Math.round(k === 'wall' ? 6 + i * .45 : k === 'general' ? 8 + i * .6 : k === 'gift' ? 5 + i * .3 : k === 'move' ? 10 + i * .5 : 0); };
S.refOdds = function (n) { const t = n.ruler.trait; return .68 + (t === '崇學' || t === '雄略' ? .2 : 0) - (t === '昏庸' ? .35 : 0) + (n.mand - 50) * .004; };
S.pickArmy = function (n, pid, lead) { const c = this.w.provs[pid], d = a => { const q = this.armyPos(a); return Math.hypot(q[0] - c.x, q[1] - c.y); }, L = n.armies.filter(a => a.str > .5 && !(a.ord === pid && !lead)); return lead ? L.sort((a, b) => (b.gen.king ? 1 : 0) - (a.gen.king ? 1 : 0) || (a.gen.man ? 1 : 0) - (b.gen.man ? 1 : 0) || b.str - a.str)[0] : L.sort((a, b) => (a.ord !== undefined ? 60 : 0) + (a.gen.king ? 200 : 0) + d(a) - (b.ord !== undefined ? 60 : 0) - (b.gen.king ? 200 : 0) - d(b))[0]; };
// 能不能下這道令；'' 表示可以
S.canOrder = function (k, x, y) {
  const n = this.myNat(), D = ORD[k]; if (!n) return '你不在位'; if (this.king.auth < D.c) return '王權不足'; const g = this.kCost(k); if (g && n.gold < g) return `國庫不足，需 ${g}（現有 ${Math.floor(n.gold)}）`;
  if (k === 'reform') { const y = Math.ceil((80 - (this.t - n.refT)) / 4); return y > 0 && n.refT > 0 ? `朝局未穩，${y} 年後方可再變法` : ''; } if (k === 'general') return n.armies.length ? '' : '無軍可領'; if (k === 'levy') return this.t - (this.king.lev || -99) < 12 ? '方才徵過兵，民力未復' : ''; const p = this.provAt(x, y); if (!p) return '請選陸地';
  if (D.own) { if (p.own !== n.id) return '須選自己的州'; if (k === 'relief') return n.grain < 5 ? '倉中無糧可賑' : ''; if (k === 'wall') return p.fort >= 1.75 ? '城防已極堅' : ''; return p.id === n.capital ? '此處已是都城' : ''; }
  if (k === 'army' || k === 'lead') { if (p.own >= 0 && p.own !== n.id && !this.atWar(n.id, p.own)) return '須先宣戰，方可進兵'; if (p.own < 0) return '無主之地，自有百姓前去拓荒'; return this.pickArmy(n, p.id, k === 'lead') ? '' : '諸軍皆已奉命前往'; }
  if (p.own < 0) return '此地無主'; if (p.own === n.id) return '這是你自己的國家'; const m = this.nats[p.own], war = this.atWar(n.id, m.id);
  if (k === 'war') return war ? '已在交戰' : this.year < 14 ? '諸族方在拓荒，第 14 年後才可宣戰' : !(this.neighbors(n)[m.id]) ? '國境不相接，兵不能至' : ''; if (k === 'parley') return !war ? '兩國並未交戰' : this.peaceAsk(n, m) < 0 ? '對方無意言和' : ''; if (war) return '兩國正在交戰'; if (k === 'ally') return n.ally[m.id] ? '已是盟邦' : Object.keys(n.ally).length >= 3 ? '盟邦已多' : this.allyWill(n, m) < 0 ? '對方不肯，先贈禮修好' : ''; return '';
};
S.orderInfo = function (k, p) {
  const n = this.myNat(), g = this.kCost(k); let s = g ? `費國庫 ${g}` : ''; if (!p || p.own < 0 || !ORD[k].nat || p.own === n.id) return s; const m = this.nats[p.own]; if (k === 'war') { const c = this.casus(n, m), f = this.might(n) / (this.might(m) + .1); return `以「${c[0]}」為名，威望 ${c[1] > 0 ? '+' : ''}${c[1]}；國力${f > 1.6 ? '遠勝對方' : f > 1.1 ? '略勝' : f > .85 ? '相當' : f > .5 ? '不如對方' : '遠遜對方'}`; } if (k === 'parley') { const a = this.peaceAsk(n, m); return a === 0 ? '對方願罷兵，' + this.gainT(n, m) : a > 0 ? `對方要你再割 ${a} 州，方肯罷兵` : s; } return s + (s ? '；' : '') + `邦交 ${Math.round(this.rel(n, m))}`;
};
S.order = function (k, x, y, arg) {
  const why = this.canOrder(k, x, y); if (why) return { ok: false, why }; const n = this.myNat(), D = ORD[k], K = this.king, r = this.kr, p = D.all ? null : this.provAt(x, y), m = p && p.own >= 0 ? this.nats[p.own] : null, who = n.ruler.name, own = f => { for (const q of this.P) if (q.own === n.id) f(q); }, glow = i => this.fx.push({ k: 'reform', n: n.id, p: i }); let msg = '';
  if (k === 'reform' && !REF[arg]) return { ok: false, why: '請選一門新政' }; K.auth -= D.c; n.gold -= this.kCost(k); K.cnt = (K.cnt || 0) + 1;
  if (k === 'relief') { n.grain = Math.max(0, n.grain - 5); const L = [p], R = this.share(n) > .3 ? 3 : this.share(n) > .15 ? 2 : 1; for (let k = 0, i = 0; k < R; k++) for (const z = L.length; i < z; i++) for (const e of this.w.provs[L[i].id].nb) { const q = this.P[e.id]; if (q.own === n.id && !L.includes(q)) L.push(q); } /* 國越大，一次賑濟涵蓋越廣 */ L.forEach((q, i) => { q.unrest = Math.max(0, q.unrest - (i ? 24 : 40)); if (q.band) q.band *= i ? .6 : .35; }); n.mand = Math.min(100, n.mand + 1); glow(p.id); msg = `${who}開倉賑濟${p.name}，民心漸安。`; }
  if (k === 'wall') { p.fort = Math.min(1.8, p.fort + .6); p.ruin = Math.max(0, p.ruin - .2); this.dirty.add(p.id); glow(p.id); msg = `${who}大築${p.name}之城。`; }
  if (k === 'move') { n.capital = p.id; n.mand = Math.max(0, n.mand - 3); p.pop *= 1.1; p.unrest = Math.min(p.unrest, 20); this.dirty.add(p.id); glow(p.id); msg = `${nm(n)}遷都${p.name}。`; }
  if (k === 'levy') { K.lev = this.t; n.man += n.pop * .04; for (const a of n.armies) a.str = Math.max(a.str, Math.min(a.max * 1.05, a.str + n.pop * .035 / n.armies.length)); own(q => { q.unrest = Math.min(97, q.unrest + 10); q.pop *= .988; }); msg = `${who}下令急徵，丁壯盡赴軍前。`; }
  if (k === 'general') { const a = n.armies.filter(a => !a.gen.man && !a.gen.king).sort((a, b) => a.gen.sk - b.gen.sk)[0] || n.armies[0], sk = 1.28 + r.f() * .34; if (a.gen.king) { a.gen0 = { name: this.genName(n), sk, hero: 1 }; } else a.gen = { name: this.genName(n), sk: Math.max(sk, a.gen.sk), hero: 1 }; a.mor = 1; msg = `${who}築壇拜將，得${(a.gen0 && a.gen.king ? a.gen0 : a.gen).name}${sk > 1.5 ? '，國士無雙' : ''}。`; }
  if (k === 'reform') { const o = n.ref[arg] || 0; this.reform(n, this.warsOf(n.id).length, this.alive(), arg); return { ok: true, msg: (n.ref[arg] || 0) > o ? `${arg}新政已行` : '變法受阻，威望受損', win: (n.ref[arg] || 0) > o }; }
  if (k === 'army' || k === 'lead') { const a = this.pickArmy(n, p.id, k === 'lead'); a.ord = p.id; delete a.hold; a.path = null; a.ret = 0; a.idle = 0; if (k === 'lead') { for (const b of n.armies) if (b !== a && b.gen.king) { b.gen = b.gen0; delete b.gen0; } if (!a.gen.king) a.gen0 = a.gen; a.gen = { name: who, sk: clamp(Math.max(a.gen0.sk, .7 + n.ruler.mar * .5) + .12, 1, 1.7), hero: 1, king: 1 }; a.mor = 1; a.str *= 1.08; msg = `${who}親征，兵發${p.name}！`; } else return { ok: true, msg: `${a.gen.name}率 ${a.str.toFixed(1)} 萬前往${p.name}` }; }
  if (k === 'war') { const c = this.casus(n, m); if (c[0] === '背盟' || c[0] === '毀約') { delete n.truce[m.id]; delete m.truce[n.id]; for (const o of this.alive()) if (o !== n && o !== m) this.addRel(n, o, -12); } n.mand = clamp(n.mand + c[1], 0, 100); this.kAct(() => this.war(n, m, c[0])); this.fx.push({ k: 'war', a: n.id, b: m.id }); msg = `${nm(n)}${who}以「${c[0]}」向${nm(m)}宣戰！`; for (const a of n.armies) a.mor = 1;
    for (const q in m.ally) { const o = this.nats[q]; if (o.alive && o !== n && !n.ally[q] && r.chance(.65) && this.warsOf(o.id).length < 2 && this.war(o, n, '援盟')) this.say('war', `${nm(o)}履行盟約，出兵助${nm(m)}。`, { n: o.id, p: o.capital }); } for (const q in n.ally) { const o = this.nats[q]; if (o.alive && !m.ally[q] && o.nb && o.nb[m.id] && r.chance(.6) && this.warsOf(o.id).length < 2 && this.war(o, m, '援盟')) this.say('war', `盟邦${nm(o)}出兵相助，共伐${nm(m)}。`, { imp: 2, n: o.id, p: o.capital }); } }
  if (k === 'parley') { const c = this.peaceAsk(n, m), w = this.warsOf(n.id).find(w => w.a === m.id || w.b === m.id), gt = this.gainT(n, m); if (c > 0) { for (const q of this.cedeList(n, m, c)) this.take(q, m); if (w.a === n.id) w.tb += c; else w.ta += c; n.mand = Math.max(0, n.mand - 3); this.recount(); } this.kAct(() => this.endWar(w)); for (const a of n.armies) if (a.ord !== undefined && this.P[a.ord].own !== n.id) delete a.ord; return { ok: true, msg: c > 0 ? `割 ${c} 州，兩國罷兵` : '兩國罷兵，' + gt }; }
  if (k === 'ally') { n.ally[m.id] = m.ally[n.id] = 1; this.addRel(n, m, 30); msg = `${nm(n)}與${nm(m)}歃血為盟。`; }
  if (k === 'gift') { this.addRel(n, m, 20); return { ok: true, msg: `${m.name}厚謝來使，邦交升至 ${Math.round(this.rel(n, m))}` }; }
  if (msg) this.say('order', msg, { imp: k === 'war' || k === 'lead' || k === 'move' ? 3 : 1, n: n.id, p: p ? p.id : n.capital, me: 1 }); this.recount(); return { ok: true, msg: msg.replace(/\{n(\d+)\}/g, (_, i) => this.nats[i].name) };
};
S.setPol = function (k, v) { const n = this.myNat(), c = k === 'war' ? 0 : k === 'f' ? 14 : 8; if (!n || n.pol[k] === v) return ''; if (this.king.auth < c) return '王權不足'; this.king.auth -= c; n.pol[k] = v; return ''; };
// 諸軍聽令：回傳 true 表示這一季已處理，不再交給諸將自行判斷
S.kingOrder = function (a, n, en, p) {
  if (a.ord !== undefined) {
    if (a.at === a.ord) {
      if (p.band > 0) { const g = this.P.filter(q => q.own === n.id && q.band > 0 && q.br === p.br), bd = g.reduce((s, q) => s + q.band, 0); if (a.str * this.arm(n) * a.gen.sk * this.kr.r(.7, 1.5) > bd) { for (const q of g) { q.band = 0; q.unrest = Math.max(0, q.unrest - 48); q.pop *= .97; } a.str -= Math.min(a.str * .3, bd * .3); this.say('omen', `${a.gen.name}討平${p.name}義軍。`, { imp: 2, p: p.id, n: n.id }); } else { a.str *= .78; for (const q of g) q.unrest = Math.min(99, q.unrest + 6); this.say('omen', `${a.gen.name}討${p.name}義軍，不利。`, { p: p.id, n: n.id }); } }
      if (a.hold === undefined) a.hold = this.t + (a.gen.king ? 6 : 24); if (this.t < a.hold) return true; delete a.ord; delete a.hold; if (a.gen.king) { a.gen = a.gen0; delete a.gen0; } return false;
    }
    const c = this.w.provs[a.ord], q0 = this.P[a.ord], dist = q => { const w = this.w.provs[q.id]; return Math.hypot(w.x - c.x, w.y - c.y); };
    if (q0.own >= 0 && q0.own !== n.id && !en.has(q0.own) && !n.ally[q0.own]) { delete a.ord; return false; }
    const pa = this.path(n, a.at, q => q.id === a.ord ? 0 : q.own === n.id || en.has(q.own) ? 30 + dist(q) * 1.6 : -1, 420); if (pa && pa.length) { this.startMove(a, pa); return true; } delete a.ord; return false;
  }
  if (a.gen.king) { a.gen = a.gen0; delete a.gen0; }
  if (en.size && !n.pol.war) { let b = null, bd = 1e9; const c = this.w.provs[a.at]; for (const q of this.P) { if (q.own !== n.id) continue; let hot = q.siege > 0 ? 1 : 0; if (!hot) for (const e of en) if (this.nats[e].armies.some(z => (z.to >= 0 ? z.to : z.at) === q.id)) { hot = 1; break; } if (!hot) continue; const w = this.w.provs[q.id], d = Math.hypot(w.x - c.x, w.y - c.y); if (d < bd) { bd = d; b = q; } } if (b && b.id !== a.at) { const pa = this.path(n, a.at, q => q === b ? 0 : -1, 260); if (pa && pa.length) this.startMove(a, pa); } return true; }
  return false;
};
wrap('can', function (o, ...a) { return this.me >= 0 ? '你已入世，再無神力' : o.apply(this, a); });
wrap('tick', function (o) {
  o.call(this); if (this.me < 0) return; const n = this.nats[this.me], K = this.king; if (!n.alive) return this.dethrone(n.eater !== undefined ? `${this.nats[n.eater].name}攻破最後一城` : '疆土盡失');
  if (n.ruler !== this._kr) { const e = this.log.slice(-6).reverse().find(e => (e.type === 'dyn' || e.type === 'man') && e.n === n.id); return this.dethrone(n.ruler.man ? `權臣${n.ruler.name}廢你自立` : e && e.type === 'dyn' ? `都城民變，國人改立${n.ruler.name}` : `${n.ruler.name}奪位`); }
  for (const w of this.warsOf(n.id)) if (w.offer && this.t - w.offer >= 12 && (w.a === n.id ? w.score : -w.score) <= 0) { this.kAct(() => this.endWar(w)); this.fx.push({ k: 'kdone', a: w.a === n.id ? w.b : w.a }); } // 戰況不利又久不答覆，朝臣代為允和
  K.auth = Math.min(100, K.auth + this.authRate() / 4); K.peak = Math.max(K.peak, n.np); if (n.mand < 28 && !K.low) { K.low = 1; this.fx.push({ k: 'klow' }); } else if (n.mand > 38) K.low = 0;
});
S.share = function (n) { return n.np / this.P.length; };
S.authRate = function () { const n = this.myNat(); return (1.2 + n.mand * .05) * (1 + this.share(n)) * (n.ruler.trait === '昏庸' ? .7 : n.ruler.trait === '勤政' ? 1.15 : 1); };
wrap('save', function (o) { const j = JSON.parse(o.call(this)); j.me = this.me; j.king = this.king; j.krs = this.kr.s; return JSON.stringify(j, (k, v) => typeof v === 'number' && !Number.isInteger(v) ? +v.toFixed(4) : v); });
const ld = G.Sim.load; G.Sim.load = function (str) { const s = ld.call(G.Sim, str), had = str.includes('"krs"'), q = s.krs; if (!had) s.kingInit(); else { s.kr = G.World.makeRng(1); s.kr.s = q; if (s.me >= 0) { s._kr = s.nats[s.me].ruler; if (s.king.ev && s.king.ev.k === 'heir') s.king.ev.c[0] = s._kr; } } delete s.krs; return s; };
})(globalThis);
