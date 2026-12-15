import { inspect } from '../lib/evidence.mjs';
import { compare, value, points } from '../lib/rates.mjs';
import { copy } from './copy.mjs';

const $ = (id) => document.getElementById(id);
const text = (id, value) => {
  $(id).textContent = value;
};
const pack = LAB_DATA;
const params = new URLSearchParams(location.search);
let lang = (params.get('lang') || document.documentElement.lang) === 'es' ? 'es' : 'en';
let edition = ['first', 'revised', 'totals'].includes(params.get('edition'))
  ? params.get('edition')
  : 'first';
let selected;
const current = () => copy[lang];
const pct = (q) => num(value(points(q))) + (lang === 'es' ? ' %' : '%');
const num = (n) =>
  n.toLocaleString(lang === 'es' ? 'es-MX' : 'en-US', { maximumFractionDigits: 3 });
const delta = (q) => (q.n > 0n ? '+' : '') + num(value(points(q))).replace('-', '−') + ' pp';
const renderText = (tag, content, cls = '') => {
  const el = document.createElement(tag);
  el.textContent = content;
  el.className = cls;
  return el;
};

function unpack(key, language) {
  const data = pack.editions[key];
  const image = Uint8Array.from(atob(data.v5), (s) => s.charCodeAt(0));
  const { receipt, output } = data[language];
  const bundle = JSON.parse(receipt);
  const evidence = inspect(image, bundle, data.pin);
  if (
    output.verify.receiptId !== evidence.report.receiptId ||
    output.cite.pack.stateRoot !== evidence.report.stateRoot ||
    output.cite.pack.byteSha256 !== evidence.report.byteSha256
  )
    throw Error('Citation does not match selected pack');
  return { image, bundle, evidence, output, receipt };
}

function grid(id, period) {
  const area = $(id);
  // Completions first in both editions so a label change cannot move the total.
  const labels = [];
  for (const passed of [true, false]) {
    for (const k of period.intro ? ['intro', 'studio'] : ['all']) {
      const { n, c } = period[k];
      const length = Number(passed ? c : n - c);
      const color = k === 'all' ? 'plain' : k;
      for (let i = 0; i < length; i++)
        labels.push('mark ' + color + 'Color' + (passed ? '' : ' empty'));
    }
  }
  if (labels.length !== 100) throw Error('The Faro chart requires 100 enrollments each term');
  if (!area.childElementCount) for (const _ of labels) area.append(document.createElement('i'));
  labels.forEach((label, i) => {
    area.children[i].className = label;
  });
}

function renderMix() {
  const t = current(),
    w = Number($('mix').value);
  const r = compare(selected.evidence.terms, w);
  if (!r.fixed) return;
  const space = lang === 'es' ? ' ' : '';
  text('shareIntro', t.intro + ' ' + w + space + '%');
  text('shareStudio', t.studio + ' ' + (100 - w) + space + '%');
  $('mix').setAttribute(
    'aria-valuetext',
    $('shareIntro').textContent + ', ' + $('shareStudio').textContent,
  );
  text('mix1', pct(r.start));
  text('mix2', pct(r.end));
  text('fixed', delta(r.fixed));
  text('operator', r.residual.n < 0n ? '−' : '+');
  text('residual', num(Math.abs(value(points(r.residual)))) + ' pp');
  text('raw', delta(r.raw));
  text('explanation', (w === 80 ? t.explain : t.custom) + ' ' + t.pp);
}

function render() {
  const t = current();
  document.documentElement.lang = lang;
  try {
    selected = unpack(edition, lang);
  } catch (error) {
    $('workspace').hidden = true;
    $('check').disabled = true;
    $('invalid').hidden = false;
    text('invalid', t.failure + ' ' + error.message);
    return;
  }
  $('check').disabled = false;
  $('invalid').hidden = true;
  const { terms, summary } = selected.evidence;
  const r = compare(terms);
  const unknown = r.verdict === 'unknown';
  document.querySelectorAll('[data-i]').forEach((el) => {
    el.textContent = t[el.dataset.i];
  });
  document
    .querySelectorAll('[data-lang]')
    .forEach((el) => el.setAttribute('aria-pressed', String(el.dataset.lang === lang)));
  document
    .querySelectorAll('[data-edition]')
    .forEach((el) => el.setAttribute('aria-pressed', String(el.dataset.edition === edition)));
  $('editions').setAttribute('aria-label', t.switchLabel);
  $('close').setAttribute('aria-label', t.close);
  $('mix').setAttribute('aria-label', t.mixLabel);
  text('n1', pct(terms.T1.all.rate));
  text('n2', pct(terms.T2.all.rate));
  grid('a', terms.T1);
  grid('b', terms.T2);
  $('keyIntro').hidden = $('keyStudio').hidden = unknown;
  $('keyAll').hidden = !unknown;
  text('verdict', t[summary.verdict]);
  text('note', t[edition + 'Note'] + ' ' + t.pp);
  text('story', t[edition + 'Story']);
  $('rates').replaceChildren();
  for (const key of ['intro', 'studio', 'all']) {
    const tr = document.createElement('tr');
    const th = renderText('th', t[key], key === 'all' ? '' : key + 'Color');
    th.scope = 'row';
    tr.append(th);
    for (const p of [terms.T1, terms.T2]) {
      const obj = p[key];
      const td = renderText('td', obj ? pct(obj.rate) : '—');
      if (obj) td.append(renderText('small', obj.c + ' / ' + obj.n));
      tr.append(td);
    }
    const change = key === 'all' ? r.raw : r[key];
    tr.append(renderText('td', change ? delta(change) : '—'));
    $('rates').append(tr);
  }
  $('weights').hidden = unknown;
  $('missing').hidden = !unknown;
  renderMix();
  $('workspace').hidden = false;
}
function openEvidence() {
  const t = current(),
    { evidence: e, bundle, output } = selected,
    report = e.report;
  text('which', t[edition] + '   /   ' + lang.toUpperCase());
  text('outcome', '');
  $('pins').replaceChildren();
  const fields = [
    [t.query, bundle.receipt.query],
    [t.integrity, report.integrity + ' · ' + report.decision + ' · ' + report.receiptId],
    ['SHA-256', report.byteSha256],
    ['stateRoot', report.stateRoot],
    ['bundleSha256', output.cite.bundleSha256],
    [t.ledger, e.ledger.id],
  ];
  for (const [label, item] of fields)
    $('pins').append(renderText('dt', label), renderText('dd', item));
  text('ledger', e.ledger.text);
  text('methodText', e.method.text);
  text('copyright', pack.license);
  text('cli', JSON.stringify(output, null, 2));
  $('drawer').showModal();
  $('drawer').scrollTop = 0;
}
$('swap').onclick = () => {
  const other = unpack(edition === 'first' ? 'revised' : 'first', lang);
  let refused = false;
  try {
    inspect(selected.image, other.bundle, pack.editions[edition].pin);
  } catch {
    refused = true;
  }
  text('outcome', refused ? current().rejected : current().failure);
};
$('download').onclick = () => {
  const link = document.createElement('a');
  link.href = URL.createObjectURL(new Blob([selected.receipt], { type: 'application/json' }));
  link.download = edition + '-' + lang + '.receipt.json';
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
};
$('check').onclick = $('proof').onclick = openEvidence;
$('close').onclick = () => $('drawer').close();
$('reset').onclick = () => {
  $('mix').value = 80;
  renderMix();
};
$('mix').oninput = renderMix;
document.querySelectorAll('[data-lang]').forEach((btn) => {
  btn.onclick = () => {
    lang = btn.dataset.lang;
    render();
  };
});
document.querySelectorAll('[data-edition]').forEach((btn) => {
  btn.onclick = () => {
    edition = btn.dataset.edition;
    render();
  };
});
render();
