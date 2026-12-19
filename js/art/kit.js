// ARK: spelets egen grafik i Café tycoon-stil, som ersätter Farm RPG-paketets bilder (Carl 2026-12-14: «hela grafiken så»).
// Varje ritmodul (src/ark/*.js) registrerar en ersättning för en paketbild med EXAKT samma mått och layout:
//   ARK.reg('Tileset/Path tiles.png', 256, 128, (P, g) => { … });
// Motorn frågar ARK först (loadAssets och loadImg i index.html), så källrutorna i spelet gäller oförändrade.
// En bildpunkt i arket = en paketpixel = 2 spelpixlar på skärmen (grova, jämna pixlar som i Café tycoon).
// Bilden byggs första gången den används och cachas. Inga bildfiler, inga nätanrop.
(function(){
  const REG = new Map(), KLAR = new Map();

  // ---------- färger (heltal 0xRRGGBB) ----------
  const css = c => '#' + (c & 0xffffff).toString(16).padStart(6, '0');
  const mul = (c, f) => { const r = Math.min(255, ((c >> 16) & 255) * f) | 0, g = Math.min(255, ((c >> 8) & 255) * f) | 0, b = Math.min(255, (c & 255) * f) | 0; return (r << 16) | (g << 8) | b; };
  const mix = (a, b, t) => { t = Math.max(0, Math.min(1, t)); const ar = (a >> 16) & 255, ag = (a >> 8) & 255, ab = a & 255;
    return (((ar + (((b >> 16) & 255) - ar) * t) | 0) << 16) | (((ag + (((b >> 8) & 255) - ag) * t) | 0) << 8) | ((ab + ((b & 255) - ab) * t) | 0); };
  const hash = (x, y, s = 0) => { let n = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul(s | 0, 2147483647);
    n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967295; };
  const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
  const bayer = (x, y) => (BAYER[((y & 3) << 2) | (x & 3)] + 0.5) / 16;
  const rng = s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };

  // Gemensam palett, varm som Café tycoon. Varje ramp går från ljus (0) till mörk (sista).
  // Rita gärna med egna färger, men håll dig nära de här rampernas ton och kontrast.
  const PAL = {
    kontur: 0x2a1c1e,                                         // den mörkaste linjen (sel-out blandar mot den)
    gras:   [0xa8d65a, 0x86c04a, 0x67a63e, 0x4c8a36, 0x386c2e],
    jord:   [0xd8a868, 0xb98450, 0x96643c, 0x74482c, 0x52301e],
    sand:   [0xf2dca0, 0xe2c27e, 0xc8a062, 0xa07c48],
    tra:    [0xe8b878, 0xc98e52, 0xa46a3a, 0x7c4a2a, 0x56321e],
    tak:    [0xe8705a, 0xc8503e, 0xa03a32, 0x762a2a],          // rött tegel
    skiffer:[0x8cb0c0, 0x6a8ea4, 0x4e6e86, 0x364e68],
    sten:   [0xd8d0c0, 0xb0a898, 0x8a8278, 0x645e58, 0x443e3c],
    vatten: [0xa8e4f0, 0x6cc4e4, 0x3e9ad0, 0x2a70b0, 0x1e4c84],
    vitt:   [0xfff8ec, 0xf0e4cc, 0xd8c8ac],
    gul:    [0xfff0a0, 0xf6d050, 0xd8a030, 0xa87020],
    rod:    [0xff9a84, 0xe8604c, 0xc23e3a, 0x8c2636],
    bla:    [0xb8d8ff, 0x5a90dc, 0x3d6cb8, 0x284a88],
    lila:   [0xe0b8f0, 0xa874d0, 0x7a4ca8, 0x52307c],
    papper: [0xfff4dc, 0xf2e0b8, 0xe0c890, 0xc8a468, 0x9c7a48],
    hud:    [[0xffe0c0, 0xf4c098, 0xd8986e], [0xffe8d8, 0xf6d2c0, 0xdaa898], [0xf0b880, 0xd8945c, 0xb0703c], [0xc88a5c, 0xa86a40, 0x804c2c], [0x8c5a3c, 0x6c4028, 0x4c2c1c]]
  };

  // ---------- pixelbuffert ----------
  // P.px(x,y,c[,a]) · P.rect(x,y,w,h,c) · P.ram(x,y,w,h,c) (bara kanten) · P.linje(x0,y0,x1,y1,c) · P.ellips(cx,cy,rx,ry,c)
  // P.get(x,y) → färg eller -1 · P.kontur(x0,y0,w,h) lägger en 1-px sel-out-kontur runt allt i rutan (mörkare ton av grannen)
  // P.skugga(cx,cy,rx,ry,a) en mjuk markskugga · P.dither(x,y,w,h,c1,c2,t) blandar två färger med Bayer-mönster
  function Pix(w, h){
    const d = new Int32Array(w * h).fill(-1), a = new Float32Array(w * h);
    const P = { w, h, d,
      px(x, y, c, al = 1){ x = Math.floor(x); y = Math.floor(y); if(x < 0 || y < 0 || x >= w || y >= h || c == null || c < 0) return;
        const i = y * w + x; if(al >= 1 || d[i] < 0){ d[i] = c; a[i] = al >= 1 ? 1 : Math.max(a[i], al); return; } d[i] = mix(d[i], c, al); },
      get(x, y){ return x < 0 || y < 0 || x >= w || y >= h ? -1 : d[y * w + x]; },
      rect(x, y, rw, rh, c, al){ for(let j = 0; j < rh; j++) for(let i = 0; i < rw; i++) P.px(x + i, y + j, c, al); },
      ram(x, y, rw, rh, c){ for(let i = 0; i < rw; i++){ P.px(x + i, y, c); P.px(x + i, y + rh - 1, c); } for(let j = 0; j < rh; j++){ P.px(x, y + j, c); P.px(x + rw - 1, y + j, c); } },
      linje(x0, y0, x1, y1, c){ const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)) || 1; for(let i = 0; i <= n; i++) P.px(Math.round(x0 + (x1 - x0) * i / n), Math.round(y0 + (y1 - y0) * i / n), c); },
      ellips(cx, cy, rx, ry, c, al){ for(let y = -ry; y <= ry; y++) for(let x = -rx; x <= rx; x++) if((x * x) / (rx * rx + .5) + (y * y) / (ry * ry + .5) <= 1) P.px(cx + x, cy + y, c, al); },
      dither(x, y, rw, rh, c1, c2, t){ for(let j = 0; j < rh; j++) for(let i = 0; i < rw; i++) P.px(x + i, y + j, bayer(x + i, y + j) < t ? c2 : c1); },
      skugga(cx, cy, rx, ry, al = 0.28){ for(let y = -ry; y <= ry; y++) for(let x = -rx; x <= rx; x++) if((x * x) / (rx * rx + .5) + (y * y) / (ry * ry + .5) <= 1){
        const i = Math.floor(cy + y) * w + Math.floor(cx + x); if(cx + x < 0 || cy + y < 0 || cx + x >= w || cy + y >= h) continue;
        if(d[i] < 0){ d[i] = 0x1e1a14; a[i] = al; } else d[i] = mix(d[i], 0x1e1a14, al); } },
      kontur(x0 = 0, y0 = 0, rw = w, rh = h){
        const src = d.slice(), sa = a.slice();
        for(let y = y0; y < y0 + rh; y++) for(let x = x0; x < x0 + rw; x++){
          if(src[y * w + x] >= 0) continue;
          for(const [dx, dy] of [[0, 1], [0, -1], [-1, 0], [1, 0]]){
            const xx = x + dx, yy = y + dy;
            if(xx < x0 || yy < y0 || xx >= x0 + rw || yy >= y0 + rh) continue;
            const j = yy * w + xx; if(src[j] < 0 || sa[j] < 0.99) continue;
            d[y * w + x] = mix(mul(src[j], 0.42), PAL.kontur, 0.4); a[y * w + x] = 1; break;
          }
        }
      },
      // P till en canvas (genomskinligt där inget ritats)
      canvas(c){ c = c || Object.assign(document.createElement('canvas'), { width: w, height: h });
        const g = c.getContext('2d'), im = g.createImageData(w, h), p = im.data;
        for(let i = 0; i < w * h; i++){ const v = d[i]; if(v < 0) continue; p[i*4] = (v >> 16) & 255; p[i*4+1] = (v >> 8) & 255; p[i*4+2] = v & 255; p[i*4+3] = Math.round((a[i] || 1) * 255); }
        g.putImageData(im, 0, 0); return c; }
    };
    return P;
  }

  // ---------- registret ----------
  // rita(P, g): P = pixelbuffert w×h, g = 2d-kontext på samma canvas (för det som är lättare med canvas-API:t).
  // Det som ritas med P läggs ovanpå det som ritats med g.
  function reg(path, w, h, rita){ REG.set(path, { w, h, rita }); KLAR.delete(path); }
  function har(path){ return REG.has(path); }
  function bild(path){
    if(KLAR.has(path)) return KLAR.get(path);
    const r = REG.get(path); if(!r) return null;
    const c = document.createElement('canvas'); c.width = r.w; c.height = r.h;
    const g = c.getContext('2d'); g.imageSmoothingEnabled = false;
    const P = Pix(r.w, r.h);
    try{ r.rita(P, g); }catch(e){ console.warn('ARK: kunde inte rita', path, e); }
    // lägg pixelbufferten ovanpå det som ritats direkt i g
    const tmp = P.canvas(); g.drawImage(tmp, 0, 0);
    // så att motorns «im.complete && im.naturalWidth»-kontroller fungerar som för en bild
    Object.defineProperties(c, { complete: { value: true }, naturalWidth: { value: r.w }, naturalHeight: { value: r.h } });
    KLAR.set(path, c); return c;
  }
  window.ARK = { reg, har, bild, Pix, PAL, css, mul, mix, hash, bayer, rng, lista: () => [...REG.keys()] };
})();
