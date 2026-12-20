#!/usr/bin/env node
// Builds src/poetry-pages/padya-sudha.html and padya-sudha-data/ from the Swami Poems
// data package (manifest.json, poems.json, script_<id>.json, translation_<code>.json).
//
//   node scripts/build-padya-sudha.mjs <path-to-data-package> [--ver YYYYMMDD]
//
// Idempotent: same package in, same files out. The package is read-only here.
// Telugu verses are copied verbatim from poems.json; scripts and translations are shipped as
// the package's own JSON files and loaded one at a time by the page.
import { readFileSync, writeFileSync, mkdirSync, copyFileSync, readdirSync, rmSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const verIdx = args.indexOf('--ver');
const VER = verIdx >= 0 ? args[verIdx + 1] : '20261220';
const SRC = args.find((a, i) => !a.startsWith('--') && args[i - 1] !== '--ver');
if (!SRC) { console.error('usage: build-padya-sudha.mjs <data-package-dir> [--ver YYYYMMDD]'); process.exit(1); }

const rd = (f) => JSON.parse(readFileSync(join(SRC, f), 'utf8'));
const manifest = rd('manifest.json');
const poems = rd('poems.json');
const keys = manifest.keys;
if (poems.length !== manifest.count || poems.length !== keys.length) throw new Error('poems.json / manifest count mismatch');
poems.forEach((p, i) => { if (p.key !== keys[i]) throw new Error('order mismatch at ' + i); });

const esc = (s) => String(s ?? '').replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');
const lines = (a) => a.map(esc).join('<br>');

// Search fold, shared verbatim with the page (it is injected into the page source).
const FOLD_SRC = `function(s){s=(s||'').toLowerCase().normalize('NFC').replace(/ṛ|ṝ|r\\u0323\\u0304?/g,'ri').replace(/ḷ|ḹ|l\\u0323\\u0304?/g,'li').replace(/ṟ/g,'r').normalize('NFD').replace(/[\\u0300-\\u036f]/g,'').replace(/sh/g,'s').replace(/ch/g,'c').replace(/th/g,'t').replace(/dh/g,'d').replace(/kh/g,'k').replace(/gh/g,'g').replace(/bh/g,'b').replace(/ph/g,'p').replace(/jh/g,'j').replace(/w/g,'v').replace(/q/g,'k').replace(/aa/g,'a').replace(/ee|ii/g,'i').replace(/oo|uu/g,'u').replace(/[^a-z0-9\\u0c00-\\u0c7f\\s]/g,' ').replace(/([a-z])\\1/g,'$1').replace(/\\s+/g,' ').trim();return s;}`;
const fold = new Function('return ' + FOLD_SRC)();

// Script and translation metadata, read from the files themselves.
const LANG = { iast: 'sa-Latn', devanagari: 'hi', sanskrit: 'sa', kannada: 'kn', tamil: 'ta', malayalam: 'ml', gujarati: 'gu', odia: 'or', bengali: 'bn', gurmukhi: 'pa', assamese: 'as', urdu: 'ur' };
const TFONT = { hi: 'devanagari', mr: 'devanagari', ne: 'devanagari', gu: 'gujarati', or: 'odia', bn: 'bengali', pa: 'gurmukhi', as: 'assamese', ta: 'tamil', kn: 'kannada', ml: 'malayalam', ur: 'urdu' };
const TLANG = { hi: 'hi', mr: 'mr', ne: 'ne', gu: 'gu', or: 'or', bn: 'bn', pa: 'pa', as: 'as', ta: 'ta', kn: 'kn', ml: 'ml', ur: 'ur' };

const scripts = {}, translations = {};
const iast = rd('script_iast.json').poems;
for (const id of Object.keys(manifest.scripts)) {
  const d = rd(`script_${id}.json`);
  if (Object.keys(d.poems).length !== keys.length) throw new Error('script ' + id + ' incomplete');
  scripts[id] = { label: manifest.scripts[id], native: d.native, rtl: !!d.rtl, lang: LANG[id] };
}
for (const code of Object.keys(manifest.translations)) {
  const d = rd(`translation_${code}.json`);
  const n = keys.filter((k) => (d.poems[k] || '').trim()).length;
  if (n !== keys.length) throw new Error('translation ' + code + ' has ' + n + ' non-empty of ' + keys.length);
  translations[code] = { label: manifest.translations[code], native: d.native, rtl: !!d.rtl, lang: TLANG[code], font: TFONT[code] };
}
if (Object.values(scripts).concat(Object.values(translations)).some((m) => /japan|ja$/i.test(m.label))) throw new Error('Japanese must not be published');

// Poems, contents and search index
const END = (k) => k === '717b';
const poemsN = poems.filter((p) => !END(p.key)).length;
let articles = '', toc = '';
const index = [];
poems.forEach((p, i) => {
  const k = p.key, id = 'dp-p-' + k, end = END(k);
  const head = end
    ? `<span class="dp-num">End</span><div><div class="dp-endtitle">End matter of the source</div></div>`
    : `<span class="dp-num">${esc(k)}</span><div><div class="dp-rtitle"></div><div class="dp-ttitle">${esc(p.title)}</div></div>`;
  const note = end ? `<div class="dp-endnote"><b>Not a single poem.</b> This closing section holds an index of first lines, Sanskrit shlokas and English sayings. The English text below is a <b>summary</b>, not a verse-by-verse translation.</div>` : '';
  articles += `<article class="dp-poem${end ? ' dp-end' : ''}" id="${id}" data-i="${i}" data-k="${esc(k)}">`
    + `<div class="dp-poem-head">${head}</div>${note}`
    + `<div class="dp-block dp-telugu"><div class="dp-label">Telugu · original</div><div class="dp-verse" lang="te">${lines(p.telugu)}</div></div>`
    + `<div class="dp-block dp-translit"><div class="dp-label sky">Transliteration · <span class="dp-sname"></span></div><div class="dp-verse dp-tl"></div></div>`
    + `<div class="dp-block dp-trans hide"><div class="dp-label trans">Translation · <span class="dp-tname"></span> <span class="dp-mt">· machine-generated, unreviewed</span></div><div class="dp-verse dp-trbody"></div></div>`
    + `<div class="dp-block dp-english"><div class="dp-label eng">${end ? 'Summary of the end matter' : 'English meaning'} <span class="dp-mt">· machine-generated</span></div><div class="dp-verse dp-eng" lang="en">${esc(p.english)}</div></div>`
    + `</article>\n`;
  const ttl = end ? '<span class="dp-toc-ttl en">End matter: first-line index, shlokas, sayings</span>' : `<span class="dp-toc-ttl" lang="te">${esc(p.title)}</span>`;
  toc += `<li><a class="dp-toc-link" href="#${id}" data-i="${i}" data-n="${esc(k)}"><span class="dp-toc-num">${end ? 'End' : esc(k)}</span>${ttl}</a></li>\n`;
  // Also index ṛ/ṝ as plain "r" so "krsna" finds kṛṣṇa as well as "krishna" does.
  const roman = [iast[k].title, ...iast[k].lines].join(' ');
  index.push(fold([roman, roman.replace(/[ṛṝ]/g, 'r'), p.title, ...p.telugu, p.english].join(' ')));
});

const opt = (v, m, sel) => `<option value="${v}"${sel ? ' selected' : ''}>${esc(m.label)}${m.native && m.native !== m.label ? ' — ' + esc(m.native) : ''}</option>`;
const scriptOpts = Object.entries(scripts).map(([v, m]) => opt(v, m, v === 'devanagari')).join('');
const transOpts = Object.entries(translations).map(([v, m]) => opt(v, m, false)).join('');
const cfg = { v: VER, base: 'padya-sudha-data/', count: keys.length, scripts, translations };

const js = readFileSync(join(ROOT, 'scripts/padya-sudha.page.js'), 'utf8').replace('{{FOLD}}', () => FOLD_SRC);
let html = readFileSync(join(ROOT, 'scripts/padya-sudha.template.html'), 'utf8');
const sub = { POEMS: poemsN, COUNT: keys.length, NSCRIPTS: Object.keys(scripts).length, NTRANS: Object.keys(translations).length };
for (const [k, v] of Object.entries(sub)) html = html.replaceAll(`{{${k}}}`, String(v));
const fill = { SCRIPT_OPTIONS: scriptOpts, TRANS_OPTIONS: transOpts, TOC: toc, ARTICLES: articles, CFG: JSON.stringify(cfg), INDEX: JSON.stringify(index), JS: js };
for (const [k, v] of Object.entries(fill)) html = html.replace(`{{${k}}}`, () => v);
if (/\{\{[A-Z_]+\}\}/.test(html)) throw new Error('unfilled placeholder');

const OUT = join(ROOT, 'src/poetry-pages');
writeFileSync(join(OUT, 'padya-sudha.html'), html);
const DATA = join(OUT, 'padya-sudha-data');
rmSync(DATA, { recursive: true, force: true });
mkdirSync(DATA, { recursive: true });
for (const id of Object.keys(scripts)) copyFileSync(join(SRC, `script_${id}.json`), join(DATA, `script_${id}.json`));
for (const c of Object.keys(translations)) copyFileSync(join(SRC, `translation_${c}.json`), join(DATA, `translation_${c}.json`));
console.log(`entries ${keys.length} (poems ${poemsN} + end matter ${keys.length - poemsN}); scripts ${Object.keys(scripts).length}; translations ${Object.keys(translations).length}; html ${(html.length / 1024).toFixed(0)} KiB; data files ${readdirSync(DATA).length}`);
