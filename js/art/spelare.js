/* spelare.js – Pixel FC: spelare, keeper, domare, tränare, boll och porträtt i Drömgården-stilen.
   Allt ritas i kod i bildpunkter (1 bildpunkt = 1 canvaspixel, spelet förstorar ×2 med heltal).
   Figuren byggs i en materialbuffert (Mat): platta materialytor först, sedan läggs ljus (uppe till vänster),
   skugga (nere till höger) och sel-out-kontur på, så att ljuset stämmer i alla riktningar – även när bilden speglas.
   window.PFA: spelare, skugga, boll, portratt, domare, tranare, ANIM (antal rutor per animation).
   PFA._ = delade hjälpare för plan.js, arena.js och ui.js (Mat, ramp, memo, lager). */
(function(){
'use strict';
const A = window.ARK, PAL = A.PAL, mix = A.mix, mul = A.mul;
const PFA = window.PFA = window.PFA || {};
const CREAM = 0xfff8ec, SKUGGA = 0x1e1a14;

// ---------- cache ----------
const CACHE = new Map();
const memo = (key, f) => { let c = CACHE.get(key); if(!c){ c = f(); CACHE.set(key, c); } return c; };

// ---------- ramp ur en basfärg: [ljus, bas, skugga, mörk] ----------
function ramp(c){
  c = c & 0xffffff;
  const r = (c >> 16) & 255, g = (c >> 8) & 255, b = c & 255, lum = (r * 3 + g * 6 + b) / 10;
  if(lum > 232 && Math.max(r, g, b) - Math.min(r, g, b) < 28) c = mix(c, CREAM, 0.75);     // vitt blir gräddvitt
  if(lum < 40) c = mix(c, 0x3c3242, 0.75);                                                 // svart blir varm svart
  return [mix(c, 0xfff2b8, lum > 190 ? 0.5 : 0.34), c, mix(mul(c, 0.78), 0x4a2a6e, 0.2), mix(mul(c, 0.56), 0x2a1c3a, 0.34)];
}

// ---------- materialbuffert ----------
// M.mat(ramp | färg) → id · M.px/rect/linje/ellips(…, id[, ton]) · ton 0 ljus, 1 bas, 2 skugga, 3 mörk (annars automatiskt)
function Mat(w, h){
  let m = new Int16Array(w * h), t = new Int8Array(w * h).fill(-1);
  const mats = [null];
  const M = { w, h,
    mat(r){ const flat = typeof r === 'number'; mats.push({ r: flat ? [r, r, r, r] : r, flat }); return mats.length - 1; },
    px(x, y, id, ton){ x = Math.floor(x + 1e-6); y = Math.floor(y + 1e-6); if(id == null || x < 0 || y < 0 || x >= w || y >= h) return; m[y * w + x] = id; t[y * w + x] = ton == null ? -1 : ton; },
    get(x, y){ return x < 0 || y < 0 || x >= w || y >= h ? 0 : m[y * w + x]; },
    ton(x, y, ton){ if(M.get(x, y)) t[y * w + x] = ton; },
    rect(x, y, rw, rh, id, ton){ for(let j = 0; j < rh; j++) for(let i = 0; i < rw; i++) M.px(x + i, y + j, id, ton); },
    linje(x0, y0, x1, y1, id, sw = 1, sh = 1, ton){ const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)) || 1;
      for(let i = 0; i <= n; i++) M.rect(Math.round(x0 + (x1 - x0) * i / n), Math.round(y0 + (y1 - y0) * i / n), sw, sh, id, ton); },
    ellips(cx, cy, rx, ry, id, ton){ for(let y = -Math.ceil(ry); y <= Math.ceil(ry); y++) for(let x = -Math.ceil(rx); x <= Math.ceil(rx); x++)
      if((x * x) / (rx * rx + .5) + (y * y) / (ry * ry + .5) <= 1) M.px(cx + x, cy + y, id, ton); },
    spann(ox, oy, rader, id, ton){ for(const [r, a, b] of rader) for(let x = a; x <= b; x++) M.px(ox + x, oy + r, id, ton); },
    flip(){ const m2 = new Int16Array(w * h), t2 = new Int8Array(w * h);
      for(let y = 0; y < h; y++) for(let x = 0; x < w; x++){ m2[y * w + w - 1 - x] = m[y * w + x]; t2[y * w + w - 1 - x] = t[y * w + x]; } m = m2; t = t2; },
    // skjuvar raderna i sidled: raden y flyttas round((y0 − y)·k) – lutar figuren utan att tappa bildpunkter
    skjuv(k, y0, dx = 0){ const m2 = new Int16Array(w * h), t2 = new Int8Array(w * h).fill(-1);
      for(let y = 0; y < h; y++){ const s = Math.round((y0 - y) * k) + dx; for(let x = 0; x < w; x++){ const nx = x + s; if(nx < 0 || nx >= w || !m[y * w + x]) continue; m2[y * w + nx] = m[y * w + x]; t2[y * w + nx] = t[y * w + x]; } } m = m2; t = t2; },
    // ritar bufferten i en ARK.Pix med ljus och skugga
    pix(P, ox = 0, oy = 0){ const e = (x, y) => M.get(x, y) === 0;
      for(let y = 0; y < h; y++) for(let x = 0; x < w; x++){ const id = m[y * w + x]; if(!id) continue; const mt = mats[id]; let ton = t[y * w + x];
        if(ton < 0){ if(mt.flat) ton = 1; else { const l = e(x - 1, y) || e(x, y - 1), s = e(x + 1, y) || e(x, y + 1); ton = l && !s ? 0 : s && !l ? 2 : 1;
          // breda ytor får en mellanton innanför ljuskanten och en innanför skuggkanten (fem toner i stället för tre)
          if(!l && !s){ const l2 = e(x - 2, y) || e(x, y - 2), s2 = e(x + 2, y) || e(x, y + 2);
            if(l2 !== s2){ P.px(ox + x, oy + y, l2 ? mix(mt.r[1], mt.r[0], 0.34) : mix(mt.r[1], mt.r[2], 0.45)); continue; } } } }
        P.px(ox + x, oy + y, mt.r[Math.min(ton, mt.r.length - 1)]); } },
    canvas(kontur = true){ const P = A.Pix(w, h); M.pix(P); if(kontur) P.kontur(); return P.canvas(); }
  };
  return M;
}
// lägger flera canvasar/Pix på varandra till en canvas (mark utan kontur underst, föremål med kontur överst)
function lager(w, h, ...delar){ const c = Object.assign(document.createElement('canvas'), { width: w, height: h }), g = c.getContext('2d'); g.imageSmoothingEnabled = false;
  for(const d of delar){ if(!d) continue; g.drawImage(d.canvas && !d.getContext ? d.canvas() : d, 0, 0); } return c; }
PFA._ = { Mat, ramp, memo, lager, CREAM, SKUGGA };

// ---------- färger ----------
const HAR = [[0x6e6484, 0x40344c, 0x281e34, 0x1c1428], [0x96603c, 0x643c28, 0x422424, 0x2c181c], [0xd09a5c, 0x986038, 0x68402e, 0x482a26], [0xfff0a0, 0xf6cc58, 0xcc8e3a, 0x98602c], [0xffc05c, 0xec8432, 0xb84e2c, 0x80322c], [0xfaf6f0, 0xd4d0dc, 0xa29eb8, 0x767092]];
// fotbollsskorna: svarta, vita, röda, gula eller blå (efter spelarens utseende, så att samma spelare alltid har samma par)
const SKOR = [[0x74627a, 0x463650, 0x2c2034, 0x1e1626], [0xfffaee, 0xe8dcd0, 0xb0a4b0, 0x80748a], [0xffa488, 0xe05046, 0xa82e42, 0x6e2038], [0x74627a, 0x463650, 0x2c2034, 0x1e1626], [0xfff4a4, 0xf4c844, 0xc88430, 0x8e5230], [0xa8e0f8, 0x4c98dc, 0x3464ac, 0x283f78]];
const BOOT = [0x74627a, 0x463650, 0x2c2034, 0x1e1626], GLOVE = [0xfff8ec, 0xf0e4cc, 0xd0bc9c];
const ANIM = { idle: 2, run: 4, kick: 3, cheer: 4, sad: 2, dive: 3, fall: 2, shout: 2, hold: 1, throw: 2, flyg: 4, sitt: 2, slide: 2, kort: 1, klapp: 2 };
PFA.ANIM = ANIM;

function material(M, kit, look, o){
  const sk = PAL.hud[look.skin | 0] || PAL.hud[0], hr = HAR[look.hairCol | 0] || HAR[0], m = {};
  m.sk = M.mat(sk); m.hr = M.mat(hr);
  m.sh = M.mat(ramp(kit.shirt)); m.sh2 = M.mat(ramp(kit.shirt2 == null ? kit.shirt : kit.shirt2));
  m.st = M.mat(ramp(kit.shorts)); m.so = M.mat(ramp(kit.socks)); m.bo = M.mat(o.tranare || o.dom ? BOOT : SKOR[((look.hair | 0) * 3 + (look.hairCol | 0) * 5 + (look.skin | 0)) % SKOR.length]);
  m.trim = M.mat(ramp(kit.shirt2 == null ? CREAM : kit.shirt2)); m.tomt = !o.tranare && !o.dom; m.gl = M.mat(GLOVE);
  m.eye = M.mat(0x2a1a26); m.blush = M.mat(mix(sk[1], 0xf08070, 0.5)); m.mouth = M.mat(mix(sk[2], 0x8c2636, 0.45)); m.open = M.mat(0x8c2636);
  m.vit = M.mat(CREAM); m.band = M.mat(PAL.rod[1]); m.keps = M.mat(ramp(o.keps || 0xc23e3a));
  m.leg = o.tranare ? { skin: m.st, sock: m.st, boot: m.bo } : { skin: m.sk, sock: m.so, boot: m.bo, trim: o.dom ? null : m.trim };
  m.hand = o.keeper ? m.gl : m.sk; m.slv = o.keeper || o.tranare ? 1 : 0.45;
  return m;
}
// 1 = andra färgen (shirt2) i tröjans ruta (i, j) av bredden w
function monster(pat, i, j, w){
  switch(pat){
    case 'stripes': return i % 2 === 1;
    case 'hoops': return j % 2 === 1;
    case 'halves': return i >= w / 2;
    case 'sash': return i - j === 0 || i - j === 1;
    case 'tunna': return i % 3 === 1;                                              // tunna ränder
    case 'band': return j === (w >= 10 ? 1 : 2);                                   // ett brett bröstband
    case 'kvartar': return (i < w / 2) !== (j < 2);                                // fyra rutor
    case 'mittrand': return w % 2 ? i === (w >> 1) : i === w / 2 - 1 || i === w / 2;   // en rand mitt fram
    case 'v': return j === Math.round(2 - Math.abs(i - (w - 1) / 2) * (w >= 10 ? 1 / 3 : 1));   // v-märke över bröstet
    case 'axlar': return j === 0;                                                  // axlarna i andra färgen
    // p9 dräktpaketet: stjärna mitt på bröstet, schackrutor, blixt och retrokrage; p8 månadens dräkt: sneda ränder
    case 'stjarna': { const d = Math.abs(i - (w - 1) / 2); return j === 1 ? d < 1 : j === 2 ? d < 2 : j === 3 ? d >= 1 && d < 2 : false; }
    case 'rutor': return (i + j) % 2 === 0;
    case 'blixt': { const k = w >> 1; return j === 2 ? Math.abs(i - k) <= 1 : i === k + [1, 0, 0, 0, -1][j]; }
    case 'retro': { const d = Math.abs(i - (w - 1) / 2); return j === 0 ? d <= 1.5 : j === 1 ? d < 0.6 : false; }
    case 'manad': return (i + j) % 3 === 0;
    case 'domare': return j === 0;
    case 'jacka': return j === 0 || (i === (w >> 1) && j > 0);
    default: return false;
  }
}

// ---------- frisyrer: [rad, kol0, kol1] i huvudets ruta (8 × 8, rad 0 = hjässan) ----------
const KORT_F = [[0, 1, 6], [1, 0, 7], [2, 0, 7], [3, 0, 1], [3, 7, 7]], KORT_B = [[0, 1, 6], [1, 0, 7], [2, 0, 7], [3, 0, 7], [4, 0, 7], [5, 1, 6]], KORT_S = [[0, 1, 6], [1, 0, 7], [2, 0, 7], [3, 0, 3], [4, 0, 2], [5, 0, 1]];
const HF = [KORT_F,
  [[0, 1, 6], [1, 0, 7], [2, 0, 0], [2, 7, 7]],
  [[-1, 1, 2], [-1, 4, 5], [0, 0, 7], [1, 0, 7], [2, 0, 7], [3, 0, 1], [3, 3, 3], [3, 6, 7], [4, 0, 0], [4, 7, 7]],
  KORT_F.concat([[-1, 6, 7], [0, 7, 8], [1, 8, 8]]),
  KORT_F.concat([[4, 0, 0], [4, 7, 7], [5, 0, 0], [5, 7, 7], [6, 0, 0], [6, 7, 7], [7, 0, 0], [7, 7, 7], [8, 0, 0], [8, 7, 7]]),
  [[0, 1, 6], [1, 0, 7], [2, 0, 2], [2, 5, 7], [3, 0, 1], [3, 6, 7], [4, 0, 0], [4, 7, 7]],
  [[2, 0, 0], [2, 7, 7], [3, 0, 0], [3, 7, 7], [4, 0, 0], [4, 7, 7]],
  [[-1, 1, 6], [0, -1, 8], [1, -1, 8], [2, -1, 8], [3, -1, 1], [3, 6, 8], [4, -1, 0], [4, 7, 8]]];
const HB = [KORT_B,
  [[0, 1, 6], [1, 0, 7], [2, 0, 7], [3, 0, 7], [4, 1, 6]],
  [[-1, 1, 2], [-1, 4, 5], [0, 0, 7], [1, 0, 7], [2, 0, 7], [3, 0, 7], [4, 0, 7], [5, 0, 7], [6, 1, 6]],
  KORT_B,
  [[0, 1, 6], [1, 0, 7], [2, 0, 7], [3, 0, 7], [4, 0, 7], [5, 0, 7], [6, 0, 7], [7, 0, 7], [8, 0, 7]],
  KORT_B.concat([[6, 1, 6]]),
  [[3, 0, 7], [4, 0, 7], [5, 1, 6]],
  [[-1, 1, 6], [0, -1, 8], [1, -1, 8], [2, -1, 8], [3, -1, 8], [4, 0, 7], [5, 1, 6]]];
const HS = [KORT_S,
  [[0, 1, 6], [1, 0, 7], [2, 0, 3], [3, 0, 1], [4, 0, 0]],
  [[-1, 1, 2], [-1, 4, 5], [0, 0, 7], [1, 0, 7], [2, 0, 7], [3, 0, 3], [4, 0, 2], [5, 0, 2], [6, 0, 1]],
  KORT_S.concat([[1, -1, -1], [2, -2, -1], [3, -2, -1], [4, -2, -2], [5, -2, -2]]),
  KORT_S.concat([[5, 0, 2], [6, 0, 2], [7, 0, 2], [8, 0, 2]]),
  [[0, 1, 6], [1, 0, 7], [2, 0, 5], [3, 0, 3], [4, 0, 2], [5, 0, 2], [6, 0, 1]],
  [[3, 0, 2], [4, 0, 2], [5, 0, 1]],
  [[-1, 0, 6], [0, -1, 7], [1, -1, 7], [2, -1, 7], [3, -1, 3], [4, -1, 2], [5, 0, 2]]];

// huvudet: v = 'f' framifrån, 'b' bakifrån, 's' från sidan (tittar åt höger). (ox, oy) = huvudrutans övre vänstra hörn.
function huvud(M, m, look, v, ox, oy, face, o){
  const st = Math.max(0, Math.min(7, look.hair | 0)), px = (c, r, id, t) => M.px(ox + c, oy + r, id, t);
  // skalle och ansikte
  M.spann(ox, oy, v === 's' ? [[0, 1, 6], [1, 0, 7], [2, 0, 7], [3, 0, 7], [4, 0, 7], [5, 0, 7], [6, 0, 7], [7, 2, 6]] : [[0, 1, 6], [1, 0, 7], [2, 0, 7], [3, 0, 7], [4, 0, 7], [5, 0, 7], [6, 0, 7], [7, 1, 6]], m.sk);
  // käken och högra kinden i skugga
  if(v !== 'b'){ for(let c = v === 's' ? 2 : 1; c <= 6; c++) px(c, 7, m.sk, 2); px(7, 5, m.sk, 2); px(7, 4, m.sk, v === 's' ? 1 : 2); }
  if(v === 'f'){
    if(face === 'sad'){ px(2, 5, m.eye); px(5, 5, m.eye); px(1, 4, m.sk, 2); px(6, 4, m.sk, 2); }
    else if(face === 'glad'){ px(2, 4, m.eye); px(5, 4, m.eye); px(1, 5, m.eye); px(3, 5, m.eye); px(4, 5, m.eye); px(6, 5, m.eye); px(1, 5, m.sk); px(3, 5, m.sk); px(4, 5, m.sk); px(6, 5, m.sk); px(2, 5, m.sk, 2); px(5, 5, m.sk, 2); }
    else { px(2, 4, m.eye); px(2, 5, m.eye); px(5, 4, m.eye); px(5, 5, m.eye); }
    px(1, 6, m.blush); px(6, 6, m.blush);
    if(face === 'glad' || face === 'rop'){ px(3, 6, m.open); px(4, 6, m.open); if(face === 'rop'){ px(3, 7, m.open); px(4, 7, m.open); } }
    else if(face === 'sad'){ px(3, 7, m.mouth); px(4, 7, m.mouth); }
    else { px(3, 6, m.mouth); px(4, 6, m.mouth); }
    if(look.beard){ M.spann(ox, oy, [[7, 1, 6], [6, 0, 2], [6, 5, 7], [5, 0, 0], [5, 7, 7]], m.hr, 2); }
  } else if(v === 's'){
    if(face === 'sad') px(6, 5, m.eye); else { px(6, 4, m.eye); px(6, 5, m.eye); }
    px(5, 6, m.blush); px(3, 4, m.sk, 2); px(3, 5, m.sk, 2);
    px(7, 6, face === 'glad' || face === 'rop' ? m.open : m.mouth);
    if(look.beard) M.spann(ox, oy, [[7, 3, 6], [6, 4, 6], [5, 4, 4]], m.hr, 2);
  } else { px(0, 6, m.sk, 2); px(7, 6, m.sk, 2); }
  // hår
  if(o.keps){
    if(v === 'f'){ M.spann(ox, oy, [[-1, 1, 6], [0, 0, 7], [1, 0, 7]], m.keps); M.spann(ox, oy, [[2, -1, 8]], m.keps, 2); M.spann(ox, oy, [[3, 0, 0], [3, 7, 7], [4, 0, 0], [4, 7, 7]], m.hr); px(3, 0, m.vit); px(4, 0, m.vit); }
    else if(v === 'b'){ M.spann(ox, oy, [[-1, 1, 6], [0, 0, 7], [1, 0, 7], [2, 0, 7]], m.keps); M.spann(ox, oy, [[3, 0, 7], [4, 0, 7], [5, 1, 6]], m.hr); px(3, 2, m.keps, 2); px(4, 2, m.keps, 2); }
    else { M.spann(ox, oy, [[-1, 1, 6], [0, 0, 7], [1, 0, 7]], m.keps); M.spann(ox, oy, [[2, 4, 9]], m.keps, 2); M.spann(ox, oy, [[2, 0, 3], [3, 0, 2], [4, 0, 2], [5, 0, 1]], m.hr); }
    return;
  }
  const H = (v === 'f' ? HF : v === 'b' ? HB : HS)[st];
  M.spann(ox, oy, H, m.hr, st === 1 ? 2 : undefined);
  // håret i lockar av ljus: ett blankt band uppe till vänster, skugga i nacken och på högersidan
  if(st !== 1) for(const [r, a, b] of H) for(let c = a; c <= b; c++){ const hog = v === 's' ? 7 : 6;
    px(c, r, m.hr, r >= 5 ? 3 : r >= 3 || c >= hog ? 2 : (r === 1 && c >= 1 && c <= 4) || (r === 0 && c >= 2 && c <= 3) || (r === 2 && c === 1) ? 0 : 1); }
  // hårfästets skugga i pannan
  if(v === 'f' && st !== 6) for(let c = 1; c <= 6; c++) for(let r = 5; r >= 1; r--) if(M.get(ox + c, oy + r) === m.sk && M.get(ox + c, oy + r - 1) === m.hr){ px(c, r, m.sk, 2); break; }
  if(st === 6){ px(2, 0, m.sk, 0); px(3, 0, m.sk, 0); px(1, 1, m.sk, 0); }                                   // flintens blänk
  if(st === 2 || st === 7){ for(const [c, r] of [[2, 0], [5, 1], [1, 2], [6, 0], [3, 1]]) if(M.get(ox + c, oy + r) === m.hr) px(c, r, m.hr, (c + r) & 1 ? 0 : 2); }   // lockar
  if(st === 5 && v === 'b'){ px(3, 0, m.hr, 2); px(3, 1, m.hr, 2); px(3, 2, m.hr, 2); }
  if(st === 3 && v === 'b'){ for(let r = 3; r <= 8; r++){ px(3, r, m.hr, r === 3 ? 0 : 2); px(4, r, m.hr, 2); } px(3, 3, m.band); px(4, 3, m.band); }
  if(st === 3 && v === 's'){ px(-1, 1, m.band); }
  if(st === 3 && v === 'f'){ px(7, 0, m.band); }
}

// ben från höft till fot: sista punkten är skon, två punkter strumpa, resten hud
function ben(M, hx, hy, fx, fy, lm, toe, ton){
  if(fy < hy) hy = fy;
  const dx = fx - hx, dy = fy - hy, n = Math.max(Math.abs(dx), Math.abs(dy)) || 1, hor = Math.abs(dx) > Math.abs(dy);
  for(let i = 0; i <= n; i++){ const x = Math.round(hx + dx * i / n), y = Math.round(hy + dy * i / n), e = n - i, id = e === 0 ? lm.boot : e === 2 && lm.trim ? lm.trim : e <= 2 ? lm.sock : lm.skin;
    if(hor) M.rect(x, y - 1, 1, 2, id, ton); else M.rect(x, y, 2, 1, id, ton); }
  if(hor){ M.rect(fx, fy - 1, 2, 2, lm.boot, ton); M.px(fx + 1, fy - 2, lm.boot, ton); }
  else if(toe) M.px(fx + (toe > 0 ? 2 : -1), fy, lm.boot, ton);
}
function arm(M, sx, sy, hx, hy, ms, mk, mh, slv, ton){
  const n = Math.max(Math.abs(hx - sx), Math.abs(hy - sy)) || 1;
  for(let i = 0; i <= n; i++) M.rect(Math.round(sx + (hx - sx) * i / n), Math.round(sy + (hy - sy) * i / n), 2, 2, i / n <= slv ? ms : mk, ton);
  M.rect(hx, hy, 2, 2, mh, ton);
}

// ---------- poser ----------
// by = överkroppen ner (+) eller upp (−) · jy = hela figuren (hopp) · hx, hy = huvudet · legs [{dx, lift, big, abs}] · arms [[dx, dy]] från hängande hand
function pose(anim, f, v){
  const p = { by: 0, jy: 0, hx: 0, hy: 0, legs: [{}, {}], arms: [[0, 0], [0, 0]], face: '', lean: 0, over: false, skjuv: 0 };
  const S = v === 's';
  switch(anim){
    case 'idle': if(f === 1) p.hy = 1; break;
    case 'run':
      if(S){ p.lean = 1; p.by = f & 1 ? -1 : 0;
        p.legs = [[{ dx: 3 }, { dx: -3, lift: 1 }], [{ dx: 0 }, { dx: 2, lift: 2 }], [{ dx: -3, lift: 1 }, { dx: 3 }], [{ dx: 2, lift: 2 }, { dx: 0 }]][f];
        p.arms = [[[-3, -1], [3, -1]], [[-1, 0], [1, 0]], [[3, -1], [-3, -1]], [[1, 0], [-1, 0]]][f];
      } else { p.by = f & 1 ? -1 : 0;
        p.legs = [[{}, { lift: 2 }], [{}, { lift: 1 }], [{ lift: 2 }, {}], [{ lift: 1 }, {}]][f];
        p.arms = [[[1, -2], [0, 0]], [[0, -1], [0, -1]], [[0, 0], [-1, -2]], [[0, -1], [0, -1]]][f]; }
      break;
    case 'kick':
      if(S){ p.legs = [[{ dx: -3, lift: 2 }, { dx: 1 }], [{ dx: 4, lift: 1 }, { dx: -1 }], [{ dx: 4, lift: 3 }, { dx: -1 }]][f];
        p.arms = [[[3, -1], [-3, -1]], [[-2, -1], [2, -1]], [[-3, -2], [3, -2]]][f]; p.lean = f === 2 ? -1 : f === 0 ? 1 : 0; }
      else if(v === 'f'){ p.legs = [[{}, { lift: 2 }], [{}, { big: 1 }], [{}, { lift: 1, big: 1 }]][f]; p.arms = [[[0, -1], [0, -1]], [[-1, -1], [1, -1]], [[-1, -2], [1, -2]]][f]; }
      else { p.legs = [[{}, { lift: 1 }], [{}, { lift: 3 }], [{}, { lift: 2 }]][f]; p.arms = [[[0, -1], [0, -1]], [[-1, -1], [1, -1]], [[-1, -2], [1, -2]]][f]; }
      break;
    case 'cheer': p.face = 'glad';
      p.arms = f === 0 ? [[-1, -5], [1, -5]] : [[-1, -9], [1, -9]];
      if(f === 0) p.by = 1; if(f === 1 || f === 2) p.jy = -1; if(f === 2) p.legs = [{ lift: 2 }, { lift: 2 }]; if(f === 1) p.legs = [{ lift: 1 }, { lift: 1 }];
      break;
    case 'sad': p.face = 'sad'; p.hy = f + 1; if(f === 1) p.arms = [[1, 0], [-1, 0]]; break;
    case 'shout': p.face = 'rop'; p.arms = [[-2, -3 - f], [-3, -6]]; p.over = true; if(f === 1) p.hy = -1; break;
    case 'fall': p.by = 4; p.lean = f === 0 ? -1 : -2; p.hy = f; p.face = f ? 'sad' : '';
      p.legs = [{ abs: [10, 20, 13 - f, 20] }, { abs: [9, 19, 13, 18 + f] }]; p.arms = f === 0 ? [[-3, 4], [3, 1]] : [[-4, 4], [2, 3]];
      break;
    // keepern håller bollen mot bröstet med båda händerna
    case 'hold': if(S){ p.arms = [[3, -2], [3, -3]]; } else { p.arms = [[3, -2], [-3, -2]]; } break;
    // inkast: ruta 0 bollen bakom huvudet med armarna upp, ruta 1 kastet framåt
    case 'throw':
      if(S){ p.arms = f === 0 ? [[-2, -13], [-1, -13]] : [[4, -9], [4, -8]]; p.lean = f === 0 ? -1 : 1; p.over = true; p.legs = f === 0 ? [{ dx: -1 }, { dx: 2 }] : [{ dx: 1 }, { dx: -2, lift: 1 }]; }
      else { p.arms = f === 0 ? [[1, -12], [-1, -12]] : [[1, -9], [-1, -9]]; p.over = true; if(f === 0) p.by = 1; }
      break;
    // målfirande: springer med armarna rakt ut som ett flygplan
    case 'flyg': p.face = 'glad'; p.by = f & 1 ? -1 : 0;
      if(S){ p.lean = 1; p.legs = [[{ dx: 3 }, { dx: -3, lift: 1 }], [{ dx: 0 }, { dx: 2, lift: 2 }], [{ dx: -3, lift: 1 }, { dx: 3 }], [{ dx: 2, lift: 2 }, { dx: 0 }]][f]; p.arms = [[5, -3], [-5, -3]]; }
      else { p.legs = [[{}, { lift: 2 }], [{}, { lift: 1 }], [{ lift: 2 }, {}], [{ lift: 1 }, {}]][f]; p.arms = [[-3, -3], [3, -3]]; }
      break;
    // sitter på gräset efter förlusten, med armarna på knäna
    case 'sitt': p.by = 4; p.face = 'sad'; p.hy = f; p.legs = [{ lift: -1, dx: -1 }, { lift: -1, dx: 1 }]; p.arms = [[1, 3], [-1, 3]]; break;
    // glidtackling: ligger lågt med det främre benet sträckt mot bollen
    case 'slide': p.by = 5; p.lean = -2; p.hy = 1; p.face = 'rop';
      p.legs = [{ abs: [9, 20, 15 - (f ? 0 : 1), 20] }, { abs: [8, 20, 10, 18] }]; p.arms = [[-4, 3], [-2, -3 - f]];
      break;
    // domaren håller upp kortet med raka armen
    case 'kort': p.arms = [[0, 0], [1, -13]]; p.over = true; break;
    // tränaren applåderar
    case 'klapp': p.face = f ? 'glad' : ''; p.arms = f === 0 ? [[3, -3], [-3, -3]] : [[2, -3], [-2, -3]]; break;
    case 'dive':
      if(f === 0){ p.by = 1; p.arms = [[-1, -3], [1, -4]]; p.legs = [{ dx: -1 }, { dx: 1 }]; }
      else { p.arms = [[0, -9], [0, -9]]; p.skjuv = f === 1 ? 0.34 : 0.4; p.face = 'rop';
        if(f === 1){ p.jy = -1; p.legs = [{ lift: 1 }, { lift: 2 }]; } else { p.by = 1; p.legs = [{ dx: -1 }, { lift: 1 }]; } }
      break;
  }
  return p;
}

function byggFram(M, m, o, p, back){
  const U = p.by + p.jy, pat = o.kit.pattern, a = p.arms;
  for(const i of [0, 1]){ const L = p.legs[i], hx = i ? 9 : 5, fy = 20 - (L.lift || 0) + p.jy, fx = hx + (L.dx || 0);
    ben(M, hx, Math.min(17 + U, fy), fx, fy, m.leg, 0);
    if(L.big){ M.rect(fx - (i ? 0 : 1), fy, 3, 1, m.bo); M.rect(fx, fy - 1, 2, 1, m.bo); } }
  // byxorna: ljus vänsterkant, skugga mellan benen och en rand i sidan
  M.rect(5, 15 + U, 6, 2, m.st, 1); M.rect(5, 15 + U, 1, 2, m.st, 0); M.rect(9, 15 + U, 2, 2, m.st, 2); M.px(7, 16 + U, m.st, 2); M.px(8, 16 + U, m.st, 3);
  if(m.tomt) M.rect(10, 15 + U, 1, 2, m.trim, 2);
  for(let j = 0; j < 5; j++) for(let i = 0; i < 6; i++) M.px(5 + i, 10 + U + j, monster(pat, back ? 5 - i : i, j, 6) ? m.sh2 : m.sh, i === 5 || j === 4 ? 2 : i === 0 && j < 4 ? 0 : 1);
  // numret på ryggen
  if(back && m.tomt && (!pat || pat === 'plain' || pat === 'axlar' || pat === 'band')){ M.rect(7, 11 + U, 2, 1, m.trim, 1); M.rect(8, 12 + U, 1, 2, m.trim, 1); }
  if(!back && !o.tranare){ M.px(7, 10 + U, m.sk, 2); M.px(8, 10 + U, m.sk, 2); }
  const armar = () => { for(const i of [0, 1]){ const sx = i ? 11 : 3, ms = pat === 'halves' && (i === 1) !== !!back ? m.sh2 : m.sh;
    arm(M, sx, 10 + U, sx + a[i][0], 13 + U + a[i][1], ms, m.sk, m.hand, m.slv); } };
  if(!p.over) armar();
  huvud(M, m, o.look, back ? 'b' : 'f', 4 + p.hx, 2 + U + p.hy, p.face, o);
  if(p.over) armar();
}
function byggSida(M, m, o, p){
  const U = p.by + p.jy, pat = o.kit.pattern, a = p.arms, hip = 17 + U;
  const etc = (i, ton) => { const L = p.legs[i];
    if(L.abs) ben(M, L.abs[0], L.abs[1], L.abs[2], L.abs[3], m.leg, 1, ton);
    else { const fy = 20 - (L.lift || 0) + p.jy; ben(M, 7, Math.min(hip, fy), 7 + (L.dx || 0), fy, m.leg, 1, ton); } };
  arm(M, 7, 10 + U, 7 + a[1][0], 13 + U + a[1][1], m.sh, m.sk, m.hand, m.slv, 2);
  etc(1, 2); etc(0);
  M.rect(6, 15 + U, 5, 2, m.st, 1); M.rect(6, 15 + U, 1, 2, m.st, 2); M.rect(10, 15 + U, 1, 2, m.st, 0); if(m.tomt) M.rect(8, 15 + U, 1, 2, m.trim, 1);
  for(let j = 0; j < 5; j++) for(let i = 0; i < 5; i++) M.px(6 + i, 10 + U + j, monster(pat, i, j, 5) ? m.sh2 : m.sh, i === 0 || j === 4 ? 2 : i === 4 ? 0 : 1);
  arm(M, 7, 10 + U, 7 + a[0][0], 13 + U + a[0][1], m.sh, m.sk, m.hand, m.slv);
  huvud(M, m, o.look, 's', 4 + p.lean + p.hx, 2 + U + p.hy, p.face, o);
}
function figur(o){
  const n = ANIM[o.anim] || 1, f = ((o.frame | 0) % n + n) % n, M = Mat(16, 22), m = material(M, o.kit, o.look, o);
  let dir = o.dir | 0, anim = o.anim;
  if(anim === 'cheer' || anim === 'shout' || anim === 'sitt' || anim === 'klapp') dir = dir === 1 ? 1 : 0;   // jublar mot kameran (eller bort)
  if(anim === 'kort') dir = 0;                                                                              // kortet visas mot kameran
  if(anim === 'fall' || anim === 'dive' || anim === 'slide') dir = dir === 0 ? 3 : dir === 1 ? 2 : dir;    // faller, glider och kastar sig i sidled
  if(anim === 'dive'){ const p = pose(anim, f, 'f'); byggFram(M, m, o, p, false); if(p.skjuv) M.skjuv(p.skjuv, 12, f === 2 ? 1 : 0); if(dir === 2) M.flip(); return M.canvas(); }
  if(dir >= 2){ byggSida(M, m, o, pose(anim, f, 's')); if(dir === 2) M.flip(); }
  else byggFram(M, m, o, pose(anim, f, dir === 1 ? 'b' : 'f'), dir === 1);
  return M.canvas();
}
const kitNyckel = k => [k.shirt, k.shirt2, k.shorts, k.socks, k.pattern].join(','), lookNyckel = l => [l.skin | 0, l.hair | 0, l.hairCol | 0, l.beard ? 1 : 0].join(',');
const STDKIT = { shirt: 0x67a63e, shirt2: 0xfff8ec, shorts: 0xfff8ec, socks: 0x67a63e, pattern: 'stripes' }, STDLOOK = { skin: 0, hair: 0, hairCol: 2, beard: 0 };

PFA.spelare = (kit, look, anim = 'idle', dir = 0, frame = 0, keeper = false) => { kit = kit || STDKIT; look = look || STDLOOK; if(!ANIM[anim] || anim === 'shout' || anim === 'kort' || anim === 'klapp') anim = 'idle'; if(anim === 'dive' && !keeper) anim = 'fall';
  const n = ANIM[anim]; frame = ((frame | 0) % n + n) % n;
  return memo('sp|' + kitNyckel(kit) + '|' + lookNyckel(look) + '|' + anim + '|' + (dir | 0) + '|' + frame + '|' + (keeper ? 1 : 0), () => figur({ kit, look, anim, dir, frame, keeper: !!keeper })); };

const DOMKIT = { shirt: 0x3c3242, shirt2: 0xf6d050, shorts: 0x3c3242, socks: 0x3c3242, pattern: 'domare' }, DOMLOOK = { skin: 2, hair: 1, hairCol: 0, beard: 0 };
PFA.domare = (anim = 'idle', dir = 0, frame = 0) => { if(!ANIM[anim] || !['idle', 'run', 'kort'].includes(anim)) anim = 'idle'; const n = ANIM[anim]; frame = ((frame | 0) % n + n) % n;
  return memo('dom|' + anim + '|' + (dir | 0) + '|' + frame, () => figur({ kit: DOMKIT, look: DOMLOOK, anim, dir, frame, dom: true })); };
const TRKIT = { shirt: 0x3d6cb8, shirt2: 0xfff8ec, shorts: 0x4e5a74, socks: 0x4e5a74, pattern: 'jacka' }, TRLOOK = { skin: 0, hair: 0, hairCol: 5, beard: 1 };
PFA.tranare = (anim = 'idle', frame = 0) => { if(!['cheer', 'shout', 'klapp', 'idle'].includes(anim)) anim = 'idle'; const n = ANIM[anim]; frame = ((frame | 0) % n + n) % n;
  return memo('tr|' + anim + '|' + frame, () => figur({ kit: TRKIT, look: TRLOOK, anim, dir: 0, frame, tranare: true, keps: 0xc23e3a })); };

// ---------- markskugga ----------
PFA.skugga = (w = 12) => { w = Math.max(2, w | 0); return memo('sk|' + w, () => { const h = Math.max(1, Math.round(w / 3)), P = A.Pix(w, h), rx = (w - 1) / 2, ry = (h - 1) / 2;
  for(let y = 0; y < h; y++) for(let x = 0; x < w; x++){ const nx = (x - rx) / (rx + 0.5), ny = (y - ry) / (ry + 0.5); if(nx * nx + ny * ny <= 1) P.px(x, y, SKUGGA, 0.26); }
  return P.canvas(); }); };

// ---------- bollen: 7 × 7, fyra rutor ----------
PFA.boll = (frame = 0) => { frame = ((frame | 0) % 4 + 4) % 4; return memo('boll|' + frame, () => {
  const P = A.Pix(7, 7), V = PAL.vitt, B = [0x8a5a34, 0x5e3a20];
  const form = ['.###.', '#####', '#####', '#####', '.###.'];
  form.forEach((r, y) => { for(let x = 0; x < 5; x++) if(r[x] === '#') P.px(1 + x, 1 + y, (x + y >= 6) ? V[2] : (x + y >= 5 || x === 4 || y === 4) ? V[1] : V[0]); });
  // lapparna vandrar runt bollen ruta för ruta
  const lappar = [[[2, 2], [0, 3], [4, 1], [3, 4]], [[3, 2], [1, 4], [1, 0], [4, 3]], [[2, 3], [4, 2], [0, 1], [2, 0]], [[1, 2], [3, 0], [3, 4], [0, 3]]][frame];
  lappar.forEach(([x, y], i) => { if(form[y] && form[y][x] === '#') P.px(1 + x, 1 + y, i === 0 ? B[0] : (x + y >= 5 ? B[1] : B[0])); });
  P.kontur(); return P.canvas(); }); };

// ---------- porträtt: 16 × 16, huvud och axlar ----------
const PH = [ // frisyrer i porträttets skala: huvudet är kol 3..12, rad 4..12
  [[2, 4, 11], [3, 3, 12], [4, 2, 13], [5, 2, 13], [6, 2, 4], [6, 11, 13], [7, 2, 2], [7, 13, 13]],
  [[3, 4, 11], [4, 3, 12], [5, 3, 12], [6, 3, 3], [6, 12, 12]],
  [[1, 4, 6], [1, 8, 10], [2, 3, 12], [3, 2, 13], [4, 2, 13], [5, 2, 13], [6, 2, 4], [6, 7, 7], [6, 10, 13], [7, 2, 3], [7, 12, 13], [8, 2, 2], [8, 13, 13]],
  [[2, 4, 11], [3, 3, 12], [4, 2, 13], [5, 2, 13], [6, 2, 4], [6, 11, 13], [7, 2, 2], [7, 13, 13], [2, 12, 13], [3, 13, 14], [4, 14, 14], [5, 14, 14]],
  [[2, 4, 11], [3, 3, 12], [4, 2, 13], [5, 2, 13], [6, 2, 4], [6, 11, 13], [7, 2, 3], [7, 12, 13], [8, 2, 3], [8, 12, 13], [9, 2, 3], [9, 12, 13], [10, 2, 3], [10, 12, 13], [11, 2, 3], [11, 12, 13], [12, 2, 3], [12, 12, 13]],
  [[2, 4, 11], [3, 3, 12], [4, 2, 6], [4, 9, 13], [5, 2, 5], [5, 10, 13], [6, 2, 3], [6, 12, 13], [7, 2, 2], [7, 13, 13], [8, 2, 2], [8, 13, 13]],
  [[6, 2, 3], [6, 12, 13], [7, 2, 3], [7, 12, 13], [8, 2, 2], [8, 13, 13]],
  [[1, 4, 11], [2, 2, 13], [3, 1, 14], [4, 1, 14], [5, 1, 14], [6, 1, 4], [6, 11, 14], [7, 1, 3], [7, 12, 14], [8, 2, 2], [8, 13, 13]]];
PFA.portratt = (kit, look) => { kit = kit || STDKIT; look = look || STDLOOK; return memo('po|' + kitNyckel(kit) + '|' + lookNyckel(look), () => {
  const M = Mat(16, 16), m = material(M, kit, look, {}), st = Math.max(0, Math.min(7, look.hair | 0));
  // axlar i tröjan
  for(let y = 13; y < 16; y++){ const x0 = y === 13 ? 2 : 1, x1 = y === 13 ? 13 : 14; for(let x = x0; x <= x1; x++) M.px(x, y, monster(kit.pattern === 'stripes' ? 'stripes' : kit.pattern, kit.pattern === 'stripes' ? (x >> 1) : x - 1, kit.pattern === 'sash' ? y - 13 + 5 : y - 13, 14) ? m.sh2 : m.sh); }
  if(kit.pattern === 'hoops') for(let x = 1; x <= 14; x++) M.px(x, 14, m.sh2);
  M.rect(5, 13, 6, 1, m.trim, 1); M.rect(6, 13, 4, 1, m.sk, 3); M.px(7, 14, m.sk, 2); M.px(8, 14, m.sk, 2); M.px(6, 14, m.trim, 1); M.px(9, 14, m.trim, 2);   // krage och hals
  // huvudet: ljus panna och vänsterkind, skugga på högersidan, under håret och under hakan
  M.spann(0, 0, [[3, 4, 11], [4, 3, 12], [5, 3, 12], [6, 3, 12], [7, 3, 12], [8, 3, 12], [9, 3, 12], [10, 3, 12], [11, 3, 12], [12, 4, 11]], m.sk, 1);
  for(let y = 4; y <= 11; y++){ M.px(12, y, m.sk, 2); if(y >= 8) M.px(3, y, m.sk, 0); } M.rect(5, 12, 7, 1, m.sk, 2); M.px(11, 11, m.sk, 2); M.px(4, 9, m.sk, 0);
  M.px(2, 8, m.sk, 0); M.px(2, 9, m.sk, 1); M.px(13, 8, m.sk, 1); M.px(13, 9, m.sk, 2);               // öron
  const st6 = st === 6 || st === 1;
  if(!st6) for(let x = 5; x <= 10; x++) M.px(x, 7, m.sk, 2);                                          // hårets skugga i pannan
  M.rect(5, 7, 2, 1, m.hr, 2); M.rect(9, 7, 2, 1, m.hr, 2);                                           // ögonbryn
  M.rect(5, 8, 2, 2, m.eye); M.rect(9, 8, 2, 2, m.eye); M.px(5, 8, m.vit); M.px(9, 8, m.vit);         // ögon med glimt
  M.rect(3, 10, 2, 1, m.blush); M.rect(11, 10, 1, 1, m.blush); M.px(7, 9, m.sk, 0); M.px(8, 10, m.sk, 2); M.px(7, 10, m.sk, 0);   // kinder och näsa
  M.px(6, 11, m.mouth); M.px(7, 11, m.mouth); M.px(8, 11, m.mouth);
  if(look.beard){ M.spann(0, 0, [[12, 4, 11], [11, 3, 5], [11, 10, 12], [10, 3, 3], [10, 12, 12]], m.hr, 2); M.spann(0, 0, [[12, 9, 11], [11, 12, 12]], m.hr, 3); M.px(5, 10, m.hr, 1); M.px(9, 11, m.hr, 2); }
  // håret: blankt band uppe till vänster, skugga till höger och längst ner
  for(const [y, a, b2] of PH[st]) for(let x = a; x <= b2; x++) M.px(x, y, m.hr, st === 1 ? 2 : y >= 9 ? 3 : x >= 12 || y >= 7 ? 2 : (y === 3 && x >= 4 && x <= 8) || (y === 4 && x >= 3 && x <= 5) || (y === 2 && x >= 5 && x <= 7) ? 0 : y === 5 && x > 4 ? 2 : 1);
  if(st === 6){ M.px(5, 4, m.sk, 0); M.px(6, 4, m.sk, 0); M.px(4, 5, m.sk, 0); }
  if(st === 2 || st === 7) for(const [x, y] of [[5, 2], [9, 3], [3, 4], [11, 2], [7, 4], [12, 5], [4, 6], [10, 5], [2, 5]]) if(M.get(x, y) === m.hr) M.px(x, y, m.hr, (x + y) & 1 ? 0 : 3);
  if(st === 3){ M.px(12, 3, m.band); M.px(13, 3, m.band); }
  if(st === 5){ M.px(7, 2, m.hr, 3); M.px(7, 3, m.hr, 3); M.px(7, 4, m.hr, 2); }
  return M.canvas(); }); };
})();
