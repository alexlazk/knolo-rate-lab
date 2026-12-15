// Draw the README comparison from the same replayed counts as the interactive view.
import { load } from './load.mjs';
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { root, editions } from './runtime.mjs';
import { answer } from '../lib/claim.mjs';

const labels = {
  en: {
    title: 'Did both courses improve?',
    subtitle: 'One mark per enrollment. Filled marks show completions.',
    columns: ['Baseline', 'First release', 'Correction', 'Totals only'],
    intro: 'Intro',
    studio: 'Studio',
    all: 'Unclassified',
    yes: 'Yes',
    no: 'No',
    unknown: 'Unknown',
  },
  es: {
    title: '¿Mejoraron ambos cursos?',
    subtitle: 'Cada marca es una inscripción. Las rellenas indican quién terminó.',
    columns: ['Referencia', 'Original', 'Corrección', 'Solo totales'],
    intro: 'Introducción',
    studio: 'Taller',
    all: 'Sin desglose',
    yes: 'Sí',
    no: 'No',
    unknown: 'Indeterminado',
  },
};
const colors = { intro: '#1b4ed5', studio: '#b54419', all: '#515968' };

function squareGrid(term) {
  const marks = [];
  for (const filled of [true, false])
    for (const k of term.intro ? ['intro', 'studio'] : ['all']) {
      const { n, c } = term[k];
      const stop = marks.length + Number(filled ? c : n - c);
      const color = colors[k];
      while (marks.length < stop) {
        const x = (marks.length % 10) * 18;
        const y = Math.floor(marks.length / 10) * 18;
        const radius = k === 'studio' ? 2 : 7;
        marks.push(
          '<rect x="' +
            x +
            '" y="' +
            y +
            '" width="14" height="14" rx="' +
            radius +
            '" fill="' +
            (filled ? color : 'none') +
            '" stroke="' +
            color +
            '"/>',
        );
      }
    }
  if (marks.length !== 100) throw Error('One grid requires exactly 100 enrollments');
  return marks.join('\n');
}

for (const [lang, t] of Object.entries(labels)) {
  const cases = editions.map((k) => load(k, lang).evidence);
  const terms = [cases[0].terms.T1, ...cases.map((e) => e.terms.T2)];
  const columns = terms.map((term, i) => {
    const label = i ? t[answer(cases[i - 1].summary)] : t.columns[0];
    const when = i ? 'T2 · ' + t.columns[i] : 'T1';
    return [
      '<g transform="translate(' + (49 + 268 * i) + ' 108)">',
      '<text font-size="20" font-weight="600">' + when + '</text>',
      '<g transform="translate(0 22)">',
      squareGrid(term),
      '</g>',
      '<text y="244" font-size="36" font-weight="600">' + term.all.c + '%</text>',
      '<text y="279" font-size="22" fill="#444d59">' + label + '</text></g>',
    ].join('\n');
  });
  const svg = [
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1080 476" width="1080" height="476" font-family="Arial, sans-serif" fill="#181e29">',
    '<title>' + t.title + '</title><desc>' + t.subtitle + '</desc>',
    '<rect width="1080" height="476" fill="#f8f8f3"/>',
    '<text x="48" y="56" font-size="38" font-family="Georgia, serif">' + t.title + '</text>',
    '<text x="1030" y="51" text-anchor="end" font-size="17" font-family="monospace" fill="#1b4ed5">RATE LAB  /  FARO</text>',
    '<path d="M48 76H1030M48 407H1030M271 92V389" stroke="#bac1c3"/>',
    ...columns,
    '<g font-size="16">',
    '<circle cx="55" cy="441" r="7" fill="' +
      colors.intro +
      '"/><text x="71" y="447">' +
      t.intro +
      '</text>',
    '<rect x="191" y="434" width="14" height="14" rx="2" fill="' +
      colors.studio +
      '"/><text x="213" y="447">' +
      t.studio +
      '</text>',
    '<circle cx="311" cy="441" r="7" fill="' +
      colors.all +
      '"/><text x="326" y="447">' +
      t.all +
      '</text>',
    '<text x="1030" y="447" text-anchor="end">' + t.subtitle + '</text></g></svg>',
  ].join('\n');
  writeFileSync(join(root, 'demo', 'preview-' + lang + '.svg'), svg + '\n');
}
