// Efekty: ekran ładowania, wejścia przy przewijaniu, paralaksa, kursor i dotyk.
// Przy „ogranicz ruch” nic z tego się nie uruchamia.
(() => {
  const root = document.documentElement;
  if (!root.classList.contains('fx')) return;

  const $$ = selector => [...document.querySelectorAll(selector)];
  const finePointer = matchMedia('(hover: hover) and (pointer: fine)').matches;

  // Ekran ładowania (klik lub klawisz pomija)
  const loader = document.querySelector('.loader');
  const bar = loader.querySelector('i');
  const pct = loader.querySelector('b');
  const started = performance.now();
  let loaded = false;
  function finishLoading() {
    if (loaded) return;
    loaded = true;
    root.classList.remove('loading');
    loader.classList.add('done');
    setTimeout(() => loader.remove(), 700);
  }
  (function progress(now) {
    if (loaded) return;
    const t = Math.min(Math.max((now - started) / 1500, 0), 1);
    bar.style.transform = `scaleX(${t})`;
    pct.textContent = `${Math.round(t * 100)}%`;
    if (t < 1) requestAnimationFrame(progress); else setTimeout(finishLoading, 200);
  })(started);
  setTimeout(finishLoading, 2500); // np. gdy karta jest w tle
  loader.addEventListener('click', finishLoading);
  addEventListener('keydown', finishLoading, { once: true });

  // Wejścia elementów przy przewijaniu
  const revealed = $$('h2:not(.passed h2), .family-text, .panels li, .card, .poster, .boss-text, .rules li, .faq details, .final .btn');
  const observer = new IntersectionObserver(entries => {
    entries.filter(e => e.isIntersecting).forEach((entry, i) => {
      entry.target.style.setProperty('--delay', `${i * 90}ms`);
      entry.target.classList.add('in');
      observer.unobserve(entry.target);
    });
  }, { threshold: 0.12 });
  revealed.forEach(el => { el.classList.add('reveal'); observer.observe(el); });

  // Paralaksa miasta: powolny ruch „kamery” za myszą i przy przewijaniu
  const hero = document.querySelector('.hero');
  const layers = $$('.hero [data-depth]');
  let px = 0, targetX = 0, frame = 0;
  function parallax() {
    frame = 0;
    px += (targetX - px) * 0.028;
    const scroll = Math.min(scrollY, hero.offsetHeight);
    layers.forEach(layer => {
      const depth = Number(layer.dataset.depth);
      const x = -px * depth * 1.3;
      const y = scroll * Math.max(0, 40 - depth) / 260; // dalsze warstwy zostają w tyle
      layer.style.translate = `${x.toFixed(2)}px ${y.toFixed(2)}px`;
    });
    if (Math.abs(targetX - px) > 0.001) queueParallax();
  }
  function queueParallax() { if (!frame) frame = requestAnimationFrame(parallax); }
  addEventListener('scroll', queueParallax, { passive: true });
  if (finePointer) {
    addEventListener('pointermove', e => { targetX = e.clientX / innerWidth - 0.5; queueParallax(); }, { passive: true });
  }

  // Płótno na ślad kursora i iskry
  const canvas = document.querySelector('.trail');
  const ctx = canvas.getContext('2d');
  let trail = [], sparks = [], drawing = 0;
  function resize() {
    const dpr = Math.min(devicePixelRatio || 1, 2);
    canvas.width = innerWidth * dpr;
    canvas.height = innerHeight * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  resize();
  addEventListener('resize', resize);

  function draw(now) {
    ctx.clearRect(0, 0, innerWidth, innerHeight);
    ctx.lineCap = 'round';
    trail = trail.filter(p => now - p.t < 260);
    for (let i = 1; i < trail.length; i++) {
      const life = 1 - (now - trail[i].t) / 260;
      for (const [width, color, alpha] of [[14, '#ff3d8b', 0.22], [4, '#ffd166', 0.9]]) {
        ctx.globalAlpha = Math.max(life, 0) * alpha;
        ctx.strokeStyle = color;
        ctx.lineWidth = width * life;
        ctx.beginPath();
        ctx.moveTo(trail[i - 1].x, trail[i - 1].y);
        ctx.lineTo(trail[i].x, trail[i].y);
        ctx.stroke();
      }
    }
    sparks = sparks.filter(s => now - s.t < 600);
    for (const s of sparks) {
      const age = Math.max(now - s.t, 0) / 600;
      const dist = s.speed * (1 - (1 - age) ** 3);
      ctx.globalAlpha = 1 - age;
      ctx.strokeStyle = s.color;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(s.x + Math.cos(s.a) * dist, s.y + Math.sin(s.a) * dist);
      ctx.lineTo(s.x + Math.cos(s.a) * (dist + 10 * (1 - age)), s.y + Math.sin(s.a) * (dist + 10 * (1 - age)));
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
    drawing = trail.length || sparks.length ? requestAnimationFrame(draw) : 0;
  }
  function wake() { if (!drawing) drawing = requestAnimationFrame(draw); }

  // Iskry po kliknięciu i dotknięciu
  addEventListener('pointerdown', e => {
    const t = performance.now();
    for (let i = 0; i < 12; i++) {
      sparks.push({ x: e.clientX, y: e.clientY, t, a: i * Math.PI / 6, speed: 34 + Math.random() * 30, color: ['#ff3d8b', '#ffd166', '#ff9a3c'][i % 3] });
    }
    wake();
  }, { passive: true });

  if (!finePointer) return;

  // Celownik zamiast kursora
  const reticle = document.querySelector('.reticle');
  const dialog = document.querySelector('.passed');
  root.classList.add('aim');
  addEventListener('pointermove', e => {
    if (e.pointerType === 'touch') return;
    reticle.style.translate = `${e.clientX}px ${e.clientY}px`;
    reticle.classList.add('visible');
    reticle.classList.toggle('lock', Boolean(e.target.closest('a, button, summary, .card, .poster')));
    trail.push({ x: e.clientX, y: e.clientY, t: performance.now() });
    wake();
  }, { passive: true });
  root.addEventListener('pointerleave', () => reticle.classList.remove('visible'));
  // Okno modalne leży nad całą stroną, więc celownik przenosi się do środka
  $$('.join').forEach(link => link.addEventListener('click', () => dialog.append(canvas, reticle)));
  dialog.addEventListener('close', () => document.body.append(canvas, reticle));

  // Karty misji i plakat przechylają się w 3D za kursorem
  $$('.card, .poster').forEach(card => {
    card.addEventListener('pointermove', e => {
      const box = card.getBoundingClientRect();
      const x = (e.clientX - box.left) / box.width;
      const y = (e.clientY - box.top) / box.height;
      card.style.transform = `perspective(800px) rotateX(${(0.5 - y) * 12}deg) rotateY(${(x - 0.5) * 14}deg) scale(1.03)`;
      card.style.setProperty('--mx', `${x * 100}%`);
      card.style.setProperty('--my', `${y * 100}%`);
    });
    card.addEventListener('pointerleave', () => { card.style.transform = ''; });
  });
})();
