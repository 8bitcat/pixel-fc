// Händelsekort: ungefär varannan månad ett kort med två val (en mässa, en varuhuskedja, en reklamfilm, en strejk vid
// formsprutan, en återkallelse, ett tv-program …). Spelet pausar medan kortet visas. Texterna är svenska nycklar.
import { DAY_START, ROLES } from './data.js';
import { roomsOf } from './world.js';

const rnd = Math.random;
const pick = (a) => a[Math.floor(rnd() * a.length)];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

export function makeEvents(sim) {
  const S = sim.S, w = sim.w;
  const E = { card: null };
  const T = (s, ...v) => sim.T(s, ...v);
  const rep = (n) => { S.rep = clamp(S.rep + n, 0, 100); };
  const cash = (n) => { S.cash += n; };
  const act = () => S.products.filter((p) => p.active);
  const best = () => act().sort((a, b) => b.score - a.score)[0];
  const mi = () => S.year * 12 + S.month;
  const big = (n) => Math.round(n * (1 + (S.year - 1950) * 0.03) / 50) * 50;

  const EVENTS = {
    fair: { ok: () => act().length > 0 && S.cash >= big(1500), make() { const c = big(1500); return { title: 'Leksaksmässan', text: 'Leksaksmässan öppnar. En monter kostar {0} kr.', v: [c], opts: [
      { label: 'Hyr en monter', sub: `-${c} kr · +4 rykte`, run() { cash(-c); rep(4); return T('Köparna stod i kö vid montern!'); } },
      { label: 'Inte i år', sub: '', run() { return null; } }] }; } },
    chain: { ok: () => act().length > 0, make() { const p = best(); const n = big(2500); return { title: 'Varuhuskedjan', text: 'En varuhuskedja vill sälja «{0}» i alla sina varuhus – men vill ha rabatt.', v: [p.name], opts: [
      { label: 'Ja, 10 % rabatt', sub: `+${n} kr nu · -10 % pris`, run() { cash(n); p.price = Math.max(5, Math.round(p.price * 0.9)); return T('Avtalet är klart!'); } },
      { label: 'Nej tack', sub: '', run() { return null; } }] }; } },
    tvshow: { ok: () => S.year >= 1958 && act().length > 0, make() { const p = best(); return { title: 'Barnprogrammet', text: 'Ett barnprogram i tv vill visa «{0}». De vill ha 200 leksaker gratis.', v: [p.name], opts: [
      { label: 'Skicka leksakerna', sub: '-200 i lager · +reklam', run() { if (p.stock < 200) return T('Lagret räckte inte – programmet valde en annan leksak.'); p.stock -= 200; p.mkt += 0.6; rep(2); return T('«{0}» syns i tv!', p.name); } },
      { label: 'Nej', sub: '', run() { return null; } }] }; } },
    recall: { ok: () => act().some((p) => p.score < 6), make() { const p = act().filter((q) => q.score < 6).sort((a, b) => a.score - b.score)[0]; return { title: 'Lös del!', text: 'En förälder klagar: en del på «{0}» lossnar.', v: [p.name], opts: [
      { label: 'Återkalla och laga', sub: `-${big(1200)} kr · +2 rykte`, run() { cash(-big(1200)); rep(2); return T('Föräldrarna tackar för ansvaret.'); } },
      { label: 'Det är inget', sub: '-4 rykte', run() { rep(-4); return T('Tidningarna skriver om det…'); } }] }; } },
    strike: { ok: () => S.staff.filter((p) => p.role === 'worker').length >= 2, make() { const c = big(150); return { title: 'Fabriken vill ha mer', text: 'Fabriksarbetarna vill ha {0} kr mer i lön var.', v: [c], opts: [
      { label: 'Höj lönerna', sub: 'högre lön · +ork', run() { for (const p of S.staff) if (p.role === 'worker') { p.salary += c; p.energy = 1; } return T('Arbetarna jublar!'); } },
      { label: 'Nej', sub: 'trötta arbetare en tid', run() { for (const p of S.staff) if (p.role === 'worker') p.energy = 0.25; return null; } }] }; } },
    inventor: { ok: () => roomsOf(w, 'lab').length > 0 && S.research.cur, make() { const c = big(800); return { title: 'Uppfinnaren', text: 'En gammal uppfinnare säljer sina anteckningar för {0} kr.', v: [c], opts: [
      { label: 'Köp dem', sub: `-${c} kr · forskning fortare`, run() { cash(-c); S.research.pts += 220; return T('Forskarna läser ivrigt.'); } },
      { label: 'Nej tack', sub: '', run() { return null; } }] }; } },
    school: { ok: () => roomsOf(w, 'play').length > 0, make() { return { title: 'Skolklassen', text: 'En skolklass vill komma på studiebesök och leka i lekrummet.', v: [], opts: [
      { label: 'Välkomna!', sub: '+3 rykte', run() { rep(3); return T('Barnen skrattade hela dagen.'); } },
      { label: 'Vi har mycket nu', sub: '', run() { return null; } }] }; } },
    copy: { ok: () => act().length > 0 && S.year >= 1965, make() { const p = best(); return { title: 'Kopior!', text: 'Någon säljer billiga kopior av «{0}» på marknaden.', v: [p.name], opts: [
      { label: 'Anlita en advokat', sub: `-${big(2000)} kr · kopiorna stoppas`, run() { cash(-big(2000)); rep(1); return T('Kopiorna är borta.'); } },
      { label: 'Strunta i det', sub: 'lite lägre efterfrågan', run() { p.age += 1; return null; } }] }; } },
    gift: { ok: () => S.stats.released > 0, make() { const n = big(600 + Math.round(rnd() * 5) * 100); return { title: 'Ett brev', text: 'Ett barn har skickat en teckning: «Bästa leksaken i världen!» Och en farmor vill investera {0} kr.', v: [n], opts: [
      { label: 'Tack!', sub: '+' + n + ' kr', run() { cash(n); rep(1); return null; } }] }; } },
    snow: { ok: () => S.month === 11 || S.month === 0 || S.month === 1, make() { return { title: 'Snöstorm', text: 'Snöstorm! Lastbilen kommer inte fram i dag.', v: [], opts: [
      { label: 'Bjud på varm choklad', sub: `-${big(150)} kr · +ork`, run() { cash(-big(150)); for (const p of S.staff) p.energy = 1; return T('Mysigt!'); } },
      { label: 'Jobba på', sub: '', run() { return null; } }] }; } },
    course: { ok: () => S.cash >= big(900) && S.staff.some((p) => p.skill < 5 && p.role !== 'janitor'), make() {
      const p = pick(S.staff.filter((q) => q.skill < 5 && q.role !== 'janitor')); const c = big(900);
      return { title: 'Kurs', text: '{0} vill gå en kurs för {1} kr.', v: [p.name.split(' ')[0], c], opts: [
        { label: 'Skicka på kurs', sub: `-${c} kr · +1 stjärna · högre lön`, run() { cash(-c); p.skill++; p.salary += ROLES[p.role].per; return T('{0} är nu ännu bättre!', p.name.split(' ')[0]); } },
        { label: 'Inte nu', sub: '', run() { return null; } }] };
    } },
  };
  function showEvent() {
    const ids = Object.keys(EVENTS).filter((k) => !(S.evSeen || []).includes(k) && EVENTS[k].ok());
    if (!ids.length) { S.evSeen = []; return; }
    const id = pick(ids);
    (S.evSeen ||= []).push(id); if (S.evSeen.length > 6) S.evSeen.shift();
    const c = EVENTS[id].make();
    E.card = { id, ...c, wasPaused: sim.paused };
    sim.paused = true;
    sim.hooks.sound?.('open');
  }
  E.choose = (i) => {
    const c = E.card; if (!c) return;
    const res = c.opts[i]?.run?.();
    sim.paused = c.wasPaused; E.card = null;
    if (res) sim.hooks.onToast?.(res);
  };
  let acc = 0;
  E.tick = (dt) => {
    acc += dt; if (acc < 0.5) return; acc = 0;
    if (S.phase !== 'day' || E.card) return;
    if (S.evAt && S.min >= S.evAt && S.evMonth !== mi()) { S.evMonth = mi(); S.evAt = 0; showEvent(); }
  };
  E.dayStart = () => {
    // inte innan spelaren har kommit igång: först när något är lanserat eller efter ett halvår
    const going = S.stats.released > 0 || mi() - S.startYear * 12 >= 6;
    S.evAt = going && rnd() < 0.5 ? DAY_START + 60 + Math.floor(rnd() * 360) : 0;
  };
  E.show = showEvent;
  return E;
}
