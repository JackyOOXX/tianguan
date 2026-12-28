// 諸國模擬：一刻＝一季。純邏輯，不碰畫面；狀態全部是可存檔的普通資料。
(function (G) {
'use strict';
const { makeRng, route } = G.World;
const ERAS = ['部落', '青銅', '鐵器', '帝國', '火藥', '蒸汽', '電氣'];
const CUL = [
  { key: '東', suf: ['國'], n: '朔琅蒼洛燁嵐霖鄢昭衡黎曜隗棠沅縉虞鄴酈穆', name: 1, sur: '姜姬嬴風任祁羋偃曹荀裴謝', giv: '昊澈衍珩策烈昀恪瑾淵嵩旻弘曄鈞桓', gfem: '璇瑤寧姝' },
  { key: '原', suf: ['汗國', '部'], w: ['兀朗', '赫勒', '哈圖', '蘇木', '烏蘭', '塔拉', '格日', '朝魯', '阿勒', '布和', '鐵穆', '那顏'], sur: ['阿', '巴', '呼', '忽', '帖', '也', '窩', '孛'], giv: ['古達', '圖魯', '日罕', '木格', '蘭察', '赤溫', '都魯', '勒台'] },
  { key: '海', suf: ['島盟', '王國'], w: ['瀾洲', '碧嶼', '汐見', '珊瑚', '鯨歌', '望潮', '白帆', '雲礁', '星灣', '螺音'], sur: ['瀨', '汐', '蒼', '波', '磯', '鳴', '渚', '帆'], giv: ['真介', '千早', '宗近', '海人', '夕子', '玄馬', '清一', '美波'] },
  { key: '西', suf: ['王國', '公國'], w: ['奧倫', '維斯特', '卡洛', '布蘭登', '洛林', '艾德蘭', '諾瓦', '瑟蘭', '赫爾曼', '伊索德'], sur: ['艾', '洛', '威', '亨', '卡', '菲', '羅', '愛'], giv: ['德溫', '瑞克', '廉', '利安', '爾文', '莉雅', '蘭德', '蓮娜'] },
  { key: '砂', suf: ['酋邦', '蘇丹國'], w: ['薩赫', '努比拉', '阿茲姆', '哈隆', '卡希爾', '麥爾', '塔瑪', '祖拉', '巴希', '奈菲'], sur: ['阿', '哈', '納', '薩', '伊', '拉', '賽', '法'], giv: ['米爾', '桑', '西爾', '赫迪', '希德', '蒂瑪', '利姆', '達'] }
];
const SYL = [['朔琅蒼洛燁嵐霖昭衡黎曜沅', '陵川陽原岐湘漢寧平越梁魏'], ['烏哈赤塔格朝蘇阿巴呼納', '蘭勒圖穆爾日泰倫克爾台'], ['瀾汐潮螺鯨帆星碧珊雲', '洲嶼浦渚濤灣島汀津礁'], ['奧維卡洛艾諾瑟赫伊布', '倫德蘭斯特瓦登林多恩'], ['薩努阿哈卡麥塔祖巴奈', '赫拉姆隆瑪希菲茲魯迪']];
const HEX = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16));
const PAL = ['#d2483c', '#3f7fd0', '#e3a62b', '#4a9f58', '#9458b8', '#e07ba6', '#2fa6a6', '#b9652c', '#7f97e6', '#a9b83a', '#b3225f', '#b48cf0', '#f08a4b', '#1b8a72', '#9c4a1c', '#6a4fd8', '#2746c0', '#c4577a', '#7a8f2a', '#41b98b'];
const TRAITS = { 好戰: { ag: .5 }, 雄略: { ag: .25, mar: .25 }, 仁厚: { ag: -.35, love: 1 }, 重農: { food: .12 }, 重商: { gold: .35 }, 崇學: { tech: .35 }, 暴虐: { ag: .25, love: -1.6 }, 昏庸: { love: -.9, gold: -.25 }, 敬天: { faith: 1 }, 多疑: { dip: -1 }, 善交: { dip: 1.2 } };
const TN = Object.keys(TRAITS);

const POW = {
  rain: { n: '甘霖', c: 10, good: 1, r: 22, d: '解旱滅蝗，數年豐收，補充存糧' },
  fertile: { n: '沃土', c: 22, good: 1, r: 13, d: '永久提高土地肥力' },
  ore: { n: '靈礦', c: 20, good: 1, r: 0, d: '賜一州礦脈，解缺鐵，兵甲與財源俱增' },
  heal: { n: '祛疫', c: 12, good: 1, r: 26, d: '清除瘟疫，安定人心' },
  hero: { n: '降英才', c: 26, good: 1, r: 0, d: '該國得一位名將，義勇來投，領軍出征' },
  wisdom: { n: '啟迪', c: 30, good: 1, r: 0, d: '該國科技大進一步' },
  peace: { n: '止戈', c: 24, good: 1, r: 0, d: '強令該國所有戰事休兵' },
  drought: { n: '大旱', c: 14, r: 24, d: '數年歉收，民變四起' },
  flood: { n: '洪水', c: 18, r: 17, d: '低地盡成澤國，退水後地更肥' },
  locust: { n: '蝗災', c: 12, r: 12, d: '蝗群會自己遷移，沿路啃食' },
  plague: { n: '瘟疫', c: 22, r: 9, d: '順著人口與道路蔓延' },
  bolt: { n: '天雷', c: 8, r: 4, d: '擊中軍隊可折損過半，甚至劈死主將' },
  quake: { n: '地震', c: 26, r: 20, d: '城牆崩塌，城市損毀' },
  meteor: { n: '隕星', c: 45, r: 13, d: '夷平一地，留下坑洞與天鐵' },
  mount: { n: '隆山', c: 34, r: 11, d: '拔地起山，成為天然屏障' },
  winter: { n: '寒世', c: 55, r: 0, global: 1, d: '全天下入冬十數年，北方最苦' }
};

class Sim {
  constructor(seed, opt) {
    this.w = G.World.generate(seed); this.rng = makeRng(seed ^ 0x5bd1e995);
    this.seed = seed; this.t = 0; this.free = !!(opt && opt.free);
    this.nats = []; this.wars = []; this.prayers = []; this.log = []; this.hist = []; this.snap = []; this.battles = []; this.edits = []; this.locusts = [];
    this.power = 50; this.winter = 0; this.warm = 0; this.nextArmy = 1; this.fx = []; this.stats = { bless: 0, smite: 0, wars: 0, fallen: 0 }; this.unified = 0; this.routes = new Map();
    this.nameUsed = {}; this.goalN = 0; this.goal = null; this.dirty = new Set();
    this.initProvs(); this.initNats((opt && opt.nations) || 9); this.newGoal();
  }
  get year() { return Math.floor(this.t / 4) + 1; }
  initProvs() {
    const r = this.rng, P = this.w.provs, A = '青白玄赤金玉雲霜風石龍鳳虎鹿鶴松柳梅竹楓寒長安永平臨望懷定武文昭靈清紫東南西北', used = new Set();
    this.P = P.map(p => {
      let s = p.mt > .3 ? '嶺關岫' : p.coastal && r.chance(.7) ? '浦灣港津' : p.dry > .5 ? '磧泉沙' : p.cold > .5 ? '原寒' : p.wood > .6 ? '林丘谷' : p.riv > 6 ? '河洲陽' : '州原陽城野', n;
      do { n = r.pick(A) + r.pick(s); if (used.has(n)) n = r.pick(A) + r.pick(A) + r.pick(s); } while (used.has(n)); used.add(n);
      return { id: p.id, name: n, own: -1, orig: -1, cul: -1, pop: 2 + p.fert * 6, cap: 0, fert: p.fert, ore: p.ore, mt: p.mt, unrest: 0, ruin: 0, fort: 0, dev: 0, rain: 0, dry: 0, flood: 0, plague: 0, immune: 0, siege: 0, by: -1, since: 0, scar: 0 };
    });
  }
  sizeK(p) { return this.w.provs[p.id].area / 200; }
  mkName(c) {
    const r = this.rng, C = CUL[c]; for (let k = 0; k < 60; k++) { const b = C.w ? r.pick(C.w) : r.pick(C.n); if (!this.nameUsed[b]) { this.nameUsed[b] = 1; return b + r.pick(C.suf); } }
    const Y = SYL[c]; for (let k = 0; k < 200; k++) { const x = r.pick(Y[0]), y = r.pick(Y[1]), b = x + y; if (x !== y && !this.nameUsed[b]) { this.nameUsed[b] = 1; return b + r.pick(C.suf); } }
    return this.uniq(r.pick(Y[0]) + r.pick(Y[1]) + C.suf[0]);
  }
  uniq(nm) { const has = x => this.nats.some(n => n.name === x); if (!has(nm)) return nm; const b = nm.replace(/^(後|再興|新|中興)/, ''); for (const p of ['後', '再興', '中興', '新', '南', '北', '東', '西', '續', '小', '大']) if (!has(p + b)) return p + b; for (let i = 2; ; i++) if (!has('後' + b + '・' + i)) return '後' + b + '・' + i; }
  mkRuler(n, heir) {
    const r = this.rng, C = CUL[n.cul]; let sur = n.sur || (n.sur = r.pick(C.sur)); if (!heir) sur = n.sur = r.pick(C.sur);
    let t = r.pick(TN); const a = 18 + r.i(26);
    return { name: sur + r.pick(C.giv), age: a, life: a + 8 + r.i(38), trait: t, mar: r.r(.8, 1.2) + (TRAITS[t].mar || 0), since: this.t };
  }
  mkColor() { const u = this.nats.filter(n => n.alive).map(n => n.color); let b = PAL[0], bs = -1; for (const c of PAL) { if (u.includes(c)) continue; const p = HEX(c); let d = 200; for (const x of u) { const q = HEX(x); d = Math.min(d, Math.hypot((p[0] - q[0]) * .8, p[1] - q[1], (p[2] - q[2]) * .7)); } d += this.rng.f() * 26; if (d > bs) { bs = d; b = c; } } return bs < 0 ? this.rng.pick(PAL) : b; }
  addNation(cul, cap, opt) {
    const r = this.rng, n = { id: this.nats.length, alive: true, cul, color: this.mkColor(cul), name: '', capital: cap, tech: 0, gold: 20, mand: 55, love: 0, faith: 35, ex: 0, armies: [], rel: {}, truce: {}, ally: {}, born: this.t, peak: 1, np: 0, pop: 0, food: 1, coh: 1, hero: 0, godless: 0, natag: r.r(.3, 1), man: 5, lastPray: this.t, fsum: 0, isum: 0, usum: 0, era: 0, ate: [], grain: 18, iron: 1, need: '', ksum: 0, osum: 0, press: {}, ref: {}, refT: this.t };
    Object.assign(n, opt || {}); n.name = n.name || this.mkName(cul); this.nats.push(n); n.ruler = this.mkRuler(n); return n;
  }
  initNats(k) {
    const r = this.rng, W = this.w, c = W.provs.filter(p => p.fert > .35 && p.nb.length > 1).sort((a, b) => (b.fert + b.coastal * .1) - (a.fert + a.coastal * .1)), pick = [];
    for (let R = 85; pick.length < k && R > 12; R -= 6) for (const p of c) { if (pick.length >= k) break; if (pick.every(q => Math.hypot(q.x - p.x, q.y - p.y) > R)) pick.push(p); }
    const cc = {}; for (const p of pick) { let s = []; s[0] = p.riv * .06 + p.fert; s[1] = (1 - p.wood) * .7 + p.cold; s[2] = p.coastal ? 1.1 : 0; s[3] = p.wood + p.cold * .5; s[4] = p.dry * 1.4 + W.temp[(p.y | 0) * W.W + (p.x | 0)] * .6; let b = 0, bv = -9; s.forEach((v, i) => { v += r.f() * .4 - (cc[i] || 0) * .55; if (v > bv) { bv = v; b = i; } }); cc[b] = (cc[b] || 0) + 1;
      const n = this.addNation(b, p.id, { tech: r.r(0, .25) }), q = this.P[p.id]; q.pop = 22 + r.f() * 10; this.take(q, n, true); q.orig = n.id; q.cul = b; q.fort = .4; this.newArmy(n, q.id, 2); }
    for (const p of this.P) if (p.cul < 0) { let b = 1e9; for (const n of this.nats) { const c = W.provs[n.capital], q = W.provs[p.id], d = Math.hypot(c.x - q.x, c.y - q.y); if (d < b) { b = d; p.cul = n.cul; } } }
    this.recount(); this.say('start', `天地初開，${this.nats.length} 族各據一方。`, { imp: 3 });
  }
  // ---- 紀事 ---- 文字中以 {n3} 表示國家、{p5} 表示州
  say(type, text, o) { const e = Object.assign({ t: this.t, type, text, imp: 1 }, o || {}); if (!e.soft) this.log.push(e); if (this.log.length > 900) { const k = this.log.findIndex(x => x.imp < 2); this.log.splice(k < 0 ? 0 : k, 1); } this.fx.push({ k: 'log', e }); return e; }
  take(p, n, quiet, from) {
    const old = p.own; p.own = n ? n.id : -1; p.siege = 0; p.by = -1; p.since = this.t; p.band = 0; p.omen = 0; this.dirty.add(p.id); this.fx.push({ k: 'own', p: p.id, old, from });
  }
  recount() { for (const n of this.nats) { n.np = 0; n.pop = 0; } for (const p of this.P) if (p.own >= 0) { const n = this.nats[p.own]; n.np++; n.pop += p.pop; } for (const n of this.nats) if (n.np > n.peak) n.peak = n.np; }
  provsOf(id) { return this.P.filter(p => p.own === id); }
  alive() { return this.nats.filter(n => n.alive); }
  atWar(a, b) { return this.wars.some(w => (w.a === a && w.b === b) || (w.a === b && w.b === a)); }
  warsOf(id) { return this.wars.filter(w => w.a === id || w.b === id); }
  rel(a, b) { return a.rel[b.id] || 0; }
  addRel(a, b, v) { const x = Math.max(-100, Math.min(100, (a.rel[b.id] || 0) + v)); a.rel[b.id] = x; b.rel[a.id] = x; }
  arm(n) { return n.tech < .8 ? 1 : .78 + .24 * Math.min(1.1, n.iron === undefined ? 1 : n.iron); }
  might(n) { let s = 0; for (const a of n.armies) s += a.str; return (s + n.man * .6) * (1 + n.tech * .3) * (.7 + n.mand / 170) * n.ruler.mar * this.arm(n); }
  seaRange(n) { return n.tech < .7 ? (n.cul === 2 ? 16 : 0) : (12 + n.tech * 12) * (n.cul === 2 ? 1.6 : 1) + ((n.ref && n.ref.遠航) || 0) * 16; }
  links(pid, n) { const w = this.w.provs[pid], o = w.nb.map(e => ({ id: e.id, d: 13 + e.hard * 3.2, sea: 0 })), R = this.seaRange(n); for (const s of w.sea) if (s.d <= R) o.push({ id: s.id, d: 14 + s.d * .8, sea: 1 }); return o; }
  getRoute(a, b, sea) { const k = Math.min(a, b) * 1000 + Math.max(a, b), kk = k + (sea ? .5 : 0); let r = this.routes.get(kk); if (!r) { r = route(this.w, Math.min(a, b), Math.max(a, b), !!sea); let L = 0; const c = [0]; for (let i = 2; i < r.length; i += 2) { L += Math.hypot(r[i] - r[i - 2], r[i + 1] - r[i - 1]); c.push(L); } r = { p: r, c, L }; this.routes.set(kk, r); } return r; }
  // ---- 軍隊 ----
  genName(n) { const r = this.rng, C = CUL[n.cul]; return r.pick(C.sur) + r.pick(C.giv); }
  newArmy(n, at, str) { const a = { id: this.nextArmy++, nat: n.id, str, max: str, at, to: -1, sea: 0, prog: 0, len: 1, path: null, mor: 1, gen: { name: this.genName(n), sk: this.rng.r(.8, 1.25), hero: 0 }, fight: 0, idle: 0, ret: 0 }; if (n.hero > 0) { a.gen.sk = 1.6; a.gen.hero = 1; n.hero--; } n.armies.push(a); return a; }
  path(n, from, goal, maxD) { // 以州為節點；goal(p)->分數越小越想去，-1 表示不要
    const D = { [from]: 0 }, F = {}, Q = [[0, from]]; let best = null, bs = 1e9; const out = new Set();
    while (Q.length) { let m = 0; for (let i = 1; i < Q.length; i++) if (Q[i][0] < Q[m][0]) m = i; const [d, i] = Q.splice(m, 1)[0]; if (out.has(i)) continue; out.add(i); if (d > maxD || d > bs) break; const g = goal(this.P[i]); if (g >= 0 && d + g < bs) { bs = d + g; best = i; }
      const p = this.P[i]; if (i !== from && p.own >= 0 && p.own !== n.id && !n.ally[p.own]) continue; // 敵州只能停在門口打下來才能再深入
      for (const l of this.links(i, n)) { const q = this.P[l.id]; if (q.own >= 0 && q.own !== n.id && !n.ally[q.own] && !this.atWar(n.id, q.own)) continue; const c = d + l.d + (l.sea ? 10 : 0); if (c < (D[l.id] ?? 1e9)) { D[l.id] = c; F[l.id] = [i, l]; Q.push([c, l.id]); } } }
    if (best === null || best === from) return best === from ? [] : null; const o = []; let c = best; while (c !== from) { const f = F[c]; o.push([c, f[1].sea, f[1].d]); c = f[0]; } return o.reverse();
  }
  startMove(a, path) { a.path = path; const s = path.shift(); a.to = s[0]; a.sea = s[1]; a.len = s[2]; a.prog = 0; }
  retreat(a) { const n = this.nats[a.nat]; a.path = null; a.ret = 6; if (this.P[a.at].own === n.id && a.to >= 0) { a.to = -1; a.prog = 0; return; } const p = this.path(n, a.at, q => q.own === n.id ? 0 : -1, 150); a.to = -1; a.prog = 0; if (p && p.length) this.startMove(a, p); else if (!p) a.str *= .6; }
  killArmy(a) { const n = this.nats[a.nat]; n.armies = n.armies.filter(x => x !== a); }
  stepArmies() {
    const r = this.rng;
    for (const n of this.nats) { if (!n.alive) continue; const wars = this.warsOf(n.id), en = new Set(wars.map(w => w.a === n.id ? w.b : w.a));
      for (const a of n.armies.slice()) {
        if (a.fight > 0) { a.fight--; continue; } if (a.ret > 0) a.ret--;
        if (a.to >= 0) { const sp = (a.sea ? 13 + n.tech * 2 : 9 + n.tech * 1.6) * (n.cul === 1 && !a.sea ? 1.35 : 1) * (this.winter > 0 ? .8 : 1); a.prog += sp / a.len; if (a.prog >= 1) { a.at = a.to; a.to = -1; a.prog = 0; a.sea = 0; const q = this.P[a.at]; if (q.own >= 0 && en.has(q.own)) a.path = null; else if (a.path && a.path.length) { const nx = this.P[a.path[0][0]]; if (nx.own < 0 || nx.own === n.id || n.ally[nx.own] || en.has(nx.own)) this.startMove(a, a.path); else a.path = null; } } continue; }
        const p = this.P[a.at];
        if (p.own === n.id || p.own < 0 || n.ally[p.own]) { // 補員
          const tgt = a.max; if (a.str < tgt && n.man > 0) { const d = Math.min(n.man, Math.max(.25, tgt * .09)); a.str = Math.min(tgt, a.str + d); n.man -= d; } a.mor = Math.min(1, a.mor + .09);
        } else if (en.has(p.own)) { // 圍城
          const def = this.nats[p.own], f = (1.1 + p.fort * 1.7 + p.mt * 2.2) * (1 + def.tech * .33) * Math.sqrt(.35 + p.pop / 30) * (.75 + def.mand / 200) * (p.id === def.capital ? 1.7 : 1), pw = this.arm(n) * Math.sqrt(a.str) * (1 + n.tech * .36) * a.gen.sk * n.ruler.mar * (n.cul === 1 ? .9 : 1); p.by = n.id; p.siege += Math.min(.5, .27 * Math.pow(pw / f, 1.25)); a.str -= .04 + a.str * .012 * f / pw; p.pop *= .996; p.ruin = Math.min(1, p.ruin + .012); if (r.chance(.4)) this.fx.push({ k: 'siege', p: p.id, n: n.id });
          if (p.siege >= 1) this.capture(p, n, def, a); if (a.str < .5) this.killArmy(a); continue;
        } else { this.retreat(a); continue; }
        if (a.ret > 0) continue;
        if (en.size) {
          if (a.str < a.max * .45 && n.man > a.max * .2) { if (p.own !== n.id) this.retreat(a); continue; }
          const tk = {}; for (const b of n.armies) if (b !== a) { const g = b.path && b.path.length ? b.path[b.path.length - 1][0] : b.to >= 0 ? b.to : b.at; tk[g] = (tk[g] || 0) + 1; }
          const enemyAt = {}; for (const e of en) for (const b of this.nats[e].armies) { const g = b.to >= 0 ? b.to : b.at; enemyAt[g] = (enemyAt[g] || 0) + b.str * (1 + this.nats[e].tech * .3); }
          const me = a.str * (1 + n.tech * .3);
          const pa = this.path(n, a.at, q => { const e = enemyAt[q.id] || 0; if (q.own === n.id) return e > 0 && e < me * 1.5 ? (tk[q.id] || 0) * 18 : -1; if (!en.has(q.own)) return -1; return Math.max(0, 45 + (e > me * 1.4 ? 70 : 0) + (tk[q.id] || 0) * 16 + q.fort * 7 + q.mt * 14 - (n.need && n.need.includes('鐵') && q.ore > .4 ? 18 : 0) - (n.grain < 5 ? q.fert * 12 : 0) - (q.orig === n.id ? 12 : 0) - Math.min(20, q.pop * .12) - (q.id === this.nats[q.own].capital ? 8 : 0) + r.f() * 6); }, 260);
          if (pa && pa.length) this.startMove(a, pa);
        } else if (p.own !== n.id) this.retreat(a);
        else if (++a.idle > 8 && r.chance(.12)) { a.idle = 0; const pa = this.path(n, a.at, q => q.own === n.id && this.isBorder(q) ? r.f() * 60 : -1, 80); if (pa && pa.length) this.startMove(a, pa); }
      }
    }
    // 會戰
    for (let i = 0; i < this.wars.length; i++) { const w = this.wars[i], A = this.nats[w.a], B = this.nats[w.b]; for (const a of A.armies) for (const b of B.armies) { if (a.fight > 0 || b.fight > 0 || a.str <= 0 || b.str <= 0) continue; const same = a.to < 0 && b.to < 0 && a.at === b.at || (a.to >= 0 && a.to === b.at && b.to === a.at && a.prog + b.prog > .9) || (a.to >= 0 && b.to < 0 && a.to === b.at && a.prog > .72) || (b.to >= 0 && a.to < 0 && b.to === a.at && b.prog > .72); if (same) this.battle(a, b, A, B, w); } }
    for (const n of this.nats) n.armies = n.armies.filter(a => a.str > .4);
  }
  isBorder(p) { return this.w.provs[p.id].nb.some(e => this.P[e.id].own !== p.own); }
  battle(a, b, A, B, w) {
    const r = this.rng, at = a.to < 0 ? a.at : b.to < 0 ? b.at : a.to, p = this.P[at];
    const pw = (x, N) => this.arm(N) * x.str * (1 + N.tech * .42) * x.gen.sk * N.ruler.mar * (.5 + x.mor * .5) * (.75 + N.mand / 200) * (p.own === N.id ? 1.18 + p.mt * .5 : 1) * r.r(.75, 1.3);
    const x = pw(a, A), y = pw(b, B), win = x > y, k = Math.min(3, win ? x / y : y / x), tot = a.str + b.str, W = win ? a : b, L = win ? b : a, WN = win ? A : B, LN = win ? B : A;
    const lw = Math.min(W.str * .5, L.str * .34 / Math.sqrt(k)), ll = Math.min(L.str * .85, L.str * (.24 + .16 * k)); W.str -= lw; L.str -= ll; W.mor = Math.min(1, W.mor + .1); L.mor = Math.max(.2, L.mor - .4); a.fight = b.fight = 3;
    w.score += (win ? 1 : -1) * ll * 1.4; w.dead += lw + ll; WN.ex += lw * .25; LN.ex += ll * .5; LN.mand -= Math.min(4, ll * .25);
    this.fx.push({ k: 'battle', p: at, a: a.id, b: b.id, n: A.id, m: B.id, size: tot, sea: a.sea || b.sea });
    if (tot > 9 + this.year * .025) this.say('battle', `${p.name}之戰，{n${WN.id}}${W.gen.name}大破{n${LN.id}}，${L.gen.name}${L.str < 1.5 ? '戰死' : '敗走'}。`, { imp: tot > 30 + this.year * .11 && this.t - (this.bigB || -99) > 24 ? (this.bigB = this.t, 2) : 1, p: at, n: WN.id });
    if (L.str > .6) { this.retreat(L); L.fight = 3; } W.gen.sk = Math.min(1.7, W.gen.sk + .03);
  }
  capture(p, n, def, a) {
    const cap = p.id === def.capital, sack = n.ruler.trait === '暴虐' ? .22 : n.ruler.trait === '仁厚' ? .02 : .07; p.pop *= 1 - sack; p.ruin = Math.min(1, p.ruin + .22); p.unrest = Math.max(18, Math.min(60, p.unrest * .3 + (p.orig === n.id ? 4 : 32))); p.fort *= .5;
    this.take(p, n, false, a.at); a.max *= 1; const w = this.wars.find(w => (w.a === n.id && w.b === def.id) || (w.b === n.id && w.a === def.id)); if (w) { w.score += (w.a === n.id ? 1 : -1) * (cap ? 14 : 4 + p.pop * .06); if (w.a === n.id) w.ta++; else w.tb++; } def.ex += cap ? 7 : 2.2; def.mand -= cap ? 9 : 1.6; n.gold += p.pop * .4; n.man += p.pop * .03; n.mand = Math.min(100, n.mand + (cap ? 4 : .5));
    const rest = this.provsOf(def.id);
    if (!rest.length) { this.fall(def, n, p); return; }
    if (cap) { rest.sort((x, y) => y.pop - x.pop); def.capital = rest[0].id; this.say('capital', `{n${n.id}}攻陷{n${def.id}}都城${p.name}，{n${def.id}}遷都${rest[0].name}。`, { imp: 2, p: p.id, n: n.id }); this.fx.push({ k: 'sack', p: p.id }); }
  }
  fall(n, by, p) {
    if (!n.alive) return; n.alive = false; n.died = this.t; n.armies = []; this.wars = this.wars.filter(w => w.a !== n.id && w.b !== n.id); this.prayers = this.prayers.filter(q => q.n !== n.id); for (const m of this.nats) delete m.ally[n.id]; this.stats.fallen++; if (by) { by.ate.push(n.id); n.eater = by.id; by.mand = Math.min(100, by.mand + 6); this.fx.push({ k: 'annex', a: by.id, b: n.id, p: p.id }); }
    this.say('fall', by ? `{n${by.id}}吞併{n${n.id}}！{n${n.id}}國祚 ${Math.max(1, Math.round((this.t - n.born) / 4))} 年而終。` : `{n${n.id}}亡，國祚 ${Math.max(1, Math.round((this.t - n.born) / 4))} 年。`, { imp: 3, p: p ? p.id : n.capital, n: n.id });
  }
  // ---- 每季 ----
  tick() {
    this.t++; const q = this.t & 3; this.stepArmies(); this.stepSiegeDecay(); if (q === 0) this.yearly(); if (q === 1 && this.big) { const al = this.alive(); this.diplomacy(al); this.nature(); this.makePrayer(al); } if (q === 2) { this.politics(); this.uprising(); } this.stepLocust();
    this.power = this.free ? 100 : Math.min(100, this.power + this.powerRate() / 4); if (this.winter > 0) { this.winter--; if (!this.winter) this.say('sky', '寒世終結，冰雪消融。', { imp: 2 }); }
    for (const p of this.prayers) p.left--; const ex = this.prayers.filter(p => p.left <= 0); if (ex.length) { this.prayers = this.prayers.filter(p => p.left > 0); for (const p of ex) { const n = this.nats[p.n]; n.faith = Math.max(0, n.faith - 7); n.love -= 4; this.fx.push({ k: 'prayend', p, ok: 0 }); } }
  }
  powerRate() { let f = 0, tp = 0; for (const n of this.nats) if (n.alive) { f += n.pop * (n.godless ? 0 : n.faith); tp += n.pop; } return .5 + (tp ? f / tp : 0) * .024; }
  stepSiegeDecay() { for (const p of this.P) if (p.siege > 0) { const by = p.by >= 0 ? this.nats[p.by] : null; if (!by || !by.armies.some(a => a.at === p.id && a.to < 0)) { p.siege -= .12; if (p.siege <= 0) { p.siege = 0; p.by = -1; } } } }
  yearly() {
    const r = this.rng, W = this.w.provs; this.recount();
    for (const n of this.nats) { n.fsum = 0; n.isum = 0; n.usum = 0; n.ksum = 0; n.osum = 0; }
    for (const p of this.P) {
      const n = p.own >= 0 ? this.nats[p.own] : null, w = W[p.id], tech = n ? n.tech : 0, cold = this.winter > 0 ? .45 + .5 * Math.min(1, w.y / G.World.H * 1.1) - w.cold * .15 : 1;
      let K = (6 + p.fert * 48) * this.sizeK(p) * (n ? 1 + tech * .42 + ((n.ref && n.ref.精耕) || 0) * .13 : .28) * (p.rain > 0 ? 1.3 : 1) * (p.dry > 0 ? .5 : 1) * (p.flood > 0 ? .55 : 1) * (1 - p.ruin * .4) * cold * (1 + w.riv * .012 + (w.coastal ? .12 : 0)); if (n) K *= 1 + (TRAITS[n.ruler.trait].food || 0); p.cap = K;
      const g = p.pop < K ? .028 * (1 - p.pop / K) : -.09 * Math.min(1, p.pop / K - 1); p.pop = Math.max(.8, p.pop * (1 + g)); p.food = K / p.pop;
      if (p.plague > 0) { p.pop *= 1 - .09 * p.plague; p.unrest += 3 * p.plague; p.plague -= .2 + tech * .03; if (p.plague <= 0) { p.plague = 0; p.immune = 40; } else for (const e of w.nb) { const o = this.P[e.id]; if (!o.plague && !o.immune && r.chance(.2 * Math.min(1, (o.pop + 4) / 30))) { o.plague = Math.min(1, p.plague + .15); this.fx.push({ k: 'plague', p: o.id }); } } }
      if (p.immune > 0) p.immune--; if (p.rain > 0) p.rain--; if (p.dry > 0) p.dry--; if (p.flood > 0) { p.flood--; if (!p.flood) p.fert = Math.min(1.5, p.fert + .05); } p.ruin = Math.max(0, p.ruin - (n ? .035 : .015)); if (p.scar > 0) p.scar = Math.max(0, p.scar - .012);
      if (!n) { p.unrest = 0; continue; }
      const atw = this.warsOf(n.id).length, c = W[n.capital], dist = Math.hypot(c.x - w.x, c.y - w.y), adm = 26 + n.tech * 13 + (n.cul === 0 ? 8 : 0), over = Math.max(0, dist - adm) * .06 + Math.max(0, n.np - 14 - n.tech * 5) * .1;
      const age = (this.t - n.born) / 4, decay = n.np > 12 ? Math.min(3.2, Math.max(0, (this.t - (n.dyn || n.born)) / 4 - 160) * .010) : 0; let u = -4.4 + over * .36 + decay + (p.cul !== n.cul ? .7 : 0) + (p.orig >= 0 && p.orig !== n.id ? .5 : 0) + (p.food < .97 ? (n.grain > 0 ? 2.4 : 5) : n.grain <= 0 ? 1.6 : 0) + Math.min(30, n.ex) * .06 + (50 - n.mand) * .07 + (n.ruler.trait === '仁厚' ? -1.6 : 0) + (n.ruler.trait === '暴虐' ? 2.4 : 0) + (n.ruler.trait === '昏庸' ? 1.4 : 0); if (p.id === n.capital) u -= 4; p.unrest = Math.max(0, Math.min(100, p.unrest + u));
      p.dev = Math.min(1, p.dev + .008 - p.ruin * .02); if (p.dev < 0) p.dev = 0; const tf = Math.min(1, .15 + n.tech * .14) * (p.id === n.capital ? 1.25 : this.isBorder(p) ? 1 : .6); p.fort += (tf - p.fort) * .035; if (p.cul !== n.cul && this.t - p.since > 100 && r.chance(.02)) p.cul = n.cul; if (p.orig !== n.id && this.t - p.since > 160 && r.chance(.03)) p.orig = n.id;
      n.isum += p.pop * (.05 + p.dev * .05 + n.tech * .012) + p.ore * 1.2 * (1 + n.tech * .3); n.usum += p.unrest; n.ksum += K; n.osum += p.ore; if (p.food < .97) n.fsum++;
      if (p.unrest >= 100) { if (p.band > 0 && this.t - p.bt >= 8) this.revolt(p, n); else p.unrest = 99; }
    }
    this.recount(); const al = this.alive(); let mt = 0, tot = 0, big = null; for (const n of al) { mt = Math.max(mt, n.tech); tot += n.np; if (!big || n.pop > big.pop) big = n; } this.big = big; this.tot = tot;
    for (const n of al) { const T = TRAITS[n.ruler.trait], wars = this.warsOf(n.id).length;
      n.upk = n.armies.reduce((s, a) => s + a.str, 0) * (wars ? 1.65 : .8) * (1 + n.tech * .25); n.gold = Math.min(n.upk * 5 + 60, n.gold * .88 + n.isum * (1 + (T.gold || 0) + ((n.ref && n.ref.通商) || 0) * .2) - n.upk); if (n.gold < 0) { n.gold = 0; for (const a of n.armies) a.str *= .94; }
      const cap = n.pop * (.07 + n.tech * .008) + n.gold * .01; n.man = Math.min(cap, n.man + cap * .16);
      n.tech = Math.min(6.99, n.tech + (.0034 + Math.min(.0020, n.pop * .000004)) * (1 + (T.tech || 0) + (n.godless ? .3 : 0)) * (mt - n.tech > .3 ? 1.5 + (mt - n.tech) * .5 : 1) * (wars ? .92 : 1) * (.8 + n.mand / 250));
      const e = Math.floor(n.tech); if (e > (n.era || 0)) { n.era = e; if (!this.eraSeen) this.eraSeen = {}; const f = !this.eraSeen[e]; this.eraSeen[e] = 1; this.say('era', f ? `{n${n.id}}率先步入${ERAS[e]}時代！` : `{n${n.id}}進入${ERAS[e]}時代。`, { imp: f ? 3 : 1, n: n.id, p: n.capital }); this.fx.push({ k: 'era', n: n.id, e }); for (const p of this.provsOf(n.id)) this.dirty.add(p.id); }
      n.ex = Math.max(0, n.ex - (wars ? .35 : 2.6)); n.mand += (52 - n.mand) * .035 + (T.love || 0) * .45 - (n.fsum / Math.max(1, n.np)) * 1.6; n.mand = Math.max(0, Math.min(100, n.mand)); n.love += (0 - n.love) * .012; n.faith += (35 - n.faith) * .012 + (T.faith || 0) * .8 - n.tech * .03; n.faith = Math.max(0, Math.min(100, n.faith)); n.love = Math.max(-100, Math.min(100, n.love));
      if (!n.godless && n.love < -50 && n.faith < 45 && n.tech > .5) { n.godless = 1; this.say('faith', `{n${n.id}}屢遭天譴，憤而毀壇罷祀：「天不足畏！」`, { imp: 3, n: n.id, p: n.capital }); } else if (n.godless && n.love > 0) { n.godless = 0; this.say('faith', `{n${n.id}}重修祭壇，再度敬天。`, { imp: 2, n: n.id, p: n.capital }); }
      // 資源：糧（可支月數）、鐵（供給／需求）、餉
      const st = n.armies.reduce((s, a) => s + a.str, 0); if (n.grain === undefined) { n.grain = 18; n.iron = 1; n.need = ''; } if (!n.ref) { n.ref = {}; n.press = {}; n.refT = 0; } if (!n.ksum) n.ksum = n.pop;
      n.grain = Math.max(0, Math.min(36, n.grain * .86 + (n.ksum - n.pop * .99 - st * (wars ? 2.6 : 1)) / Math.max(1, n.pop) * 15));
      let ore = n.osum; for (const k in n.ally) { const m = this.nats[k]; if (m.alive && m.iron > 1.2) ore += (m.osum || 0) * .3; } n.iron = Math.min(2, ore / Math.max(.4, n.np * .17 * (.6 + n.tech * .14) / (1 + ((n.ref && n.ref.冶煉) || 0) * .45)));
      const need = (n.grain < 3 ? '糧' : '') + (n.tech >= .8 && n.iron < .5 ? '鐵' : '') + (n.gold <= 0 && st > 1 ? '餉' : ''); if (n.grain <= 0) { n.ex += 1.2; for (const a of n.armies) a.str *= .95; }
      if (need.includes('糧') && !n.need.includes('糧') && n.np > 3) this.say('need', `{n${n.id}}倉廩將空，軍民乏食。`, { imp: n === big ? 2 : 1, n: n.id, p: n.capital }); n.need = need; this.reform(n, wars, al);
      // 軍制
      const want = Math.min(6, 1 + Math.floor(n.np / 6) + (wars ? 1 : 0)), size = Math.max(2, n.pop * (.052 + n.tech * .004) / want); for (const a of n.armies) a.max = size * (a.gen.hero ? 1.25 : 1); if (n.armies.length < want && n.man > size * .4 && this.P[n.capital].own === n.id) { const s = Math.min(n.man, size * .6); n.man -= s; this.newArmy(n, n.capital, s); }
      if (!wars && n.armies.length > want) n.armies.pop();
      // 拓荒
      if (r.chance(wars ? .15 : .5 + n.np * .02)) this.colonize(n);
      const ru = n.ruler; ru.age++; if (ru.age >= ru.life) this.succession(n);
    }
    this.checkUnify(al); this.checkGoal(al);
    if (this.year % 3 === 0) this.snap.push([this.year, String.fromCharCode(...this.P.map(p => p.own + 40))]);
    if (this.year % 5 === 0) this.hist.push([this.year, al.map(n => [n.id, n.np, Math.round(n.pop)])]);
  }
  // 窮則變：短缺與強敵累積壓力，逼出變法；成敗看君主與國本
  reform(n, wars, al) {
    const p = n.press, add = (k, v) => { p[k] = Math.max(0, (p[k] || 0) + v); }; add('精耕', n.grain < 6 ? 1.6 : -.4); add('冶煉', n.need.includes('鐵') ? 1.1 : -.4); add('通商', n.gold < n.upk * .4 ? 1.3 : -.4);
    let foe = 0; for (const w of this.warsOf(n.id)) foe = Math.max(foe, this.might(this.nats[w.a === n.id ? w.b : w.a]) / (this.might(n) + 1)); for (const k in n.nb || {}) if (this.nats[k].alive) foe = Math.max(foe, .6 * this.might(this.nats[k]) / (this.might(n) + 1)); add('軍制', foe > 1.5 && n.np > 2 ? 1 : -.4);
    let free = 0; if (n.tech > .6 && n.np > 3) for (const q of this.P) if (q.own === n.id && this.w.provs[q.id].coastal) { free = 1; break; } add('遠航', free && !wars && Object.keys(n.nb || {}).length < 3 ? .8 : -.3);
    if (this.t - n.refT < 170) return; let b = null; for (const k in p) if ((n.ref[k] || 0) < 4 && p[k] > 14 && (!b || p[k] > p[b])) b = k; if (!b || !this.rng.chance(.16)) return;
    const t = n.ruler.trait, ok = this.rng.chance(.68 + (t === '崇學' || t === '雄略' ? .2 : 0) - (t === '昏庸' ? .35 : 0) + (n.mand - 50) * .004); n.refT = this.t; p[b] = 0; const why = { 精耕: '苦於乏糧', 冶煉: '苦於缺鐵', 通商: '國庫空虛', 軍制: '強敵壓境', 遠航: '陸上無地可拓' }[b], what = { 精耕: '興水利、行精耕', 冶煉: '創冶煉新法', 通商: '開市通商', 軍制: '變革軍制', 遠航: '造巨舶、圖遠航' }[b];
    if (!ok) { n.mand = Math.max(0, n.mand - 9); this.say('reform', `{n${n.id}}${why}，${n.ruler.name}欲${what}，為舊族所阻，變法失敗。`, { imp: 1, n: n.id, p: n.capital }); return; }
    n.ref[b] = (n.ref[b] || 0) + 1; n.tech = Math.min(6.99, n.tech + (b === '軍制' ? .16 : .13)); if (b === '精耕') n.grain = Math.min(36, n.grain + 10); if (b === '通商') n.gold += 40; if (b === '軍制') { n.man += n.pop * .03; for (const a of n.armies) a.gen.sk = Math.min(1.7, a.gen.sk + .12); } this.stats.reform = (this.stats.reform || 0) + 1;
    this.say('reform', `{n${n.id}}${why}，${n.ruler.name}${what}，國勢一振。`, { imp: 2, n: n.id, p: n.capital }); this.fx.push({ k: 'reform', n: n.id, p: n.capital });
  }
  colonize(n) {
    let b = null, bs = .1; for (const p of this.P) { if (p.own !== n.id || p.pop < 9) continue; for (const l of this.links(p.id, n)) { const q = this.P[l.id]; if (q.own >= 0) continue; const s = q.fert + (l.sea ? -.15 : .1) + q.ore * .2 + this.rng.f() * .3 - q.mt * .3 - l.d * .004 + (this.w.provs[q.id].nb.filter(e => this.P[e.id].own === n.id).length) * .09; if (s > bs) { bs = s; b = [p, q]; } } } if (!b) return; const [p, q] = b; const m = Math.min(5, p.pop * .16); p.pop -= m; q.pop += m; q.cul = this.rng.chance(.75) ? n.cul : q.cul; q.orig = n.id; this.take(q, n, true, p.id); q.unrest = 5;
  }
  succession(n) {
    const o = n.ruler.name, r = this.rng, old = n.np > 16 && (this.t - (n.dyn || n.born)) / 4 > 170, weak = (n.mand < 33 && n.np > 9) || (old && r.chance(.35)); n.ruler = this.mkRuler(n, true);
    if (weak && r.chance(.65)) { this.split(n, `${o}崩，諸子爭位`); return; } if (n.mand < 26 && r.chance(.5)) { const s = n.ruler; n.sur = null; n.ruler = this.mkRuler(n); n.mand = 62; n.dyn = this.t; this.say('dyn', `{n${n.id}}改朝換代，${n.ruler.name}取代舊室即位。`, { imp: 2, n: n.id, p: n.capital }); return; }
    if (n === this.big || r.chance(.25)) this.say('ruler', `{n${n.id}}${o}崩，${n.ruler.name}繼位，性${n.ruler.trait}。`, { n: n.id, p: n.capital });
  }
  split(n, why) {
    const W = this.w.provs, c = W[n.capital], ps = this.provsOf(n.id).filter(p => p.id !== n.capital).sort((a, b) => (Math.hypot(W[b.id].x - c.x, W[b.id].y - c.y) + b.unrest * .6) - (Math.hypot(W[a.id].x - c.x, W[a.id].y - c.y) + a.unrest * .6)); if (ps.length < 3) return; const s = ps[0], k = Math.max(2, Math.floor(n.np * this.rng.r(.3, .5))), S = new Set([s.id]), Q = [s.id]; while (Q.length && S.size < k) { const i = Q.shift(); for (const e of W[i].nb) if (!S.has(e.id) && this.P[e.id].own === n.id && e.id !== n.capital && S.size < k) { S.add(e.id); Q.push(e.id); } }
    const m = this.birth([...S].map(i => this.P[i]), n, s.cul); this.say('split', `${why}，{n${n.id}}一分為二，${m.ruler.name}自立{n${m.id}}。`, { imp: 3, p: s.id, n: m.id }); n.mand = 52; n.dyn = this.t; this.war(m, n, '爭奪正統');
  }
  birth(ps, from, cul) { ps.sort((a, b) => b.pop - a.pop); const m = this.addNation(cul, ps[0].id, { tech: from ? from.tech : 0, era: from ? from.era : 0, mand: 66, gold: 30, faith: from ? from.faith : 35 }); let pop = 0; for (const p of ps) { this.take(p, m, false, ps[0].id); p.orig = m.id; p.unrest = 0; pop += p.pop; } m.man = pop * .05; this.newArmy(m, ps[0].id, Math.max(2, pop * .06)); if (ps.length > 5) this.newArmy(m, ps[ps.length - 1].id, Math.max(2, pop * .04)); this.recount(); return m; }
  // 起義的醞釀：民怨(omen 1)→聚眾(omen 2，有首領與兵數)→滿怨且聚眾滿兩年才爆發(revolt)
  uprising() {
    const r = this.rng, W = this.w.provs, cl = new Map(); for (const n of this.nats) n.reb = 0;
    for (const p of this.P) {
      if (p.own < 0) { p.band = 0; p.omen = 0; continue; } const n = this.nats[p.own];
      if (!p.band) {
        p.omen = p.unrest >= 50 || (p.omen && p.unrest > 42) ? 1 : 0; if (p.unrest < 78 || n.np < 2) continue;
        let j = null; for (const e of W[p.id].nb) { const o = this.P[e.id]; if (o.own === p.own && o.band > 0) { j = o; break; } }
        p.omen = 2; p.band = Math.max(.3, p.pop * .012); p.bt = this.t;
        if (j) { p.lead = j.lead; p.br = j.br; } else {
          p.lead = this.genName({ cul: p.cul < 0 ? n.cul : p.cul }); p.br = p.id; const why = p.food < .97 || n.grain <= 0 ? '饑民無食' : p.plague > 0 ? '疫病流離' : p.orig >= 0 && p.orig !== n.id ? `思念故國` : n.ruler.trait === '暴虐' ? '不堪暴政' : n.ex > 12 ? '苦於征戰' : '不堪賦役';
          this.say('omen', `{n${n.id}}${p.name}${why}，${p.lead}聚眾舉義。`, { p: p.id, n: n.id }); this.fx.push({ k: 'omen', p: p.id });
        }
      } else if (p.unrest < 40) { p.band = 0; p.omen = 0; continue; } else { p.band = Math.min(p.pop * .09, p.band * 1.1 + p.pop * .006); for (const e of W[p.id].nb) { const o = this.P[e.id]; if (o.own === p.own && o.unrest < 85) o.unrest += .8; } }
      n.reb += p.band; const k = p.own * 1000 + p.br; if (!cl.has(k)) cl.set(k, []); cl.get(k).push(p);
    }
    for (const g of cl.values()) { // 官府應對：賑濟或鎮壓
      if (!g.some(p => p.id === p.br)) { const b = g.reduce((x, y) => y.band > x.band ? y : x).id; for (const p of g) p.br = b; }
      const p = g.find(q => q.id === q.br), n = this.nats[p.own], war = this.warsOf(n.id).length; if (this.t - p.bt < 4 || !r.chance(war ? .1 : .22)) continue; const bd = g.reduce((s, q) => s + q.band, 0), kind = n.ruler.trait === '仁厚' || n.ruler.trait === '重農';
      if (n.grain > 10 && r.chance(kind ? .85 : .3)) { n.grain -= 5; for (const q of g) q.unrest = Math.max(0, q.unrest - 30); this.say('omen', `{n${n.id}}開倉賑濟${p.name}，義軍人心漸散。`, { soft: 1, p: p.id, n: n.id }); continue; }
      const st = n.armies.reduce((s, a) => s + a.str, 0) * (war ? .07 : .15) * this.arm(n) * r.r(.4, 1.6);
      if (st > bd) { for (const q of g) { q.band *= .3; q.unrest = Math.max(0, q.unrest - 45); q.pop *= .97; q.ruin = Math.min(1, q.ruin + .1); } n.mand = Math.max(0, n.mand - 1.5); this.say('omen', `{n${n.id}}發兵鎮壓${p.name}，${p.lead}敗走。`, { soft: 1, p: p.id, n: n.id }); }
      else { for (const q of g) q.unrest = Math.min(99, q.unrest + 12); for (const a of n.armies) a.str *= .94; n.mand = Math.max(0, n.mand - 3); this.say('omen', `${p.lead}義軍於${p.name}大破{n${n.id}}官軍，四方響應！`, { imp: 2, p: p.id, n: n.id }); this.fx.push({ k: 'omen', p: p.id }); }
    }
  }
  revolt(p, n) {
    const lead = p.lead || '';
    const W = this.w.provs, S = [p], seen = new Set([p.id]); for (let i = 0; i < S.length && S.length < 6 + n.np * .25; i++) for (const e of W[S[i].id].nb) { const q = this.P[e.id]; if (!seen.has(q.id) && q.own === n.id && q.unrest > 48 && q.id !== n.capital) { seen.add(q.id); S.push(q); } }
    const bd = S.reduce((s, q) => s + (q.band || 0), 0), lift = m => { if (m.armies[0]) { m.armies[0].str += bd; m.armies[0].max += bd; } if (lead) m.ruler.name = lead; }; for (const q of S) { q.band = 0; q.omen = 0; }
    if (p.id === n.capital) { p.unrest = 40; n.mand = Math.max(n.mand, 40); const o = n.ruler.name; n.sur = null; n.dyn = this.t; n.ruler = this.mkRuler(n); if (lead) n.ruler.name = lead; this.say('dyn', `都城民變，${o}被逐，{n${n.id}}擁立${n.ruler.name}。`, { imp: 2, p: p.id, n: n.id }); return; }
    if (n.np <= 1) return; const o = p.orig >= 0 && p.orig !== n.id ? this.nats[p.orig] : null; this.fx.push({ k: 'revolt', p: p.id });
    if (o && o.alive) { for (const q of S) if (q.orig === o.id || q === p) { this.take(q, o, false, q.id); q.unrest = 15; } this.recount(); this.say('revolt', `${lead}起義於${p.name}，脫離{n${n.id}}歸附{n${o.id}}。`, { imp: 2, p: p.id, n: o.id }); this.addRel(n, o, -25); return; }
    if (S.length < 3 || (n.mand > 40 && this.rng.chance(.5))) { for (const q of S) q.unrest = 20; p.ruin = Math.min(1, p.ruin + .15); p.pop *= .94; n.mand -= 1; this.say('revolt', `${lead}起義於${p.name}，為{n${n.id}}所平。`, { p: p.id, n: n.id }); return; }
    if (o && !o.alive) { const m = this.birth(S, n, p.cul); lift(m); m.name = '—'; m.name = this.uniq('後' + o.name.replace(/^(後|再興|中興|新)/, '')); m.color = this.nats.some(x => x.alive && x !== m && x.color === o.color) ? m.color : o.color; this.say('revolt', `${lead}率遺民起兵於${p.name}，{n${m.id}}復國！`, { imp: 3, p: p.id, n: m.id }); this.war(n, m, '平叛'); return; }
    const m = this.birth(S, n, p.cul); lift(m); this.say('revolt', `${p.name}揭竿而起，${m.ruler.name}建{n${m.id}}，反{n${n.id}}。`, { imp: 2, p: p.id, n: m.id }); this.war(n, m, '平叛');
  }
  war(a, b, why) { if (a === b || !a.alive || !b.alive || this.atWar(a.id, b.id)) return null; delete a.ally[b.id]; delete b.ally[a.id]; const w = { a: a.id, b: b.id, t: this.t, score: 0, dead: 0, ta: 0, tb: 0, why }; this.wars.push(w); this.addRel(a, b, -45); this.stats.wars++; this.lastWar = this.t; return w; }
  endWar(w, forced) {
    this.wars = this.wars.filter(x => x !== w); const a = this.nats[w.a], b = this.nats[w.b], T = this.t + 4 * (forced ? 25 : 9 + this.rng.i(12)); a.truce[b.id] = T; b.truce[a.id] = T; this.addRel(a, b, 18); const d = w.ta - w.tb; if (!forced) { const win = d > 0 ? a : b, lo = d > 0 ? b : a; if (d) { win.mand = Math.min(100, win.mand + 5); lo.mand -= 4; } const y = Math.max(1, Math.round((this.t - w.t) / 4)); this.say('peace', d ? `{n${lo.id}}割 ${Math.abs(d)} 州求和，與{n${win.id}}罷兵，歷時 ${y} 年。` : `{n${a.id}}與{n${b.id}}交戰 ${y} 年，無功而和。`, { imp: Math.abs(d) > 3 ? 2 : 1, n: win.id, p: win.capital }); }
    for (const n of [a, b]) for (const m of n.armies) { m.path = null; if (m.to < 0 && this.P[m.at].own !== n.id) this.retreat(m); }
  }
  neighbors(n) { const o = {}; const R = this.seaRange(n), W = this.w.provs, P = this.P; for (const p of P) if (p.own === n.id) { const w = W[p.id]; for (const e of w.nb) { const q = P[e.id].own; if (q >= 0 && q !== n.id) o[q] = (o[q] || 0) + 1; } for (const e of w.sea) if (e.d <= R) { const q = P[e.id].own; if (q >= 0 && q !== n.id) o[q] = (o[q] || 0) + .4; } } return o; }
  diplomacy(al) {
    const big = this.big, tot = this.tot; const share = big ? big.np / Math.max(1, tot) : 0;
    for (const a of al) { const nb = this.neighbors(a); a.nb = nb; for (const k in nb) { const b = this.nats[k]; if (b.id < a.id && nb[k]) continue; const T = (TRAITS[a.ruler.trait].dip || 0) + (TRAITS[b.ruler.trait].dip || 0); this.addRel(a, b, -.7 * Math.min(4, nb[k]) + T + (a.cul === b.cul ? .8 : 0) - this.rel(a, b) * .035 + (share > .36 && a !== big && b !== big ? 2.2 : 0) + (share > .36 && (a === big || b === big) ? -1.6 : 0)); } }
    for (const a of al) for (const b of al) if (a.id < b.id) { const R = this.rel(a, b), al2 = a.ally[b.id]; if (!al2 && R > 40 && !this.atWar(a.id, b.id) && Object.keys(a.ally).length < 2 && Object.keys(b.ally).length < 2 && this.rng.chance(.12)) { a.ally[b.id] = b.ally[a.id] = 1; this.say('ally', `{n${a.id}}與{n${b.id}}歃血為盟。`, { imp: 1, n: a.id, p: a.capital }); } else if (al2 && R < 8) { delete a.ally[b.id]; delete b.ally[a.id]; this.say('ally', `{n${a.id}}與{n${b.id}}盟約破裂。`, { n: a.id, p: a.capital }); } }
  }
  politics() {
    const r = this.rng, al = this.alive(); if (al.length < 2) return;
    for (const w of this.wars.slice()) { const a = this.nats[w.a], b = this.nats[w.b], y = (this.t - w.t) / 4, S = Math.abs(w.score), lo = w.score > 0 ? b : a, wi = w.score > 0 ? a : b, crush = lo.np <= 3 && this.might(wi) > this.might(lo) * 1.7; const won = w.score > 0 ? w.ta - w.tb : w.tb - w.ta; let p = wi.ex * .004 + Math.max(0, y - 4) * .012 * (wi.np > this.tot * .4 ? .4 : 1) + (won > 7 + wi.np * .25 ? .15 : 0); if (this.might(wi) > this.might(lo) * 1.35) p *= .35; if (crush) p = 0; if (y > 25) p += .2; if (!a.nb || (!a.nb[b.id] && y > 2)) p += .3; if (y > 1.5 && r.chance(p)) this.endWar(w); }
    if (this.year < 14) return;
    for (const n of al) { if (!n.nb || !n.alive) continue; const wars = this.warsOf(n.id); if (wars.length > (n.np > 25 ? 1 : 0) || n.ex > 7) continue; const T = TRAITS[n.ruler.trait], ag = Math.max(.08, n.natag * .6 + (T.ag || 0) + .2 + (n.np > this.tot * .45 ? .55 : 0)), my = this.might(n), free = this.P.some(p => p.own < 0) ? .4 : 1; let best = null, bs = .55; const hung = n.grain < 5, noFe = n.tech >= .8 && n.iron < .5, rich = {}; if (hung || noFe) for (const p of this.P) if (p.own >= 0 && p.own !== n.id && n.nb[p.own] && this.w.provs[p.id].nb.some(e => this.P[e.id].own === n.id)) { const v = rich[p.own] || (rich[p.own] = [0, 0]); if (p.fert > .6) v[0]++; if (p.ore > .4) v[1]++; }
      for (const k in n.nb) { const m = this.nats[k]; if (!m.alive || n.ally[k] || (n.truce[k] || 0) > this.t || this.atWar(n.id, m.id)) continue; let o = this.might(m); for (const q in m.ally) o += this.might(this.nats[q]) * .4; const busy = this.warsOf(m.id).length, s = Math.min(3.4, my / (o + 1)) * .5 + (busy ? .22 : 0) - this.rel(n, m) * .006 + (40 - m.mand) * .008 + (n.mand - 50) * .004 + (m === this.big && m.np > this.tot * .4 ? .25 : 0) + (m.np < 5 ? .35 : 0) + (hung && rich[k] && rich[k][0] ? .55 : 0) + (noFe && rich[k] && rich[k][1] ? .65 : 0); if (s > bs && my > o * (rich[k] ? .82 : .95)) { bs = s; best = m; } }
      if (best && r.chance((rich[best.id] ? 1.9 : 1) * ag * free * Math.min(.5, (bs - .5) * .42))) { const m = best, god = m.mand < 28 && n.faith > 30, rk = rich[m.id], why = god ? '替天行道' : rk && noFe && rk[1] ? '奪礦' : rk && hung && rk[0] ? '爭糧' : m.np < 4 ? '併吞' : m === this.big ? '制霸' : this.rel(n, m) < -50 ? '宿怨' : '拓土'; const w = this.war(n, m, why); if (!w) continue; this.say('war', god ? `{n${m.id}}天命已失，{n${n.id}}以「替天行道」之名興兵！` : `{n${n.id}}${n.ruler.name}以${why}之名，向{n${m.id}}宣戰。`, { imp: 2, n: n.id, p: m.capital }); this.fx.push({ k: 'war', a: n.id, b: m.id }); for (const q in m.ally) { const c = this.nats[q]; if (c.alive && !n.ally[q] && r.chance(.65) && this.warsOf(c.id).length < 2) { if (this.war(c, n, '援盟')) this.say('war', `{n${c.id}}履行盟約，出兵助{n${m.id}}。`, { n: c.id, p: c.capital }); } } }
    }
  }
  nature() { // 自然天災，頻率低；玩家不動手世界也有起伏
    const r = this.rng, p = r.pick(this.P); if (this.year < 25) return; if (r.chance(.045)) { this.area(p, 20, q => { q.dry = Math.max(q.dry, 4 + r.i(4)); }); this.fx.push({ k: 'nat', what: 'drought', p: p.id }); this.say('sky', `${p.name}一帶大旱。`, { p: p.id }); } else if (r.chance(.014) && p.pop > 15) { p.plague = 1; this.say('sky', `${p.name}爆發瘟疫。`, { p: p.id, imp: 2 }); this.fx.push({ k: 'plague', p: p.id }); } else if (r.chance(.02) && this.w.provs[p.id].riv > 5) { p.flood = 3; this.say('sky', `${p.name}河水氾濫。`, { p: p.id }); this.fx.push({ k: 'nat', what: 'flood', p: p.id }); } else if (r.chance(.0022) && !this.winter) { this.winter = 40; this.say('sky', '四時失序，天下入寒。', { imp: 3 }); }
  }
  area(p, R, f) { const c = this.w.provs[p.id]; for (const q of this.P) { const w = this.w.provs[q.id]; if (Math.hypot(w.x - c.x, w.y - c.y) < R) f(q); } }
  makePrayer(al) {
    const r = this.rng; if (this.prayers.length >= 3 || this.year < 6) return; const c = al.filter(n => !n.godless && this.t - n.lastPray > 60 && !this.prayers.some(p => p.n === n.id)); if (!c.length || !r.chance(.3)) return; const n = r.pick(c), ps = this.provsOf(n.id), w = this.warsOf(n.id)[0], W = this.w.provs; let q = null;
    const dry = ps.find(p => p.dry > 1), pl = ps.find(p => p.plague > .3), hung = ps.find(p => p.food < .97 && p.unrest > 20), reb = ps.find(p => p.band > 0 && p.id === p.br);
    if (pl) q = { want: ['heal'], p: pl.id, text: `${pl.name}疫病橫行，求天祛疫。` }; else if (dry) q = { want: ['rain'], p: dry.id, text: `${dry.name}赤地千里，求降甘霖。` };
    else if (reb && r.chance(.6)) q = { want: ['rain', 'heal'], p: reb.id, text: `${reb.lead}聚眾於${reb.name}，求賜甘霖或祛疫，以安民心。` };
    else if (w && r.chance(.75)) { const m = this.nats[w.a === n.id ? w.b : w.a]; q = r.chance(.5) ? { want: ['drought', 'flood', 'plague', 'bolt', 'quake', 'meteor', 'locust'], on: m.id, p: m.capital, text: `求天降災於{n${m.id}}，助我破敵！` } : this.might(n) < this.might(m) ? { want: ['peace', 'hero'], p: n.capital, text: `{n${m.id}}兵鋒正盛，求天賜良將或止戈。` } : { want: ['hero'], p: n.capital, text: '大軍已發，求天賜一良將。' }; }
    else if (n.grain < 5) q = { want: ['fertile', 'rain'], p: hung ? hung.id : n.capital, text: `倉廩只剩 ${Math.ceil(n.grain)} 月之糧，求賜沃土或甘霖。` }; else if (n.need && n.need.includes('鐵')) q = { want: ['ore'], p: n.capital, text: '境內乏鐵，無以鑄兵，求賜礦脈。' };
    else if (hung) q = { want: ['fertile', 'rain'], p: hung.id, text: `${hung.name}地瘠民飢，求賜沃土或甘霖。` }; else { const p = r.pick(ps); q = r.pick([{ want: ['fertile', 'rain'], p: p.id, text: `願${p.name}五穀豐登。` }, { want: ['wisdom'], p: n.capital, text: '百工苦思不得其法，求天啟迪。' }, { want: ['ore'], p: p.id, text: `匠人掘地三年無所得，求賜${p.name}礦脈。` }]); }
    n.lastPray = this.t; this.prayers.push(Object.assign({ id: this.t * 100 + n.id, n: n.id, on: n.id, left: 56, max: 56 }, q)); this.fx.push({ k: 'pray', p: q.p });
  }
  checkUnify(al) { const t = this.P.length, b = this.big; if (!b) return; if (b.np >= t * .7) { if (!this.unified) { this.unified = b.id + 1; this.say('unify', `{n${b.id}}席捲天下七成疆土，${b.ruler.name}成就一統霸業！`, { imp: 4, n: b.id, p: b.capital }); this.fx.push({ k: 'unify', n: b.id }); } } else if (this.unified && b.np < t * .55) { this.unified = 0; this.say('split', '天下大勢，合久必分。', { imp: 3 }); } }
  // ---- 天意（目標）----
  newGoal() {
    const r = this.rng, al = this.alive().sort((a, b) => a.pop - b.pop), y = this.year; this.goalN++; const o = [];
    const w = al[Math.min(al.length - 1, r.i(3))]; if (w && al.length > 2) o.push({ k: 'raise', n: w.id, need: Math.min(40, Math.max(6, w.np + 6)), by: y + 160, text: `扶弱：讓{n${w.id}}擁有 ${Math.min(40, Math.max(6, w.np + 6))} 州` });
    const s = al[al.length - 1]; if (s && y > 80 && al.length > 2) o.push({ k: 'break', n: s.id, need: Math.max(1, Math.floor(s.np / 2)), by: y + 140, text: `抑強：讓{n${s.id}}跌至 ${Math.max(1, Math.floor(s.np / 2))} 州以下` });
    if (y > 60) o.push({ k: 'calm', need: 15, by: y + 200, text: '息兵：天下連續 15 年無戰事' }); o.push({ k: 'pray', need: 4, base: this.stats.ans || 0, by: y + 150, text: '應願：回應 4 次祈願' });
    if (y > 40) o.push({ k: 'many', need: al.length + 3, by: y + 180, text: `分立：讓天下同時有 ${al.length + 3} 國` }); const mx = Math.max(...al.map(n => n.tech)); if (mx < 6 && y > 30) o.push({ k: 'era', need: Math.floor(mx) + 1, by: y + 150, text: `開化：有國家進入${ERAS[Math.floor(mx) + 1]}時代` });
    const f = o.filter(x => !this.goal || x.k !== this.goal.k); const pool = f.length ? f : o; this.goal = Object.assign(r.pick(pool), { from: y, cur: 0, acts: this.stats.bless + this.stats.smite });
  }
  checkGoal(al) {
    const g = this.goal; if (!g) return this.newGoal(); const n = g.n !== undefined ? this.nats[g.n] : null; let ok = false, bad = this.year > g.by;
    if (g.k === 'raise') { g.cur = n.np; ok = n.np >= g.need; if (!n.alive) bad = true; } else if (g.k === 'break') { g.cur = n.np; ok = n.np <= g.need || !n.alive; } else if (g.k === 'calm') { g.cur = this.wars.length ? 0 : (g.cur || 0) + 1; ok = g.cur >= g.need; } else if (g.k === 'pray') { g.cur = (this.stats.ans || 0) - g.base; ok = g.cur >= g.need; } else if (g.k === 'many') { g.cur = al.length; ok = g.cur >= g.need; } else if (g.k === 'era') { g.cur = Math.floor(Math.max(...al.map(x => x.tech))); ok = g.cur >= g.need; }
    if (ok && this.stats.bless + this.stats.smite === g.acts) { this.say('goal', `${g.text}——時勢自成，未假天手，無賞。`, { imp: 1 }); this.newGoal(); } else if (ok) { this.power = Math.min(100, this.power + 35); this.stats.goals = (this.stats.goals || 0) + 1; this.say('goal', `天意已成——${g.text}。神力 +35`, { imp: 2 }); this.fx.push({ k: 'goal' }); this.newGoal(); } else if (bad) { this.say('goal', `天意未竟——${g.text}。`, { imp: 1 }); this.newGoal(); }
  }
  // ---- 神蹟 ---- 回傳 {ok, why, ...}
  provAt(x, y) { const X = x | 0, Y = y | 0; if (X < 0 || Y < 0 || X >= this.w.W || Y >= this.w.H) return null; const i = this.w.pid[Y * this.w.W + X]; return i < 0 ? null : this.P[i]; }
  can(k, x, y) { const d = POW[k]; if (!this.free && this.power < d.c) return '神力不足'; if (d.global) return ''; const p = this.provAt(x, y); if (!p) return k === 'bolt' || k === 'meteor' ? '' : '請選陸地'; if ((k === 'hero' || k === 'wisdom' || k === 'peace') && p.own < 0) return '此地無主'; if (k === 'peace' && !this.warsOf(p.own).length) return '該國並無戰事'; return ''; }
  cast(k, x, y) {
    const why = this.can(k, x, y); if (why) return { ok: false, why }; const d = POW[k], r = this.rng, W = this.w.provs; if (!this.free) this.power -= d.c; this.stats[d.good ? 'bless' : 'smite']++;
    const c = this.provAt(x, y), hit = [], nat = new Map(), R = d.r; if (R) for (const q of this.P) { const w = W[q.id], dd = Math.hypot(w.x - x, w.y - y); if (dd < R || q === c) { const f = q === c ? 1 : Math.max(.25, 1 - dd / R * .75); hit.push([q, f]); if (q.own >= 0) nat.set(q.own, (nat.get(q.own) || 0) + f); } } else if (c) { hit.push([c, 1]); if (c.own >= 0) nat.set(c.own, 1.5); }
    const N = c && c.own >= 0 ? this.nats[c.own] : null; let msg = '';
    const armies = (rad, f) => { for (const n of this.nats) if (n.alive) for (const a of n.armies) { const q = this.armyPos(a); if (Math.hypot(q[0] - x, q[1] - y) < rad) f(a, n); } };
    if (k === 'rain') { for (const [p, f] of hit) { p.dry = 0; p.rain = Math.max(p.rain, 5 + (f * 5 | 0)); p.unrest = Math.max(0, p.unrest - 18 * f); } for (const [i] of nat) this.nats[i].grain = Math.min(36, (this.nats[i].grain || 0) + 8); this.locusts = this.locusts.filter(l => Math.hypot(l.x - x, l.y - y) > R); msg = `甘霖降於${c.name}，百姓歡騰。`; }
    if (k === 'fertile') { for (const [p, f] of hit) { p.fert = Math.min(1.5, p.fert + .22 * f); p.ruin *= .5; } for (const [i] of nat) this.nats[i].grain = Math.min(36, (this.nats[i].grain || 0) + 5); msg = `${c.name}一夜草木繁茂，地成沃土。`; }
    if (k === 'ore') { c.ore = Math.min(2.5, c.ore + 1.3); if (N) { N.gold += 40; for (const a of N.armies) a.gen.sk = Math.min(1.7, a.gen.sk + .05); for (const j in N.nb || {}) this.addRel(N, this.nats[j], -9); N.iron = Math.min(2, (N.iron || 0) + .6); } msg = `${c.name}現靈礦，四方覬覦。`; }
    if (k === 'heal') { for (const [p, f] of hit) { if (p.plague) nat.set(p.own, (nat.get(p.own) || 0) + 1); p.plague = 0; p.immune = 40; p.unrest = Math.max(0, p.unrest - 12 * f); } msg = `祥光拂過${c.name}，疫氣盡散。`; }
    if (k === 'hero') { const a = N.armies.filter(a => !a.gen.hero).sort((p, q) => q.str - p.str)[0], nm = this.genName(N); if (a) { a.gen = { name: nm, sk: 1.6, hero: 1 }; a.str = Math.max(a.str * 1.3, a.max * 1.2); a.mor = 1; } else N.hero++; N.man += N.pop * .04; msg = `將星降世，{n${N.id}}得名將${nm}。`; }
    if (k === 'wisdom') { N.tech = Math.min(6.99, N.tech + .4); msg = `{n${N.id}}賢者夜夢天書，百工大進。`; }
    if (k === 'peace') { for (const w of this.warsOf(N.id)) { this.endWar(w, true); for (const i of [w.a, w.b]) nat.set(i, 1); } msg = `天降異象，{n${N.id}}與敵國皆懼而罷兵。`; }
    if (k === 'drought') { for (const [p, f] of hit) { p.dry = Math.max(p.dry, 4 + (f * 6 | 0)); p.rain = 0; p.unrest = Math.min(99, p.unrest + 14 * f); } msg = `${c.name}赤日當空，赤地千里。`; }
    if (k === 'flood') { for (const [p, f] of hit) if (f > .4 || W[p.id].riv > 3) { p.flood = 4; p.dry = 0; p.pop *= 1 - .22 * f; p.ruin = Math.min(1, p.ruin + .4 * f); p.fort *= 1 - .4 * f; } armies(R, a => { a.str *= .6; }); msg = `大水漫過${c.name}，城郭半沒。`; }
    if (k === 'locust') { this.locusts.push({ x, y, life: 22, vx: r.r(-1, 1), vy: r.r(-1, 1) }); msg = `蝗群遮天，起於${c.name}。`; }
    if (k === 'plague') { for (const [p, f] of hit) { p.plague = Math.max(p.plague, f); p.immune = 0; } msg = `疫起${c.name}，十室九空。`; }
    if (k === 'bolt') { let hitA = null; armies(6, (a, n) => { a.str *= .45; a.mor = .3; hitA = [a, n]; if (r.chance(.5)) { const o = a.gen.name; a.gen = { name: this.genName(n), sk: .85, hero: 0 }; hitA.push(o); } nat.set(n.id, 1.5); }); if (c) { c.ruin = Math.min(1, c.ruin + .1); c.unrest += 6; } msg = hitA ? (hitA[2] ? `天雷劈殺{n${hitA[1].id}}主將${hitA[2]}，三軍潰散！` : `天雷擊中{n${hitA[1].id}}大軍，折損過半。`) : c ? `天雷擊於${c.name}。` : '天雷落入海中。'; }
    if (k === 'quake') { for (const [p, f] of hit) { p.ruin = Math.min(1, p.ruin + .75 * f); p.fort *= 1 - .85 * f; p.pop *= 1 - .16 * f; p.dev *= 1 - .5 * f; p.unrest = Math.min(99, p.unrest + 12 * f); } msg = `${c.name}地動山搖，城垣盡毀。`; }
    if (k === 'meteor') { for (const [p, f] of hit) { p.ruin = 1; p.scar = Math.max(p.scar, f); p.pop *= 1 - .7 * f; p.fort *= .1; p.dev = 0; p.unrest = Math.min(99, p.unrest + 20 * f); } armies(R, a => { a.str *= .15; }); if (c) c.ore = Math.min(2.5, c.ore + 1); this.edit({ k: 'crater', x, y }); msg = c ? `天外飛星墜於${c.name}，萬物俱焚。` : '飛星墜海，巨浪滔天。'; if (c && c.own >= 0 && c.id === N.capital && r.chance(.6)) { const o = N.ruler.name; N.ruler = this.mkRuler(N, true); N.mand -= 15; msg += `{n${N.id}}${o}殞命。`; } }
    if (k === 'mount') { const e = { k: 'mount', x, y, a: r.f() * 3.14 }; this.edit(e); for (const [p, f] of hit) { p.mt = Math.min(1, p.mt + .6 * f); p.fert *= 1 - .25 * f; p.pop *= 1 - .1 * f; for (const l of W[p.id].nb) { l.hard += 3 * f; const m = W[l.id].nb.find(z => z.id === p.id); if (m) m.hard += 3 * f; } } this.routes.clear(); msg = `${c.name}巨嶽拔地而起。`; }
    if (k === 'winter') { this.winter = 56; msg = '天候驟變，寒世降臨。'; for (const n of this.alive()) nat.set(n.id, .5); }
    // 天人感應
    const sum = [...nat.values()].reduce((a, b) => a + b, 0) || 1;
    for (const [i, f] of nat) { if (i < 0) continue; const n = this.nats[i], z = Math.min(1, .35 + f / sum) * Math.min(1.5, .6 + d.c / 30); const fv = n.godless ? 2 : d.good ? 9 : n.love > -20 ? 4 : -10; n.faith = Math.max(0, Math.min(100, n.faith + fv * z)); if (d.good) { n.mand = Math.min(100, n.mand + 9 * z); n.love = Math.min(100, n.love + 16 * z); } else { n.mand = Math.max(0, n.mand - 13 * z); n.love = Math.max(-100, n.love - 18 * z); } }
    for (const q of this.prayers.slice()) if (q.want.includes(k) && (nat.has(q.on))) { this.prayers = this.prayers.filter(z => z !== q); const n = this.nats[q.n]; n.faith = Math.min(100, n.faith + 20); n.love = Math.min(100, n.love + 25); n.mand = Math.min(100, n.mand + 9); this.stats.ans = (this.stats.ans || 0) + 1; this.power = Math.min(100, this.power + 12); this.fx.push({ k: 'prayend', p: q, ok: 1 }); msg += `{n${n.id}}之願得償，舉國敬拜。`; }
    this.fx.push({ k: 'cast', what: k, x, y, r: d.r }); this.say(d.good ? 'bless' : 'smite', msg, { imp: 2, p: c ? c.id : undefined, n: N ? N.id : undefined, god: 1 }); this.recount(); return { ok: true, msg };
  }
  stepLocust() { for (const l of this.locusts) { l.life--; let b = null, bs = -1; for (const p of this.P) { const w = this.w.provs[p.id], d = Math.hypot(w.x - l.x, w.y - l.y); if (d < 30) { const s = p.pop * p.fert / (8 + d) * (p.eaten > this.t ? .05 : 1); if (s > bs) { bs = s; b = w; } if (d < 9) { p.pop *= .965; p.unrest = Math.min(99, p.unrest + 3); p.eaten = this.t + 16; p.ruin = Math.min(1, p.ruin + .04); } } } if (b) { const d = Math.hypot(b.x - l.x, b.y - l.y) || 1, s = Math.min(3.2, d); l.x += (b.x - l.x) / d * s; l.y += (b.y - l.y) / d * s; } } this.locusts = this.locusts.filter(l => l.life > 0); }
  armyPos(a, extra) { // 回傳 [x,y,方向]
    const W = this.w.provs[a.at]; if (a.to < 0) return [W.x + 2.4, W.y + 2.6, 0]; const R = this.getRoute(a.at, a.to, a.sea), rev = a.at > a.to; let f = Math.min(1, a.prog + (extra || 0)); const L = R.L * (rev ? 1 - f : f); let lo = 0, hi = R.c.length - 1; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (R.c[m] <= L) lo = m; else hi = m; } const t = (L - R.c[lo]) / Math.max(1e-5, R.c[hi] - R.c[lo]), p = R.p, x = p[lo * 2] + (p[hi * 2] - p[lo * 2]) * t, y = p[lo * 2 + 1] + (p[hi * 2 + 1] - p[lo * 2 + 1]) * t; let dx = p[hi * 2] - p[lo * 2], dy = p[hi * 2 + 1] - p[lo * 2 + 1]; if (rev) { dx = -dx; dy = -dy; } const k = 1 - f; return [x + 2.4 * Math.max(0, 1 - f * 5) + 2.4 * Math.max(0, 1 - k * 5), y + 2.6 * Math.max(0, 1 - f * 5) + 2.6 * Math.max(0, 1 - k * 5), Math.atan2(dy, dx)];
  }
  edit(e) { this.edits.push(e); this.applyEdit(e); this.fx.push({ k: 'terrain', e }); }
  applyEdit(e) { const { h, W, H, pid } = this.w, nz = this.nz || (this.nz = G.World.makeNoise(makeRng(this.seed + 9))); const R = e.k === 'crater' ? 8 : 15; for (let y = Math.max(0, e.y - R | 0); y < Math.min(H, e.y + R); y++) for (let x = Math.max(0, e.x - R | 0); x < Math.min(W, e.x + R); x++) { const i = y * W + x, dx = x - e.x, dy = y - e.y; if (e.k === 'crater') { const d = Math.hypot(dx, dy) / 5; if (d < 1.6) { const v = d < 1 ? (d * d - 1) * 2 + .55 : .55 * Math.max(0, 1 - (d - 1) / .6); h[i] = pid[i] >= 0 ? Math.max(.15, h[i] + v) : Math.min(-.3, h[i] + v); } } else { const c = Math.cos(e.a), s = Math.sin(e.a), u = (dx * c + dy * s) / 14, v = (-dx * s + dy * c) / 6.5, d = u * u + v * v; if (d < 1 && pid[i] >= 0) h[i] += (1 - d) * (1 - d) * (8 + 7 * nz.ridge(x * .09, y * .09, 3)); } } }
  // ---- 存檔 ----
  save() { const o = {}; for (const k of ['seed', 't', 'free', 'nats', 'wars', 'prayers', 'hist', 'snap', 'edits', 'locusts', 'power', 'winter', 'nextArmy', 'stats', 'unified', 'nameUsed', 'goal', 'goalN', 'eraSeen', 'P', 'lastWar']) o[k] = this[k]; o.log = this.log.slice(-400); o.rs = this.rng.s; o.hard = this.w.provs.map(p => p.nb.map(e => +e.hard.toFixed(2))); return JSON.stringify(o, (k, v) => typeof v === 'number' && !Number.isInteger(v) ? +v.toFixed(4) : v); }
  static load(str) { const o = JSON.parse(str), s = new Sim(o.seed, { free: o.free }); for (const k in o) if (k !== 'rs' && k !== 'hard') s[k] = o[k]; s.rng.s = o.rs; o.hard.forEach((l, i) => l.forEach((h, j) => s.w.provs[i].nb[j].hard = h)); for (const e of s.edits) s.applyEdit(e); s.fx = []; for (const n of s.nats) for (const [k, v] of Object.entries({ grain: 18, iron: 1, need: '', ksum: 0, osum: 0, refT: 0, upk: 1 })) if (n[k] === undefined) n[k] = v; for (const n of s.nats) { n.press = n.press || {}; n.ref = n.ref || {}; } s.recount(); s.big = s.alive().sort((a, b) => b.pop - a.pop)[0]; s.tot = s.P.filter(p => p.own >= 0).length; for (const n of s.alive()) n.nb = s.neighbors(n); return s; }
}
G.Sim = Sim; G.SimData = { ERAS, CUL, PAL, TRAITS, POW };
})(globalThis);
