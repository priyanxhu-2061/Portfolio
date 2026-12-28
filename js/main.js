import Lenis from 'lenis';

const root = document.documentElement;
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

/* Smooth scrolling. Skipped for people who ask for less motion. */
let lenis;
if (!reduced) {
  lenis = new Lenis({ lerp: 0.11, anchors: true });
  const raf = (t) => { lenis.raf(t); requestAnimationFrame(raf); };
  requestAnimationFrame(raf);
}

/* The hero stays pinned while --p runs from 0 to 1: the name parts, the photo steps back,
   and --q brings the next line in. The CSS does the rest. */
const hero = document.querySelector('.hero');
const pin = hero.querySelector('.pin');
pin.append(hero.querySelector('.line'));
const part = (v, from, to) => Math.min(1, Math.max(0, (v - from) / (to - from)));
function heroScroll() {
  const v = scrollY / (hero.offsetHeight - pin.offsetHeight);
  hero.style.setProperty('--p', part(v, 0.04, 0.6).toFixed(4));
  hero.style.setProperty('--q', part(v, 0.42, 0.72).toFixed(4));
  hero.classList.toggle('gone', v > 0.3);
}
addEventListener('scroll', heroScroll, { passive: true });
addEventListener('resize', heroScroll);
heroScroll();

/* Headings and list items pop in as they arrive */
if (!reduced) {
  const pops = document.querySelectorAll(
    'main h2, .statement, .about-cols, .fields li, .skill-list li, .project-list li, .more, .edu-list li, .stats div, .contact-form > :not(.form-status), .socials');
  const seen = new IntersectionObserver((entries) => {
    entries.filter((e) => e.isIntersecting).forEach((e, i) => {
      e.target.style.setProperty('--d', `${Math.min(i, 5) * 0.08}s`);
      e.target.classList.add('in');
      seen.unobserve(e.target);
    });
  });
  pops.forEach((el) => { el.classList.add('pop'); seen.observe(el); });
}

/* Mobile menu */
const nav = document.getElementById('nav');
const btn = document.querySelector('.menu-btn');
function setMenu(open) {
  nav.classList.toggle('open', open);
  btn.setAttribute('aria-expanded', open);
  btn.textContent = open ? 'Close' : 'Menu';
  document.getElementById('main').inert = open;
  if (open) lenis?.stop(); else lenis?.start();
}
btn.addEventListener('click', () => setMenu(!nav.classList.contains('open')));
// Capture phase: the page must be scrollable again before the smooth scroller sees the click.
nav.addEventListener('click', (e) => { if (e.target.closest('a') && nav.classList.contains('open')) setMenu(false); }, true);
addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && nav.classList.contains('open')) { setMenu(false); btn.focus(); }
});
matchMedia('(max-width: 900px)').addEventListener('change', () => { if (nav.classList.contains('open')) setMenu(false); });

/* The nav steps aside while reading down and returns on the way up */
let lastY = scrollY;
addEventListener('scroll', () => {
  if (Math.abs(scrollY - lastY) < 6) return;
  root.classList.toggle('nav-away', scrollY > lastY && scrollY > 120);
  lastY = scrollY;
}, { passive: true });

/* Mark the current section in the nav */
const spy = new IntersectionObserver((entries) => {
  for (const e of entries) {
    const link = nav.querySelector(`a[href="#${e.target.id}"]`);
    if (e.isIntersecting) link?.setAttribute('aria-current', 'true');
    else link?.removeAttribute('aria-current');
  }
}, { rootMargin: '-50% 0px -50% 0px' });
document.querySelectorAll('main > section').forEach((s) => spy.observe(s));

/* Skill bars draw in once */
const skills = document.querySelector('.skill-list');
new IntersectionObserver(([e], o) => {
  if (e.isIntersecting) { skills.classList.add('in'); o.disconnect(); }
}, { threshold: 0.25 }).observe(skills);

/* Contact form: send with fetch so the visitor stays on the page */
const form = document.querySelector('.contact-form');
const status = form.querySelector('.form-status');
form.addEventListener('submit', async (e) => {
  e.preventDefault();
  const button = form.querySelector('button');
  button.disabled = true;
  status.textContent = 'Sending…';
  try {
    const res = await fetch(form.action, { method: 'POST', body: new FormData(form), headers: { Accept: 'application/json' } });
    if (!res.ok) throw new Error(res.status);
    form.reset();
    status.textContent = 'Message sent successfully!';
  } catch {
    status.textContent = 'The message was not sent. Check your connection and try again.';
  }
  button.disabled = false;
});

/* The 3D object is decoration: if WebGL is missing, the page works without it. */
import('./object.js?v=3').then((m) => m.start({ reduced })).catch((err) => console.warn('3D object not shown:', err));
