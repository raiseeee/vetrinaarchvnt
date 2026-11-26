const sel = { categoria: new Set(), marca: new Set(), taglia: new Set(), colore: new Set() };
let prodotti = [];
const $ = id => document.getElementById(id);
const cap = s => s.charAt(0).toUpperCase() + s.slice(1);
const lista = v => (Array.isArray(v) ? v : v ? [v] : []).map(x => String(x).trim()).filter(Boolean);
const low = v => lista(v).map(x => x.toLowerCase());
const locale = ['file:', ''].includes(location.protocol) || location.hostname === 'localhost';

fetch('/api/prodotti')
  .then(r => r.ok ? r.json() : Promise.reject(r.status))
  .catch(err => { if (locale) return PRODOTTI; $('vuoto').hidden = false; $('vuoto').textContent = 'Errore nel caricamento degli articoli.'; return []; })
  .then(d => { prodotti = d; creaFiltri(); disegna(); });

function ordina(a, b) {
  const o = ['xxs','xs','s','m','l','xl','xxl'], ia = o.indexOf(a), ib = o.indexOf(b);
  if (ia > -1 && ib > -1) return ia - ib;
  return a.localeCompare(b, 'it', { numeric: true });
}

function creaFiltri() {
  const uniq = f => [...new Set(prodotti.flatMap(p => low(p[f])))].sort((a, b) => a.localeCompare(b, 'it'));
  chips('categorie', uniq('categoria'), 'categoria');
  chips('marche', uniq('marca'), 'marca');
  chips('taglie', [...new Set(prodotti.flatMap(p => low(p.taglie)))].sort(ordina), 'taglia');
  chips('colori', uniq('colore'), 'colore');
  $('reset').onclick = () => { Object.values(sel).forEach(s => s.clear()); aggiorna(); };
}

function chips(box, valori, chiave) {
  $(box).parentElement.hidden = valori.length < 2;   // un filtro con una sola scelta non serve
  valori.forEach(v => {
    const b = document.createElement('button');
    b.className = 'chip'; b.textContent = v.length <= 3 ? v.toUpperCase() : cap(v);
    b.dataset.v = v; b.dataset.k = chiave; b.setAttribute('aria-pressed', 'false');
    b.onclick = () => { sel[chiave].has(v) ? sel[chiave].delete(v) : sel[chiave].add(v); aggiorna(); };
    $(box).append(b);
  });
}

function aggiorna() {
  document.querySelectorAll('.chip').forEach(b => b.setAttribute('aria-pressed', sel[b.dataset.k].has(b.dataset.v)));
  $('reset').hidden = !Object.values(sel).some(s => s.size);
  disegna();
}

const ok = (set, valori) => !set.size || valori.some(x => set.has(x));
function passa(p) {
  return ok(sel.categoria, low(p.categoria)) && ok(sel.marca, low(p.marca)) &&
         ok(sel.taglia, low(p.taglie)) && ok(sel.colore, low(p.colore));
}

function disegna() {
  const visibili = prodotti.filter(passa);
  $('count').textContent = visibili.length + (visibili.length === 1 ? ' articolo' : ' articoli');
  if (prodotti.length === 0 && $('vuoto').textContent) { /* errore già mostrato */ }
  else {
    $('vuoto').hidden = visibili.length > 0;
    $('vuoto').textContent = prodotti.length ? 'Nessun articolo con questi filtri. Prova a toglierne qualcuno.' : 'Nessun articolo disponibile al momento.';
  }
  const g = $('griglia'); g.replaceChildren();
  visibili.forEach(p => {
    const card = document.createElement('article'); card.className = 'card';
    const foto = lista(p.foto).map(f => /^https?:/.test(f) ? f : 'images/' + f);
    if (foto.length) card.append(carosello(foto, p.titolo || 'Articolo'));
    else {
      const n = document.createElement('div'); n.className = 'nofoto'; n.textContent = 'Foto in arrivo';
      card.append(n);
    }
    const info = document.createElement('div'); info.className = 'info';
    const add = (tag, txt, cls) => { if (!txt) return; const e = document.createElement(tag); e.textContent = txt; if (cls) e.className = cls; info.append(e); };
    add('h2', p.titolo);
    add('p', p.prezzo != null && p.prezzo !== '' ? (typeof p.prezzo === 'number' ? '€ ' + p.prezzo.toFixed(2).replace('.', ',') : p.prezzo) : '', 'prezzo');
    add('p', p.descrizione);
    add('p', [lista(p.colore).map(cap).join(', '), lista(p.taglie).length ? 'Taglia ' + lista(p.taglie).join(', ') : ''].filter(Boolean).join(' · '), 'tag');
    if (info.children.length) card.append(info);
    g.append(card);
  });
}

function carosello(foto, alt) {
  let i = 0;
  const box = document.createElement('div'); box.className = 'slide';
  const img = document.createElement('img'); img.className = 'foto'; img.loading = 'lazy'; img.alt = alt;
  const mostra = () => { img.src = foto[i]; if (cnt) cnt.textContent = (i + 1) + '/' + foto.length; };
  box.append(img);
  let cnt = null;
  if (foto.length > 1) {
    cnt = document.createElement('span'); cnt.className = 'cnt'; box.append(cnt);
    [['‹', -1, 'prev'], ['›', 1, 'next']].forEach(([t, d, c]) => {
      const b = document.createElement('button'); b.className = 'nav ' + c; b.textContent = t;
      b.setAttribute('aria-label', d < 0 ? 'Foto precedente' : 'Foto successiva');
      b.onclick = e => { e.stopPropagation(); i = (i + d + foto.length) % foto.length; mostra(); };
      box.append(b);
    });
    swipe(box, d => { i = (i + d + foto.length) % foto.length; mostra(); });
  }
  img.onclick = () => apri(foto, i, alt, n => { i = n; mostra(); });
  mostra();
  return box;
}

function swipe(el, cb) {
  let x = null;
  el.addEventListener('touchstart', e => { x = e.touches[0].clientX; }, { passive: true });
  el.addEventListener('touchend', e => {
    if (x === null) return;
    const dx = e.changedTouches[0].clientX - x; x = null;
    if (Math.abs(dx) > 40) cb(dx < 0 ? 1 : -1);
  });
}

// Visualizzatore a schermo intero con scorrimento
const lb = $('lightbox'), lbImg = lb.querySelector('img'), lbCnt = $('lbcount');
let lbFoto = [], lbI = 0, lbAlt = '', lbSync = null;
function lbMostra() {
  lbImg.src = lbFoto[lbI]; lbImg.alt = lbAlt;
  lbCnt.textContent = lbFoto.length > 1 ? (lbI + 1) + ' / ' + lbFoto.length : '';
  lb.classList.toggle('singola', lbFoto.length < 2);
  if (lbSync) lbSync(lbI);
}
function lbVai(d) { lbI = (lbI + d + lbFoto.length) % lbFoto.length; lbMostra(); }
function apri(foto, i, alt, sync) {
  lbFoto = foto; lbI = i; lbAlt = alt; lbSync = sync;
  lb.hidden = false; document.body.style.overflow = 'hidden'; lbMostra();
}
function chiudi() { lb.hidden = true; document.body.style.overflow = ''; }
$('lbclose').onclick = chiudi;
$('lbprev').onclick = e => { e.stopPropagation(); lbVai(-1); };
$('lbnext').onclick = e => { e.stopPropagation(); lbVai(1); };
lb.onclick = e => { if (e.target === lb || e.target.classList.contains('lbstage')) chiudi(); };
swipe(lb, lbVai);
document.addEventListener('keydown', e => {
  if (lb.hidden) return;
  if (e.key === 'Escape') chiudi();
  if (e.key === 'ArrowLeft') lbVai(-1);
  if (e.key === 'ArrowRight') lbVai(1);
});
