'use strict';
const one = (selector, root = document) => root.querySelector(selector);
const all = (selector, root = document) => Array.from(root.querySelectorAll(selector));

document.documentElement.classList.add('js');
const menu = one('.menu');
function setMenu(open) {
  menu.setAttribute('aria-expanded', String(open));
  one('use', menu).setAttribute('href', open ? '#close' : '#hamb');
}
menu.onclick = () => setMenu(menu.getAttribute('aria-expanded') !== 'true');
document.addEventListener('click', e => {
  if (!menu.contains(e.target)) setMenu(false);
});
document.addEventListener('focusin', e => {
  if (!e.target.closest('header')) setMenu(false);
});
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && menu.getAttribute('aria-expanded') === 'true') {
    setMenu(false);
    menu.focus();
  }
});

// A mudança de enquadramento pede uma dissolução, sem alinhar à força os dois painéis.
const hero = one('#inicio');
const stage = one('.stage');
const range = one('.slider input');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const layer = one('.reveal');
const finalScene = one('img', layer);
function compare(value) {
  const fraction = value / 100;
  const opacity = Math.min(1, fraction * 2.4);
  layer.style.opacity = opacity;
  const edge = 112 - 124 * fraction;
  layer.style.maskImage = reduced.matches ? 'none' :
    'linear-gradient(90deg, transparent ' + (edge - 12) + '%, black ' + (edge + 12) + '%)';
  finalScene.style.transform = reduced.matches ? 'none' : 'translateX(' + (1 - fraction) * 3.5 + '%) scale(' + (1 + (1 - fraction) * 0.07) + ')';
  range.value = value;
  range.setAttribute('aria-valuetext', value === 0 ? 'Montagem' :
    value === 100 ? 'Ambiente pronto' : value + '% do ambiente pronto');
  range.parentElement.style.setProperty('--pct', fraction);
}
let pending = false;
function scrollFrame() {
  pending = false;
  if (reduced.matches) return;
  if (scrollY === 0) return compare(0);
  const travel = hero.offsetHeight - stage.offsetHeight;
  if (travel > 0) compare(Math.round(100 * Math.min(1, Math.max(0, -hero.getBoundingClientRect().top / travel))));
}
function requestFrame() {
  if (!pending) {
    pending = true;
    requestAnimationFrame(scrollFrame);
  }
}
function configureMotion() {
  hero.classList.toggle('scrollable', !reduced.matches);
  if (reduced.matches) compare(100);
  else requestFrame();
}
reduced.addEventListener('change', configureMotion);
configureMotion();
window.addEventListener('resize', requestFrame);
window.addEventListener('scroll', () => {
  if (!reduced.matches && (scrollY <= hero.offsetHeight || range.value !== '100')) requestFrame();
}, {passive: true});
range.oninput = () => compare(range.valueAsNumber);
all('[data-value]').forEach(button => button.onclick = () => compare(Number(button.dataset.value)));

// O diálogo nativo mantém o foco dentro da galeria e devolve-o ao fechar.
const dialogue = one('dialog');
const screen = one('.screen');
const enlarged = one('img', screen);
const [prev, next] = all('button', screen);
const thumbs = one('.thumbs');
let photos = [], index = 0, trigger;
function selectPhoto(position) {
  index = (position + photos.length) % photos.length;
  const photo = photos[index];
  enlarged.src = photo.src;
  enlarged.alt = photo.alt;
  one('.caption').textContent = photo.alt;
  all('button', thumbs).forEach((item,i) => item.setAttribute('aria-current', String(i === index)));
  thumbs.children[index].scrollIntoView({block:'nearest', inline:'nearest'});
}
function openGallery(anchor) {
  trigger = anchor;
  const photo = one('img', anchor);
  const article = anchor.closest('article') || all('article').find(card =>
    all('img', card).some(img => img.src === photo.src));
  photos = all('img', article);
  one('#gallery-title').textContent = one('h3', article).textContent;
  const contact = one('.category-link', article);
  one('.viewer a').href = contact.href;
  one('.viewer a span').textContent = contact.textContent;
  thumbs.replaceChildren(...photos.map((img,i) => {
    const button = document.createElement('button');
    if (i > 0 && photos[i - 1].dataset.set !== img.dataset.set) button.classList.add("separate");
    button.append(img.cloneNode(), makeBeam());
    button.onclick = () => selectPhoto(i);
    return button;
  }));
  prev.hidden = next.hidden = thumbs.hidden = photos.length < 2;
  illuminate(null);
  dialogue.showModal();
  selectPhoto(photos.findIndex(img => img.src === photo.src));
}
if (dialogue.showModal) {
  all('[data-photo],[data-zoom]').forEach(anchor => {
    anchor.onclick = e => {
      if (e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
      e.preventDefault();
      openGallery(anchor);
    };
  });
}
one('.bar button').onclick = () => dialogue.close();
dialogue.onclose = () => trigger.focus({preventScroll:true});
prev.onclick = () => selectPhoto(index - 1);
next.onclick = () => selectPhoto(index + 1);
dialogue.onkeydown = e => {
  if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
    e.preventDefault();
    selectPhoto(index + (e.key === 'ArrowLeft' ? -1 : 1));
  }
};
let startTouch;
screen.ontouchstart = e => { startTouch = e.touches.length === 1 ? e.touches[0] : null; };
screen.ontouchend = e => {
  if (!startTouch) return;
  const end = e.changedTouches[0];
  const dx = end.clientX - startTouch.clientX;
  if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(end.clientY - startTouch.clientY)) {
    selectPhoto(index + (dx < 0 ? 1 : -1));
  }
  startTouch = null;
};

const states = all('.cabinet .zoom');
const toggles = all('.switch button');
function cabinet(active) {
  states.forEach((state,i) => {
    state.hidden = active !== i;
    toggles[i].setAttribute('aria-pressed', String(i === active));
  });
}
toggles.forEach((button,i) => button.onclick = () => cabinet(i));
cabinet(0);

// Nenhum dado sai do navegador até o visitante abrir o link de revisão.
const form = one('form');
const steps = all('fieldset', form);
const review = one('.review');
const back = one('.back');
const submit = one('[type=submit]');
let current = 0;
function showStep(n, focus = true) {
  current = n;
  const last = n === steps.length;
  one("#privacidade").hidden = n < 3;
  steps.forEach((field,i) => {
    field.hidden = field.disabled = i !== n;
  });
  back.hidden = n === 0;
  submit.hidden = last;
  review.hidden = !last;
  one('.progress span').textContent = last ? 'Revisão' : 'Etapa ' + (n + 1) + ' de 4';
  one('progress').value = Math.min(n + 1, steps.length);
  one('span',submit).textContent = n === 3 ? 'Revisar mensagem' : 'Continuar';
  if (focus) {
    const heading = last ? one('h3', review) : one('legend',steps[n]);
    heading.tabIndex = -1;
    heading.focus({preventScroll:true});
    if (heading.getBoundingClientRect().top < 0 || form.getBoundingClientRect().bottom > innerHeight) {
      form.scrollIntoView({block:'start'});
    }
  }
}
form.onsubmit = event => {
  event.preventDefault();
  if (current === steps.length) return;
  if (current === steps.length - 1) {
    steps.forEach(step => step.disabled = false);
    const lines = ['Olá, Bello Lar! Quero conversar sobre um projeto de móveis sob medida.', ''];
    for (const [name, value] of new FormData(form)) {
      if (value.trim()) lines.push(name + ': ' + value.trim());
    }
    const message = lines.join('\n');
    one('p', review).textContent = message;
    one('a', review).href = 'https://wa.me/5511963344769?text=' + encodeURIComponent(message);
  }
  showStep(current + 1);
};
back.onclick = () => showStep(current - 1);
showStep(0,false);
form.hidden = false;
all('.enhanced').forEach(item => item.classList.remove('enhanced'));

const float = one('.float');
const inView = new Set();
const visibility = new IntersectionObserver(entries => {
  for (const entry of entries) {
    if (entry.isIntersecting) inView.add(entry.target);
    else inView.delete(entry.target);
  }
  float.hidden = inView.size !== 0;
});
all('#inicio,#projeto,.end,footer').forEach(section => visibility.observe(section));

// Em telas estreitas, recolher o atalho se ele cobrir texto ou controles.
let clearance;
function watchCorner() {
  clearance?.disconnect();
  float.classList.remove('covered');
  if (innerWidth > 1200) return;
  const occupied = new Set();
  const margin = '-' + Math.max(0, innerHeight - 82) + 'px 0px 0px -' + Math.max(0, innerWidth - 78) + 'px';
  clearance = new IntersectionObserver(entries => {
    for (const item of entries) {
      if (item.isIntersecting) occupied.add(item.target);
      else occupied.delete(item.target);
    }
    float.classList.toggle('covered', occupied.size > 0);
  }, {rootMargin:margin});
  all('main p,main h2,main h3,main .line,figcaption,.zoom span,.switch,video,.quality ul,main summary,main li,main dl')
    .forEach(element => clearance.observe(element));
}


// Uma única passagem de luz. O SVG usa o perímetro real, inclusive na foto horizontal.
function makeBeam() {
  const ns = 'http://www.w3.org/2000/svg';
  const beam = document.createElementNS(ns, 'svg');
  beam.setAttribute('class','beam');
  beam.setAttribute('aria-hidden','true');
  beam.setAttribute('focusable','false');
  for (let i = 0; i < 3; i++) {
    const edge = document.createElementNS(ns,'rect');
    edge.setAttribute('pathLength','100');
    beam.append(edge);
  }
  return beam;
}

let litCard = null;
function illuminate(card) {
  if (dialogue.open || reduced.matches || document.hidden) card = null;
  if (card === litCard) return;
  litCard?.classList.remove('lit');
  litCard = card;
  if (!card) return;
  const frame = one('.print', card) || card;
  if (!one('.beam', frame)) frame.append(makeBeam());
  card.classList.add('lit');
}

function setupPhotoMotion() {
  const cards = all('.cover, .zoom');
  const pointer = matchMedia('(hover:hover) and (pointer:fine)');
  let center, viewport, resizeFrame;

  for (const card of cards) {
    card.addEventListener('pointerenter', e => {
      if (pointer.matches && e.pointerType !== 'touch') illuminate(card);
    });
    card.addEventListener('pointerleave', () => {
      if (litCard === card) illuminate(one('.cover:focus-visible, .zoom:focus-visible'));
    });
    card.addEventListener('focus', () => {
      if (card.matches(':focus-visible')) illuminate(card);
    });
    card.addEventListener('blur', () => {
      if (litCard === card) illuminate(null);
    });
  }

  function observe() {
    center?.disconnect();
    viewport?.disconnect();
    illuminate(null);
    if (reduced.matches || document.hidden || !('IntersectionObserver' in window)) return;
    viewport = new IntersectionObserver(entries => {
      if (entries.some(e => !e.isIntersecting && e.target === litCard)) illuminate(null);
    });
    cards.forEach(card => viewport.observe(card));
    if (pointer.matches) return;

    // Os pontos em alturas alternadas separam as fotos da mesma linha sem capturar gestos.
    const inset = Math.max(0, Math.round(innerHeight / 2) - 31);
    center = new IntersectionObserver(entries => {
      if (one('.cover:focus-visible, .zoom:focus-visible')) return;
      const candidates = entries.filter(e => e.isIntersecting && e.boundingClientRect.height);
      const distance = e => Math.abs(e.boundingClientRect.top - innerHeight / 2);
      candidates.sort((a,b) => distance(a) - distance(b));
      if (candidates.length) illuminate(candidates[0].target.closest('a'));
    }, {rootMargin:'-' + inset + 'px 0px'});
    for (const card of cards) {
      let point = one('.light-point',card);
      if (!point) {
        point = document.createElement('i');
        point.className = 'light-point';
        point.setAttribute('aria-hidden','true');
        (one('.print',card) || card).append(point);
      }
      center.observe(point);
    }
  }
  reduced.addEventListener('change',observe);
  pointer.addEventListener('change',observe);
  document.addEventListener('visibilitychange',observe);
  window.addEventListener('resize', () => {
    cancelAnimationFrame(resizeFrame);
    resizeFrame = requestAnimationFrame(observe);
  });
  observe();
}
// As medições das fotos e do botão flutuante só interessam perto do portfólio.
function enablePortfolio() {
  watchCorner();
  window.addEventListener('resize', watchCorner);
  setupPhotoMotion();
}
const upcoming = new IntersectionObserver(entries => {
  if (!entries.some(entry => entry.isIntersecting)) return;
  upcoming.disconnect();
  enablePortfolio();
}, {rootMargin:'240px 0px'});
all('main > section:not(#inicio)').forEach(section => upcoming.observe(section));

// Interface local para integrações futuras. Sem fila, identificadores ou envio.
// Consumir apenas após configurar consentimento. Nunca encaminhar o objeto DOM.
function signalCommerce(event, section) {
  window.dispatchEvent(new CustomEvent('bellolar:commerce', {
    detail: Object.freeze({event, section})
  }));
}
let started = false;
form.addEventListener('input', () => {
  if (started) return;
  started = true;
  signalCommerce('smart_project_start', 'projeto');
});
form.addEventListener('submit', () => {
  if (!review.hidden) signalCommerce('smart_project_complete', 'projeto');
});
document.addEventListener('click', e => {
  const link = e.target.closest('a');
  if (!link) return;
  const section = link.closest('section')?.id ||
    (link.closest('dialog') ? 'galeria' : link.closest('footer') ? 'rodape' : 'flutuante');
  const whatsapp = link.hostname === 'wa.me';
  const email = link.protocol === 'mailto:';
  if (whatsapp || email || link.matches('.btn, .social, .line')) {
    signalCommerce('cta_click', section);
  }
  if (whatsapp) signalCommerce('whatsapp_click', section);
  if (email) signalCommerce('email_click', section);
  if (link.hasAttribute('data-quote')) signalCommerce('quote_request_click', section);
});
