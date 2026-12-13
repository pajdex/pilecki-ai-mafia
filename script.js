// Gwiazdki poziomu trudności na kartach misji
document.querySelectorAll('.level').forEach(el => {
  const level = Number(el.dataset.level);
  el.setAttribute('role', 'img');
  el.setAttribute('aria-label', `Poziom trudności: ${level} z 5`);
  el.innerHTML = [1, 2, 3, 4, 5]
    .map(i => `<svg class="${i <= level ? 'on' : ''}" aria-hidden="true"><use href="#star"/></svg>`)
    .join('');
});

// Poziom poszukiwania w pasku: jedna gwiazdka za każdą odwiedzoną sekcję
const wanted = document.querySelector('.wanted');
const stars = wanted.querySelectorAll('svg');
const counter = wanted.querySelector('.count');
const toast = document.querySelector('.toast');
let toastTimer;
const sections = [...document.querySelectorAll('[data-star]')];
let reached = 0;
function updateWanted() {
  const line = window.innerHeight * 0.6;
  const count = sections.filter(s => s.getBoundingClientRect().top < line).length;
  if (count <= reached) return;
  reached = count;
  stars.forEach((star, i) => star.classList.toggle('on', i < reached));
  wanted.setAttribute('aria-label', `Poziom poszukiwania: ${reached} z 5`);
  counter.textContent = `${reached}/5`;
  toast.textContent = reached === 5 ? 'Pięć gwiazdek. Całe miasto już wie.' : `Poziom poszukiwania: ${reached}`;
  toast.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove('show'), 1800);
}
window.addEventListener('scroll', updateWanted, { passive: true });
window.addEventListener('resize', updateWanted);
updateWanted();

// „Misja zaliczona”. Gdy href przycisku to prawdziwy link, po animacji otwiera się ta strona.
const dialog = document.querySelector('.passed');
const note = dialog.querySelector('p');
let timer;
document.querySelectorAll('.join').forEach(link => {
  link.addEventListener('click', event => {
    event.preventDefault();
    const href = link.getAttribute('href');
    dialog.showModal();
    if (href !== '#') {
      note.textContent = 'Nagroda: miejsce przy stole. Za chwilę otworzą się zapisy.';
      timer = setTimeout(() => window.location.assign(href), 2200);
    }
  });
});
dialog.addEventListener('close', () => clearTimeout(timer));
