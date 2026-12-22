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

const state = { main: false, on: {} };
const isOn = (id) => state.on[id] !== false;

function apply() {
  const house = document.getElementById('house');
  if (!house) return;
  const lit = Object.keys(PARTS).filter(isOn).map((id) => `on-${PARTS[id]}`);
  house.setAttribute('class', [state.main ? 'main' : '', ...lit].join(' ').trim());
  const sw = document.getElementById('main-switch');
  sw.setAttribute('aria-pressed', String(state.main));
  document.getElementById('sw-label').textContent = state.main ? 'Licht aus' : 'Licht an';
  document.querySelectorAll('.lever').forEach((b) => {
    const on = isOn(b.dataset.s);
    b.setAttribute('aria-pressed', String(on));
    b.closest('.mod')?.classList.toggle('on', on);
  });
  document.querySelectorAll('.tag').forEach((t) => t.classList.toggle('lit', state.main && isOn(t.dataset.s)));
}

function strike() {
  if (!state.main || !isOn('blitzschutz')) return;
  const pic = document.getElementById('pic');
  pic.classList.remove('flash');
  void pic.offsetWidth; // Animation neu starten
  pic.classList.add('flash');
}

export function refreshHouse() { apply(); }

export function setupHouse() {
  const sw = document.getElementById('main-switch');
  if (!sw) return;
  sw.addEventListener('click', () => { state.main = !state.main; apply(); strike(); });
  document.addEventListener('click', (e) => {
    const lever = e.target.closest('.lever');
    if (lever) {
      const id = lever.dataset.s;
      state.on[id] = !isOn(id);
      if (state.on[id]) state.main = true;
      apply();
      if (id === 'blitzschutz') strike();
      return;
    }
    const tag = e.target.closest('.tag');
    if (tag) {
      const id = tag.dataset.s;
      state.on[id] = true;
      state.main = true;
      apply();
      if (id === 'blitzschutz') strike();
      document.getElementById(`m-${id}`)?.scrollIntoView({ block: 'center', behavior: 'smooth' });
    }
  });
  apply();
}
