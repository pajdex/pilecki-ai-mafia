// Zamienia zdjęcie w portret w stylu ilustracji ze strony i wstawia go na plakat.
// Użycie: npm run portret -- zdjecia/mateusz.jpg [--z-psem] [--bez-wycinania]
//   --z-psem  na zdjęciu są dwa obiekty (człowiek i pies): każdy dostaje osobny plik
const fs = require('fs');
const os = require('os');
const path = require('path');
const { execFileSync } = require('child_process');
const sharp = require('sharp');

const root = path.join(__dirname, '..');
const fail = message => { console.error(message); process.exit(1); };

const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const mix = (a, b, t) => a + (b - a) * t;

async function cutout(file, tmp, keep, split) {
  let source = file;
  if (/\.hei[cf]$/i.test(file)) {
    if (process.platform !== 'darwin') fail('Zdjęcia HEIC zapisz najpierw jako JPG.');
    source = path.join(tmp, 'z-heic.png');
    execFileSync('sips', ['-s', 'format', 'png', file, '--out', source], { stdio: 'ignore' });
  }
  const prepared = path.join(tmp, 'wejscie.png');
  await sharp(source).rotate().resize(1600, 1600, { fit: 'inside', withoutEnlargement: true }).toColourspace('srgb').png().toFile(prepared);
  const stats = await sharp(prepared).stats();
  const transparent = stats.channels.length === 4 && stats.channels[3].min < 20;
  if (!split && (keep || transparent)) return [prepared];
  if (process.platform !== 'darwin') fail('Automatyczne wycinanie działa na macOS. Tu podaj PNG z już usuniętym tłem.');
  const cut = path.join(tmp, 'wyciete.png');
  console.log('Wycinam postać z tła…');
  execFileSync('swift', [path.join(__dirname, 'wytnij.swift'), prepared, cut, ...(split ? ['--osobno'] : [])], { stdio: 'inherit' });
  if (!split) return [cut];
  const parts = fs.readdirSync(tmp).filter(n => n.startsWith('wyciete.png-')).map(n => path.join(tmp, n));
  if (parts.length < 2) fail('Nie udało się rozdzielić człowieka i psa. Uruchom bez --z-psem.');
  // człowiek = najwyższy obiekt, pies = kolejny
  const sized = await Promise.all(parts.map(async p => ({ p, h: (await sharp(p).metadata()).height })));
  return sized.sort((a, b) => b.h - a.h).slice(0, 2).map(s => s.p);
}

// Kadr: obiekt przycięty do siebie, z marginesem na obrys, przeskalowany do rozmiaru dla sieci
async function frame(file, maxWidth, maxHeight) {
  const { data, info } = await sharp(file).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  let x0 = info.width, y0 = info.height, x1 = 0, y1 = 0;
  for (let y = 0; y < info.height; y++) for (let x = 0; x < info.width; x++) {
    if (data[(y * info.width + x) * 4 + 3] > 40) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
  }
  if (x1 <= x0 || y1 <= y0) fail('Po wycięciu tła nic nie zostało. Spróbuj innego zdjęcia.');
  const pad = 10, clear = { r: 0, g: 0, b: 0, alpha: 0 };
  const body = await sharp(file).ensureAlpha().extract({ left: x0, top: y0, width: x1 - x0 + 1, height: y1 - y0 + 1 })
    .resize(maxWidth - 2 * pad, maxHeight - 2 * pad, { fit: 'inside' }).png().toBuffer();
  return sharp(body).extend({ top: pad, bottom: pad, left: pad, right: pad, background: clear }).png().toBuffer({ resolveWithObject: true });
}

async function stylize(png, W, H) {
  const raw = image => image.raw().toBuffer();
  const base = () => sharp(png).flatten({ background: '#808080' });
  // wygładzenie jak pędzlem, mocniejszy kontrast i kolor
  const color = await raw(base().median(7).normalise({ lower: 1, upper: 99 }).modulate({ saturation: 1.18 }).removeAlpha());
  const gray = await raw(base().median(5).greyscale().blur(1.1).toColourspace('b-w'));
  const alpha = await raw(sharp(png).extractChannel(3).blur(0.8).toColourspace('b-w'));
  const out = Buffer.alloc(W * H * 4);
  const A = (x, y) => (x < 0 || x >= W || y < 0) ? 0 : alpha[Math.min(y, H - 1) * W + x];
  const G = (x, y) => gray[Math.max(0, Math.min(H - 1, y)) * W + Math.max(0, Math.min(W - 1, x))];
  const ink = [10, 22, 33], teal = [18, 66, 80], warm = [255, 205, 150];
  const LEVELS = 6;

  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = y * W + x, o = i * 4;
    const rgb = [color[i * 3], color[i * 3 + 1], color[i * 3 + 2]];
    // posteryzacja jasności z zachowaniem barwy
    const l = Math.max(8, 0.3 * rgb[0] + 0.59 * rgb[1] + 0.11 * rgb[2]) / 255;
    const soft = l > 0.72 ? 0.72 + (l - 0.72) * 0.55 : l; // biele bez przepaleń
    const step = soft * LEVELS, q = (Math.floor(step) + smooth(0.35, 0.65, step % 1)) / LEVELS;
    let c = rgb.map(v => Math.min(255, v * (q + 0.04) / l));
    // korekcja: cienie w stronę morskiego, światła w stronę pomarańczu
    c = c.map((v, k) => mix(mix(v, teal[k], 0.55 * (1 - q) ** 2), warm[k], 0.28 * q * q));
    // kontury z gradientu (Sobel)
    const gx = G(x + 1, y - 1) + 2 * G(x + 1, y) + G(x + 1, y + 1) - G(x - 1, y - 1) - 2 * G(x - 1, y) - G(x - 1, y + 1);
    const gy = G(x - 1, y + 1) + 2 * G(x, y + 1) + G(x + 1, y + 1) - G(x - 1, y - 1) - 2 * G(x, y - 1) - G(x + 1, y - 1);
    const line = smooth(55, 170, Math.hypot(gx, gy)) * 0.85;
    c = c.map((v, k) => mix(v, ink[k], line));
    // światło krawędziowe: pomarańcz z prawej, morski z lewej
    const inside = alpha[i] / 255;
    const right = inside * (1 - A(x + 14, y - 4) / 255), left = inside * (1 - A(x - 11, y) / 255);
    c = c.map((v, k) => mix(mix(v, [255, 150, 74][k], right * 0.9), [63, 208, 196][k], left * 0.8));
    // gruby obrys sylwetki
    let ring = alpha[i];
    for (let a = 0; a < 16 && ring < 255; a++) ring = Math.max(ring, A(x + Math.round(7 * Math.cos(a * Math.PI / 8)), y + Math.round(7 * Math.sin(a * Math.PI / 8))));
    const fill = smooth(0.35, 0.75, inside);
    for (let k = 0; k < 3; k++) out[o + k] = Math.round(mix(ink[k], c[k], fill));
    out[o + 3] = ring;
  }
  return sharp(out, { raw: { width: W, height: H, channels: 4 } });
}

async function save(part, name, maxWidth, maxHeight) {
  const framed = await frame(part, maxWidth, maxHeight);
  const { width, height } = framed.info;
  const target = path.join(root, 'img', `${name}.webp`);
  await (await stylize(framed.data, width, height)).webp({ quality: 84, alphaQuality: 90 }).toFile(target); // sharp nie przenosi EXIF (np. GPS)
  console.log(`img/${name}.webp  ${width}×${height}  ${Math.round(fs.statSync(target).size / 1024)} KB`);
  return { width, height };
}

// podmienia obrazek o danej klasie w index.html
function place(className, name, alt, size) {
  const page = path.join(root, 'index.html');
  const tag = new RegExp(`<img class="${className}"[^>]*>`);
  fs.writeFileSync(page, fs.readFileSync(page, 'utf8').replace(tag,
    `<img class="${className}" src="img/${name}.webp" alt="${alt}" width="${size.width}" height="${size.height}" loading="lazy">`));
}

(async () => {
  const file = process.argv.slice(2).find(a => !a.startsWith('--'));
  const split = process.argv.includes('--z-psem');
  if (!file) fail('Podaj zdjęcie: npm run portret -- zdjecia/mateusz.jpg');
  if (!fs.existsSync(file)) fail(`Nie ma pliku: ${file}`);
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'portret-'));
  try {
    const [person, dog] = await cutout(path.resolve(file), tmp, process.argv.includes('--bez-wycinania'), split);
    place('poster-hero', 'mateusz', 'Ilustrowany portret Mateusza Pileckiego', await save(person, 'mateusz', 820, 1100));
    if (dog) place('poster-dog lab', 'labrador', 'Labrador, ilustracja', await save(dog, 'labrador', 720, 560));
    console.log('Gotowe. Sprawdź index.html w przeglądarce.');
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
})().catch(error => fail(error.message));
