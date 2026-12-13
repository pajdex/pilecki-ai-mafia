// Rozkłada ilustrację nagłówka na warstwy do animacji (hero.js).
// Użycie:
//   swift narzedzia/wytnij.swift zrodla/miasto-szef.jpg zrodla/wyciecie.png
//   node narzedzia/warstwy.js zrodla/miasto-szef.jpg zrodla/wyciecie.png
// Wszystkie współrzędne są w pikselach ilustracji 2000×1391.
const sharp = require('sharp');
const fs = require('fs');
const path = require('path');

const [src, cutout] = process.argv.slice(2);
const OUT = path.join(__dirname, '..', 'img');
const W = 2000, H = 1391, EXT = 190;          // EXT: doklejony, rozmyty dół, który gaśnie w tło strony

// Pasy ruchu mostu (L: w stronę widza, R: od widza)
const LANES = {
  L: [[1618,756],[1652,776],[1688,795],[1708,813],[1727,830],[1710,849],[1660,872],[1577,911],[1495,944],[1425,974],[1340,1012]],
  R: [[1350,1055],[1430,1016],[1510,977],[1620,928],[1697,890],[1735,866],[1763,840],[1767,820],[1755,803],[1737,791],[1707,777],[1665,766],[1628,754]],
};
// Namalowane auta: [x, y, półoś x, półoś y, pas]
const CARS = [
  [1636,763,15,9,'L'],[1652,776,17,11,'L'],[1707,777,15,9,'R'],[1687,794,16,11,'L'],[1737,791,18,11,'R'],
  [1707,812,18,12,'L'],[1767,820,18,13,'R'],[1727,830,18,14,'L'],[1660,871,28,17,'L'],[1732,867,25,17,'R'],
  [1697,890,29,18,'R'],[1577,911,36,22,'L'],[1620,928,40,23,'R'],[1495,944,41,23,'L'],[1510,976,43,24,'R'],
];
const SPRITE_CARS = [13, 11, 8, 12, 10, 9];   // które z powyższych jeżdżą po moście

const BOATS = [
  { name: 'jacht', hull: [[643,732],[652,721],[668,706],[692,715],[714,725],[745,742],[730,756],[690,758],[652,748]],
    wake: [[458,709],[505,709],[650,730],[655,752],[598,748],[515,729],[458,720]] },
  { name: 'zaglowka', hull: [[524,736],[533,736],[551,790],[557,810],[546,821],[506,816],[495,803],[498,793],[520,788]],
    wake: [[318,762],[385,770],[500,794],[508,817],[458,809],[378,788],[318,773]] },
  { name: 'motorowka', hull: [[391,837],[404,826],[422,828],[440,841],[431,849],[397,848]],
    wake: [[312,840],[394,832],[398,849],[314,851]] },
];

const poly = (pts, fill = '#fff') => `<polygon points="${pts.join(' ')}" fill="${fill}"/>`;
async function mask(shapes, blur) {
  let s = sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}"><rect width="100%" height="100%" fill="#000"/>${shapes}</svg>`));
  if (blur) s = s.blur(blur);
  return s.extractChannel(0).raw().toBuffer();
}
const lum = (b, i) => .3 * b[i * 3] + .59 * b[i * 3 + 1] + .11 * b[i * 3 + 2];

// Wypełnianie dziury kolorem z otoczenia (piramida: w dół uśredniamy, w górę dolewamy)
function pushPull(rgb, known, w, h) {
  if (w <= 1 && h <= 1) return rgb;
  const w2 = Math.ceil(w / 2), h2 = Math.ceil(h / 2);
  const small = new Float32Array(w2 * h2 * 3), k2 = new Uint8Array(w2 * h2), n = new Uint8Array(w2 * h2);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = y * w + x; if (!known[i]) continue;
    const j = (y >> 1) * w2 + (x >> 1); n[j]++; k2[j] = 1;
    for (let c = 0; c < 3; c++) small[j * 3 + c] += rgb[i * 3 + c];
  }
  for (let j = 0; j < w2 * h2; j++) if (n[j]) for (let c = 0; c < 3; c++) small[j * 3 + c] /= n[j];
  pushPull(small, k2, w2, h2);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = y * w + x; if (known[i]) continue;
    const fx = Math.min(w2 - 1, Math.max(0, x / 2 - .25)), fy = Math.min(h2 - 1, Math.max(0, y / 2 - .25));
    const x0 = fx | 0, y0 = fy | 0, x1 = Math.min(w2 - 1, x0 + 1), y1 = Math.min(h2 - 1, y0 + 1), ax = fx - x0, ay = fy - y0;
    for (let c = 0; c < 3; c++) {
      const a = small[(y0 * w2 + x0) * 3 + c] * (1 - ax) + small[(y0 * w2 + x1) * 3 + c] * ax;
      const b = small[(y1 * w2 + x0) * 3 + c] * (1 - ax) + small[(y1 * w2 + x1) * 3 + c] * ax;
      rgb[i * 3 + c] = a * (1 - ay) + b * ay;
    }
  }
  return rgb;
}

function along(pts, d) {
  for (let i = 1; i < pts.length; i++) {
    const [ax, ay] = pts[i - 1], [bx, by] = pts[i], l = Math.hypot(bx - ax, by - ay);
    if (d <= l || i === pts.length - 1) return [ax + (bx - ax) * d / l, ay + (by - ay) * d / l];
    d -= l;
  }
}
function nearest(pts, x, y) {
  let total = 0, best = [1e9, 0];
  for (let i = 1; i < pts.length; i++) total += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
  for (let d = 0; d <= total; d += 2) {
    const [px, py] = along(pts, d), e = Math.hypot(px - x, py - y);
    if (e < best[0]) best = [e, d];
  }
  return { d: best[1], total };
}

(async () => {
  const orig = await sharp(src).removeAlpha().raw().toBuffer();
  const cut = await sharp(cutout).ensureAlpha().extractChannel(3).raw().toBuffer();

  // 1. Czyste tło: woda bez łodzi (przeciągnięcie wiersza z brzegów + faktura z sąsiedniego wiersza)
  const clean = Buffer.from(orig);
  const water = await mask(BOATS.map(b => poly(b.hull) + poly(b.wake)).join('') + poly([[640,735],[752,735],[760,772],[640,772]]) + poly([[495,810],[560,810],[555,838],[500,838]]), 2.5);
  for (let y = 690; y < 870; y++) {
    for (let x = 290; x < 780; x++) {
      if (water[y * W + x] < 8) continue;
      let end = x; while (water[y * W + end] >= 8) end++;
      const edge = (from, c) => { let s = 0; for (let k = 0; k < 10; k++) s += orig[((y + (k % 3) - 1) * W + from + k) * 3 + c]; return s / 10; };
      for (let px = x; px < end; px++) {
        const t = (px - x + .5) / (end - x), a = water[y * W + px] / 255;
        for (let c = 0; c < 3; c++) {
          const row = (y + 9) * W + px;
          let mean = 0; for (let k = -6; k <= 6; k++) mean += orig[(row + k) * 3 + c];
          const texture = water[row] < 8 ? orig[row * 3 + c] - mean / 13 : 0;
          const v = edge(x - 11, c) * (1 - t) + edge(end + 1, c) * t + texture * .7;
          clean[(y * W + px) * 3 + c] = Math.max(0, Math.min(255, v * a + orig[(y * W + px) * 3 + c] * (1 - a)));
        }
      }
      x = end;
    }
  }

  // 2. Droga bez aut: łata z tego samego pasa, kawałek dalej, gdzie nic nie stoi
  for (const [cx, cy, rx, ry, lane] of CARS) {
    const { d, total } = nearest(LANES[lane], cx, cy);
    const [bx, by] = along(LANES[lane], d);
    let best = [-1e9, 0, 0];
    for (let off = -240; off <= 240; off += 3) {
      if (d + off < 0 || d + off > total) continue;
      const [qx, qy] = along(LANES[lane], d + off), sx = qx + cx - bx, sy = qy + cy - by;
      // źródło łaty nie może zahaczać o inne auto ani o pierwszy plan
      const gap = Math.min(...CARS.map(o => Math.hypot(o[0] - sx, (o[1] - sy) * 1.5) - o[2] - rx));
      let covered = 0;
      for (let y = -ry - 4; y <= ry + 4; y += 3) for (let x = -rx - 4; x <= rx + 4; x += 3) if (cut[Math.round(sy + y) * W + Math.round(sx + x)] > 20 || sy + y > 962 + (sx + x - 1350) * .11) covered++;
      const score = Math.min(gap, 4) * 30 - Math.abs(off) - covered * 60;
      if (score > best[0]) best = [score, Math.round(sx - cx), Math.round(sy - cy)];
    }
    const m = await mask(`<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="#fff"/>`, 3);
    for (let y = cy - ry - 8; y <= cy + ry + 8; y++) for (let x = cx - rx - 8; x <= cx + rx + 8; x++) {
      const i = y * W + x, a = Math.min(1, m[i] / 200), j = (y + best[2]) * W + x + best[1];
      for (let c = 0; c < 3; c++) clean[i * 3 + c] = clean[i * 3 + c] * (1 - a) + orig[j * 3 + c] * a;
    }
  }

  // 3. Pierwszy plan: postać i psy + taras z barierką + logo
  const ground = [[0,912],[290,891],[558,871],[700,897],[900,933],[1150,968],[1395,1001],[2000,1069],[2000,H],[0,H]];
  const logo = [[84,106],[196,106],[192,80],[452,80],[446,108],[558,108],[528,156],[540,362],[486,372],[492,410],[432,412],[322,478],[244,398],[150,410],[146,358],[92,362],[106,250],[120,190]];
  const still = await mask(poly(ground) + poly(logo), .8);
  const near = Buffer.alloc(W * H);
  for (let i = 0; i < W * H; i++) near[i] = Math.max(still[i], cut[i]);

  // 4. Za pierwszym planem tło musi mieć ciągłość, bo przy paralaksie zza krawędzi coś wygląda
  const hole = await sharp(near, { raw: { width: W, height: H, channels: 1 } }).blur(5).raw().toBuffer();
  const rgb = Float32Array.from(clean), known = new Uint8Array(W * H);
  for (let i = 0; i < W * H; i++) known[i] = (hole[i * (hole.length / (W * H))] < 6) ? 1 : 0;
  pushPull(rgb, known, W, H);
  const back = Buffer.alloc(W * H * 3);
  for (let i = 0; i < W * H * 3; i++) back[i] = rgb[i];

  // 5. Zasłony: liście prawej palmy rysowane nad autami
  const palmArea = await mask(poly([[1738,712],[1860,712],[1860,880],[1788,880],[1738,800]]), 1.5);
  const front = Buffer.alloc(W * H * 4), palmAlpha = Buffer.alloc(W * H);
  for (let i = 0; i < W * H; i++) {
    const palm = palmArea[i] * Math.max(0, Math.min(1, (92 - lum(orig, i)) / 22));
    front[i * 4] = orig[i * 3]; front[i * 4 + 1] = orig[i * 3 + 1]; front[i * 4 + 2] = orig[i * 3 + 2];
    front[i * 4 + 3] = near[i];
    palmAlpha[i] = palm;
  }

  // 6. Przedłużenie dołu: odbicie ostatnich wierszy, coraz bardziej rozmyte, przechodzi w śliwkę i znika
  const rows = sharp(orig, { raw: { width: W, height: H, channels: 3 } }).extract({ left: 0, top: H - EXT, width: W, height: EXT });
  const flipped = await rows.flip().raw().toBuffer();
  const soft = await sharp(flipped, { raw: { width: W, height: EXT, channels: 3 } }).blur(14).raw().toBuffer();
  const ext = Buffer.alloc(W * EXT * 4);
  for (let y = 0; y < EXT; y++) for (let x = 0; x < W; x++) {
    const i = y * W + x, t = y / (EXT - 1), mix = Math.min(1, t * 3.5), plum = Math.min(1, t * 1.5);
    [58, 30, 56].forEach((p, c) => ext[i * 4 + c] = (flipped[i * 3 + c] * (1 - mix) + soft[i * 3 + c] * mix) * (1 - plum) + p * plum);
    ext[i * 4 + 3] = 255 * (1 - t * t * (3 - 2 * t));
  }
  const tall = Buffer.concat([front, ext]);
  const raw4 = { raw: { width: W, height: H + EXT, channels: 4 } };

  // 7. Sprite'y
  const sprites = [], parts = [];
  let ax = 0;
  async function sprite(info, box, alpha) {
    const [x, y, w, h] = box, px = Buffer.alloc(w * h * 4);
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
      const s = (y + j) * W + x + i, d = (j * w + i) * 4;
      px[d] = orig[s * 3]; px[d + 1] = orig[s * 3 + 1]; px[d + 2] = orig[s * 3 + 2]; px[d + 3] = alpha[s];
    }
    parts.push({ input: px, raw: { width: w, height: h, channels: 4 }, left: ax, top: 0 });
    sprites.push({ ...info, ax, w, h, x, y });
    ax += w + 4;
  }
  for (const n of SPRITE_CARS) {
    const [cx, cy, rx, ry, lane] = CARS[n];
    const m = await mask(`<ellipse cx="${cx}" cy="${cy}" rx="${rx * .8}" ry="${ry * .72}" fill="#fff"/>`, 1.6);
    const at = nearest(LANES[lane], cx, cy).d;
    const [a, b] = [along(LANES[lane], at - 6), along(LANES[lane], at + 6)];
    await sprite({ kind: 'car', lane, dx: b[0] - a[0], dy: b[1] - a[1] }, [cx - rx, cy - ry, rx * 2, ry * 2], m);
  }
  for (const b of BOATS) {
    const xs = b.hull.map(p => p[0]), ys = b.hull.map(p => p[1]);
    const box = [Math.min(...xs) - 3, Math.min(...ys) - 3, Math.max(...xs) - Math.min(...xs) + 6, Math.max(...ys) - Math.min(...ys) + 6];
    await sprite({ kind: 'boat', name: b.name }, box, await mask(poly(b.hull), 1.2));
  }
  await sprite({ kind: 'cover' }, [1735, 710, 128, 172], palmAlpha);
  const atlasH = Math.max(...sprites.map(s => s.h));
  await sharp({ create: { width: ax, height: atlasH, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } })
    .composite(parts).webp({ quality: 92, alphaQuality: 100 }).toFile(path.join(OUT, 'hero-auta.webp'));
  fs.writeFileSync(path.join(OUT, 'hero.json'), JSON.stringify({ w: W, h: H, ext: EXT, lanes: LANES, sprites }));

  // 8. Pliki warstw i nieruchoma wersja (bez JS i przy ograniczonym ruchu)
  const flat = await sharp(orig, { raw: { width: W, height: H, channels: 3 } })
    .extend({ bottom: EXT, background: '#0a1621' }).composite([{ input: ext, raw: { width: W, height: EXT, channels: 4 }, left: 0, top: H }]).removeAlpha().raw().toBuffer();
  for (const [suffix, width] of [['', 1800], ['-maly', 1100]]) {
    await sharp(back, { raw: { width: W, height: H, channels: 3 } }).resize(width).webp({ quality: 80 }).toFile(path.join(OUT, `hero-tlo${suffix}.webp`));
    const t = await sharp(tall, raw4).png().toBuffer();
    await sharp(t).resize(width).webp({ quality: 84, alphaQuality: 90 }).toFile(path.join(OUT, `hero-przod${suffix}.webp`));
    await sharp(flat, { raw: { width: W, height: H + EXT, channels: 3 } }).resize(width === 1800 ? 1600 : 900).webp({ quality: 72 }).toFile(path.join(OUT, `hero${suffix}.webp`));
  }
})();
