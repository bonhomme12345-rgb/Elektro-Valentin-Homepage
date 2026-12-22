import { test } from 'node:test';
import assert from 'node:assert/strict';
import { renderRich, esc, telHref, formatDate, todayIndex, renderNews } from '../src/js/render.js';

test('renderRich baut Absätze, Überschriften und Listen', () => {
  assert.equal(renderRich('Hallo\nWelt\n\n## Titel\n- eins\n- zwei'),
    '<p>Hallo<br>Welt</p>\n<h3>Titel</h3>\n<ul><li>eins</li><li>zwei</li></ul>');
});

test('Texte aus dem Adminmenü werden nicht als HTML ausgeführt', () => {
  assert.equal(esc('<script>"x"</script>'), '&lt;script&gt;&quot;x&quot;&lt;/script&gt;');
  assert.equal(renderRich('<b>fett</b>'), '<p>&lt;b&gt;fett&lt;/b&gt;</p>');
});

test('Telefonnummern werden zu internationalen Links', () => {
  assert.equal(telHref('06 41 / 8 31 35'), 'tel:+4964183135');
  assert.equal(telHref(''), '');
});

test('Datum und Wochentag', () => {
  assert.equal(formatDate('2026-12-24'), '24.12.2026');
  assert.equal(todayIndex(new Date('2026-10-26T12:00:00')), 0); // Montag
  assert.equal(todayIndex(new Date('2026-10-25T12:00:00')), 6); // Sonntag
});

test('Leere Neuigkeiten zeigen einen Hinweis', () => {
  assert.match(renderNews([]), /keine Neuigkeiten/);
});

import { parseTimes, hoursStatus, renderWeek, renderServiceBreakers } from '../src/js/render.js';
import { DEFAULT_HOURS } from '../src/js/content.js';

test('Öffnungszeiten werden als Uhrzeiten erkannt', () => {
  assert.deepEqual(parseTimes('7:30 – 16:30'), [7.5, 16.5]);
  assert.deepEqual(parseTimes('8 - 12 Uhr'), [8, 12]);
  assert.equal(parseTimes('geschlossen'), null);
});

test('Status sagt, ob gerade geöffnet ist', () => {
  assert.deepEqual(hoursStatus(DEFAULT_HOURS, new Date('2026-12-22T10:00:00')), { open: true, text: 'Jetzt geöffnet bis 16:30' });
  assert.equal(hoursStatus(DEFAULT_HOURS, new Date('2026-12-22T06:00:00')).text, 'Geschlossen, wieder heute ab 7:30');
  assert.equal(hoursStatus(DEFAULT_HOURS, new Date('2026-12-22T18:00:00')).text, 'Geschlossen, wieder morgen ab 7:30');
  assert.equal(hoursStatus(DEFAULT_HOURS, new Date('2026-12-26T10:00:00')).text, 'Geschlossen, wieder am Montag ab 7:30');
});

test('Zeitbalken und Sicherungen schützen vor HTML aus dem Adminmenü', () => {
  assert.match(renderWeek({ days: [{ day: '<b>', time: 'zu' }] }), /&lt;b&gt;/);
  const html = renderServiceBreakers([{ id: 'x"y', title: '<i>T</i>', text: 'a' }]);
  assert.doesNotMatch(html, /<i>/);
  assert.match(html, /data-s="x&quot;y"/);
});

test('Sicherungen stehen beim Laden auf aus', () => {
  const html = renderServiceBreakers([{ id: 'netzwerk', title: 'Netzwerk', text: '' }]);
  assert.match(html, /class="mod"/);
  assert.match(html, /aria-pressed="false"/);
});

import { existsSync } from 'node:fs';
import { renderServiceDetails } from '../src/js/render.js';
import { DEFAULT_SERVICES } from '../src/js/content.js';

test('Jede Standardleistung hat ein vorhandenes Motiv, neue Leistungen keins', () => {
  const srcs = [...renderServiceDetails(DEFAULT_SERVICES).matchAll(/src="\/assets\/([^"]+)"/g)].map((m) => m[1]);
  assert.equal(srcs.length, DEFAULT_SERVICES.length);
  for (const f of srcs) assert.ok(existsSync(new URL(`../src/assets/${f}`, import.meta.url)), f);
  assert.doesNotMatch(renderServiceDetails([{ id: 'neu', title: 'Neu', text: '' }]), /<img/);
});
