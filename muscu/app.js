'use strict';
{
/* ================= Outils ================= */
const $ = s => document.querySelector(s);
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const num = v => { const n = parseFloat(String(v ?? '').replace(',', '.')); return Number.isFinite(n) ? n : null; };
const nf = (v, d = 1) => (Math.round(v * 10 ** d) / 10 ** d).toLocaleString('fr-FR', { maximumFractionDigits: d });
const p2 = n => String(n).padStart(2, '0');
const iso = d => `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`;
const jd = s => { const [a, m, j] = s.split('-').map(Number); return new Date(a, m - 1, j, 12); };
const plus = (s, n) => { const d = jd(s); d.setDate(d.getDate() + n); return iso(d); };
const auj = () => iso(new Date());
const ecart = (a, b) => Math.round((jd(b) - jd(a)) / 864e5);
const lundi = s => plus(s, -((jd(s).getDay() + 6) % 7));
const fmt = (s, o) => jd(s).toLocaleDateString('fr-FR', o);
const maj = t => t.charAt(0).toUpperCase() + t.slice(1);
const dlong = s => fmt(s, { weekday: 'long', day: 'numeric', month: 'long' });
const dcourt = s => fmt(s, { day: 'numeric', month: 'short' });
const quand = s => { const n = ecart(auj(), s); return n === 0 ? 'Aujourd’hui' : n === 1 ? 'Demain' : maj(dlong(s)); };
const hh = h => { const [a, b] = (h || '16:00').split(':'); return `${+a} h${b === '00' ? '' : ' ' + b}`; };
const pl = (n, m, f) => `${nf(n)} ${n >= 2 ? (f || m + 's') : m}`;
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
const somme = (a, f) => a.reduce((t, x) => t + (f(x) || 0), 0);
const copie = o => JSON.parse(JSON.stringify(o));

/* ================= Données : base en ligne, avec file d'attente locale ================= */
const D = { seances: {}, jours: {}, reglages: {} };
const base = { db: null, racine: null, mode: 'attente', pret: false, lent: false };
const CLE = 'muscu-attente', CLELOC = 'muscu-local';
const lire = k => { try { return JSON.parse(localStorage.getItem(k)) || {}; } catch { return {}; } };
const ecrire = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* stockage indisponible */ } };
let attente = lire(CLE);            // { "seances/id": {v, supprime} }
const enCours = new Set(); let minuteur = null;

function garder(coll, id, obj) {
  if (obj) D[coll][id] = obj; else delete D[coll][id];
  if (base.mode === 'local') { ecrire(CLELOC, D); return; }
  attente[coll + '/' + id] = { v: obj ? copie(obj) : null, t: Date.now() };
  ecrire(CLE, attente);
  clearTimeout(minuteur); minuteur = setTimeout(vider, 500);
}
async function vider() {
  if (!base.db) return;
  for (const cle of Object.keys(attente)) {
    if (enCours.has(cle)) continue;
    enCours.add(cle);
    const e = attente[cle], ref = base.db.doc(base.racine + cle);
    (e.v ? ref.set(e.v) : ref.delete()).then(() => {
      if (attente[cle] === e) { delete attente[cle]; ecrire(CLE, attente); }
      enCours.delete(cle); if (attente[cle]) setTimeout(vider, 300); etat();
    }, err => {
      enCours.delete(cle);
      if (err?.code === 'invalid_argument' || err?.code === 'quota_exceeded') { base.refus = err.code; }
      setTimeout(vider, 15000); etat();
    });
  }
  etat();
}
addEventListener('online', () => vider());
function etat() {
  const e = $('#etat'); if (!e) return;
  const n = Object.keys(attente).length;
  e.textContent = base.mode === 'local' ? 'Gardé sur cet appareil seulement' : base.refus ? 'Enregistrement refusé, copie tes données' : n ? 'Enregistrement en attente du réseau' : base.lent ? 'Données peut-être pas à jour' : '';
}
function appliquerAttente() {
  for (const [cle, e] of Object.entries(attente)) { const [c, id] = cle.split('/'); if (!D[c]) continue; if (e.v) D[c][id] = copie(e.v); else delete D[c][id]; }
}
async function brancher() {
  const c = window.claude;
  const db = c?.use ? await c.use('db').catch(() => null) : null;
  const user = db ? await c.use('user').catch(() => null) : null;
  const id = user ? await user.id().catch(() => null) : null;
  if (!db || !id) { base.mode = 'local'; Object.assign(D, { seances: {}, jours: {}, reglages: {} }, lire(CLELOC)); base.pret = true; auDemarrage(); rendre(); return; }
  base.db = db; base.racine = `data/users/${id}/lists/`; base.mode = 'ligne';
  const vus = {};
  const lent = setTimeout(() => { base.lent = true; rendre(true); }, 10000);
  for (const coll of ['seances', 'jours', 'reglages']) {
    // Les noms de collection portent un segment de document intermédiaire : data/users/<id>/lists/<coll>
    let q = db.collection(base.racine + coll);
    if (coll !== 'reglages') q = q.orderBy('date', 'desc').limit(1000);
    q.onSnapshot(snap => {
      const neuf = {}; snap.docs.forEach(d => { neuf[d.id] = copie(d.data()); });
      D[coll] = neuf; appliquerAttente();
      if (!snap.metadata.fromCache) vus[coll] = 1;
      if (Object.keys(vus).length === 3 && !base.pret) { base.pret = true; base.lent = false; clearTimeout(lent); auDemarrage(); }
      rendre(true);
    }, () => { clearTimeout(lent); base.lent = true; rendre(true); });
  }
  vider();
}
let lance = false;
function auDemarrage() { // une fois, quand toutes les données sont là
  if (lance || !base.pret) return; lance = true; consommer();
  for (const [id, x] of Object.entries(D.seances)) if (x.statut === 'encours' && x.date < auj() && !x.exos.some(y => y.series.length)) garder('seances', id, null); // séance ouverte par erreur, rien de noté
  if (cible() && (!menus().jours[depart()] || menus().sig !== signature() && !Object.keys(panier().pris).length)) genererMenus(); // jamais au milieu des courses
  let report = ''; try { report = localStorage.getItem('muscu-pesee'); } catch { /* pas de stockage */ }
  const der = Object.values(D.jours).filter(j => j.poids).map(j => j.date).sort().at(-1);
  if ((!der || ecart(der, auj()) >= 14) && report !== auj() && !active() && !S.feuille) setTimeout(() => { if (S.feuille || editeur() || active()) return; try { localStorage.setItem('muscu-pesee', auj()); } catch { /* pas de stockage */ } ouvrir('pesee'); }, 600); // une seule fois par jour
}
const pretOuDire = () => base.pret || (toast('Tes données arrivent encore, réessaie dans un instant.'), false);

/* ================= Réglages ================= */
const DEFAUT = { taille: null, poids: null, age: null, sexe: '', objectif: 'masse', travail: { dej: [1, 2, 4, 5], diner: [4] }, creatine: false, whey: false, ajust: 0, ajustDate: '', club: 'serpenoise', plan: { 2: '16:00', 4: '16:00', 6: '09:00' }, jambes: false, debut: '', fragile: '', douce: true, barre: 20, gouts: {}, exos: [], prog: {}, aliments: [] };
const P = () => ({ ...DEFAUT, ...(D.reglages.profil || {}) });
const depart = () => P().debut > auj() ? P().debut : auj(); // premier jour des menus et des séances
const majP = o => { if (!pretOuDire()) return false; garder('reglages', 'profil', { ...P(), ...o }); return true; };
const exo = id => EXOS[id] || P().exos.find(e => e.id === id) || { id, nom: 'Exercice supprimé', muscle: '', type: 'machine', pas: 2.5, min: 8, max: 12, repos: 90, conseil: '' };
const geste = (id, k = '') => GESTES[id] ? `<span class="mvt ${k}" role="img" aria-label="${k.includes('fixe') ? '' : 'Mouvement : départ puis arrivée'}" style="background-image:url(gestes/${id}.webp)"></span>` : '';
const tousExos = () => [...Object.values(EXOS), ...P().exos];
const alim = id => ALIMENTS[id] || P().aliments.find(a => a.id === id);
const tousAlims = () => [...Object.values(ALIMENTS), ...P().aliments];
const prog = t => P().prog[t] || SEANCES[t].liste.map(([e, s]) => ({ e, s }));
const progJour = t => { const l = prog(t); return P().jambes ? [...l, ...JAMBES[t].filter(([e]) => !l.some(x => x.e === e)).map(([e, s]) => ({ e, s }))] : l; };
const rotation = () => ['A', 'B', 'C'];
const enVacances = d => VACANCES.some(([a, b]) => d >= a && d <= b);
const auTravail = (d, cr) => !enVacances(d) && !!P().travail[cr]?.includes(jd(d).getDay());

/* ================= Muscu : calculs ================= */
const finies = () => Object.entries(D.seances).filter(([, s]) => s.statut === 'fini').map(([id, s]) => ({ id, ...s })).sort((a, b) => a.date === b.date ? (a.debut || 0) - (b.debut || 0) : a.date < b.date ? -1 : 1);
const active = () => { const e = Object.entries(D.seances).filter(([, s]) => s.statut === 'encours').sort((a, b) => b[1].debut - a[1].debut)[0]; return e ? { id: e[0], ...e[1] } : null; };
const travail = x => x.series.filter(s => s.t !== 'E');
const e1 = (kg, r) => r <= 1 ? kg : kg * (1 + r / 30);
const corps = id => exo(id).type === 'corps';
const force = (id, s) => corps(id) ? s.r + s.kg / 2.5 : e1(s.kg, s.r);
function histo(id, sauf) {
  const out = [];
  for (const s of finies()) { if (s.id === sauf) continue; for (const x of s.exos) if (x.e === id && travail(x).length) out.push({ date: s.date, series: travail(x), s }); }
  return out;
}
function volumes(exos, compte = x => travail(x).length) { // séries fractionnées : 1 pour le muscle visé, 0,5 pour les muscles qui aident
  const o = Object.fromEntries(MUSCLES.map(m => [m, 0]));
  for (const x of exos) { const n = compte(x); const m = exo(x.e).muscle; if (m in o) o[m] += n; for (const a of AUSSI[x.e] || []) o[a] += n / 2; } return o;
}
const duree = l => Math.round((12 * 60 + somme(l, x => 240 + x.s * (40 + exo(x.e).repos))) / 300) * 5; // 12 min d'échauffement, puis changement de machine et montée en charge à chaque exercice
const trapeze = () => P().fragile === 'trapeze';
function indiceForce() { // évolution moyenne de la force sur tous les exercices, base 100 à la première séance
  const f = finies(), vu = {}, tous = new Set(f.flatMap(s => s.exos.map(x => x.e))).size; let l = 0; const pts = [];
  for (const s of f) { for (const x of s.exos) { const m = mieux(x.e, travail(x)); if (!m) continue; const v = force(x.e, m); if (vu[x.e] && v > 0) l += Math.log(v / vu[x.e]) / tous; if (v > 0) vu[x.e] = v; } const y = Math.exp(l) * 100; if (pts.at(-1)?.x === s.date) pts.at(-1).y = y; else pts.push({ x: s.date, y }); }
  return pts;
}
const VISEE = { masse: [.25, .5], recompo: [-.25, .1], seche: [-1, -.4] };
function tendance() { // pente du poids sur 60 jours, en % par semaine
  const l = Object.values(D.jours).filter(j => j.poids && ecart(j.date, auj()) <= 60 && ecart(j.date, auj()) >= 0 && (!P().ajustDate || ecart(P().ajustDate, j.date) >= 0)).map(j => ({ x: ecart(j.date, auj()) * -1, y: j.poids })).sort((a, b) => a.x - b.x);
  if (l.length < 3 || l.at(-1).x - l[0].x < 14) return null;
  const mx = somme(l, p => p.x) / l.length, my = somme(l, p => p.y) / l.length, pc = somme(l, p => (p.x - mx) * (p.y - my)) / somme(l, p => (p.x - mx) ** 2) * 7 / my * 100, [a, b] = VISEE[P().objectif] || VISEE.masse;
  return { pc, a, b, sens: pc < a - .03 ? 1 : pc > b + .03 ? -1 : 0, frais: P().ajustDate && ecart(P().ajustDate, auj()) < 26 };
}
const mieux = (id, series) => series.reduce((m, s) => !m || force(id, s) > force(id, m) ? s : m, null);
const txt = (id, s) => corps(id) ? `${s.kg ? '+' + nf(s.kg, 2) + ' kg × ' : ''}${s.r}${s.kg ? '' : ' rép.'}` : `${nf(s.kg, 2)} kg × ${s.r}`;
const volume = s => somme(s.exos, x => somme(travail(x), t => t.kg * t.r * (exo(x.e).type === 'halteres' ? 2 : 1)));
const arr = (kg, pas) => Math.max(0, Math.round(kg / pas) * pas);
const CONSIGNE = 'Dernière série de chaque exercice jusqu’à l’échec. Sur les autres, garde 1 répétition.';
function reprise() {
  const n = finies().length, l = finies().at(-1), trou = l ? ecart(l.date, auj()) > 21 : true;
  if (!P().douce) return { phase: 3, texte: CONSIGNE };
  if (n < 3) return { phase: 1, max: 2, texte: `Reprise, séance ${n + 1} sur 6 : 2 séries par exercice, arrête-toi quand il te reste 2 répétitions. Tu es déjà dans la zone qui fait du muscle.` };
  if (n < 6) return { phase: 2, max: 3, texte: `Reprise, séance ${n + 1} sur 6 : garde 1 répétition en réserve.` };
  return trou ? { phase: 1, max: 2, texte: 'Plus de trois semaines sans séance : repars à 2 séries, sans aller à l’échec.' } : { phase: 3, texte: CONSIGNE };
}
function objectif(id, sauf) {
  const e = exo(id), h = histo(id, sauf), d = h.at(-1);
  if (!d) return { kg: null, r: e.min, texte: `Première fois : monte petit à petit jusqu’à une charge que tu tiens ${e.min} à ${e.max} fois.` };
  const m = mieux(id, d.series), top = Math.max(...d.series.map(s => s.kg)), aTop = d.series.filter(s => s.kg === top);
  if (ecart(d.date, auj()) > 21 && !corps(id)) { const kg = arr(top * .8, e.pas); return { kg, r: e.min, texte: `Longue pause : reprends à ${nf(kg, 2)} kg.` }; }
  if (aTop.length >= 2 && aTop.every(s => s.r >= e.max)) return { kg: top + e.pas, r: e.min, texte: `Tu as fait ${e.max} partout : passe à ${nf(top + e.pas, 2)} kg.` };
  const q = h.slice(-4).map(z => force(id, mieux(id, z.series)));
  if (q.length === 4 && !corps(id) && Math.max(...q.slice(1)) <= q[0] + .01) { const kg = Math.max(0, Math.min(arr(top * .9, e.pas), top - e.pas)); return { kg, r: e.max, texte: `Trois séances sans progrès : descends à ${nf(kg, 2)} kg, vise ${e.max} répétitions propres, puis remonte. Sinon, change d’exercice.` }; }
  const r = Math.min(e.max, Math.max(...aTop.map(s => s.r)) + 1);
  return { kg: top, r, texte: corps(id) ? `Vise ${r} répétitions.` : `Garde ${nf(top, 2)} kg et vise ${r} répétitions.`, m };
}
function montee(id, kg) {
  const e = exo(id); if (!kg || corps(id)) return [];
  const mini = e.type === 'barre' ? P().barre : 0;
  return [[.4, 12], [.6, 8], [.8, 4]].map(([f, r]) => ({ kg: Math.max(mini, arr(kg * f, e.pas)), r })).filter((x, i, a) => x.kg < kg && x.kg > 0 && (!i || x.kg !== a[i - 1].kg));
}
function parCote(kg) {
  let c = (kg - P().barre) / 2; if (c <= 0) return '';
  const out = []; for (const d of [20, 15, 10, 5, 2.5, 1.25]) while (c >= d - .001) { out.push(nf(d, 2)); c -= d; }
  return out.length ? `De chaque côté : ${out.join(' + ')} kg` + (c > .01 ? ` (il manque ${nf(c, 2)})` : '') : '';
}
const prochainType = () => { const r = rotation(), l = finies().filter(s => r.includes(s.type)).at(-1); return l ? r[(r.indexOf(l.type) + 1) % r.length] : r[0]; };
const planSemaine = l => {
  const s = D.reglages.planning?.semaines?.[l]; if (s) return s;
  const o = {}; for (const [j, h] of Object.entries(P().plan)) { const d = plus(l, (+j + 6) % 7); if (d >= P().debut) o[d] = h; } return o;
};
function semaine(l) {
  const plan = planSemaine(l), r = rotation(), fait = {};
  for (const s of finies()) if (lundi(s.date) === l) fait[s.date] = s;
  const ac = active(); let i = Math.max(0, r.indexOf(ac ? ac.type : prochainType()));
  if (l > lundi(auj())) for (const [d] of Object.entries(planSemaine(lundi(auj())))) if (d >= auj() && !finies().some(s => s.date === d)) i++;
  const dates = [...new Set([...Object.keys(plan), ...Object.keys(fait)])].sort();
  return dates.map(d => fait[d] ? { d, type: fait[d].type, fait: fait[d] } : d < auj() ? { d, h: plan[d], passe: true } : { d, h: plan[d], type: r[i++ % r.length] });
}
function prochaine() {
  for (let k = 0; k < 4; k++) { const x = semaine(plus(lundi(auj()), 7 * k)).find(x => !x.fait && !x.passe); if (x) return { ...x, type: prochainType() }; }
  return { d: null, type: prochainType() };
}

/* ================= Repas : calculs ================= */
const jour = d => ({ date: d, repas: [], eau: 0, ...(D.jours[d] || {}) });
const majJour = (d, o) => { if (!pretOuDire()) return false; garder('jours', d, { ...jour(d), ...o }); return true; };
const poidsActuel = () => { const l = Object.values(D.jours).filter(j => j.poids).sort((a, b) => a.date < b.date ? 1 : -1)[0]; return l ? l.poids : P().poids; };
function cible() {
  const p = P(), kg = poidsActuel(); if (!kg) return null;
  const complet = !!(p.taille && p.age && p.sexe && p.objectif);
  let k = 31 * kg;
  if (p.taille && p.age) k = (10 * kg + 6.25 * p.taille - 5 * p.age + ({ h: 5, f: -161 }[p.sexe] ?? -78)) * 1.45;
  const besoin = k; k = Math.max(besoin * .75, besoin * ({ seche: .85, recompo: .95 }[p.objectif] ?? 1.1) + (p.ajust || 0));
  k = Math.round(k / 50) * 50;
  const pr = Math.round(1.8 * kg / 5) * 5, l = Math.round(.9 * kg / 5) * 5;
  return { k, p: pr, l, repas: Math.round(.4 * kg), besoin: Math.round(besoin / 50) * 50, g: Math.round((k - 4 * pr - 9 * l) / 20) * 5, complet };
}
const PORTION = { frites: [80, 120, 180], oeuf: [55, 110, 165], platsauce: [120, 180, 260], yaourt: [125, 125, 250], skyr: [100, 150, 250], pomme: [100, 150, 300], fromage: [20, 30, 50], dessert: [60, 100, 150] };
const assiette = () => ASSIETTE.map(([, ch, g, def], i) => { const q = S.f['q' + i] ?? def, a = alim(S.f['a' + i] ?? ch[0][0]); if (!q) return null; const n = (PORTION[a.id] || g)[q - 1]; return { a: a.id, nom: a.nom, g: n, ...val(a, n) }; }).filter(Boolean);
const val = (a, g) => ({ k: a.k * g / 100, p: a.p * g / 100, gl: a.g * g / 100, l: a.l * g / 100 });
const total = l => ({ k: somme(l, x => x.k), p: somme(l, x => x.p), gl: somme(l, x => x.gl), l: somme(l, x => x.l) });
const ENTIER = ['oeuf', 'tortilla'];
const dose = (id, g, f) => { const q = g * f, a = ALIMENTS[id]; if (ENTIER.includes(id)) return Math.max(1, Math.round(q / a.u)) * a.u; return q <= 20 ? Math.max(1, Math.round(q)) : Math.round(q / 5) * 5; };
const plat = (id, f) => RECETTES[id].ing.map(([a, g]) => ({ a, g: dose(a, g, f) }));
const valPlat = (id, f) => total(plat(id, f).map(x => val(ALIMENTS[x.a], x.g)));
const enUnite = (a, g) => ENTIER.includes(a.id) ? pl(g / a.u, a.un) : `${nf(g)} g`;
const permise = r => !r.ing.some(([a]) => P().gouts[a] === -1 || a === 'whey' && !P().whey);
const signature = () => JSON.stringify([Object.entries(P().gouts).filter(x => x[1]).sort(), P().travail, !!P().whey, P().debut, 'v4']); // les menus se refont quand les goûts changent
function doserRecette(id, cr) { const c = cible() || { k: 2000 }; return Math.min(1.6, Math.max(.6, Math.round(c.k * PARTS[cr] / valPlat(id, 1).k * 10) / 10)); }
const TRAV = 28; // protéines estimées d'un repas au travail, en g
const valCase = (x, cr) => x.w ? { k: (cible()?.k || 2000) * PARTS[cr], p: TRAV, gl: 0, l: 0 } : valPlat(x.r, x.f);
const menus = () => D.reglages.menu || { jours: {} };
/* Choisit les plats d'une période d'un seul coup : peu d'articles, paquets finis, prix bas, calories et protéines tenues.
   Un plat est cuisiné une fois et mangé deux jours d'affilée. Les restes de la réserve sont utilisés d'abord. */
const paquet = a => { const x = ACHATS[a]; return x && (MAGASINS[panier().magasin].de ? x.pde : x.pfr) || ALIMENTS[a].u; };
function planifier(debut, n, stock) {
  const c = cible() || { k: 2000, p: 120 }, sem = n / 7, jours = [], mains = [], hier = new Set(Object.values(menus().jours).flatMap(j => Object.values(j)).map(x => x.r));
  for (let i = 0; i < n; i++) { const d = plus(debut, i), crs = d === auj() ? restants(new Date().getHours()) : Object.keys(CRENEAUX); jours.push({ d, i, crs, bosse: !enVacances(d) && ![0, 3, 6].includes(jd(d).getDay()) }); for (const cr of ['dej', 'diner']) if (crs.includes(cr) && !auTravail(d, cr)) mains.push({ i, cr }); }
  const fiche = (r, cr) => { const f0 = doserRecette(r.id, cr); return [0, .1, -.1, .2].map(x => Math.round((f0 + x) * 10) / 10).filter(f => f >= .6 && f <= 1.7).map(f => ({ r, f, q: plat(r.id, f), v: valPlat(r.id, f) })); };
  const pool = cr => { const t = Object.values(RECETTES).filter(r => r.cr.includes(cr)), ok = t.filter(r => permise(r) && simple(r, cr) && !r.ing.some(([a]) => CHER.includes(a))); return (ok.length > 3 ? ok : t.filter(permise).length ? t.filter(permise) : t).flatMap(r => fiche(r, cr)); };
  const pm = [...new Map([...pool('dej'), ...pool('diner')].map(x => [x.r.id + x.f, x])).values()], pp = pool('petit'), pc = pool('col'), au = l => l[Math.random() * l.length | 0];
  // Un plat cuisiné sert deux jours d'affilée. À défaut, midi et soir du même jour. Jamais plus tard que le lendemain.
  const lot = [], pair = [], memo = {}, cout = (x, y) => { const e = mains[y] ? mains[y].i - mains[x].i : 9; return e === 1 ? 0 : e === 0 ? 2 : 99; };
  const range = k => { if (k >= mains.length) return { s: 0, l: [] }; if (memo[k]) return memo[k]; const o = [[3, [[k]], 1], [cout(k, k + 1), [[k, k + 1]], 2]]; if (k + 3 < mains.length) o.push([cout(k, k + 2) + cout(k + 1, k + 3), [[k, k + 2], [k + 1, k + 3]], 4]); return memo[k] = o.map(([c, l, n]) => { const z = range(k + n); return { s: c + z.s, l: [...l, ...z.l] }; }).sort((x, y) => x.s - y.s)[0]; };
  const cuissons = range(0).l, lots = cuissons.length; cuissons.forEach(([x, y], n) => { lot[x] = n; if (y !== undefined) { lot[y] = n; pair[x] = y; pair[y] = x; } });
  let achat = debut; if (debut > auj()) { achat = plus(debut, -1); while (achat > auj() && (jd(achat).getDay() === 0 || ferieSarre(achat))) achat = plus(achat, -1); } const avance = ecart(achat, debut); // les courses se font avant
  const nb = Math.ceil(sem) * 2;
  const prend = (l, j) => { const k = Math.floor(j.i / 7) * 2, z = [l[k], l[k + 1]]; return j.bosse && z.some(x => SAC.includes(x.r.id)) ? z.find(x => SAC.includes(x.r.id)) : z[j.i % 2]; };
  function note(e) {
    const q = {}, nbP = {}, K = jours.map(() => 0), PR = jours.map(() => 0), nbM = {}; let s = 0;
    const mange = (x, i) => { K[i] += x.v.k; PR[i] += x.v.p; for (const y of x.q) { q[y.a] = (q[y.a] || 0) + y.g; if (i + avance >= (VIE[y.a] || 99)) s += 3; } };
    mains.forEach((m, k) => { const x = e.m[lot[k]]; if (!x.r.cr.includes(m.cr)) s += 30; mange(x, m.i); nbM[x.r.id] = (nbM[x.r.id] || 0) + 1; });
    for (const j of jours) { const P1 = prend(e.p, j), C1 = prend(e.c, j); for (const [cr, x] of [['petit', P1], ['col', C1]]) if (j.crs.includes(cr) && !auTravail(j.d, cr)) { mange(x, j.i); nbP[x.r.id] = (nbP[x.r.id] || 0) + 1; } if (P1.r === C1.r || P1.r.ing[0][0] === C1.r.ing[0][0]) s += .8; if (j.bosse && P1.r.min > 8) s += .5; }
    for (let k = 1; k < e.m.length; k++) if (e.m[k].r === e.m[k - 1].r) s += 3;
    e.m.forEach((x, n) => { if (cuissons[n].length > 1 && SEUL.includes(x.r.id)) s += 20; });
    s -= Math.min(Object.keys(nbM).filter(k => JAPON.includes(k)).length, Math.round(2 * sem)) * 3;
    s -= Math.min(Object.keys(nbM).filter(k => RECETTES[k].source).length, Math.round(3 * sem)) * 4 + Math.min(Object.keys(nbP).filter(k => RECETTES[k].source).length, 2) * 2; // ses créateurs préférés d'abord
    if (nbM.bolquinoa) s -= 6;
    for (const k in nbM) { s += Math.max(0, nbM[k] - 2 * Math.ceil(sem)) * 2.5; if (hier.has(k)) s += .6; }
    s += Math.max(0, Math.min(lots, Math.round(4 * sem)) - Object.keys(nbM).length) * 5; // au moins quatre plats différents par semaine
    for (const k in nbP) s += Math.max(0, nbP[k] - 5 * sem) * 1.5;
    s += Math.max(0, Math.round(3 * sem) - Object.keys(nbP).length) * 5;
    for (const a in q) {
      if (a === 'whey') continue; const g = q[a] - (stock[a] || 0), t = paquet(a), prix = PRIX[a] || 1; if (g <= Math.max(5, q[a] * .06)) continue;
      const np = Math.max(1, Math.ceil(g / t - .06)), reste = Math.max(0, np * t - g) / t * prix;
      s += np * prix + 1.3 + (VIE[a] ? reste * .8 : -reste * .7);
    }
    s += Math.max(0, (q.oeuf || 0) / 55 - 15 * sem) * .5;
    for (const a in stock) if (VIE[a] && !q[a]) s += 1.5; // finir d'abord le frais déjà acheté
    jours.forEach((j, i) => { if (j.crs.length < 4) return; let k = K[i], p = PR[i]; for (const cr in CRENEAUX) if (auTravail(j.d, cr)) { k += c.k * PARTS[cr]; p += TRAV; } s += (Math.abs(k - c.k) / c.k * 8 + Math.max(0, c.p - p) / c.p * 12) / sem; });
    return s;
  }
  let best = null;
  for (let essai = 0; essai < 3; essai++) {
    let e = { m: [...Array(lots)].map(() => au(pm)), p: [...Array(nb)].map(() => au(pp)), c: [...Array(nb)].map(() => au(pc)) }, s = note(e);
    if (!best || s < best.s) best = { s, e };
    const N = 1500; for (let i = 0; i < N; i++) {
      const z = { m: [...e.m], p: [...e.p], c: [...e.c] }, h = Math.random(), [l, pl2] = h < .6 && lots ? [z.m, pm] : h < .8 ? [z.p, pp] : [z.c, pc], k = Math.random() * l.length | 0, u = Math.random();
      if (u < .3) l[k] = au(l); else if (u < .5) { const v = l[k].r.id, w = au(pl2.filter(x => x.r.id === v)); for (let y = 0; y < l.length; y++) if (l[y].r.id === v) l[y] = w; } else if (u < .65) { const y = Math.random() * l.length | 0;[l[k], l[y]] = [l[y], l[k]]; } else l[k] = au(pl2);
      const t = note(z); if (t < s || Math.random() < Math.exp((s - t) / (4 * (1 - i / N) + .02))) { e = z; s = t; if (s < best.s) best = { s, e }; }
    }
  }
  const o = {}; for (const j of jours) { o[j.d] = {}; for (const cr of j.crs) { if (auTravail(j.d, cr)) o[j.d][cr] = { w: 1 }; else if (cr === 'petit' || cr === 'col') { const x = prend(best.e[cr[0]], j); o[j.d][cr] = { r: x.r.id, f: x.f }; } } }
  mains.forEach((m, k) => {
    const x = best.e.m[lot[k]], y = { r: x.r.id, f: x.f }, v = mains[pair[k]];
    if (v) { if (k > pair[k]) y.reste = 1; else y.pour = [plus(debut, v.i), v.cr]; }
    o[jours[m.i].d][m.cr] = y;
  });
  return o;
}
const simple = (r, cr) => r.min <= (cr === 'petit' ? 10 : 20); // rien de long en semaine
const reserve = () => Object.fromEntries(Object.entries(panier().stock).map(([a, x]) => [a, x.g]));
const dureeMenu = () => panier().duree === 14 ? 14 : 7;
function genererMenus() { if (!pretOuDire()) return; garder('reglages', 'menu', { jours: planifier(depart(), dureeMenu(), reserve()), sig: signature() }); }

/* ================= État de l'écran ================= */
let S = { tab: 'accueil', sousRepas: 'journal', jourRepas: null, ouvert: 0, saisie: {}, progExo: null, mesure: 'charge', feuille: null, f: {}, chrono: null, sem: 0, aff: null };
const V = $('#vue'), F = $('#feuille');
const editeur = () => { const a = document.activeElement; return a && /INPUT|TEXTAREA|SELECT/.test(a.tagName) && V.contains(a); };
let sale = false;
function rendre(doux) {
  if (doux && editeur()) { sale = true; return; }
  sale = false;
  if (base.mode === 'attente') return;
  const page = { accueil, seance, progres, repas, courses, salle }[S.tab] || accueil;
  if (!base.pret && !base.lent && base.mode === 'ligne' && !Object.keys(D.reglages).length) V.innerHTML = '<p class="attente">Je charge ton carnet…</p>';
  else { ng = 0; nd = 0; const h = page(); if (doux && h === V._h) { etat(); return; } V.innerHTML = V._h = h; }
  $('#nav').innerHTML = Object.entries({ accueil: ['Accueil', '<path d="M3 11.5 12 4l9 7.5M5.5 10v10h13V10"/>'], seance: ['Séance', '<path d="M8 12h8M5.5 7v10M8.5 5v14M15.5 5v14M18.500 7v10M2.500 10v4M21.500 10v4"/>'], progres: ['Progrès', '<path d="M4 20V4M4 20h16M7.500 15l4-4 3 3 5-7"/>'], repas: ['Repas', '<path d="M7 3v18M4 3v5c0 4 6 4 6 0V3M17 21v-8M17 13c-3-1-3-10 0-10z"/>'], courses: ['Courses', '<path d="M3 4h2.500l2.200 11h10.300l2-8H6.300"/><circle cx="9" cy="19.500" r="1.300"/><circle cx="16.500" cy="19.500" r="1.300"/>'], salle: ['Planning', '<path d="M4 6h16v14H4zM4 10.500h16M8.500 3v5M15.500 3v5"/>'] }).map(([k, [n, i]]) => `<button data-a="tab:${k}"${S.tab === k ? ' aria-current="page"' : ''}><svg viewBox="0 0 24 24" aria-hidden="true">${i}</svg>${n}</button>`).join('');
  graphes(V); etat(); chrono();
}
V.addEventListener('focusout', () => setTimeout(() => { if (sale && !editeur()) rendre(); }, 60));
let tt;
function toast(t, annuler) {
  const e = $('#toast'); e.textContent = t; e._u = annuler;
  if (annuler) { const b = document.createElement('button'); b.textContent = 'Annuler'; b.dataset.a = 'annuler'; e.append(b); }
  if (F.open) F.append(e); else document.body.append(e);
  e.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => e.classList.remove('on'), annuler ? 6000 : 3000);
}

/* ================= Disques ================= */
let nd = 0;
const COUL = { A: ['#c41d29', '#fff'], B: ['#1747b5', '#fff'], C: ['#f4b400', '#1b1500'], D: ['#14713c', '#fff'] };
function disque(x) {
  const i = 'd' + nd++, [c, on] = COUL[x.type] || ['#6b6d70', '#fff'], fait = !!x.fait, corpsD = fait ? c : '#1c1d1f', enc = fait ? on : '#fff';
  const j = fmt(x.d, { weekday: 'short' }).replace('.', '').toUpperCase(), bas = fait ? `${j} FAIT` : x.passe ? `${j} PASSÉ` : `${j} ${hh(x.h).replace(/ h.*/, '')}H${hh(x.h).includes('h ') ? hh(x.h).slice(-2) : ''}`;
  return `<svg viewBox="0 0 200 200" role="img" aria-label="${esc(maj(dlong(x.d)))}, ${x.type ? esc(SEANCES[x.type].nom) : 'séance passée'}${fait ? ', faite' : ''}"${x.passe ? ' opacity=".55"' : ''}>
<circle cx="103" cy="105" r="97" fill="#0003"/><circle cx="100" cy="100" r="98" fill="#fff"/><circle cx="100" cy="100" r="95" fill="${corpsD}"/>
<path d="M22 63A86 86 0 0 1 137 22" fill="none" stroke="#fff" stroke-opacity=".28" stroke-width="4" stroke-linecap="round"/>
<circle cx="100" cy="100" r="50" fill="${fait ? '#0002' : c}"/><circle cx="100" cy="100" r="42" fill="${corpsD}"/>
<circle cx="100" cy="100" r="27" fill="#c9cbcd"/><path d="M76 88A27 27 0 0 1 124 88Z" fill="#eceded"/><circle cx="100" cy="100" r="14" fill="#5c5e61"/><circle cx="100" cy="102" r="12" fill="#2a2b2d"/>
<path id="${i}h" d="M37 100a63 63 0 0 1 126 0" fill="none"/><path id="${i}b" d="M22 100a78 78 0 0 0 156 0" fill="none"/>
<text font-size="17" fill="${enc}" text-anchor="middle"><textPath href="#${i}h" startOffset="50%"${x.type ? ' letter-spacing="2"' : ''}>${x.type ? SEANCES[x.type].court : ''}</textPath></text>
<text font-size="19" fill="${enc}" text-anchor="middle"><textPath href="#${i}b" startOffset="50%">${bas}</textPath></text></svg>`;
}

/* ================= Graphiques ================= */
const G = {}; let ng = 0;
const courbe = (pts, u, d = 1) => { const id = 'g' + ng++; G[id] = { pts, u, d }; return `<div><p class="bulle s d" id="${id}b">${pts.length > 1 ? 'Touche la courbe pour lire une date.' : 'Une seule mesure pour l’instant.'}</p><svg class="graph" data-g="${id}" height="190" role="img" aria-label="Évolution de ${nf(pts[0].y, d)} à ${nf(pts.at(-1).y, d)} ${u}"></svg></div>`; };
function dessiner(svg) {
  const g = G[svg.dataset.g]; if (!g) return; const W = svg.clientWidth, H = 190; if (!W) return;
  const { pts, u, d } = g, ys = pts.map(p => p.y), lo = Math.min(...ys), hi = Math.max(...ys), e = hi - lo || Math.max(1, hi * .1);
  const brut = e / 2, m = 10 ** Math.floor(Math.log10(brut)), pas = [1, 2, 2.5, 5, 10].map(k => k * m).find(k => k >= brut);
  const y0 = Math.max(0, Math.floor((lo - e * .1) / pas) * pas), y1 = Math.ceil((hi + e * .1) / pas) * pas;
  const L = 44, Rr = 58, T = 14, B = 26, t0 = +jd(pts[0].x), t1 = +jd(pts.at(-1).x);
  const X = p => t1 === t0 ? (L + W - Rr) / 2 : L + (jd(p.x) - t0) / (t1 - t0) * (W - L - Rr), Y = v => T + (y1 - v) / (y1 - y0) * (H - T - B);
  let h = ''; for (let v = y0; v <= y1 + pas / 9; v += pas) h += `<path d="M${L} ${Y(v)}H${W - 4}" stroke="var(--trait)"/><text x="${L - 8}" y="${Y(v) + 4}" text-anchor="end">${nf(v, 2)}</text>`;
  const chemin = pts.map((p, i) => `${i ? 'L' : 'M'}${X(p).toFixed(1)} ${Y(p.y).toFixed(1)}`).join('');
  h += `<path d="${chemin}" fill="none" stroke="var(--serie)" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/>`;
  if (pts.length <= 40) h += pts.map(p => `<circle cx="${X(p)}" cy="${Y(p.y)}" r="4" fill="var(--serie)" stroke="var(--bg)" stroke-width="2"/>`).join('');
  const f = pts.at(-1); h += `<circle cx="${X(f)}" cy="${Y(f.y)}" r="5" fill="var(--serie)" stroke="var(--bg)" stroke-width="2"/><text class="v" x="${X(f) + 10}" y="${Y(f.y) + 5}">${nf(f.y, d)}</text>`;
  if (t1 !== t0) h += `<text x="${L}" y="${H - 5}">${esc(dcourt(pts[0].x))}</text><text x="${W - Rr}" y="${H - 5}" text-anchor="end">${esc(dcourt(f.x))}</text>`; else h += `<text x="${X(f)}" y="${H - 5}" text-anchor="middle">${esc(dcourt(f.x))}</text>`;
  h += '<g class="vis"></g>'; svg.setAttribute('viewBox', `0 0 ${W} ${H}`); svg.innerHTML = h;
  const voir = ev => { const x = ev.clientX - svg.getBoundingClientRect().left, p = pts.reduce((a, b) => Math.abs(X(b) - x) < Math.abs(X(a) - x) ? b : a); svg.querySelector('.vis').innerHTML = `<path d="M${X(p)} ${T}V${H - B}" stroke="var(--doux)"/><circle cx="${X(p)}" cy="${Y(p.y)}" r="6" fill="var(--serie)" stroke="var(--bg)" stroke-width="2"/>`; const b = document.getElementById(svg.dataset.g + 'b'); if (b) b.textContent = `${maj(dlong(p.x))} : ${p.t || nf(p.y, d) + ' ' + u}`; };
  svg.onpointermove = voir; svg.onpointerdown = voir;
}
const ro = new ResizeObserver(es => es.forEach(e => dessiner(e.target)));
const graphes = r => { ro.disconnect(); document.querySelectorAll('svg[data-g]').forEach(s => { dessiner(s); ro.observe(s); }); };

/* ================= Accueil ================= */
const barre = (n, v, c, u) => `<div class="barre"><div class="row sb"><span>${n}</span><span><b class="n">${nf(v, 0)}</b> <span class="d">sur ${nf(c, 0)} ${u}</span></span></div><div class="rail"><i style="width:${Math.min(100, v / c * 100)}%"></i></div></div>`;
function accueil() {
  const n = prochaine(), a = active(), t = a ? a.type : n.type, sem = semaine(lundi(depart())), aff = sem.filter(x => !x.passe || finies()[0]?.date < x.d), d = auj(), j = jour(d), h = new Date().getHours();
  const crs = Object.keys(CRENEAUX), cr = crs.slice(h < 10 ? 0 : h < 14 ? 1 : h < 18 ? 2 : 3).find(k => !j.repas.some(x => x.cr === k)), av = depart() > d, m = cr && (auTravail(d, cr) ? { w: 1 } : menus().jours[d]?.[cr]);
  return `<div class="hero s${t}"><div class="w"><div class="pile" style="gap:6px"><span id="etat" class="s"></span><h1>${SEANCES[t].nom}</h1><p>${a ? `Commencée à ${esc(a.heure)}` : n.d ? `${quand(n.d)} à ${hh(n.h)}` : 'Aucun jour prévu pour l’instant.'}</p></div>
${aff.length ? `<div class="disques${aff.length === 1 ? ' seul' : ''}">${aff.map(x => `<button data-a="${x.fait ? 'feuille:detail:' + x.fait.id : 'tab:salle'}">${disque(x)}</button>`).join('')}</div>` : ''}
<button class="p xl" data-a="${a ? 'tab:seance' : 'demarrer:' + t}">${a ? 'Reprendre la séance' : 'Commencer la séance'}</button></div></div>
<section class="w"><h2>${av ? 'Repas' : cr ? CRENEAUX[cr] : 'Repas'}</h2>${av ? `<p>Tes menus commencent ${quand(depart()).toLowerCase()}.</p><button data-a="tab:courses">Voir mes courses</button>` : !cr ? '<p class="d">Tout est noté pour aujourd’hui.</p>' : m?.w ? `<button class="xl" data-a="feuille:travail:${d}:${cr}">Noter mon repas au travail</button>` : m ? `<button class="li" data-a="feuille:recette:${m.r}:${m.f}:${cr}:${d}"><span class="f1"><b>${RECETTES[m.r].nom}</b><br><span class="d s">${m.reste ? 'Déjà prêt, à réchauffer' : `${RECETTES[m.r].min} minutes${m.pour ? ', pour 2 repas' : ''}. Voir la recette`}</span></span></button>` : `<button data-a="feuille:aliment:${d}:${cr}">Noter ce que je mange</button>`}</section>`;
}
function progresExo(id, s) { // comparaison avec la fois d'avant
  const h = histo(id), i = h.findIndex(x => x.s.id === s.id), a = h[i], b = h[i - 1]; if (!a || !b) return null;
  return { a: mieux(id, a.series), b: mieux(id, b.series), d: (force(id, mieux(id, a.series)) / force(id, mieux(id, b.series)) - 1) * 100 };
}
function resume(s) {
  return `<p>${maj(dlong(s.date))}, ${SEANCES[s.type].nom.toLowerCase()}. <b>${nf(volume(s), 0)} kg</b> soulevés.</p><div>${s.exos.filter(x => travail(x).length).map(x => { const c = progresExo(x.e, s); return `<div class="li"><span class="f1">${esc(exo(x.e).nom)}</span><span class="s">${c ? (c.d > .5 ? '<b style="color:var(--bon)">▲ mieux</b>' : c.d < -.5 ? '▼ moins' : '= pareil') : ''}</span><span class="n">${txt(x.e, mieux(x.e, travail(x)))}</span></div>`; }).join('')}</div><button class="g" style="justify-self:start" data-a="feuille:detail:${s.id}">Voir toute la séance</button>`;
}

/* ================= Séance ================= */
function seance() {
  const a = active();
  if (!a) {
    const t = prochainType(), r = reprise();
    return `<div class="w titre"><h1>Quelle séance ?</h1></div><section class="w"><p>${r.texte}</p><p class="s d">Fais les trois dans l’ordre, sur la semaine : c’est l’ensemble qui donne assez de séries à chaque muscle.</p>${['A', 'B', 'C', 'D'].map(k => { const l = progJour(k); return `<article class="bloc pile s${k}"${k === t ? ' style="background:var(--c);color:var(--on)"' : ''}><div class="row sb"><h2>${SEANCES[k].nom}</h2>${k === t ? '<b class="s">La prochaine</b>' : k === 'D' ? '<span class="s d">En plus, si tu veux</span>' : ''}</div><details${k === t ? ' open' : ''}><summary>${pl(l.length, 'exercice')}</summary><div>${l.map(x => `<button class="li ex" data-a="feuille:machine:${esc(x.e)}">${geste(x.e, 'fixe')}<span class="f1"><b>${esc(exo(x.e).nom)}</b><br><span class="s">${pl(Math.min(x.s, r.max || 9), 'série')}</span></span></button>`).join('')}</div></details><p class="s">Environ ${nf(duree(l.map(x => ({ ...x, s: Math.min(x.s, r.max || 9) }))), 0)} minutes, échauffement compris.</p><div class="row"><button ${k === t ? 'style="background:var(--on);color:var(--c)"' : 'class="p"'} data-a="demarrer:${k}">Commencer</button><button class="g" data-a="feuille:prog:${k}">Modifier la liste</button></div></article>`; }).join('')}</section>`;
  }
  const fait = somme(a.exos, x => travail(x).length), prevu = somme(a.exos, x => x.s);
  return `<div class="s${a.type}"><div class="hero"><div class="w" style="gap:8px"><div class="row sb nw"><h1 style="font-size:32px">${SEANCES[a.type].nom}</h1><button class="p" data-a="feuille:fin">Terminer</button></div><p>${pl(fait, 'série')} sur ${prevu}. Commencée à ${esc(a.heure)}, fin vers ${new Date(a.debut + duree(a.exos) * 6e4).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}.</p></div></div>
<section class="w"><p class="s">${reprise().texte}</p>${Date.now() - a.debut > 100 * 6e4 && Date.now() - a.debut < 6 * 36e5 ? '<div class="bloc"><b>Tu approches des 2 heures.</b> Finis l’exercice en cours, puis termine la séance.</div>' : ''}<div class="row">${fait ? '' : '<button class="p f1" data-a="feuille:chauffe">Échauffement, 10 minutes</button>'}${trapeze() ? '<button data-a="feuille:pique">Ça pique au trapèze</button>' : ''}</div><div>${a.exos.map((x, i) => carte(a, x, i)).join('')}</div>
<div class="row"><button data-a="feuille:choix:ajout">Ajouter un exercice</button><button class="g" data-a="feuille:abandon">Supprimer la séance</button></div></section></div>`;
}
function saisieDe(a, x, i) {
  const k = a.id + x.e; if (S.saisie[k]) return S.saisie[k];
  const o = objectif(x.e, a.id), d = travail(x).at(-1);
  return S.saisie[k] = { kg: d ? d.kg : o.kg ?? (corps(x.e) ? 0 : ''), r: d ? d.r : o.r, echec: reprise().phase === 3 && travail(x).length + 1 >= x.s, t: 'S' };
}
function carte(a, x, i) {
  const e = exo(x.e), n = travail(x).length, ouvert = S.ouvert === i;
  const tete = `<button class="tete" data-a="ouvrir:${i}" aria-expanded="${ouvert}"><span class="compte${n >= x.s ? ' ok' : ''}">${n}/${x.s}</span><span class="f1"><h3>${esc(e.nom)}</h3><span class="s d">${n ? travail(x).map(s => txt(x.e, s)).join(', ') : `${TYPES[e.type].nom}, ${e.muscle.toLowerCase()}`}</span></span></button>`;
  if (!ouvert) return `<div class="exo">${tete}</div>`;
  const h = histo(x.e, a.id), d = h.at(-1), o = objectif(x.e, a.id), v = saisieDe(a, x, i), kg = num(v.kg), m = montee(x.e, n ? 0 : num(o.kg) || kg), faitsE = x.series.filter(s => s.t === 'E').length;
  return `<div class="exo">${tete}<div class="bloc pile" style="margin-bottom:12px">
${GESTES[x.e] ? `<button class="voir" data-a="feuille:machine:${esc(x.e)}">${geste(x.e)}<span><b>Voir le geste</b><br><span class="s">${GESTES[x.e][1]}</span></span></button>` : ''}
<div class="pile" style="gap:6px"><p><b>${o.texte}</b></p>${d ? `<p class="s d">Dernière fois, ${ecart(d.date, a.date) === 7 ? 'la semaine dernière' : 'le ' + dcourt(d.date)} :</p><div class="puces">${d.series.map(s => `<span class="puce">${txt(x.e, s)}${s.echec ? ' ✕' : ''}</span>`).join('')}</div>` : ''}<p class="s d">${esc(e.conseil)}${POURQUOI[x.e] ? ' ' + POURQUOI[x.e] : ''}</p>${trapeze() && (e.muscle === 'Épaules' || LEVE.includes(x.e)) ? `<p><b>Trapèze :</b> ${LEVE.includes(x.e) ? 'les bras sont levés, vas-y doucement et garde 2 répétitions.' : 'la série s’arrête dès que l’épaule monte vers l’oreille, même si le bras peut encore.'}</p>` : ''}</div>
${h.length > 1 ? courbe(h.slice(-8).map(z => { const b = mieux(x.e, z.series); return { x: z.date, y: corps(x.e) ? b.r : b.kg, t: txt(x.e, b) }; }), corps(x.e) ? 'rép.' : 'kg', 2) : ''}
${m.length && !faitsE ? `<div class="row"><span class="s f1">Montée conseillée : ${m.map(s => `${nf(s.kg, 2)} × ${s.r}`).join(', ')}</span><button data-a="montee:${i}">C’est fait</button></div>` : ''}
${x.series.length ? `<div class="puces">${x.series.map((s, j) => `<button class="puce${s.t === 'E' ? ' e' : ''}" data-a="feuille:serie:${a.id}:${i}:${j}" aria-label="Modifier ${txt(x.e, s)}">${s.t === 'E' ? 'Éch. ' : ''}${txt(x.e, s)}${s.echec ? ' ✕' : ''}</button>`).join('')}</div>` : ''}
<div class="saisie"><label>${corps(x.e) ? 'Lest en kg' : e.type === 'halteres' ? 'Kg par haltère' : 'Kilos'}<span class="pas"><button data-a="pm:${i}:kg:-1" aria-label="Moins">−</button><input id="kg${i}" data-s="${i}:kg" inputmode="decimal" autocomplete="off" value="${v.kg === '' ? '' : nf(num(v.kg) ?? 0, 2)}" placeholder="?"><button data-a="pm:${i}:kg:1" aria-label="Plus">+</button></span></label>
<label>Répétitions<span class="pas"><button data-a="pm:${i}:r:-1" aria-label="Moins">−</button><input id="r${i}" data-s="${i}:r" inputmode="numeric" autocomplete="off" value="${v.r}"><button data-a="pm:${i}:r:1" aria-label="Plus">+</button></span></label></div>
<p class="s d" id="cote${i}">${e.type === 'barre' && kg ? parCote(kg) || TYPES.barre.aide : TYPES[e.type].aide}</p>
<div class="row"><label class="c f1"><input type="checkbox" id="echec${i}" data-s="${i}:echec"${v.echec ? ' checked' : ''}>Jusqu’à l’échec</label><label class="c"><input type="checkbox" id="ech${i}" data-s="${i}:t"${v.t === 'E' ? ' checked' : ''}>Échauffement</label></div>
<button class="p xl" data-a="valider:${i}">Valider la série</button>
<div class="row"><button data-a="feuille:choix:${i}">Machine prise ?</button><button data-a="plustard:${i}">Faire plus tard</button><button class="g" data-a="retirer:${i}">Retirer</button></div></div></div>`;
}
const majActive = fn => { const a = active(); if (!a) return; const id = a.id; delete a.id; fn(a); garder('seances', id, a); };
function demarrer(t) {
  if (active()) { S.tab = 'seance'; return rendre(); }
  const d = new Date(), max = reprise().max || 9;
  garder('seances', 's' + uid(), { date: iso(d), heure: `${d.getHours()}:${p2(d.getMinutes())}`, debut: Date.now(), type: t, statut: 'encours', club: P().club, exos: progJour(t).map(x => ({ e: x.e, s: Math.min(x.s, max), series: [] })) });
  S.tab = 'seance'; S.ouvert = 0; S.saisie = {}; rendre(); scrollTo(0, 0);
  for (const x of progJour(t)) if (GESTES[x.e]) new Image().src = `gestes/${x.e}.webp`; // images prêtes même si le réseau est mauvais dans la salle
}

/* Chronomètre de repos */
let audio = null;
function lancerChrono(s, plat) { S.chrono = { fin: Date.now() + s * 1000, dur: s, plat }; try { audio ||= new (window.AudioContext || window.webkitAudioContext)(); audio.resume(); } catch { audio = null; } chrono(true); }
function bip() { try { [0, .25, .5].forEach(t => { const o = audio.createOscillator(), g = audio.createGain(); o.frequency.value = 880; g.gain.value = .25; o.connect(g).connect(audio.destination); o.start(audio.currentTime + t); o.stop(audio.currentTime + t + .15); }); } catch { /* pas de son */ } try { navigator.vibrate?.([200, 100, 200]); } catch { /* pas de vibration */ } }
function chrono() {
  const c = $('#chrono'), t = S.chrono; document.body.classList.toggle('repos', !!t);
  if (!t) { c.hidden = true; c.innerHTML = ''; return; }
  const r = Math.ceil((t.fin - Date.now()) / 1000);
  if (c.hidden || !c.innerHTML) { c.hidden = false; c.innerHTML = '<i></i><div class="w"><span class="n" role="timer"></span><button data-a="chrono:-15">−15 s</button><button data-a="chrono:30">+30 s</button><button data-a="chrono:stop">Fermer</button></div>'; }
  c.querySelector('.n').textContent = r > 0 ? `${Math.floor(r / 60)}:${p2(r % 60)}` : t.plat ? 'C’est prêt' : 'C’est reparti';
  c.querySelector('i').style.width = Math.max(0, Math.min(100, r / t.dur * 100)) + '%';
  if (r <= 0 && !t.sonne) { t.sonne = true; bip(); }
  if (r < (t.plat ? -120 : -20)) { S.chrono = null; chrono(); }
}
setInterval(() => S.chrono && chrono(), 250);

/* ================= Progrès ================= */
function progres() {
  const f = finies();
  if (!f.length) return `<div class="w titre"><h1>Tes progrès</h1></div><section class="w"><div class="bloc pile"><p>Les courbes arrivent dès ta première séance terminée : charge par machine, séries par muscle, régularité et poids.</p><button class="p" data-a="tab:seance">Choisir une séance</button></div></section><div class="deux">${courbePoids()}${mensurations()}</div>`;
  const dispo = [...new Set(f.flatMap(s => s.exos.filter(x => travail(x).length).map(x => x.e)))];
  if (!dispo.includes(S.progExo)) S.progExo = dispo.map(e => [e, histo(e).length]).sort((a, b) => b[1] - a[1])[0]?.[0];
  const id = S.progExo, h = id ? histo(id) : [], cor = id && corps(id);
  const M = cor ? { charge: ['Répétitions', s => Math.max(...s.map(x => x.r)), 'rép.'] } : { charge: ['Charge', s => Math.max(...s.map(x => x.kg)), 'kg'], e1rm: ['Force estimée', s => Math.max(...s.map(x => e1(x.kg, x.r))), 'kg'], volume: ['Volume', s => somme(s, x => x.kg * x.r), 'kg'] };
  const mk = M[S.mesure] ? S.mesure : 'charge', pts = h.map(x => ({ x: x.date, y: M[mk][1](x.series), t: `${nf(M[mk][1](x.series))} ${M[mk][2]} (${x.series.map(s => txt(id, s)).join(', ')})` }));
  const dif = pts.length > 1 ? pts.at(-1).y - pts[0].y : 0, u = M[mk][2];
  const l = lundi(auj()), sumV = w => volumes(f.filter(s => lundi(s.date) === w).flatMap(s => s.exos)), parM = sumV(l), avant = sumV(plus(l, -7));
  const mm = MUSCLES.filter(m => parM[m] || avant[m] || (m !== 'Jambes' && m !== 'Abdos') || P().jambes), mx = Math.max(22, ...Object.values(parM), ...Object.values(avant));
  const ind = indiceForce(), gain = ind.at(-1).y - 100;
  const sems = [...Array(8)].map((_, i) => plus(l, -7 * (7 - i))), nb = sems.map(x => f.filter(s => lundi(s.date) === x).length);
  const recs = dispo.map(e => { const hh2 = histo(e); let best = null; hh2.forEach(z => { const m = mieux(e, z.series); if (!best || force(e, m) > force(e, best.m)) best = { m, date: z.date }; }); return { e, ...best }; });
  return `<div class="w titre"><h1>${ind.length > 1 && Math.abs(gain) >= .5 ? `${gain > 0 ? '+' : ''}${nf(gain, 0)} % de force depuis le ${dcourt(ind[0].x)}` : 'Tes progrès'}</h1></div>
<section class="w"><p class="d">Moyenne de tous tes exercices, en comparant chacun avec sa fois d’avant. 100 = ta première séance.</p>${courbe(ind.map(p => ({ ...p, t: `${nf(p.y, 0)}, soit ${p.y >= 100 ? '+' : ''}${nf(p.y - 100, 0)} %` })), '', 0)}</section>${bilan()}${recuperation()}
<section class="w"><h2>Par exercice</h2>${pts.length > 1 ? `<p><b class="n">${dif > 0 ? '+' : ''}${nf(dif)} ${u}</b> depuis le ${dcourt(pts[0].x)}</p>` : ''}<label>Exercice<select id="progexo" data-c="progexo">${MUSCLES.map(m => { const o = dispo.filter(e => exo(e).muscle === m); return o.length ? `<optgroup label="${m}">${o.map(e => `<option value="${esc(e)}"${e === id ? ' selected' : ''}>${esc(exo(e).nom)}</option>`).join('')}</optgroup>` : ''; }).join('')}</select></label>
${Object.keys(M).length > 1 ? `<div class="seg" role="group" aria-label="Mesure">${Object.entries(M).map(([k, m]) => `<button data-a="mesure:${k}" aria-pressed="${k === mk}">${m[0]}</button>`).join('')}</div>` : ''}
${pts.length ? courbe(pts, u) : ''}${mk === 'e1rm' ? '<p class="s d">Le poids que tu pourrais soulever une seule fois, estimé avec la formule d’Epley. Au-delà de 12 répétitions, c’est peu précis.</p>' : ''}
<details><summary>Voir les chiffres</summary><table><thead><tr><th>Date</th><th>Séries</th></tr></thead><tbody>${[...h].reverse().map(x => `<tr><td>${dcourt(x.date)}</td><td>${x.series.map(s => txt(id, s)).join('<br>')}</td></tr>`).join('')}</tbody></table></details></section>
<div class="deux"><section class="w"><h2>Séries par muscle cette semaine</h2>${mm.map(m => `<div class="muscle"><span>${m}<br><small class="d">avant : ${nf(avant[m])}</small></span><div class="rail zone" style="--a:${ZONE[0] / mx * 100}%;--b:${ZONE[1] / mx * 100}%"><i style="width:${parM[m] / mx * 100}%"></i></div><b class="n">${nf(parM[m])}</b></div>`).join('')}<p class="s d">Entre les deux traits : 11 à 18 séries, la zone à viser une fois la reprise finie. « Avant » est la semaine dernière. Une série compte pour une demie quand le muscle aide seulement.</p></section>
<section class="w"><h2>Séances par semaine</h2><div style="display:grid;grid-template-columns:repeat(8,minmax(0,1fr));gap:2px;align-items:end;height:130px" role="img" aria-label="${nb.map((n, i) => `semaine du ${dcourt(sems[i])} : ${n}`).join(', ')}">${nb.map((n, i) => `<div style="display:grid;justify-items:center;gap:4px"><b class="n s">${n || ''}</b><div style="width:24px;height:${n * 20}px;background:var(--serie);border-radius:4px 4px 0 0"></div><span class="s d" style="font-size:13px;white-space:nowrap;min-height:19px">${i % 2 ? '' : fmt(sems[i], { day: 'numeric', month: 'numeric' })}</span></div>`).join('')}</div></section></div>
<div class="deux"><section class="w"><h2>Records</h2><div>${recs.map(r => `<div class="li"><span class="f1">${esc(exo(r.e).nom)}<br><span class="s d">${dcourt(r.date)}</span></span><span class="n">${txt(r.e, r.m)}</span></div>`).join('')}</div></section><div>${courbePoids()}${mensurations()}</div></div>
<section class="w"><button data-a="feuille:methode">Pourquoi ce programme ? Les études</button></section><section class="w"><h2>Toutes les séances</h2><div>${[...f].reverse().slice(0, S.tout ? 999 : 10).map(s => `<button class="li" data-a="feuille:detail:${s.id}"><span class="f1"><b>${SEANCES[s.type].nom}</b><br><span class="s d">${maj(dlong(s.date))}</span></span><span class="n">${nf(volume(s), 0)} kg</span></button>`).join('')}</div>${f.length > 10 && !S.tout ? '<button data-a="tout">Voir les plus anciennes</button>' : ''}</section>`;
}
const MESURES = { bras: 'Bras contracté', torse: 'Poitrine', epaules: 'Épaules', taille: 'Taille', cuisse: 'Cuisse' };
function mensurations() {
  const k = MESURES[S.mens] ? S.mens : 'bras', l = Object.values(D.jours).filter(j => j.mesures?.[k]).sort((a, b) => a.date < b.date ? -1 : 1);
  return `<section class="w"><h2>Mes mesures</h2><div class="seg" role="group" aria-label="Mesure">${Object.entries(MESURES).map(([q, n]) => `<button data-a="mens:${q}" aria-pressed="${q === k}">${n}</button>`).join('')}</div>${l.length ? courbe(l.map(j => ({ x: j.date, y: j.mesures[k] })), 'cm') : '<p class="d">Le mètre ruban montre le muscle mieux que la balance. Mesure une fois par mois, au même endroit.</p>'}<button data-a="feuille:mesures">Noter mes mesures</button></section>`;
}
function recuperation() { const p = P(), j = jour(auj()); return `<section class="w"><h2>Récupération</h2><div class="pile" style="gap:6px"><span>Sommeil de cette nuit</span><div class="seg" role="group" aria-label="Heures de sommeil">${[5, 6, 7, 8, 9].map(h => `<button data-a="sommeil:${h}" aria-pressed="${j.sommeil === h}">${h} h</button>`).join('')}</div>${j.sommeil && j.sommeil < 7 ? '<p class="s d">Nuit courte : garde les charges prévues, mais arrête-toi 2 répétitions avant l’échec.</p>' : ''}</div>${p.creatine ? `<label class="c"><input type="checkbox" id="crea" data-c="crea"${j.crea ? ' checked' : ''}>Créatine prise, 3 g</label>` : ''}</section>`; }
function bilan() {
  const t = tendance(), c = cible(), l = [], sem = [...Array(7)].map((_, i) => D.jours[plus(auj(), -i)]).filter(j => j?.repas?.length), ok = c ? sem.filter(j => total(j.repas).p >= c.p * .9).length : 0;
  const nuits = [...Array(7)].map((_, i) => D.jours[plus(auj(), -i)]?.sommeil).filter(Boolean), m = finies().filter(s => ecart(s.date, auj()) < 28).length;
  l.push(['Séances sur 4 semaines', `${m} sur 12`, m >= 10 ? 'Régulier. C’est ce qui compte le plus.' : 'Vise trois par semaine.']);
  if (t) l.push(['Poids', `${t.pc > 0 ? '+' : ''}${nf(t.pc, 2)} % / sem.`, t.sens === 0 ? 'Dans la bonne zone. Ne change rien.' : t.frais ? 'Tes calories viennent de changer. Attends quelques semaines.' : `Zone visée : ${nf(t.a, 2)} à ${nf(t.b, 2)} %. Tes calories se règlent toutes seules à chaque pesée.`]);
  else l.push(['Poids', 'À suivre', 'Il faut trois pesées pour juger. Je te les demande toutes les deux semaines.']);
  l.push(['Protéines', sem.length ? `${ok} jour${ok > 1 ? 's' : ''} sur ${sem.length}` : 'À suivre', sem.length ? `Jours notés cette semaine avec au moins ${c ? nf(c.p * .9, 0) : ''} g.` : 'Note tes repas pour le voir.']);
  if (nuits.length) { const s = somme(nuits, x => x) / nuits.length; l.push(['Sommeil', `${nf(s)} h`, s >= 7 ? 'Assez pour bien récupérer.' : 'Vise au moins 7 heures.']); }
  return `<section class="w"><h2>Est-ce que ça marche ?</h2><div>${l.map(([a, b, d, e]) => `<div class="li" style="flex-wrap:wrap"><span class="f1">${a}<br><span class="s d">${d}</span></span><span class="n">${b}</span>${e || ''}</div>`).join('')}</div></section>`;
}
function courbePoids() {
  const l = Object.values(D.jours).filter(j => j.poids).sort((a, b) => a.date < b.date ? -1 : 1);
  return `<section class="w"><h2>Mon poids</h2>${l.length ? courbe(l.map(j => ({ x: j.date, y: j.poids })), 'kg') : '<p class="d">Je te le demande toutes les deux semaines.</p>'}<button data-a="feuille:pesee">Noter mon poids</button></section>`;
}

/* ================= Repas ================= */
function repas() {
  const o = { journal: 'Journal', menus: 'Menus', gouts: 'Mes goûts' };
  return `<div class="w titre pile"><h1>Repas</h1><div class="seg" role="group" aria-label="Partie">${Object.entries(o).map(([k, n]) => `<button data-a="sous:${k}" aria-pressed="${S.sousRepas === k}">${n}</button>`).join('')}</div></div>${{ journal, menus: vueMenus, gouts }[S.sousRepas]()}`;
}
function journal() {
  const d = S.jourRepas || auj(), j = jour(d), t = total(j.repas), c = cible();
  return `<section class="w"><div class="row nw sb"><button data-a="jour:-1" aria-label="Jour précédent">‹</button><h2>${quand(d)}</h2><button data-a="jour:1" aria-label="Jour suivant"${d >= auj() ? ' disabled' : ''}>›</button></div>
${c ? `<div class="bloc pile">${barre('Calories', t.k, c.k, 'kcal')}${barre('Protéines', t.p, c.p, 'g')}${barre('Glucides', t.gl, c.g, 'g')}${barre('Lipides', t.l, c.l, 'g')}<p class="s d">${t.k > c.k ? `${nf(t.k - c.k, 0)} kcal au-dessus. Ça arrive, regarde plutôt la semaine.` : `Il reste ${nf(c.k - t.k, 0)} kcal et ${nf(Math.max(0, c.p - t.p), 0)} g de protéines.`}${c.complet ? '' : ' Objectif approximatif : complète tes réglages.'} Vise au moins ${c.repas} g de protéines par repas : la coche ✓ apparaît quand c’est bon.</p></div>` : '<button class="p" data-a="feuille:reglages">Entrer mon poids pour avoir un objectif</button>'}</section>
<div class="w">${Object.entries(CRENEAUX).map(([cr, n]) => { const l = j.repas.filter(x => x.cr === cr), m = menus().jours[d]?.[cr], s = total(l); return `<section style="padding-block:18px 0"><div class="row sb nw"><h2>${n}</h2><span class="s d">${l.length ? `${nf(s.k, 0)} kcal, ${nf(s.p, 0)} g prot.${c && s.p >= c.repas ? ' ✓' : ''}` : ''}</span></div>
${l.map(x => `<button class="li" data-a="feuille:entree:${d}:${x.id}"><span class="f1">${esc(x.nom)}</span><span class="d s">${nf(x.g, 0)} g</span><span class="n">${nf(x.k, 0)}</span></button>`).join('')}
<div class="row" style="padding-top:8px"><button data-a="feuille:aliment:${d}:${cr}">Ajouter</button>${auTravail(d, cr) && !l.length ? `<button class="p" data-a="feuille:travail:${d}:${cr}">Noter mon repas au travail</button>` : ''}${m?.r && !l.length ? `<button class="g" style="text-align:left" data-a="mange:${d}:${cr}">J’ai mangé : ${RECETTES[m.r].nom}</button>` : ''}</div></section>`; }).join('')}</div>
<section class="w"><h2>Eau</h2><div class="verres" role="group" aria-label="Verres de 25 cl">${[...Array(8)].map((_, i) => `<button class="${i < j.eau ? 'on' : ''}" data-a="eau:${d}:${i + 1}" aria-label="${pl(i + 1, 'verre')}"></button>`).join('')}</div><p class="s d">${nf(j.eau * .25, 2)} L notés, un verre fait 25 cl. Bois plus les jours de salle.</p>
${j.repas.length ? '' : `<button data-a="copierhier:${d}">Copier les repas de la veille</button>`}</section>`;
}
function vueMenus() {
  const m = menus().jours, js = Object.keys(m).filter(d => d >= auj()).sort();
  if (!js.length) return `<section class="w"><div class="bloc pile"><h2>Tes repas, avec ce que tu aimes</h2><p>Je calcule les quantités pour ton objectif de prise de muscle. Les repas pris au travail restent libres, et les autres compensent s’il manque des protéines. Recettes à l’air fryer, au mixeur ou à la poêle, 30 minutes au plus.</p><button class="p" data-a="menus">Préparer mes menus</button><button class="g" data-a="sous:gouts">Vérifier mes goûts d’abord</button></div></section>`;
  const prevus = new Set([...semaine(lundi(auj())), ...semaine(plus(lundi(auj()), 7))].filter(x => !x.passe).map(x => x.d));
  return `<section class="w"><div class="row"><button data-a="menus">Refaire les menus</button><button class="g" data-a="tab:courses">Voir les courses</button><button class="g" data-a="feuille:recettes">Toutes les recettes</button></div><label class="c"><input type="checkbox" id="whey" data-c="whey"${P().whey ? ' checked' : ''}>J’ai de la protéine en poudre</label><p class="s d">Touche un plat pour voir comment le faire.</p></section><div class="deux">${js.map(d => { const t = total(Object.entries(m[d]).map(([cr, x]) => valCase(x, cr))); return `<section class="w"><div class="pile" style="gap:2px"><h2>${quand(d)}</h2><p class="s d">${Object.keys(m[d]).length < 4 ? 'Repas qui restent' : `${Object.values(m[d]).some(x => x.w) ? 'Environ ' : ''}${nf(t.k, 0)} kcal, ${nf(t.p, 0)} g de protéines`}${prevus.has(d) ? '. Jour de salle : collation une heure avant' : ''}</p></div><div>${Object.keys(CRENEAUX).map(cr => { const x = m[d][cr]; if (!x) return ''; if (x.w) return `<div class="li"><span class="f1"><span class="s d">${CRENEAUX[cr]}</span><br>Au travail</span>${d === auj() ? `<button data-a="feuille:travail:${d}:${cr}">Noter</button>` : ''}<button class="g" data-a="changer:${d}:${cr}">Cuisiner</button></div>`; const r = RECETTES[x.r]; return `<div class="li"><button class="f1" data-a="feuille:recette:${x.r}:${x.f}:${cr}:${d}"><span class="s d">${CRENEAUX[cr]}, ${x.reste ? 'déjà prêt, à réchauffer' : `${r.outil ? r.outil.toLowerCase() + ', ' : ''}${r.min} min${x.pour ? ', pour 2 repas' : ''}`}</span><br><b>${r.nom}</b></button><button data-a="changer:${d}:${cr}">Changer</button></div>`; }).join('')}</div></section>`; }).join('')}</div>`;
}

/* ================= Courses ================= */
const panier = () => ({ magasin: 'lidl', pris: {}, stock: {}, fonds: {}, extra: [], histo: [], le: '', h: 0, duree: 7, ...(D.reglages.courses || {}) });
const majPanier = o => { if (!pretOuDire()) return false; garder('reglages', 'courses', { ...panier(), ...o }); return true; };
const restants = h => Object.keys(CRENEAUX).slice(h < 10 ? 0 : h < 14 ? 1 : h < 18 ? 2 : h < 21 ? 3 : 4); // repas encore à faire dans la journée
function besoins(d, crs, q) { for (const cr of crs) { const x = menus().jours[d]?.[cr]; if (x?.r) for (const y of plat(x.r, x.f)) q[y.a] = (q[y.a] || 0) + y.g; } return q; }
function listeCourses() { const q = {}; for (const d in menus().jours) if (d >= auj()) besoins(d, d === auj() ? restants(new Date().getHours()) : Object.keys(CRENEAUX), q); return q; }
function consommer() { // retire de la réserve ce que les menus des jours passés ont utilisé
  const c = panier(); if (!c.le || c.le >= auj()) return; const q = {}, stock = {};
  for (let d = c.le; d < auj(); d = plus(d, 1)) besoins(d, d === c.le ? restants(c.h) : Object.keys(CRENEAUX), q);
  for (const [a, x] of Object.entries(c.stock)) { const g = x.g - (q[a] || 0); if (g > 5 && (['s', 'c'].includes(ACHATS[a]?.rayon) || ecart(x.d, auj()) < 17)) stock[a] = { ...x, g }; }
  garder('reglages', 'courses', { ...c, stock, le: auj(), h: 0 });
}
function completerMenus() { // prévoit la suite, sans toucher aux jours déjà prévus
  const m = copie(menus()), fin = Object.keys(m.jours).filter(d => d >= depart()).sort().at(-1); if (!fin) return genererMenus();
  const st = reserve(), q = listeCourses(); for (const a in q) st[a] = Math.max(0, (st[a] || 0) - q[a]);
  garder('reglages', 'menu', { jours: { ...m.jours, ...planifier(plus(fin, 1), dureeMenu(), st) }, sig: signature() });
}
function aAcheter() {
  const q = listeCourses(), c = panier(), de = MAGASINS[c.magasin].de;
  return Object.keys(q).filter(a => ACHATS[a] && a !== 'whey').map(a => {
    const x = ACHATS[a], g = q[a] - (c.stock[a]?.g || 0), p = de ? x.pde : x.pfr; if (g <= Math.max(5, q[a] * .06)) return null;
    const n = p ? Math.max(1, Math.ceil(g / p - .06)) : Math.max(1, Math.ceil(g / ALIMENTS[a].u - .05));
    return { a, x, g, n, prix: n * (PRIX[a] || 1), perdu: VIE[a] && p ? Math.max(0, n * p - g) : 0, achat: p ? n * p : n * ALIMENTS[a].u, texte: !p ? pl(n, 'pièce') : a === 'oeuf' ? `${pl(n, 'boîte')} de ${p / 55}` : x.boite === 'pièce' || x.boite === 'pain' || x.boite === 'baguette' ? pl(n, x.boite) : `${pl(n, x.boite)} de ${p >= 1000 ? nf(p / 1000) + (a === 'lait' ? ' L' : ' kg') : nf(p) + (['huile', 'soja', 'creme'].includes(a) ? ' ml' : ' g')}` };
  }).filter(Boolean);
}
function ferieSarre(d) { // jours où les magasins allemands sont fermés
  if (['01-01', '05-01', '08-15', '10-03', '11-01', '12-25', '12-26'].includes(d.slice(5))) return true;
  const y = +d.slice(0, 4), a = y % 19, b = y / 100 | 0, c = y % 100, e = (19 * a + b - (b >> 2) - ((b - ((b + 8) / 25 | 0) + 1) / 3 | 0) + 15) % 30, l = (32 + 2 * (b % 4) + 2 * (c >> 2) - e - c % 4) % 7, m = (a + 11 * e + 22 * l) / 451 | 0, z = e + l - 7 * m + 114;
  const p = `${y}-${p2(z / 31 | 0)}-${p2(z % 31 + 1)}`; return [-2, 1, 39, 50, 60].some(n => plus(p, n) === d);
}
function ouverture(m) {
  if (!MAGASINS[m].de) return jd(auj()).getDay() === 0 ? 'On est dimanche : vérifie l’horaire de ton magasin avant de partir.' : '';
  const ferme = d => jd(d).getDay() === 0 || ferieSarre(d), t = auj().slice(5); let r = plus(auj(), 1); while (ferme(r)) r = plus(r, 1);
  if (ferme(auj())) return `<b>Fermé aujourd’hui en Allemagne.</b> Ça rouvre ${quand(r).toLowerCase()}.`;
  const suite = r === plus(auj(), 1) ? '' : ` Ensuite c’est fermé jusqu’à ${quand(r).toLowerCase()}.`;
  if (t === '12-24' || t === '12-31') return `<b>Aujourd’hui, ça ferme tôt</b>, souvent dès 14 h. Vérifie l’horaire de ton magasin.${suite}`;
  return suite ? `<b>Demain, c’est fermé en Allemagne.</b> Ça rouvre ${quand(r).toLowerCase()}.` : 'Fermé le dimanche et les jours fériés allemands. En Sarre, ça ferme à 20 h au plus tard.';
}
function avantDepart(m) { // dernier jour ouvert avant le début des menus
  const t = depart(); let d = plus(t, -1); while (d > auj() && (jd(d).getDay() === 0 || MAGASINS[m].de && ferieSarre(d))) d = plus(d, -1);
  return `<b>Tes menus commencent ${quand(t).toLowerCase()}.</b> Fais tes courses ${quand(d).toLowerCase()}.`;
}
function ligneCourse(id, fr, de, texte, pris, fiche) { return `<div class="li course${pris ? ' pris' : ''}"><label class="c f1"><input type="checkbox" id="co-${esc(id)}" data-c="pris:${esc(id)}"${pris ? ' checked' : ''}><span class="f1"><b>${esc(fr)}</b>${de ? `<br><span lang="de">${de}</span>` : ''}${texte ? `<br><span class="s d">${texte}</span>` : ''}</span></label><button class="g" data-a="${fiche}" aria-label="Options pour ${esc(fr)}">•••</button></div>`; }
function courses() {
  const c = panier(), M = MAGASINS[c.magasin], l = aAcheter(), js = Object.keys(menus().jours).filter(d => d >= auj()).sort(), fin = js.at(-1), texteR = [...new Set(js.flatMap(d => Object.values(menus().jours[d])).filter(x => x.r).map(x => x.r))].map(k => RECETTES[k].etapes.join(' ')).join(' ').toLowerCase(), fonds = Object.keys(FONDS).filter(k => !c.fonds[k] && (c.pris[k] || new RegExp(`(^|[^a-zà-ÿ])${k}([^a-zà-ÿ]|$)`).test(texteR)));
  const tout = [...l.map(x => x.a), ...c.extra.map(x => x.id)], prix = somme(l, x => x.prix), restes = l.filter(x => x.perdu > 60), pris = tout.filter(k => c.pris[k]).length, o = ouverture(c.magasin), mois = c.histo.filter(x => x.d.slice(0, 7) === auj().slice(0, 7) && x.prix);
  const titre = k => `<h2>${RAYONS[k][0]}${M.de ? ` <span class="s d" lang="de">${RAYONS[k][1]}</span>` : ''}</h2>`;
  return `<div class="w titre pile"><h1>Courses</h1><div class="seg" role="group" aria-label="Magasin">${Object.entries(MAGASINS).map(([k, m]) => `<button data-a="magasin:${k}" aria-pressed="${k === c.magasin}">${m.nom}</button>`).join('')}</div><div class="seg" role="group" aria-label="Durée">${[[7, '1 semaine'], [14, '2 semaines']].map(([k, m]) => `<button data-a="dureecourses:${k}" aria-pressed="${k === dureeMenu()}">${m}</button>`).join('')}</div>${depart() > auj() ? `<p>${avantDepart(c.magasin)}</p>` : ''}${o ? `<p>${o}</p>` : ''}</div>
<section class="w">${!js.length ? '<p>La liste se remplit à partir de tes menus.</p>' : `${l.length ? `<h2>${pl(l.length, 'article')}, environ ${nf(Math.max(5, Math.round(prix / 5) * 5))} €</h2>` : ''}<p class="d">Pour une personne, jusqu’à ${quand(fin).toLowerCase()}. ${l.length ? 'Le prix est une estimation.' : ''}${pris ? ` ${pris} dans le caddie.` : ''}</p>`}${!js.length || ecart(auj(), fin) < 3 ? '<button data-a="prevoir">Prévoir la suite</button>' : ''}</section>
${!l.length && js.length ? '<section class="w"><div class="bloc"><b>Tu as tout ce qu’il faut</b> pour tes menus.</div></section>' : ''}
<div class="deux">${Object.keys(RAYONS).map(k => { const z = l.filter(x => x.x.rayon === k); return z.length ? `<section class="w">${titre(k)}<div>${z.map(x => ligneCourse(x.a, x.x.fr, M.de ? x.x.de : '', x.texte, c.pris[x.a], 'feuille:article:' + x.a)).join('')}</div></section>` : ''; }).join('')}
${fonds.length ? `<section class="w"><details${fonds.some(k => c.pris[k]) ? ' open' : ''}><summary>Épices, si tu n’en as pas (${fonds.length})</summary><p class="s d">Pas obligatoire. Touche ••• si tu l’as déjà.</p><div>${fonds.map(k => ligneCourse(k, FONDS[k][0], M.de ? FONDS[k][1] : '', '', c.pris[k], 'jai:' + k)).join('')}</div></details></section>` : ''}
<section class="w"><h2>Autre chose</h2>${c.extra.length ? `<div>${c.extra.map(x => ligneCourse(x.id, x.nom, '', '', c.pris[x.id], 'oterextra:' + x.id)).join('')}</div>` : ''}<div class="row nw"><input id="extra" placeholder="Papier toilette, lessive…" aria-label="Ajouter un article" maxlength="60"><button data-a="ajouterextra">Ajouter</button></div></section></div>
<section class="w"><button class="p xl" data-a="feuille:finicourses"${pris ? '' : ' disabled'}>J’ai fini mes courses</button><p class="s d">Ce qui n’est pas coché reste dans la liste, pour un autre magasin. Les paquets indiqués sont les plus courants : regarde le poids en rayon.${restes.length ? ` Il restera un peu de ${restes.map(x => x.x.fr.toLowerCase()).join(', ')} : finis-les en premier.` : ''}${l.some(x => x.x.rayon === 'v') ? ' Congèle la viande et le poisson que tu ne manges pas dans les deux jours.' : ''}</p><div class="row"><button data-a="feuille:maison">Ce que j’ai à la maison</button><button class="g" data-a="copiercourses">Copier la liste</button></div>${mois.length ? `<p>Ce mois-ci : <b class="n">${nf(somme(mois, x => x.prix), 2)} €</b> en ${pl(mois.length, 'fois', 'fois')}.</p>` : ''}</section>`;
}
function gouts() {
  const g = P().gouts;
  return `<section class="w"><p>Touche une fois pour « j’aime », deux fois pour « je n’aime pas ». Les menus évitent ce que tu barres.</p></section>${Object.entries(CATS).filter(([c]) => c !== 'x').map(([c, n]) => `<section class="w"><h2>${n}</h2><div class="gouts">${Object.values(ALIMENTS).filter(a => a.cat === c && !/cuit|cuites/.test(a.nom) || a.id === 'crevettes' && c === 'v' || a.id === 'lentilles' && c === 'f').map(a => `<button class="${g[a.id] === 1 ? 'oui' : g[a.id] === -1 ? 'non' : ''}" data-a="gout:${a.id}" aria-label="${esc(a.nom)} : ${g[a.id] === 1 ? 'j’aime' : g[a.id] === -1 ? 'je n’aime pas' : 'neutre'}">${a.nom.replace(/,.*$/, '')}</button>`).join('')}</div></section>`).join('')}`;
}
function ajouterEntrees(d, cr, l) {
  const j = jour(d), neuf = l.map(x => ({ id: uid(), cr, ...x })); if (!majJour(d, { repas: [...j.repas, ...neuf] })) return false;
  const ids = neuf.map(x => x.id); toast(l.length > 1 ? 'Repas ajouté' : `${l[0].nom} ajouté`, () => majJour(d, { repas: jour(d).repas.filter(x => !ids.includes(x.id)) })); return true;
}
const entreesPlat = (r, f) => plat(r, f).map(x => ({ a: x.a, nom: ALIMENTS[x.a].nom, g: x.g, ...val(ALIMENTS[x.a], x.g) }));

/* ================= Planning et affluence ================= */
function affluence() { // moyenne des notes de l'utilisateur, par jour et tranche
  const o = {}; for (const s of finies()) if (s.affl) { const h = parseInt(s.heure), t = [...TRANCHES].reverse().find(x => h >= x); if (t == null) continue; const k = (jd(s.date).getDay() || 7) + '-' + t; (o[k] ||= []).push(s.affl); } return o;
}
const NIV = ['', 'calme', 'moyen', 'chargé'];
function salle() {
  const l = plus(lundi(auj()), 7 * S.sem), plan = planSemaine(l), sem = semaine(l), p = P(), par = Object.fromEntries(sem.map(x => [x.d, x])), jours = [...Array(7)].map((_, i) => plus(l, i)), notes = affluence();
  const dates = sem.filter(x => !x.passe).map(x => x.d), suite = dates.some((d, i) => i && ecart(dates[i - 1], d) === 1), vac = VACANCES.some(([a, b]) => jours.some(d => d >= a && d <= b && d >= auj()));
  const cel = (j, t) => { const n = notes[j + '-' + t], r = REPERE[j > 5 ? 'weekend' : 'semaine'][t]; return n ? { v: Math.round(somme(n, x => x) / n.length), n: n.length } : r ? { v: r } : null; };
  const c = S.aff && cel(...S.aff.split('-').map(Number));
  return `<div class="w titre"><h1>Planning</h1></div>
<section class="w"><div class="row nw sb"><button data-a="sem:-1" aria-label="Semaine précédente"${S.sem <= 0 ? ' disabled' : ''}>‹</button><h2>${S.sem === 0 ? 'Cette semaine' : S.sem === 1 ? 'Semaine prochaine' : 'Semaine du ' + dcourt(l)}</h2><button data-a="sem:1" aria-label="Semaine suivante">›</button></div>
<div class="jours">${jours.map(d => { const x = par[d]; return `<button class="${x && !x.passe ? 'on s' + x.type : ''}${d === auj() ? ' auj' : ''}" data-a="feuille:jour:${d}" aria-label="${esc(maj(dlong(d)))}${x ? ', salle' : ', repos'}">${fmt(d, { weekday: 'short' }).replace('.', '')}<b>${jd(d).getDate()}</b><small>${x ? (x.fait ? '✓' : hh(x.h).replace(' h', 'h').replace(' ', '')) : ''}</small></button>`; }).join('')}</div>
<p class="s d">Touche un jour pour ajouter, déplacer ou enlever une séance.</p>
${suite ? '<p><b style="color:var(--alerte)">Deux jours de suite.</b> Tu préfères un jour de repos entre deux séances.</p>' : ''}
${vac ? '<p>Tu es en vacances une partie de cette semaine : va en matinée, c’est plus calme.</p>' : ''}
<p class="s">D’après AKIRA, ton dernier cours finit à 15 h le jeudi et tu n’as pas cours le mercredi. Le jeudi, tu dînes au travail : garde le temps d’y revenir.</p></section>
<section class="w"><h2>Ma semaine habituelle</h2><div class="row"><button data-a="habitude:mjs">Mardi, jeudi, samedi</button><button data-a="habitude:mjd">Mardi, jeudi, dimanche</button><button data-a="habitude:mes">Mercredi, samedi</button></div></section>
<section class="w"><h2>Quand y a-t-il du monde ?</h2><div class="aff"><span></span>${['L', 'M', 'M', 'J', 'V', 'S', 'D'].map(x => `<b>${x}</b>`).join('')}${TRANCHES.map(t => `<span class="d">${t} h</span>${[1, 2, 3, 4, 5, 6, 7].map(j => { const x = cel(j, t); return x ? `<button class="a${x.v}${x.n ? ' moi' : ''}" data-a="aff:${j}-${t}" aria-label="${NIV[x.v]}">${x.n || ''}</button>` : '<span></span>'; }).join('')}`).join('')}</div>
<p class="bulle"><b>${c ? `${['', 'Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi', 'Dimanche'][S.aff[0]]} à partir de ${S.aff.split('-')[1]} h : ${NIV[c.v]}${c.n ? `, d’après ${pl(c.n, 'note')} à toi` : ', habitude générale'}.` : ''}</b></p>
<div class="leg"><span><i class="a1"></i>Calme</span><span><i class="a2"></i>Moyen</span><span><i class="a3"></i>Chargé</span><span><i class="moi" style="box-shadow:inset 0 0 0 2.5px #f4b400"></i>Noté par toi</span></div>
<p class="s d">Au départ, ce sont des habitudes générales des salles, pas des mesures de ton club. Tes notes en fin de séance les remplacent peu à peu. L’appli Basic-Fit montre l’affluence de ton club : regarde-la avant de partir.</p>
<p><b>Pour éviter la foule :</b> arrive avant 17 h en semaine, et dès l’ouverture à 9 h le week-end. Janvier est souvent plus chargé.</p></section>
<section class="w"><h2>Mon club à Metz</h2><div>${Object.entries(CLUBS).map(([k, n]) => `<label class="c li"><input type="radio" style="width:22px;min-height:22px;flex:none" name="club" id="club-${k}" data-c="club:${k}"${p.club === k ? ' checked' : ''}><span>${n}</span></label>`).join('')}</div><p class="s d">Horaires annoncés pour les quatre : 6 h à 22 h 30 en semaine, 9 h à 19 h le week-end. Vérifie les jours fériés. <a href="https://www.basic-fit.com/fr-fr/salles-de-sport/metz" style="color:inherit">Voir sur basic-fit.com</a></p></section><section class="w"><button class="g" style="justify-self:start" data-a="feuille:reglages">Réglages</button></section>`;
}

/* ================= Feuilles (fenêtres) ================= */
const feuilles = {
  methode() { return ['Pourquoi ce programme', `<p>Le programme suit des synthèses d’études. Chaque point dit ce qu’on sait, ce que l’application en fait, et si c’est sûr.</p>${METHODE.map(([t, x, n, q, u]) => `<div class="pile" style="gap:4px;border-top:1px solid var(--trait);padding-top:12px"><h3>${t}</h3><p>${x}</p><p class="s d">${n}. <a href="${u}" style="color:inherit">${q}</a></p></div>`).join('')}`]; },
  pesee() { return ['Tu pèses combien ?', `<label>Poids en kilos<input id="f-poids" data-f="poids" inputmode="decimal" autocomplete="off" autofocus placeholder="${poidsActuel() ? nf(poidsActuel()) : ''}" value="${esc(S.f.poids ?? '')}"></label><button class="p xl" data-a="peser">Enregistrer</button><button data-a="fermer">Plus tard</button>`]; },
  mesures() { const m = jour(auj()).mesures || {}; return ['Mes mesures en cm', `<p class="d">Muscle froid, avant la séance. Remplis seulement ce que tu veux suivre.</p><div class="saisie">${Object.entries(MESURES).map(([k, n]) => `<label>${n}<input id="f-m${k}" data-f="m${k}" inputmode="decimal" value="${esc(S.f['m' + k] ?? m[k] ?? '')}"></label>`).join('')}</div><button class="p xl" data-a="sauvermesures">Enregistrer</button>`]; },
  travail(d, cr) {
    const f = S.f, l = assiette(), t = total(l);
    return [`${CRENEAUX[cr]} au travail`, `<p class="d">Pas besoin de balance : choisis à l’œil.</p>${ASSIETTE.map(([n, ch, , def], i) => { const a = f['a' + i] ?? ch[0][0], q = f['q' + i] ?? def; return `<div class="pile" style="gap:6px"><b>${n}</b><div class="seg" role="group" aria-label="Quantité">${['Rien', 'Un peu', 'Normal', 'Beaucoup'].map((x, k) => `<button data-a="fa:q${i}:${k}" aria-pressed="${q === k}">${x}</button>`).join('')}</div>${q ? `<div class="seg" role="group" aria-label="${n}">${ch.map(([id, x]) => `<button data-a="fa:a${i}:${id}" aria-pressed="${id === a}">${x}</button>`).join('')}</div>` : ''}</div>`; }).join('')}<p><b class="n">${nf(t.k, 0)} kcal</b>, ${nf(t.p, 0)} g de protéines environ.${cible() && t.p < cible().repas ? ' C’est peu : ajoute un yaourt ou reprends de la viande.' : ''}</p><button class="p xl" data-a="noterassiette:${d}:${cr}">Ajouter au journal</button>`];
  },
  reglages() {
    const p = P(), f = S.f, v = k => esc(f[k] ?? (p[k] ?? '')), c = cible();
    return ['Réglages', `<div class="saisie"><label>Taille en cm<input id="f-taille" data-f="taille" inputmode="numeric" value="${v('taille')}"></label><label>Poids en kg<input id="f-poids" data-f="poids" inputmode="decimal" value="${esc(f.poids ?? (poidsActuel() ?? ''))}"></label><label>Âge<input id="f-age" data-f="age" inputmode="numeric" value="${v('age')}"></label><label>Sexe (calcul)<select id="f-sexe" data-f="sexe">${[['', 'À choisir'], ['h', 'Homme'], ['f', 'Femme'], ['n', 'Ne pas dire']].map(([a, b]) => `<option value="${a}"${(f.sexe ?? p.sexe) === a ? ' selected' : ''}>${b}</option>`).join('')}</select></label></div>
<label>Mon but<select id="f-objectif" data-f="objectif">${[['masse', 'Prendre du muscle'], ['recompo', 'Garder mon poids, avec plus de muscle'], ['seche', 'Perdre du gras']].map(([a, b]) => `<option value="${a}"${(f.objectif ?? p.objectif) === a ? ' selected' : ''}>${b}</option>`).join('')}</select></label>
${c ? `<p class="s d">Objectif actuel : ${nf(c.k, 0)} kcal, ${c.p} g de protéines, ${c.g} g de glucides, ${c.l} g de lipides par jour. Tes besoins sont estimés à ${nf(c.besoin, 0)} kcal${p.ajust ? `, avec ${p.ajust > 0 ? '+' : ''}${p.ajust} kcal d’ajustement` : ''}. Elles se corrigent à chaque pesée. En cas de souci de santé, vois un médecin.</p>` : ''}
${[['dej', 'Je déjeune au travail'], ['diner', 'Je dîne au travail']].map(([cr, n]) => `<div class="pile" style="gap:6px"><b class="s">${n}</b><div class="seg" role="group" aria-label="${n}">${[1, 2, 3, 4, 5, 6, 0].map(j => `<button data-a="trav:${cr}:${j}" aria-pressed="${(f.travail ?? p.travail)[cr].includes(j)}" style="padding-inline:4px">${['di', 'lu', 'ma', 'me', 'je', 've', 'sa'][j]}</button>`).join('')}</div></div>`).join('')}<p class="s d">Pendant les vacances scolaires, les menus prévoient tous les repas à la maison.</p>
<label class="c"><input type="checkbox" id="f-creatine" data-f="creatine"${(f.creatine ?? p.creatine) ? ' checked' : ''}><span>Je prends de la créatine</span></label>
<label class="c"><input type="checkbox" id="f-douce" data-f="douce"${(f.douce ?? p.douce) ? ' checked' : ''}><span>Reprise douce : 6 séances sans aller à l’échec</span></label>
<label class="c"><input type="checkbox" id="f-trap" data-f="trap"${(f.trap ?? trapeze()) ? ' checked' : ''}><span>Trapèze sensible : rappels pendant les exercices</span></label>
<label class="c"><input type="checkbox" id="f-jambes" data-f="jambes"${(f.jambes ?? p.jambes) ? ' checked' : ''}><span>Un peu de jambes à la fin de chaque séance (2 exercices)</span></label>
<label>Poids de la barre en kg<input id="f-barre" data-f="barre" inputmode="decimal" value="${v('barre')}"></label>
<button class="p xl" data-a="sauverreglages">Enregistrer</button><button data-a="copierdonnees">Copier toutes mes données</button>`];
  },
  prog(t) {
    const l = S.f.liste ||= copie(prog(t));
    return [SEANCES[t].nom, `<div>${l.map((x, i) => `<div class="li"><span class="f1">${esc(exo(x.e).nom)}</span><button data-a="prog:s:${i}" aria-label="Changer le nombre de séries">${pl(x.s, 'série')}</button><button data-a="prog:haut:${i}" aria-label="Monter"${i ? '' : ' disabled'}>↑</button><button data-a="prog:x:${i}" aria-label="Retirer">✕</button></div>`).join('')}</div><label>Ajouter un exercice<select id="f-plus" data-c="progplus"><option value="">Choisir</option>${MUSCLES.map(m => `<optgroup label="${m}">${tousExos().filter(e => e.muscle === m).map(e => `<option value="${esc(e.id)}">${esc(e.nom)}</option>`).join('')}</optgroup>`).join('')}</select></label><button class="p xl" data-a="prog:ok:${t}">Enregistrer</button>${P().prog[t] ? `<button class="g" data-a="prog:init:${t}">Revenir à la liste d’origine</button>` : ''}`];
  },
  choix(i) {
    const a = active(); if (!a) return ['', ''];
    const x = i === 'ajout' ? null : a.exos[i], m = S.f.m || (x ? exo(x.e).muscle : 'Pecs'), pris = a.exos.map(y => y.e);
    return [x ? 'Remplacer par' : 'Ajouter un exercice', `<div class="seg">${MUSCLES.map(k => `<button data-a="fm:${k}" aria-pressed="${k === m}">${k}</button>`).join('')}</div><div>${tousExos().filter(e => e.muscle === m && !pris.includes(e.id)).sort((p, q) => (p.type === 'poulie') - (q.type === 'poulie')).map(e => { const d = histo(e.id).at(-1); return `<button class="li" data-a="choisir:${i}:${esc(e.id)}">${geste(e.id, 'fixe')}<span class="f1"><b>${esc(e.nom)}</b><br><span class="s d">${TYPES[e.type].nom}${trapeze() && LEVE.includes(e.id) ? ', bras levés' : ''}${d ? `, dernière fois ${txt(e.id, mieux(e.id, d.series))}` : ''}</span></span></button>`; }).join('')}</div>
<details${S.f.nouveau ? ' open' : ''}><summary>Créer une machine qui n’est pas dans la liste</summary><div class="pile"><label>Nom<input id="f-nom" data-f="nom" value="${esc(S.f.nom || '')}"></label><div class="saisie"><label>Type<select id="f-type" data-f="type">${Object.entries(TYPES).map(([k, t]) => `<option value="${k}"${S.f.type === k ? ' selected' : ''}>${t.nom}</option>`).join('')}</select></label><label>Écart entre deux poids<input id="f-pas" data-f="pas" inputmode="decimal" value="${esc(S.f.pas ?? 5)}"></label></div><button class="p" data-a="creerexo:${i}:${m}">Créer pour ${m.toLowerCase()}</button></div></details>`];
  },
  serie(sid, i, j) {
    const s = D.seances[sid]?.exos[i]?.series[j]; if (!s) return ['', '']; const f = S.f;
    return [esc(exo(D.seances[sid].exos[i].e).nom), `<div class="saisie"><label>Kilos<input id="f-kg" data-f="kg" inputmode="decimal" value="${esc(f.kg ?? s.kg)}"></label><label>Répétitions<input id="f-r" data-f="r" inputmode="numeric" value="${esc(f.r ?? s.r)}"></label></div><label class="c"><input type="checkbox" id="f-echec" data-f="echec"${(f.echec ?? s.echec) ? ' checked' : ''}>Jusqu’à l’échec</label><label class="c"><input type="checkbox" id="f-ech" data-f="ech"${(f.ech ?? s.t === 'E') ? ' checked' : ''}>Échauffement, ne compte pas</label><button class="p xl" data-a="serie:ok:${sid}:${i}:${j}">Enregistrer</button><button data-a="serie:x:${sid}:${i}:${j}">Supprimer cette série</button>`];
  },
  fin() {
    const a = active(); if (!a) return ['', '']; const f = S.f, n = somme(a.exos, x => travail(x).length), min = Math.round((Date.now() - a.debut) / 60000);
    const change = JSON.stringify(a.exos.map(x => x.e)) !== JSON.stringify(progJour(a.type).map(x => x.e));
    return ['Terminer la séance', `${n ? '' : '<p><b>Aucune série notée.</b> Tu peux revenir en arrière ou supprimer la séance.</p>'}<p>${pl(n, 'série')}, ${nf(volume(a), 0)} kg soulevés${min < 300 ? `, ${min} minutes` : ''}.</p>
<div class="pile" style="gap:6px"><b>Il y avait du monde ?</b><div class="seg">${['Calme', 'Moyen', 'Chargé'].map((t, i) => `<button data-a="affl:${i + 1}" aria-pressed="${f.affl === i + 1}">${t}</button>`).join('')}</div></div>
<label>Une note pour la prochaine fois<input id="f-note" data-f="note" value="${esc(f.note || '')}" placeholder="Réglage du siège, douleur, forme"></label>
${change ? `<label class="c"><input type="checkbox" id="f-garde" data-f="garde"${f.garde ? ' checked' : ''}>Garder cette liste d’exercices pour la suite</label>` : ''}
<button class="p xl" data-a="finir"${n ? '' : ' disabled'}>Enregistrer la séance</button>`];
  },
  abandon() { return ['Supprimer la séance en cours ?', '<p>Les séries notées aujourd’hui seront perdues.</p><button class="p" style="--c:#a11520;--on:#fff" data-a="abandonner">Supprimer</button><button data-a="fermer">Garder</button>']; },
  bilan(id) {
    const s = { id, ...D.seances[id] }; if (!s.exos) return ['', ''];
    const rec = s.exos.filter(x => travail(x).length).map(x => { const h = histo(x.e, id).filter(z => z.date <= s.date), m = mieux(x.e, travail(x)), b = h.length ? Math.max(...h.map(z => force(x.e, mieux(x.e, z.series)))) : null; return b !== null && force(x.e, m) > b + .01 ? { e: x.e, m } : null; }).filter(Boolean), n = finies().length;
    return [rec.length ? pl(rec.length, 'record') : 'Séance enregistrée', `${rec.map(r => `<div class="li"><span class="f1">${esc(exo(r.e).nom)}</span><span class="n">${txt(r.e, r.m)}</span></div>`).join('')}${resume(s)}<p>Mange dans les deux heures, avec au moins ${cible()?.repas || 30} g de protéines.</p>${n >= 12 && !P().jambes ? '<div class="bloc pile"><p><b>Tu tiens le rythme depuis 12 séances.</b> Ajoute deux exercices de jambes à la fin de chaque séance : c’est la moitié de tes muscles, et ça évite une séance entière de jambes.</p><button data-a="jambes">Ajouter un peu de jambes</button></div>' : ''}<button class="p xl" data-a="fermer">Fermer</button>`];
  },
  detail(id) {
    const s = D.seances[id]; if (!s) return ['', '']; const f = S.f;
    return [SEANCES[s.type].nom, `<div class="saisie"><label>Date<input type="date" id="f-date" data-f="date" value="${f.date ?? s.date}" max="${auj()}"></label><label>Heure d’arrivée<input type="time" id="f-heure" data-f="heure" value="${f.heure ?? s.heure.padStart(5, '0')}"></label></div><p>${nf(volume(s), 0)} kg soulevés${s.affl ? `, salle ${['', 'calme', 'moyennement remplie', 'chargée'][s.affl]}` : ''}.${s.note ? ' Note : ' + esc(s.note) : ''}</p>${s.exos.map((x, i) => x.series.length ? `<div class="pile" style="gap:6px"><h3>${esc(exo(x.e).nom)}</h3><div class="puces">${x.series.map((t, j) => `<button class="puce${t.t === 'E' ? ' e' : ''}" data-a="feuille:serie:${id}:${i}:${j}">${t.t === 'E' ? 'Éch. ' : ''}${txt(x.e, t)}${t.echec ? ' ✕' : ''}</button>`).join('')}</div></div>` : '').join('')}<p class="s d">✕ veut dire jusqu’à l’échec. Touche une série pour la corriger.</p><button class="p" data-a="detail:ok:${id}">Enregistrer la date et l’heure</button><button data-a="detail:x:${id}">Supprimer la séance</button>`];
  },
  jour(d) {
    const p = planSemaine(lundi(d)), f = S.f, fait = finies().find(s => s.date === d);
    return [maj(dlong(d)), `${fait ? `<p>Séance faite : ${SEANCES[fait.type].nom}.</p><button data-a="feuille:detail:${fait.id}">La voir</button>` : `<label>Heure<input type="time" id="f-h" data-f="h" value="${f.h ?? p[d] ?? (jd(d).getDay() % 6 ? '16:00' : '09:00')}"></label><button class="p xl" data-a="jourplan:oui:${d}">${p[d] ? 'Changer l’heure' : 'J’y vais ce jour-là'}</button>${p[d] ? `<button data-a="jourplan:non:${d}">Je ne peux pas y aller</button>` : ''}`}`];
  },
  chauffe() { return ['Échauffement', `<p>Fais-le à chaque séance, même si tu te sens bien.</p><ol class="pile">${ECHAUFFEMENT.map(([t, x, m], i) => `<li class="row nw etape"><b class="n">${i + 1}</b><span class="f1"><b>${t}</b><br>${x}</span>${m ? `<button data-a="minuteur:${m}" aria-label="Lancer un minuteur de ${m} minutes">${m} min</button>` : ''}</li>`).join('')}</ol><p>Refais des séries légères avant chaque nouvelle machine.</p><button class="p xl" data-a="fermer">Je suis chaud</button>`]; },
  pique() { return ['Ça pique au trapèze', `<ol class="pile">${[['Arrête l’exercice', 'Repose la charge. Ne finis pas la série.'], ['Ne force pas dessus', 'Ne teste pas la douleur avec plus lourd.'], ['Change d’exercice', 'Prends-en un où les bras restent bas. Si ça pique encore, termine la séance.']].map(([t, x], i) => `<li class="row nw etape"><b class="n">${i + 1}</b><span class="f1"><b>${t}</b><br>${x}</span></li>`).join('')}</ol><div class="bloc"><b>Vois un médecin ou un kiné</b> si ça revient à deux séances, ou si tu as des fourmis, une perte de force ou une zone endormie dans le bras ou la main.</div><p class="s d">Une douleur dans la poitrine qui part vers le cou ou le bras est une urgence : appelle le 15 ou le 112.</p>`]; },
  machine(id) {
    const e = exo(id), g = GESTES[id], t = ['Installe-toi', 'Fais le geste', 'Reviens']; if (!g) return ['', ''];
    return [esc(e.nom), `${geste(id, 'grand')}<ol class="pile">${g.map((x, i) => `<li class="row nw etape"><b class="n">${i + 1}</b><span><b>${t[i]}</b><br>${x}</span></li>`).join('')}</ol><div class="bloc"><b>À surveiller</b><br>${esc(e.conseil)}</div><p class="s d">Muscle visé : ${e.muscle.toLowerCase()}${AUSSI[id] ? `. Aide aussi : ${AUSSI[id].join(' et ').toLowerCase()}` : ''}. La machine de ton club peut avoir une autre forme, le geste reste le même.</p><p class="s d">Dessin : <a href="https://github.com/everkinetic/data" style="color:inherit">Everkinetic</a> ou adapté, <a href="https://creativecommons.org/licenses/by-sa/4.0/deed.fr" style="color:inherit">CC BY-SA 4.0</a></p>`];
  },
  article(a) {
    const x = aAcheter().find(y => y.a === a), A = ACHATS[a], de = MAGASINS[panier().magasin].de; if (!x) return ['', ''];
    const plats = [...new Set(Object.entries(menus().jours).filter(([d]) => d >= auj()).flatMap(([, j]) => Object.values(j)).filter(y => y.r && RECETTES[y.r].ing.some(([i]) => i === a)).map(y => RECETTES[y.r].nom))];
    return [A.fr, `${de ? `<p class="allemand" lang="de">${A.de}</p>` : ''}<p>Achète <b>${x.texte}</b>. Il te faut ${nf(Math.ceil(x.g / 5) * 5)} g.</p>${de && CONSEIL_DE[a] ? `<div class="bloc">${CONSEIL_DE[a]}</div>` : ''}<p class="d">Pour : ${plats.join(', ')}.</p><button class="p xl" data-a="jai:${a}">J’en ai déjà assez</button>`];
  },
  finicourses() { const c = panier(); return ['Courses finies', `<p>${pl(Object.keys(c.pris).length, 'article')} chez ${MAGASINS[c.magasin].court}. Je les range dans ta réserve et je les enlève de la liste.</p><label>Tu as payé combien ? (facultatif)<input id="f-prix" data-f="prix" inputmode="decimal" autocomplete="off" placeholder="€" value="${esc(S.f.prix ?? '')}"></label><button class="p xl" data-a="rangercourses">Ranger mes courses</button>`]; },
  maison() { const c = panier(), l = Object.entries(c.stock).filter(([a]) => ACHATS[a]), f = Object.keys(FONDS).filter(k => c.fonds[k]); return ['À la maison', `<p class="d">Je retire chaque jour ce que tes menus utilisent. Touche « Fini » si tu n’en as plus.</p>${l.length || f.length ? `<div>${l.map(([a, x]) => `<div class="li"><span class="f1">${ACHATS[a].fr}</span><span class="n">${nf(Math.round(x.g / 5) * 5)} g</span><button data-a="plusrien:${a}">Fini</button></div>`).join('')}${f.map(k => `<div class="li"><span class="f1">${FONDS[k][0]}</span><button data-a="plusrien:${k}">Fini</button></div>`).join('')}</div>` : '<p>Rien pour l’instant. La réserve se remplit quand tu finis tes courses.</p>'}`]; },
  recettes() { return ['Toutes les recettes', Object.entries(CRENEAUX).map(([cr, n]) => `<section class="pile" style="gap:4px"><h3>${n}</h3><div>${Object.values(RECETTES).filter(r => r.cr[0] === cr && permise(r)).map(r => `<button class="li" data-a="feuille:recette:${r.id}:${doserRecette(r.id, cr)}:${cr}:${auj()}"><b class="f1">${r.nom}</b><span class="s d">${r.min} min</span></button>`).join('')}</div></section>`).join('')]; },
  recette(id, f, cr, d) {
    const r = RECETTES[id]; f = S.f.f ?? +f; const v = valPlat(id, f), mm = menus().jours[d]?.[cr], deux = mm?.r === id && mm.pour, dejaPret = mm?.r === id && mm.reste;
    return [r.nom, `<p class="d">${r.min} minutes${r.outil ? ', ' + r.outil.toLowerCase() : ''}. ${nf(v.k, 0)} kcal, <b>${nf(v.p, 0)} g de protéines</b>, ${nf(v.gl, 0)} g de glucides, ${nf(v.l, 0)} g de lipides.</p><div class="row nw sb"><b>Quantité</b><div class="row nw"><button data-a="portion:-0.1:${f}" aria-label="Moins">−</button><span class="n">${nf(f * 100, 0)} %</span><button data-a="portion:0.1:${f}" aria-label="Plus">+</button></div></div>${deux ? `<div class="bloc"><b>Cuisine pour 2 repas.</b> Mange une part, mets l’autre au frigo dès qu’elle est tiède. Tu la manges ${quand(deux[0]).toLowerCase()}, au ${CRENEAUX[deux[1]].toLowerCase()}.</div>` : dejaPret ? '<div class="bloc"><b>Déjà cuisiné.</b> Sors ta part du frigo et réchauffe-la jusqu’à ce qu’elle soit bien chaude.</div>' : ''}<h3>${deux ? 'Il te faut, pour les 2 repas' : 'Il te faut'}</h3><div>${plat(id, f).map(x => deux ? { ...x, g: x.g * 2 } : x).map(x => `<div class="li"><span class="f1">${ALIMENTS[x.a].nom}</span><span class="n">${enUnite(ALIMENTS[x.a], x.g)}</span></div>`).join('')}</div><h3>Comment faire</h3><ol class="pile">${r.etapes.map((e, i) => { const m = e.match(/(\d+)(?: à \d+)? minutes?/); return `<li class="row nw etape"><b class="n">${i + 1}</b><span class="f1">${e}</span>${m && +m[1] > 1 ? `<button data-a="minuteur:${m[1]}" aria-label="Lancer un minuteur de ${m[1]} minutes">${m[1]} min</button>` : ''}</li>`; }).join('')}</ol>${r.note ? `<p class="s d">${r.note}</p>` : ''}${r.source ? `<p class="s d">D’après <a href="https://www.tiktok.com/${r.source.split('|').join('/')}" style="color:inherit">${r.source.split('|')[1] ? 'la vidéo de ' : ''}${r.source.split('|')[0]} sur TikTok</a>, quantités et étapes adaptées pour toi.</p>` : ''}${d && d <= auj() ? `<button class="p xl" data-a="mangerrecette:${id}:${f}:${cr}:${d}">J’ai mangé ça</button>` : ''}`];
  },
  aliment(d, cr) {
    const q = (S.f.q || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, ''), n = t => t.toLowerCase().normalize('NFD').replace(/œ/g, 'oe').replace(/[\u0300-\u036f]/g, ''), freq = {};
    Object.values(D.jours).forEach(j => j.repas?.forEach(x => { if (x.a) freq[x.a] = (freq[x.a] || 0) + 1; }));
    const g = P().gouts, ob = S.f.vue || 'aliments';
    const liste = tousAlims().filter(a => !q || n(a.nom).includes(q.replace(/œ/g, 'oe'))).sort((a, b) => (freq[b.id] || 0) - (freq[a.id] || 0) || (g[b.id] || 0) - (g[a.id] || 0)).slice(0, 40), rs = Object.values(RECETTES).filter(r => (!q || n(r.nom).includes(q)) && permise(r)).sort((a, b) => b.cr.includes(cr) - a.cr.includes(cr));
    return [CRENEAUX[cr], `<div class="seg">${[['aliments', 'Aliments'], ['recettes', 'Recettes'], ...(S.ia ? [['ecrire', 'Écrire ma phrase']] : [])].map(([k, t]) => `<button data-a="fvue:${k}" aria-pressed="${ob === k}">${t}</button>`).join('')}</div>
${ob === 'ecrire' ? `<label>Ce que tu as mangé<textarea id="f-phrase" data-f="phrase" placeholder="Un steak haché de 150 g, une grosse portion de brocolis et un yaourt">${esc(S.f.phrase || '')}</textarea></label><button class="p" data-a="analyser:${d}:${cr}"${S.f.calcul ? ' disabled' : ''}>${S.f.calcul ? 'Je calcule…' : 'Calculer'}</button>${S.f.prop ? `<div>${S.f.prop.map(x => `<div class="li"><span class="f1">${esc(x.nom)}</span><span class="d s">${nf(x.g, 0)} g</span><span class="n">${nf(x.k, 0)} kcal</span></div>`).join('')}</div><button class="p xl" data-a="accepter:${d}:${cr}">Ajouter au journal</button><p class="s d">Estimation de Claude. Tu peux corriger les grammes ensuite.</p>` : ''}` : `<input id="f-q" data-f="q" data-live="1" type="search" placeholder="Chercher" aria-label="Chercher" value="${esc(S.f.q || '')}"><div id="liste">${ob === 'recettes' ? rs.map(r => { const f = doserRecette(r.id, cr), v = valPlat(r.id, f); return `<button class="li" data-a="mangerrecette:${r.id}:${f}:${cr}:${d}"><span class="f1">${r.nom}</span><span class="s d">${nf(v.k, 0)} kcal, ${nf(v.p, 0)} g prot.</span></button>`; }).join('') : liste.map(a => `<button class="li" data-a="feuille:grammes:${d}:${cr}:${esc(a.id)}"><span class="f1">${esc(a.nom)}</span><span class="s d">${nf(a.k, 0)} kcal / 100 g</span></button>`).join('') || '<p class="d">Rien à ce nom. Crée-le juste en dessous.</p>'}</div>
${ob === 'aliments' ? `<details${S.f.anom ? ' open' : ''}><summary>Créer un aliment</summary><div class="pile"><p class="s d">Recopie l’étiquette, pour 100 g.</p><label>Nom<input id="f-anom" data-f="anom" value="${esc(S.f.anom || '')}"></label><div class="saisie">${[['ak', 'Calories'], ['ap', 'Protéines'], ['ag', 'Glucides'], ['al', 'Lipides']].map(([k, t]) => `<label>${t}<input id="f-${k}" data-f="${k}" inputmode="decimal" value="${esc(S.f[k] ?? '')}"></label>`).join('')}</div><button class="p" data-a="creeralim:${d}:${cr}">Créer</button></div></details>` : ''}`}`];
  },
  grammes(d, cr, id) {
    const a = alim(id); if (!a) return ['', '']; const g = num(S.f.g ?? a.u) || 0, v = val(a, g);
    return [esc(a.nom), `<label>Grammes<input id="f-g" data-f="g" data-live="1" inputmode="decimal" value="${esc(S.f.g ?? a.u)}"></label><div class="row">${[.5, 1, 1.5, 2].map(k => `<button data-a="fg:${a.u * k}">${nf(k)} ${esc(a.un || 'part')}</button>`).join('')}</div><p id="liste"><b class="n">${nf(v.k, 0)} kcal</b>, ${nf(v.p)} g de protéines, ${nf(v.gl)} g de glucides, ${nf(v.l)} g de lipides</p>${/, crue?$|, crues$/.test(a.nom) ? '<p class="s d">Pèse avant cuisson.</p>' : ''}<button class="p xl" data-a="ajoutalim:${d}:${cr}:${esc(id)}">Ajouter</button>`];
  },
  entree(d, id) {
    const x = jour(d).repas.find(r => r.id === id); if (!x) return ['', ''];
    return [esc(x.nom), `<label>Grammes<input id="f-g" data-f="g" inputmode="decimal" value="${esc(S.f.g ?? x.g)}"></label><p>${nf(x.k, 0)} kcal, ${nf(x.p)} g de protéines pour ${nf(x.g, 0)} g.</p><button class="p xl" data-a="entree:ok:${d}:${id}">Enregistrer</button><button data-a="entree:x:${d}:${id}">Supprimer</button>`];
  },
};
function ouvrir(nom, ...args) { S.feuille = [nom, ...args]; S.f = {}; peindreFeuille(); F.scrollTop = 0; }
function peindreFeuille() {
  if (!S.feuille) { if (F.open) F.close(); return; }
  const [t, h] = feuilles[S.feuille[0]](...S.feuille.slice(1)); if (!t) { S.feuille = null; F.open && F.close(); return; }
  const y = F.scrollTop, a = active(); F.className = a && ['choix', 'fin', 'serie'].includes(S.feuille[0]) ? 's' + a.type : S.feuille[0] === 'prog' ? 's' + S.feuille[1] : '';
  for (const q of ['#toast', '#chrono']) if (F.contains($(q))) document.body.append($(q));
  F.innerHTML = `<header><h2>${t}</h2><button class="rond" data-a="fermer" aria-label="Fermer">✕</button></header><div class="corps">${h}</div>`;
  if (!F.open) F.showModal(); if (S.chrono?.plat) F.append($('#chrono')); F.scrollTop = y;
}
F.addEventListener('close', () => { document.body.append($('#toast'), $('#chrono')); S.feuille = null; S.f = {}; rendre(); });
F.addEventListener('click', e => { if (e.target === F) F.close(); });
const fermer = () => { S.feuille = null; if (F.open) F.close(); else rendre(); };

/* ================= Actions ================= */
const copier = (t, ok) => navigator.clipboard?.writeText(t).then(() => toast(ok), () => toast('Copie refusée par le navigateur.')) ?? toast('Copie impossible ici.');
const actions = {
  tab(t) { S.tab = t; S.sem = 0; S.jourRepas = null; rendre(); scrollTo(0, 0); },
  feuille: ouvrir, fermer, demarrer,
  annuler() { const u = $('#toast')._u; $('#toast').classList.remove('on'); u?.(); rendre(); if (S.feuille) peindreFeuille(); },
  peser() {
    const v = num(S.f.poids); if (!v || v < 30 || v > 250) return toast('Entre ton poids en kilos.'); if (!majJour(auj(), { poids: v })) return;
    // Les calories suivent le poids : 100 kcal de plus ou de moins, dans la limite de 400
    const t = tendance(), a = P().ajust || 0, n = t && t.sens && !t.frais ? Math.max(-400, Math.min(400, a + 100 * t.sens)) : a;
    if (n !== a) majP({ ajust: n, ajustDate: auj() }); fermer(); toast(n === a ? 'Poids noté' : n > a ? 'Poids noté. J’ajoute 100 kcal par jour.' : 'Poids noté. J’enlève 100 kcal par jour.');
  },
  ouvrir(i) { S.ouvert = S.ouvert === +i ? -1 : +i; rendre(); },
  pm(i, k, s) { const a = active(), x = a.exos[i], v = saisieDe(a, x), e = exo(x.e), c = num(v[k]) ?? 0; v[k] = k === 'kg' ? Math.max(0, Math.round((c + s * e.pas) * 100) / 100) : Math.max(1, c + +s); const inp = $(`#${k}${i}`); inp.value = nf(v[k], 2); if (e.type === 'barre') $('#cote' + i).textContent = parCote(num(v.kg)) || TYPES.barre.aide; },
  montee(i) { majActive(a => { const x = a.exos[i], kg = num(objectif(x.e).kg) || num(S.saisie[active().id + x.e]?.kg); x.series.push(...montee(x.e, kg).map(s => ({ t: 'E', kg: s.kg, r: s.r, h: Date.now() }))); }); lancerChrono(60); rendre(); },
  valider(i) {
    const a = active(), x = a.exos[i], v = saisieDe(a, x), kg = num(v.kg), r = num(v.r), e = exo(x.e);
    if (kg === null || kg < 0 || kg > 600) { toast('Entre le poids en kilos.'); return $('#kg' + i).focus(); } if (!r || r < 1 || r > 100) { toast('Entre le nombre de répétitions.'); return $('#r' + i).focus(); }
    const E = v.t === 'E', prec = histo(x.e, a.id), rec = !E && prec.length && travail(x).every(s => force(x.e, s) < force(x.e, { kg, r })) && force(x.e, { kg, r }) > Math.max(...prec.map(z => force(x.e, mieux(x.e, z.series)))) + .01;
    majActive(s => s.exos[i].series.push({ t: E ? 'E' : 'S', kg, r: Math.round(r), echec: !E && !!v.echec, h: Date.now() })); v.t = 'S';
    const y = active().exos[i]; v.echec = reprise().phase === 3 && travail(y).length + 1 >= y.s; const fini = !E && travail(y).length >= y.s; if (fini) { const k = active().exos.findIndex((z, j) => j > i && travail(z).length < z.s), k2 = k < 0 ? active().exos.findIndex(z => travail(z).length < z.s) : k; S.ouvert = k2 < 0 ? +i : k2; }
    lancerChrono(E ? 60 : e.repos); toast(rec ? 'Nouveau record !' : E ? 'Échauffement noté' : 'Série notée', () => majActive(s => { s.exos[i].series.pop(); S.ouvert = +i; })); rendre();
  },
  plustard(i) { majActive(a => a.exos.push(...a.exos.splice(i, 1))); rendre(); },
  retirer(i) { const g = copie(active().exos); majActive(a => a.exos.splice(i, 1)); toast('Exercice retiré', () => majActive(a => { a.exos = g; })); rendre(); },
  sommeil(h) { if (majJour(auj(), { sommeil: jour(auj()).sommeil === +h ? null : +h })) rendre(); },
  mens(k) { S.mens = k; rendre(); },
  fa(k, v) { S.f[k] = k[0] === 'q' ? +v : v; peindreFeuille(); },
  noterassiette(d, cr) { const l = assiette(); if (!l.length) return toast('Choisis au moins un aliment.'); if (ajouterEntrees(d, cr, l)) { S.tab = 'repas'; S.sousRepas = 'journal'; S.jourRepas = d; fermer(); } },
  trav(cr, j) { const t = copie(S.f.travail ?? P().travail), l = t[cr], i = l.indexOf(+j); if (i < 0) l.push(+j); else l.splice(i, 1); S.f.travail = t; peindreFeuille(); },
  sauvermesures() { const m = { ...(jour(auj()).mesures || {}) }; for (const k in MESURES) { const b = S.f['m' + k]; if (b === undefined) continue; if (!String(b).trim()) { delete m[k]; continue; } const v = num(b); if (!v || v < 15 || v > 200) return toast(`Vérifie : ${MESURES[k].toLowerCase()}.`); m[k] = v; } if (majJour(auj(), { mesures: m })) { fermer(); toast('Mesures notées'); } },
  minuteur(m) { lancerChrono(m * 60, true); F.append($('#chrono')); },
  fm(m) { S.f.m = m; peindreFeuille(); },
  choisir(i, id) { const max = reprise().max || 9, neuf = { e: id, s: Math.min(3, max), series: [] }; majActive(a => { if (i === 'ajout') { a.exos.push(neuf); S.ouvert = a.exos.length - 1; } else if (a.exos[i].series.length) { neuf.s = Math.max(1, a.exos[i].s - travail(a.exos[i]).length); a.exos[i].s = Math.max(1, travail(a.exos[i]).length); a.exos.splice(+i + 1, 0, neuf); S.ouvert = +i + 1; } else { neuf.s = a.exos[i].s; a.exos[i] = neuf; S.ouvert = +i; } }); fermer(); },
  creerexo(i, m) { const nom = (S.f.nom || '').trim(), pas = num(S.f.pas ?? 5); if (!nom) return toast('Donne un nom à la machine.'); if (!pas || pas <= 0) return toast('L’écart doit être un nombre.'); const id = 'x' + uid(); if (majP({ exos: [...P().exos, { id, nom, muscle: m, type: S.f.type || 'machine', pas, min: 8, max: 12, repos: 90, conseil: '' }] })) actions.choisir(i, id); },
  serie(q, sid, i, j) {
    const s = copie(D.seances[sid]), l = s.exos[i].series, f = S.f; if (q === 'x') l.splice(j, 1); else { const kg = num(f.kg ?? l[j].kg), r = num(f.r ?? l[j].r); if (kg === null || kg < 0 || !r) return toast('Vérifie les chiffres.'); const E = f.ech ?? l[j].t === 'E'; l[j] = { ...l[j], kg, r: Math.round(r), echec: !E && (f.echec ?? !!l[j].echec), t: E ? 'E' : 'S' }; }
    garder('seances', sid, s); if (s.statut === 'fini') ouvrir('detail', sid); else fermer(); toast(q === 'x' ? 'Série supprimée' : 'Série corrigée');
  },
  affl(n) { S.f.affl = +n; peindreFeuille(); },
  finir() {
    const a = active(), id = a.id, f = S.f; if (f.garde && base.pret) majP({ prog: { ...P().prog, [a.type]: a.exos.filter(x => !P().jambes || !JAMBES[a.type].some(([e]) => e === x.e)).map(x => ({ e: x.e, s: Math.max(x.s, prog(a.type).find(y => y.e === x.e)?.s || 3) })) } });
    majActive(s => { s.statut = 'fini'; s.fin = Date.now(); s.affl = f.affl || null; s.note = (f.note || '').trim(); s.exos = s.exos.filter(x => x.series.length); }); S.chrono = null; S.tab = 'accueil'; ouvrir('bilan', id); scrollTo(0, 0);
  },
  abandonner() { const a = active(); garder('seances', a.id, null); S.chrono = null; fermer(); toast('Séance supprimée'); },
  jambes() { if (majP({ jambes: true })) { toast('Jambes ajoutées à la fin des séances'); fermer(); } },
  chrono(v) { if (v === 'stop') S.chrono = null; else { const t = S.chrono; t.fin = Math.max(Date.now(), t.fin) + v * 1000; t.dur = Math.max(t.dur, (t.fin - Date.now()) / 1000); t.sonne = false; } chrono(); },
  mesure(m) { S.mesure = m; rendre(); }, tout() { S.tout = true; rendre(); },
  detail(q, id) { const s = copie(D.seances[id]); if (q === 'x') { garder('seances', id, null); fermer(); toast('Séance supprimée', () => garder('seances', id, s)); } else { const d = S.f.date ?? s.date; if (!d || d > auj()) return toast('Choisis une date passée.'); garder('seances', id, { ...s, date: d, heure: S.f.heure || s.heure }); fermer(); toast('Séance modifiée'); } },
  sous(s) { S.sousRepas = s; rendre(); scrollTo(0, 0); },
  jour(n) { S.jourRepas = plus(S.jourRepas || auj(), +n); rendre(); },
  eau(d, n) { majJour(d, { eau: jour(d).eau === +n ? n - 1 : +n }); rendre(); },
  menus() { const avant = D.reglages.menu && copie(D.reglages.menu); if (!base.pret) return pretOuDire(); genererMenus(); S.tab = 'repas'; S.sousRepas = 'menus'; rendre(); toast('Menus prêts', avant && (() => garder('reglages', 'menu', avant))); },
  changer(d, cr) { // propose d'abord le plat qui demande le moins d'achats en plus
    if (!pretOuDire()) return; const m = copie(menus()), x = m.jours[d][cr], cle = d + cr; if (S.essais?.cle !== cle) S.essais = { cle, vus: [] }; if (x.r) S.essais.vus.push(x.r);
    let lie = x.pour; if (x.reste) for (const a in m.jours) for (const b in m.jours[a]) { const y = m.jours[a][b]; if (y.pour?.[0] === d && y.pour[1] === cr) lie = [a, b]; } if (lie) delete m.jours[lie[0]]?.[lie[1]];
    delete m.jours[d][cr]; const q = {}; for (const j in m.jours) if (j >= auj()) for (const y of Object.values(m.jours[j])) if (y.r) for (const z of plat(y.r, y.f)) q[z.a] = 1; for (const a in panier().stock) q[a] = 1;
    const l = Object.values(RECETTES).filter(r => r.cr.includes(cr) && permise(r) && simple(r, cr) && (!lie || r.cr.includes(lie[1]) && !SEUL.includes(r.id)) && !r.ing.some(([a]) => CHER.includes(a))); let reste = l.filter(r => !S.essais.vus.includes(r.id)); if (!reste.length) { S.essais.vus = []; reste = l; }
    const r = reste.map(r => [r, somme(r.ing, ([a]) => q[a] ? 0 : 1 + (PRIX[a] || 1))]).sort((a, b) => a[1] - b[1])[0]?.[0]; if (!r) return; const n = { r: r.id, f: doserRecette(r.id, cr) }; m.jours[d][cr] = n;
    if (lie) { m.jours[lie[0]][lie[1]] = x.pour ? { ...n, reste: 1 } : { ...n, pour: [d, cr] }; if (x.pour) n.pour = lie; else n.reste = 1; }
    garder('reglages', 'menu', m); rendre();
  },
  mange(d, cr) { const m = menus().jours[d][cr]; ajouterEntrees(d, cr, entreesPlat(m.r, m.f)); rendre(); },
  mangerrecette(r, f, cr, d) { if (ajouterEntrees(d, cr, entreesPlat(r, +f))) { S.tab = 'repas'; S.sousRepas = 'journal'; S.jourRepas = d; fermer(); } },
  portion(n, f) { S.f.f = Math.min(2.5, Math.max(.3, Math.round((+f + +n) * 10) / 10)); peindreFeuille(); },
  copierhier(d) { const l = jour(plus(d, -1)).repas; if (!l.length) return toast('Rien de noté la veille.'); majJour(d, { repas: l.map(x => ({ ...x, id: uid() })) }); rendre(); toast('Repas de la veille copiés', () => majJour(d, { repas: [] })); },
  copiercourses() { const c = panier(), de = MAGASINS[c.magasin].de; copier([...aAcheter().map(x => [x.a, `${x.x.fr}${de ? ` (${x.x.de})` : ''} : ${x.texte}`]), ...Object.keys(FONDS).filter(k => !c.fonds[k]).map(k => [k, `${FONDS[k][0]}${de ? ` (${FONDS[k][1]})` : ''}`]), ...c.extra.map(x => [x.id, x.nom])].filter(([k]) => !c.pris[k]).map(x => x[1]).join('\n'), 'Liste copiée'); },
  magasin(m) { if (majPanier({ magasin: m })) rendre(); },
  dureecourses(n) { if (+n === dureeMenu()) return; if (!majPanier({ duree: +n })) return; genererMenus(); rendre(); toast(n === '14' ? 'Menus prévus pour 2 semaines' : 'Menus prévus pour 1 semaine'); },
  prevoir() { if (!pretOuDire()) return; completerMenus(); rendre(); toast('Suite prévue'); },
  jai(a) { const c = panier(), avant = copie(c); if (majPanier(FONDS[a] ? { fonds: { ...c.fonds, [a]: 1 } } : { stock: { ...c.stock, [a]: { g: listeCourses()[a] || 0, d: auj() } }, le: c.le || auj(), h: c.le ? c.h : new Date().getHours() })) { if (S.feuille) fermer(); else rendre(); toast('Noté, tu en as', () => garder('reglages', 'courses', avant)); } },
  ajouterextra() { const n = $('#extra').value.trim(); if (!n) return toast('Écris un article.'); if (majPanier({ extra: [...panier().extra, { id: 'x' + uid(), nom: n }] })) { $('#extra').blur(); rendre(); } },
  oterextra(id) { const c = panier(); if (majPanier({ extra: c.extra.filter(x => x.id !== id) })) { rendre(); toast('Retiré', () => garder('reglages', 'courses', c)); } },
  plusrien(a) { const c = panier(), q = FONDS[a] ? 'fonds' : 'stock', o = { ...c[q] }; delete o[a]; if (majPanier({ [q]: o })) peindreFeuille(); },
  rangercourses() {
    const c = panier(), t = String(S.f.prix ?? '').trim(), prix = t ? num(t) : null; if (t && (!prix || prix < 0 || prix > 2000)) return toast('Vérifie le montant.');
    const stock = { ...c.stock }, fonds = { ...c.fonds }; for (const x of aAcheter()) if (c.pris[x.a]) stock[x.a] = { g: (stock[x.a]?.g || 0) + x.achat, d: auj() };
    for (const k in FONDS) if (c.pris[k]) fonds[k] = 1;
    if (majPanier({ stock, fonds, extra: c.extra.filter(x => !c.pris[x.id]), pris: {}, histo: [...c.histo, { d: auj(), m: c.magasin, prix }].slice(-60), le: auj(), h: new Date().getHours() })) { fermer(); toast('Courses rangées', () => garder('reglages', 'courses', c)); }
  },
  gout(a) { const g = { ...P().gouts }, v = g[a] || 0; if (v === 0) g[a] = 1; else if (v === 1) g[a] = -1; else delete g[a]; if (majP({ gouts: g })) rendre(); },
  fvue(v) { S.f.vue = v; peindreFeuille(); },
  fg(g) { S.f.g = +g; peindreFeuille(); },
  ajoutalim(d, cr, id) { const a = alim(id), g = num(S.f.g ?? a.u); if (!g || g <= 0 || g > 5000) return toast('Entre un nombre de grammes.'); if (ajouterEntrees(d, cr, [{ a: id, nom: a.nom, g, ...val(a, g) }])) fermer(); },
  creeralim(d, cr) { const f = S.f, nom = (f.anom || '').trim(), v = ['ak', 'ap', 'ag', 'al'].map(k => num(f[k])); if (!nom || v[0] === null) return toast('Il faut au moins un nom et les calories.'); const id = 'f' + uid(); if (majP({ aliments: [...P().aliments, { id, nom, k: v[0], p: v[1] || 0, g: v[2] || 0, l: v[3] || 0, cat: 'x', u: 100, un: 'part' }] })) ouvrir('grammes', d, cr, id); },
  entree(q, d, id) { const j = jour(d), x = j.repas.find(r => r.id === id); if (q === 'x') { majJour(d, { repas: j.repas.filter(r => r.id !== id) }); fermer(); return toast(`${x.nom} supprimé`, () => majJour(d, { repas: [...jour(d).repas, x] })); } const g = num(S.f.g ?? x.g); if (!g || g <= 0) return toast('Entre un nombre de grammes.'); const k = g / x.g; if (majJour(d, { repas: j.repas.map(r => r.id === id ? { ...r, g, k: r.k * k, p: r.p * k, gl: r.gl * k, l: r.l * k } : r) })) fermer(); },
  async analyser() {
    const t = (S.f.phrase || '').trim(); if (!t) return toast('Écris d’abord ce que tu as mangé.'); const f = S.f; f.calcul = true; f.prop = null; peindreFeuille();
    try {
      const r = await S.ia.json(`Tu es diététicien. Découpe ce repas en aliments avec le poids en grammes et les valeurs nutritionnelles de la quantité mangée. Si le poids manque, estime une portion courante d'adulte. Repas : """${t.slice(0, 800)}"""\nRéponds seulement avec un tableau JSON : [{"nom":"texte court en français","g":nombre,"k":kcal,"p":protéines en g,"gl":glucides en g,"l":lipides en g}]`);
      const l = (Array.isArray(r) ? r : []).map(x => ({ nom: String(x.nom || '').slice(0, 80), g: num(x.g), k: num(x.k), p: num(x.p) || 0, gl: num(x.gl) || 0, l: num(x.l) || 0 })).filter(x => x.nom && x.g > 0 && x.k !== null && x.k >= 0).slice(0, 20);
      f.prop = l.length ? l : null; if (!l.length) toast('Je n’ai pas reconnu d’aliment. Précise un peu.');
    } catch (e) { if (e?.code === 'not_granted') { S.ia = null; f.vue = 'aliments'; } toast(e?.code === 'rate_limited' ? 'Trop de demandes, réessaie plus tard.' : 'Le calcul n’a pas marché. Passe par la liste d’aliments.'); }
    f.calcul = false; if (S.f === f) peindreFeuille();
  },
  accepter(d, cr) { if (S.f.prop && ajouterEntrees(d, cr, S.f.prop)) fermer(); },
  sem(n) { S.sem = Math.max(0, S.sem + +n); rendre(); }, aff(k) { S.aff = k; rendre(); },
  habitude(k) { const h = { mjs: { 2: '16:00', 4: '16:00', 6: '09:00' }, mjd: { 2: '16:00', 4: '16:00', 7: '09:00' }, mes: { 3: '10:00', 6: '09:00' } }[k]; if (!pretOuDire()) return; const avant = P().plan, pa = D.reglages.planning; majP({ plan: h }); garder('reglages', 'planning', { semaines: {} }); toast('Semaine habituelle changée', () => { majP({ plan: avant }); if (pa) garder('reglages', 'planning', pa); }); rendre(); },
  jourplan(q, d) { if (!pretOuDire()) return; const l = lundi(d), s = { ...planSemaine(l) }; if (q === 'oui') s[d] = S.f.h || s[d] || (jd(d).getDay() % 6 ? '16:00' : '09:00'); else delete s[d]; const t = copie(D.reglages.planning || { semaines: {} }); t.semaines = Object.fromEntries(Object.entries({ ...t.semaines, [l]: s }).filter(([k]) => k >= plus(lundi(auj()), -56))); garder('reglages', 'planning', t); fermer(); toast(q === 'oui' ? 'Séance prévue' : 'Séance enlevée'); },
  sauverreglages() {
    const f = S.f, o = {}, bornes = { taille: [100, 230], age: [14, 100], barre: [0, 40] };
    for (const k in bornes) if (f[k] !== undefined) { const v = num(f[k]); if (v === null && k !== 'barre') { o[k] = null; continue; } if (v === null || v < bornes[k][0] || v > bornes[k][1]) return toast({ taille: 'Vérifie ta taille en cm.', age: 'Vérifie ton âge.', barre: 'Vérifie le poids de la barre.' }[k]); o[k] = v; }
    for (const k of ['sexe', 'objectif', 'douce', 'jambes', 'creatine', 'travail']) if (f[k] !== undefined) o[k] = f[k];
    if (f.trap !== undefined) o.fragile = f.trap ? 'trapeze' : '';
    if (f.poids !== undefined) { const v = num(f.poids); if (!v || v < 30 || v > 250) return toast('Vérifie ton poids en kg.'); o.poids = v; if (!majJour(auj(), { poids: v })) return; }
    if (majP(o)) { fermer(); toast('Réglages enregistrés'); }
  },
  copierdonnees() { copier(JSON.stringify(D, null, 1), 'Données copiées'); },
  prog(q, i) {
    const l = S.f.liste; if (q === 's') l[i].s = l[i].s % 5 + 1; if (q === 'haut') l.splice(i - 1, 0, ...l.splice(i, 1)); if (q === 'x') l.splice(i, 1);
    if (q === 'ok') { if (!l.length) return toast('Garde au moins un exercice.'); if (majP({ prog: { ...P().prog, [i]: l } })) { fermer(); toast('Liste enregistrée'); } return; }
    if (q === 'init') { const p = { ...P().prog }; delete p[i]; if (majP({ prog: p })) { fermer(); toast('Liste d’origine remise'); } return; } peindreFeuille();
  },
};
const changements = {
  progexo(_, e) { S.progExo = e.value; e.blur(); rendre(); },
  progplus(_, e) { if (e.value && !S.f.liste.some(x => x.e === e.value)) S.f.liste.push({ e: e.value, s: 3 }); peindreFeuille(); },
  pris(a, e) { const p = { ...panier().pris }; if (e.checked) p[a] = 1; else delete p[a]; if (!majPanier({ pris: p })) return; const y = scrollY; rendre(); scrollTo(0, y); $('#co-' + a)?.focus({ preventScroll: true }); },
  whey(_, e) { if (majP({ whey: e.checked })) { genererMenus(); rendre(); toast(e.checked ? 'Menus refaits avec ta protéine' : 'Menus refaits sans protéine en poudre'); } },
  crea(_, e) { majJour(auj(), { crea: e.checked }); },
  club(k) { if (majP({ club: k })) toast('Club enregistré'); },
};
document.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (!b || b.disabled) return; const parts = b.dataset.a.split(':'); let args = parts.slice(1); actions[parts[0]]?.(...args); });
document.addEventListener('input', e => {
  const t = e.target, v = t.type === 'checkbox' ? t.checked : t.value;
  if (t.dataset.f) { S.f[t.dataset.f] = v; if (t.dataset.live) { const l = F.querySelector('#liste'); if (l) { const d = document.createElement('div'); d.innerHTML = feuilles[S.feuille[0]](...S.feuille.slice(1))[1]; l.innerHTML = d.querySelector('#liste').innerHTML; } } }
  if (t.dataset.s) { const [i, k] = t.dataset.s.split(':'), a = active(); if (!a) return; const s = saisieDe(a, a.exos[i]); s[k] = k === 't' ? (v ? 'E' : 'S') : v; if (k === 'kg' && exo(a.exos[i].e).type === 'barre') $('#cote' + i).textContent = parCote(num(v) || 0) || TYPES.barre.aide; }
});
document.addEventListener('change', e => { const c = e.target.dataset.c; if (c) { const [k, a] = c.split(':'); changements[k]?.(a, e.target); } });
document.addEventListener('keydown', e => { if (e.key === 'Enter' && S.feuille?.[0] === 'pesee' && e.target.id === 'f-poids') return actions.peser(); if (e.key === 'Enter' && e.target.dataset?.s && e.target.type !== 'checkbox') actions.valider(+e.target.dataset.s.split(':')[0]); });
document.addEventListener('visibilitychange', () => { if (!document.hidden) { if (S.jourVu !== auj()) { S.jourVu = auj(); lance = false; auDemarrage(); } vider(); rendre(true); } });

/* ================= Départ ================= */
window.claude?.hot?.snapshot?.(() => { const { ia, ...r } = S; return copie(r); });
const lancer = d => { if (d?.tab) S = { ...S, ...d }; brancher().then(() => { if (S.feuille) peindreFeuille(); }); window.claude?.use?.('sample').then(x => { S.ia = x; if (S.feuille?.[0] === 'aliment') peindreFeuille(); }, () => {}); };
if (window.claude?.hot?.ready) window.claude.hot.ready(lancer); else lancer(window.claude?.hot?.data ?? {});
}
