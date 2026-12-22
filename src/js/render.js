// Reine Funktionen, die HTML erzeugen. Sie laufen beim Bauen in Node
// und im Browser, damit beide Wege dasselbe Ergebnis liefern.

const ENTITIES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ENTITIES[c]);

// Mehrzeiliger Text: Leerzeile = Absatz, "## " = Zwischenüberschrift, "- " = Liste.
export function renderRich(text) {
  const blocks = String(text ?? '').replace(/\r\n/g, '\n').split(/\n\s*\n/);
  const out = [];
  for (const block of blocks) {
    let lines = block.split('\n').map((l) => l.trimEnd()).filter((l) => l.trim() !== '');
    while (lines.length) {
      if (lines[0].startsWith('## ')) {
        out.push(`<h3>${esc(lines[0].slice(3).trim())}</h3>`);
        lines = lines.slice(1);
        continue;
      }
      if (lines[0].startsWith('- ')) {
        const items = [];
        while (lines.length && lines[0].startsWith('- ')) items.push(lines.shift().slice(2).trim());
        out.push(`<ul>${items.map((i) => `<li>${esc(i)}</li>`).join('')}</ul>`);
        continue;
      }
      const para = [];
      while (lines.length && !lines[0].startsWith('## ') && !lines[0].startsWith('- ')) para.push(lines.shift());
      out.push(`<p>${para.map(esc).join('<br>')}</p>`);
    }
  }
  return out.join('\n');
}

export function telHref(number) {
  const digits = String(number ?? '').replace(/[^\d+]/g, '');
  if (!digits) return '';
  return 'tel:' + (digits.startsWith('0') && !digits.startsWith('00') ? '+49' + digits.slice(1) : digits);
}

const TICK = '<svg class="tick" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 13 L9 19 L21 5"/></svg>';

export function renderServiceChecks(items) {
  return items
    .map((s) => `<li><a href="/leistungen#${esc(s.id)}">${TICK}<span>${esc(s.title)}</span></a></li>`)
    .join('\n');
}

// Gezeichnete Motive für die Standardleistungen. Ein Foto aus dem Adminmenü ersetzt sie;
// neue Leistungen ohne Motiv zeigen den Blitz.
const SERVICE_ART = new Set(['elektroinstallationen', 'e-check', 'telefonanlagen', 'blitzschutz', 'sat-anlagen', 'netzwerk']);
const serviceArt = (id) => (SERVICE_ART.has(id)
  ? `<img src="/assets/img/leistungen/${id}.svg" alt="" width="600" height="400" loading="lazy">` : '');

export function renderServiceDetails(items) {
  return items
    .map((s) => {
      const bullets = (s.bullets || []).filter(Boolean);
      return `<article class="service" id="${esc(s.id)}">
  <div class="photo" data-image="leistung-${esc(s.id)}" data-alt="${esc(s.title)}">${serviceArt(s.id)}</div>
  <div class="service-body">
    <h2>${esc(s.title)}</h2>
    ${renderRich(s.text)}
    ${bullets.length ? `<ul>${bullets.map((b) => `<li>${esc(b)}</li>`).join('')}</ul>` : ''}
  </div>
</article>`;
    })
    .join('\n');
}

export function renderHoursRows(hours) {
  return (hours.days || [])
    .map((d) => `<tr><td>${esc(d.day)}</td><td>${esc(d.time)}</td></tr>`)
    .join('\n');
}

// Montag = 0 … Sonntag = 6, passend zur Reihenfolge in den Öffnungszeiten.
export function todayIndex(date = new Date()) {
  return (date.getDay() + 6) % 7;
}

export function renderReferences(items) {
  if (!items.length) {
    return '<p class="empty-note">Hier zeigen wir bald ausgewählte Projekte.</p>';
  }
  return items
    .map((r) => `<figure class="ref">
  <div class="photo" data-image="referenz-${esc(r.id)}" data-alt="${esc(r.title)}"></div>
  <figcaption><strong>${esc(r.title)}</strong>${esc(r.caption)}</figcaption>
</figure>`)
    .join('\n');
}

export function formatDate(iso) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso || '');
  return m ? `${m[3]}.${m[2]}.${m[1]}` : '';
}

export function renderNews(items) {
  if (!items.length) return '<p class="empty-note">Aktuell gibt es keine Neuigkeiten.</p>';
  return items
    .map((n) => `<article>
  <time datetime="${esc(n.date)}">${esc(formatDate(n.date))}</time>
  <h3>${esc(n.title)}</h3>
  ${renderRich(n.body)}
</article>`)
    .join('\n');
}

// "7:30 – 16:30" → [7.5, 16.5]; alles andere (z. B. "geschlossen") → null.
export function parseTimes(text) {
  const m = /(\d{1,2})(?:[:.](\d{2}))?\s*(?:–|-|bis)\s*(\d{1,2})(?:[:.](\d{2}))?/.exec(String(text ?? ''));
  if (!m) return null;
  const a = +m[1] + (+m[2] || 0) / 60;
  const b = +m[3] + (+m[4] || 0) / 60;
  return b > a && b <= 24 ? [a, b] : null;
}

const fmtHour = (h) => `${Math.floor(h)}:${String(Math.round((h % 1) * 60)).padStart(2, '0')}`;

// Satz für die Statusanzeige: "Jetzt geöffnet bis 16:30" oder "Geschlossen, wieder morgen ab 7:30".
export function hoursStatus(hours, date = new Date()) {
  const days = hours.days || [];
  if (days.length !== 7) return { open: false, text: '' };
  const wd = todayIndex(date);
  const now = date.getHours() + date.getMinutes() / 60;
  const today = parseTimes(days[wd].time);
  if (today && now >= today[0] && now < today[1]) return { open: true, text: `Jetzt geöffnet bis ${fmtHour(today[1])}` };
  if (today && now < today[0]) return { open: false, text: `Geschlossen, wieder heute ab ${fmtHour(today[0])}` };
  for (let k = 1; k <= 7; k++) {
    const t = parseTimes(days[(wd + k) % 7].time);
    if (t) {
      const when = k === 1 ? 'morgen' : `am ${days[(wd + k) % 7].day}`;
      return { open: false, text: `Geschlossen, wieder ${when} ab ${fmtHour(t[0])}` };
    }
  }
  return { open: false, text: 'Geschlossen' };
}

// Öffnungszeiten als Zeitbalken von 6 bis 20 Uhr.
export const WEEK_FROM = 6;
export const WEEK_TO = 20;
export function renderWeek(hours) {
  const span = WEEK_TO - WEEK_FROM;
  const pct = (h) => `${(Math.min(Math.max(h - WEEK_FROM, 0), span) / span * 100).toFixed(2)}%`;
  return (hours.days || []).map((d) => {
    const t = parseTimes(d.time);
    const bar = t ? `<div class="hb" style="left:${pct(t[0])};width:calc(${pct(t[1])} - ${pct(t[0])})"></div>` : '';
    return `<div class="day"><span class="d" data-short="${esc(String(d.day).slice(0, 2))}">${esc(d.day)}</span><div class="track">${bar}</div><span class="t">${esc(d.time)}</span></div>`;
  }).join('\n');
}

// Leistungen als Sicherungen im Verteiler. Der Hebel schaltet den passenden Teil im Haus auf der Startseite.
const RATINGS = ['B16', 'B10', 'B6', 'B20', 'B10', 'B16', 'B13', 'B16'];
export function renderServiceBreakers(items) {
  return items.map((s, i) => `<article class="mod" id="m-${esc(s.id)}">
  <div class="top"><button class="lever" type="button" data-s="${esc(s.id)}" aria-pressed="false" aria-label="${esc(s.title)} ein- oder ausschalten"></button><span class="rate" aria-hidden="true">${RATINGS[i % RATINGS.length]}</span></div>
  <h3><a href="/leistungen#${esc(s.id)}">${esc(s.title)}</a></h3>
  ${renderRich(s.text)}
</article>`).join('\n');
}
