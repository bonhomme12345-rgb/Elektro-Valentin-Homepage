// Startseite: Hauptschalter, Sicherungen und Schilder im Haus schalten die Zeichnung.
// Jede Leistung hat im Haus einen festen Ort; neue Leistungen aus dem Adminmenü
// bekommen eine Sicherung, schalten aber nichts im Haus.
const PARTS = {
  elektroinstallationen: 'elektro',
  'e-check': 'echeck',
  telefonanlagen: 'telefon',
  blitzschutz: 'blitz',
  'sat-anlagen': 'sat',
  netzwerk: 'netz',
};

// Am Anfang ist alles aus. Was hier steht, ist eingeschaltet; Sicherungen,
// Schilder und Zeichnung zeigen immer denselben Stand.
const active = new Set();

const allIds = () => [...new Set([
  ...Object.keys(PARTS),
  ...[...document.querySelectorAll('.lever')].map((b) => b.dataset.s),
])];
const allOn = () => allIds().every((id) => active.has(id));

function apply() {
  const house = document.getElementById('house');
  if (!house) return;
  const lit = Object.keys(PARTS).filter((id) => active.has(id)).map((id) => `on-${PARTS[id]}`);
  house.setAttribute('class', lit.length ? ['main', ...lit].join(' ') : '');
  const all = allOn();
  document.getElementById('main-switch').setAttribute('aria-pressed', String(all));
  document.getElementById('sw-label').textContent = all ? 'Licht aus' : 'Licht an';
  document.querySelectorAll('.lever').forEach((b) => {
    const on = active.has(b.dataset.s);
    b.setAttribute('aria-pressed', String(on));
    b.closest('.mod')?.classList.toggle('on', on);
  });
  document.querySelectorAll('.tag').forEach((t) => t.classList.toggle('lit', active.has(t.dataset.s)));
}

function strike() {
  const pic = document.getElementById('pic');
  pic.classList.remove('flash');
  void pic.offsetWidth; // Animation neu starten
  pic.classList.add('flash');
}

function set(id, on) {
  if (on) active.add(id);
  else active.delete(id);
  apply();
  if (on && id === 'blitzschutz') strike();
}

export function refreshHouse() { apply(); }

export function setupHouse() {
  const sw = document.getElementById('main-switch');
  if (!sw) return;
  sw.addEventListener('click', () => {
    if (allOn()) {
      active.clear();
      apply();
    } else {
      allIds().forEach((id) => active.add(id));
      apply();
      strike();
    }
  });
  document.addEventListener('click', (e) => {
    const lever = e.target.closest('.lever');
    if (lever) {
      set(lever.dataset.s, !active.has(lever.dataset.s));
      return;
    }
    const tag = e.target.closest('.tag');
    if (tag) {
      set(tag.dataset.s, true);
      document.getElementById(`m-${tag.dataset.s}`)?.scrollIntoView({ block: 'center', behavior: 'smooth' });
    }
  });
  apply();
}
