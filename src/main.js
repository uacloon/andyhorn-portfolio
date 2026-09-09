import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { media, contact } from './settings.js';

gsap.registerPlugin(ScrollTrigger);
ScrollTrigger.config({ ignoreMobileResize: true });
const scenes = [...document.querySelectorAll('.scene')];
const chapterLinks = [...document.querySelectorAll('.chapter-track a')];
const names = ['INTRODUCTION', 'PHOTO & VIDEO', 'CREATIVE DIRECTION', 'AI VISUALS', 'DIGITAL PRODUCTS', 'LET’S CONNECT'];
const progressBar = document.querySelector('.progress > div');
const counter = document.querySelector('#chapter-current');
const chapterName = document.querySelector('#chapter-name');
const dialog = document.querySelector('#contact-dialog');
let trigger;
let active = -1;

document.querySelector('#year').textContent = new Date().getFullYear();
document.querySelectorAll('[data-contact]').forEach(button => {
  const value = contact[button.dataset.contact];
  if (value) {
    const link = document.createElement('a');
    link.href = button.dataset.contact === 'email' ? 'mailto:' + value : value;
    link.innerHTML = button.innerHTML;
    button.replaceWith(link);
  } else {
    button.addEventListener('click', () => dialog.showModal());
  }
});
dialog.addEventListener('click', event => {
  if (event.target === dialog) dialog.close();
});

// Empty slots remain self-contained CSS compositions. Real assets are opt-in.
document.querySelectorAll('[data-media]').forEach(slot => {
  const item = media[slot.dataset.media];
  if (!item?.src) return;
  let element;
  if (item.type === 'video') {
    element = document.createElement('video');
    element.muted = true;
    element.autoplay = !matchMedia('(prefers-reduced-motion: reduce)').matches;
    element.loop = true;
    element.playsInline = true;
    element.preload = 'none';
    if (item.poster) element.poster = item.poster;
    // Delay the source until the scene is near the current chapter.
    element.dataset.src = item.src;
  } else {
    element = document.createElement('picture');
    for (const format of ['avif', 'webp']) {
      if (!item[format]) continue;
      const source = document.createElement('source');
      source.type = 'image/' + format;
      source.srcset = item[format];
      element.append(source);
    }
    const image = document.createElement('img');
    image.src = item.src;
    image.alt = item.alt || '';
    image.width = item.width || 1200;
    image.height = item.height || 1600;
    image.loading = slot.closest('.intro') ? 'eager' : 'lazy';
    image.decoding = 'async';
    element.append(image);
  }
  slot.replaceChildren(element);
  slot.classList.add('has-media');
});

function setChapter(index, animated = false) {
  if (active === index) return;
  active = index;
  counter.textContent = String(index + 1).padStart(2, '0');
  chapterName.textContent = names[index];
  chapterLinks.forEach((link, i) => {
    if (i === index) link.setAttribute('aria-current', 'step');
    else link.removeAttribute('aria-current');
  });
  scenes.forEach((scene, i) => {
    if (animated) {
      scene.inert = i !== index;
      scene.setAttribute('aria-hidden', String(i !== index));
    }
    scene.querySelectorAll('video').forEach(video => {
      if (Math.abs(i - index) <= 1 && video.dataset.src) {
        video.src = video.dataset.src;
        delete video.dataset.src;
      }
      if (i === index && !matchMedia('(prefers-reduced-motion: reduce)').matches) video.play().catch(() => {});
      else video.pause();
    });
  });
}

const match = gsap.matchMedia();
match.add('(prefers-reduced-motion: no-preference) and (min-height: 620px)', () => {
  document.documentElement.classList.add('is-animated');
  active = -1;
  const layers = scenes.map(scene => [...scene.querySelectorAll('[data-depth]')]);
  const copies = scenes.map(scene => scene.querySelector('.scene-copy'));
  const render = progress => {
    const position = Math.min(5, progress * 5.65);
    const nearest = Math.min(5, Math.max(0, Math.floor(position + 0.5)));
    setChapter(nearest, true);
    gsap.set(progressBar, { scaleX: progress });
    scenes.forEach((scene, index) => {
      const offset = position - index;
      // Explicit bounds prevent past scenes from reappearing on the final screen.
      const visible = Math.abs(offset) < 0.95 && !(position >= 5 && index !== 5);
      gsap.set(scene, {
        autoAlpha: visible ? Math.max(0, 1 - Math.abs(offset) * 1.1) : 0,
        xPercent: -offset * (index % 2 ? 18 : -12),
        yPercent: -offset * 9,
        scale: 1 + offset * 0.24,
        rotation: offset * (index % 2 ? -2 : 2),
        pointerEvents: nearest === index ? 'auto' : 'none',
      });
      // Only one text layer is ever visible, including during crossfades.
      gsap.set(copies[index], { autoAlpha: nearest === index ? 1 : 0 });
      if (visible) layers[index].forEach(layer => {
        const depth = Number(layer.dataset.depth);
        gsap.set(layer, { x: -offset * 70 * depth, y: -offset * 40 * depth, scale: 1 + offset * 0.1 * depth });
      });
    });
  };
  trigger = ScrollTrigger.create({
    trigger: '#story', start: 'top top', end: 'bottom bottom',
    onUpdate: self => render(self.progress),
    onRefresh: self => render(self.progress),
    invalidateOnRefresh: true,
  });
  render(trigger.progress);
  const goTo = hash => {
    const index = scenes.findIndex(scene => '#' + scene.id === hash);
    if (index < 0) return;
    window.scrollTo({ top: trigger.start + (trigger.end - trigger.start) * index / 5.65, behavior: 'instant' });
    ScrollTrigger.update();
    render(trigger.progress);
  };
  const navigate = event => {
    const link = event.target.closest('a[href^="#"]');
    if (!link || !scenes.some(scene => '#' + scene.id === link.hash)) return;
    event.preventDefault();
    goTo(link.hash);
    history.replaceState(null, '', link.hash);
    const heading = document.querySelector(link.hash + ' h1, ' + link.hash + ' h2');
    heading.setAttribute('tabindex', '-1');
    heading.focus({ preventScroll: true });
  };
  const onHash = () => goTo(location.hash);
  document.addEventListener('click', navigate);
  window.addEventListener('hashchange', onHash);
  if (location.hash) requestAnimationFrame(onHash);
  return () => {
    trigger?.kill();
    trigger = undefined;
    document.removeEventListener('click', navigate);
    window.removeEventListener('hashchange', onHash);
    document.documentElement.classList.remove('is-animated');
    scenes.forEach(scene => {
      scene.inert = false;
      scene.removeAttribute('aria-hidden');
      gsap.set([scene, ...scene.querySelectorAll('[data-depth], .scene-copy')], { clearProps: 'all' });
    });
    active = -1;
  };
});

// Normal document flow is the baseline: accessible with reduced motion or no JS.
const observer = new IntersectionObserver(entries => {
  if (document.documentElement.classList.contains('is-animated')) return;
  const visible = entries.filter(entry => entry.isIntersecting).sort((a, b) => b.intersectionRatio - a.intersectionRatio);
  if (visible.length) {
    const index = scenes.indexOf(visible[0].target);
    setChapter(index);
    gsap.set(progressBar, { scaleX: (index + 1) / scenes.length });
  }
}, { threshold: [0.25, 0.5, 0.75] });
scenes.forEach(scene => observer.observe(scene));
const refresh = () => ScrollTrigger.refresh();
window.addEventListener('load', refresh);
const cleanup = () => {
  match.revert();
  observer.disconnect();
  window.removeEventListener('load', refresh);
};
if (import.meta.hot) import.meta.hot.dispose(cleanup);
