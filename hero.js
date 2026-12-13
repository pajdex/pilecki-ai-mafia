// Żywe tło nagłówka: paralaksa, auta na moście, łodzie, odblaski na wodzie, neony i dym.
// Warstwy powstają skryptem narzedzia/warstwy.js. Bez JS i przy „ogranicz ruch” zostaje zwykły obrazek.
(() => {
  const scene = document.querySelector('.hero-scene');
  if (!scene || !document.documentElement.classList.contains('fx')) return;

  const canvas = scene.querySelector('canvas');
  const ctx = canvas.getContext('2d');
  const small = scene.clientWidth * Math.min(devicePixelRatio || 1, 2) <= 1200;
  const suffix = small ? '-maly' : '';
  const image = src => new Promise((ok, fail) => { const i = new Image(); i.onload = () => ok(i); i.onerror = fail; i.src = src; });

  Promise.all([
    fetch('img/hero.json').then(r => r.json()),
    image(`img/hero-tlo${suffix}.webp`), image(`img/hero-przod${suffix}.webp`), image('img/hero-auta.webp'),
  ]).then(([data, back, front, atlas]) => start(data, back, front, atlas)).catch(() => {}); // zostaje obrazek

  function start(data, back, front, atlas) {
    const { w: W, h: H, ext: EXT, lanes, sprites } = data;
    const FULL = H + EXT;
    const rnd = (a, b) => a + Math.random() * (b - a);

    // ---- drogi
    const roads = {};
    for (const [name, pts] of Object.entries(lanes)) {
      const acc = [0];
      for (let i = 1; i < pts.length; i++) acc.push(acc[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
      roads[name] = { pts, acc, len: acc[acc.length - 1] };
    }
    function at(road, d) {
      const { pts, acc, len } = road;
      d = Math.min(Math.max(d, 0), len);
      let i = 1;
      while (i < pts.length - 1 && acc[i] < d) i++;
      const t = (d - acc[i - 1]) / (acc[i] - acc[i - 1]);
      return [pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * t, pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * t];
    }
    const depth = y => Math.min(1.25, Math.max(.36, .4 + .6 * (y - 756) / 189)); // im dalej, tym mniejsze

    const cars = [];
    for (const name of ['L', 'R']) {
      const kinds = sprites.filter(s => s.kind === 'car' && s.lane === name);
      const n = 6;
      for (let i = 0; i < n; i++) {
        cars.push({ road: roads[name], lane: name, sprite: kinds[(i * 2 + 1) % kinds.length], d: (i + rnd(-.18, .18)) * roads[name].len / n, v: name === 'L' ? 62 : 54 });
      }
    }
    cars.sort((a, b) => a.lane.localeCompare(b.lane));

    // auta na dalekim moście po lewej: same światełka i malutkie sylwetki
    const bridge = { pts: [[232, 653], [350, 641], [500, 635], [700, 637], [880, 640]] };
    bridge.acc = bridge.pts.reduce((a, p, i) => (a.push(i ? a[i - 1] + Math.hypot(p[0] - bridge.pts[i - 1][0], p[1] - bridge.pts[i - 1][1]) : 0), a), []);
    bridge.len = bridge.acc[bridge.acc.length - 1];
    const far = Array.from({ length: 9 }, (_, i) => ({ d: i * bridge.len / 9 + rnd(0, 50), dir: i % 2 ? 1 : -1, v: rnd(24, 40), c: ['#2b2233', '#8d2f3a', '#e9dcd2'][i % 3] }));

    // ---- łodzie (wszystkie płyną w prawo, lekko w dół, tak jak ich kilwater)
    const course = { jacht: [-300, 150, 15], zaglowka: [-150, 310, 9], motorowka: [-40, 190, 26] };
    const boats = sprites.filter(s => s.kind === 'boat').map((s, i) => {
      const [from, to, v] = course[s.name];
      return { s, from, to, v, dx: [0, 20, 40][i] };
    });
    const cover = sprites.find(s => s.kind === 'cover');

    const glints = [];
    for (const [x0, x1, y0, y1, n] of [[40, 700, 590, 640, 16], [330, 800, 690, 860, 46], [800, 1080, 690, 850, 16], [1340, 1610, 800, 890, 18], [1840, 1995, 800, 880, 8]]) {
      for (let i = 0; i < n; i++) glints.push({ x: rnd(x0, x1), y: rnd(y0, y1), w: rnd(8, 34), p: rnd(0, 7), v: rnd(.8, 2.2) });
    }

    // ---- światło
    const glowSprite = color => {
      const c = document.createElement('canvas'); c.width = c.height = 64;
      const g = c.getContext('2d'), r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
      r.addColorStop(0, color); r.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = r; g.fillRect(0, 0, 64, 64);
      return c;
    };
    const warm = glowSprite('rgba(255,214,150,1)'), red = glowSprite('rgba(255,60,60,1)'), pink = glowSprite('rgba(255,70,200,1)'),
      cyan = glowSprite('rgba(80,240,230,1)'), smokePuff = glowSprite('rgba(236,232,240,1)');
    function glow(img, x, y, rx, ry, a) {
      ctx.globalAlpha = a;
      ctx.drawImage(img, x - rx, y - ry, rx * 2, ry * 2);
      ctx.globalAlpha = 1;
    }
    const neons = [[pink, 1569, 708, 30, 52, 1.7], [cyan, 1490, 705, 52, 26, 1.1], [pink, 1330, 608, 46, 28, .8], [cyan, 1718, 632, 56, 34, 1.4],
      [warm, 1503, 863, 30, 22, 3.1], [warm, 1640, 817, 22, 16, 2.6]];

    function drawSprite(s) { ctx.drawImage(atlas, s.ax, 0, s.w, s.h, -s.w / 2, -s.h / 2, s.w, s.h); }

    function water(t) {
      ctx.globalCompositeOperation = 'lighter';
      ctx.fillStyle = '#ffd9b0';
      for (const g of glints) {
        const a = Math.sin(t * g.v + g.p);
        if (a <= 0) continue;
        ctx.globalAlpha = a * a * .34;
        ctx.fillRect(g.x + Math.sin(t * .5 + g.p) * 9 - g.w / 2, g.y, g.w, 2.4);
      }
      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = 'source-over';
    }

    function sail(t, dt) {
      for (const b of boats) {
        b.dx += b.v * dt;
        if (b.dx > b.to) b.dx = b.from;
        const x = b.s.x + b.s.w / 2 + b.dx, y = b.s.y + b.s.h / 2 + b.dx * .07 + Math.sin(t * 1.6 + b.from) * 1.2;
        const a = Math.max(0, Math.min(1, (b.dx - b.from) / 50, (b.to - b.dx) / 50));
        const stern = x - b.s.w * .4, keel = y + b.s.h * .36, long = 60 + b.v * 2.4;
        const g = ctx.createLinearGradient(stern, keel, stern - long, keel - long * .16);
        g.addColorStop(0, `rgba(255,244,236,${.55 * a})`); g.addColorStop(1, 'rgba(255,244,236,0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.moveTo(stern + 8, keel - 2); ctx.lineTo(stern - long, keel - long * .16 - 5); ctx.lineTo(stern - long, keel - long * .16 + 4); ctx.lineTo(stern + 8, keel + 4);
        ctx.fill();
        ctx.strokeStyle = g; ctx.lineWidth = 1.6; ctx.setLineDash([11, 8]); ctx.lineDashOffset = t * b.v * 1.6;
        ctx.beginPath(); ctx.moveTo(stern, keel + 6); ctx.lineTo(stern - long * .8, keel - long * .08); ctx.stroke();
        ctx.setLineDash([]);
        ctx.save();
        ctx.globalAlpha = a;
        ctx.translate(x, y);
        drawSprite(b.s);
        ctx.restore();
      }
    }

    function traffic(dt) {
      for (const c of far) {
        c.d = (c.d + c.v * c.dir * dt + bridge.len) % bridge.len;
        const [x, y] = at(bridge, c.d);
        const yy = y - 3 + (c.dir > 0 ? 2 : -2), a = Math.max(0, Math.min(1, c.d / 30, (bridge.len - c.d) / 30));
        ctx.globalAlpha = a;
        ctx.fillStyle = c.c;
        ctx.beginPath(); ctx.ellipse(x, yy - 1, 6.5, 2.8, 0, 0, 7); ctx.ellipse(x - c.dir, yy - 3, 3.5, 2.2, 0, 0, 7); ctx.fill();
        ctx.globalCompositeOperation = 'lighter';
        glow(c.dir > 0 ? warm : red, x + 6 * c.dir, yy, 6, 4, .85 * a);
        ctx.globalCompositeOperation = 'source-over';
      }
      for (const c of cars) {
        const [, y0] = at(c.road, c.d);
        c.d += c.v * depth(y0) * dt;
        if (c.d > c.road.len) c.d -= c.road.len;
        const [x, y] = at(c.road, c.d), [ax, ay] = at(c.road, c.d - 8), [bx, by] = at(c.road, c.d + 8);
        const s = c.sprite, heading = bx >= ax ? 1 : -1, own = s.dx >= 0 ? 1 : -1;
        const size = depth(y) / depth(s.y + s.h / 2);
        ctx.save();
        ctx.globalAlpha = Math.max(0, Math.min(1, c.d / 45, (c.road.len - c.d) / 45));
        ctx.translate(x, y);
        ctx.scale(heading * size, size);
        ctx.rotate(Math.atan2(by - ay, Math.abs(bx - ax)) - Math.atan2(s.dy, Math.abs(s.dx)));
        ctx.scale(own, 1);
        drawSprite(s);
        ctx.restore();
        // światła: białe z przodu dla jadących do nas, czerwone z tyłu dla odjeżdżających
        const l = Math.hypot(bx - ax, by - ay) || 1, side = c.lane === 'L' ? 1 : -1, r = 17 * depth(y);
        ctx.globalCompositeOperation = 'lighter';
        const fade = Math.max(0, Math.min(1, c.d / 45));
        glow(c.lane === 'L' ? warm : red, x + side * (bx - ax) / l * r, y + side * (by - ay) / l * r, r * .8, r * .55, .7 * fade);
        ctx.globalCompositeOperation = 'source-over';
      }
      ctx.save();
      ctx.translate(cover.x + cover.w / 2, cover.y + cover.h / 2);
      drawSprite(cover);
      ctx.restore();
    }

    function lights(t) {
      ctx.globalCompositeOperation = 'lighter';
      for (const [img, x, y, rx, ry, v] of neons) {
        const flicker = Math.sin(t * v * 2 + x) + Math.sin(t * v * 7.3 + y) * .35;
        glow(img, x, y, rx, ry, .16 + .14 * Math.max(-.6, flicker));
      }
      ctx.globalCompositeOperation = 'source-over';
    }

    function smoke(t) {
      for (let i = 0; i < 9; i++) {
        const age = (t * .16 + i / 9) % 1;
        const x = 996 + age * 62 + Math.sin(age * 9 + t * .9 + i) * 15 * age;
        const y = 560 - age * 190;
        const r = 6 + age * 30;
        glow(smokePuff, x, y, r, r * 1.25, .3 * Math.sin(Math.PI * age) * (1 - age * .4));
      }
    }

    // ---- kamera
    let targetX = 0, targetY = 0, camX = 0, camY = 0, lastInput = -1e9;
    if (matchMedia('(hover: hover) and (pointer: fine)').matches) {
      addEventListener('pointermove', e => {
        targetX = e.clientX / innerWidth * 2 - 1;
        targetY = e.clientY / innerHeight * 2 - 1;
        lastInput = performance.now();
      }, { passive: true });
    } else {
      addEventListener('deviceorientation', e => {
        if (e.gamma == null) return;
        targetX = Math.max(-1, Math.min(1, e.gamma / 18));
        targetY = Math.max(-1, Math.min(1, (e.beta - 45) / 25));
        lastInput = performance.now();
      }, { passive: true });
      addEventListener('touchmove', e => {
        targetX = e.touches[0].clientX / innerWidth * 2 - 1;
        lastInput = performance.now();
      }, { passive: true });
    }

    function place(zoom, x, y, k) {
      ctx.setTransform(k * zoom, 0, 0, k * zoom, k * (x - (zoom - 1) * W / 2), k * (y - (zoom - 1) * H / 2));
    }

    let last = 0, running = 0;
    function frame(now) {
      running = requestAnimationFrame(frame);
      const dt = Math.min((now - last) / 1000, .05) || .016;
      last = now;
      const t = now / 1000;
      const k = canvas.width / W;

      // gdy nikt nie rusza myszą ani telefonem, kamera sama powoli krąży
      const idle = now - lastInput > 2600;
      const gx = idle ? Math.sin(t * .42) * .9 : targetX, gy = idle ? Math.sin(t * .27) * .6 : targetY;
      camX += (gx - camX) * Math.min(1, dt * 2.4);
      camY += (gy - camY) * Math.min(1, dt * 2.4);
      const scroll = Math.min(1, Math.max(0, scrollY / (scene.offsetHeight || 1)));

      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      place(1.028, -camX * 15, -camY * 7 + scroll * 14, k);   // miasto, daleko
      ctx.drawImage(back, 0, 0, W, H);
      water(t);
      sail(t, dt);
      traffic(dt);
      lights(t);

      place(1.012, camX * 7, camY * 2, k);                    // szef i psy, blisko
      ctx.drawImage(front, 0, 0, W, FULL);
      smoke(t);
    }

    function size() {
      const dpr = Math.min(devicePixelRatio || 1, 2);
      canvas.width = Math.round(Math.min(scene.clientWidth * dpr, W));
      canvas.height = Math.round(canvas.width * FULL / W);
    }
    size();
    new ResizeObserver(size).observe(scene);

    // rysujemy tylko wtedy, gdy nagłówek widać
    new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting && !running) { last = performance.now(); running = requestAnimationFrame(frame); }
      if (!entry.isIntersecting && running) { cancelAnimationFrame(running); running = 0; }
    }).observe(scene);
    requestAnimationFrame(() => requestAnimationFrame(() => scene.classList.add('live')));
  }
})();
