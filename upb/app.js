// The form: reads what is typed, saves it in the browser, and shows the result.
import { PROBLEMS, accountUrl, readLinks, siteOf } from './sites.js';
import { BAD_TITLE, buildPage, checkDraft, cleanDraft, emptyDraft, emptyRow, isEmpty, namesIn, pageName, pageTitle } from './wikitext.js';
import { editUrl, lookUp, pageUrl, preview } from './wiki.js';

const STORE = 'utaite-page-builder';
const $ = id => document.getElementById(id);
const form = $('form');

/** Makes an element. Text always goes in as text, never as HTML. */
function el(tag, props = {}, ...children) {
  const node = document.createElement(tag);
  for (const [name, value] of Object.entries(props)) {
    if (name.startsWith('on')) node.addEventListener(name.slice(2), value);
    else if (name in node && name !== 'list') node[name] = value;
    else node.setAttribute(name, value);
  }
  node.append(...children);
  return node;
}
const icon = name => el('i', { className: name, 'aria-hidden': 'true' });

// ---------------------------------------------------------------------------
// Saving in the browser
// ---------------------------------------------------------------------------

function load() {
  try { return cleanDraft(JSON.parse(localStorage.getItem(STORE))); } catch { return emptyDraft(); }
}
function save() {
  try {
    if (isEmpty(draft)) localStorage.removeItem(STORE); else localStorage.setItem(STORE, JSON.stringify(draft));
    $('saved').textContent = isEmpty(draft) ? '' : 'Saved in this browser';
  } catch { $('saved').textContent = "Can't save here: copy the page before you leave"; }
}
let draft = load();

// ---------------------------------------------------------------------------
// The form
// ---------------------------------------------------------------------------

for (const select of document.querySelectorAll('[data-months]')) {
  select.append(el('option', { value: '' }, 'Choose…'), ...Array.from({ length: 12 }, (_, i) =>
    el('option', { value: String(i + 1) }, new Date(2000, i, 1).toLocaleString('en', { month: 'long' }))));
}
const now = new Date();
form.querySelector('[data-field=songsChecked]').max =
  [now.getFullYear(), now.getMonth() + 1, now.getDate()].map(n => String(n).padStart(2, '0')).join('-');

/** Puts the draft in the fields. */
function fillForm() {
  for (const input of form.querySelectorAll('[data-field]')) {
    const value = draft[input.dataset.field];
    if (input.type === 'checkbox') input.checked = value; else input.value = value;
  }
  for (const details of form.querySelectorAll('details')) {
    details.open = [...details.querySelectorAll('[data-field]')].some(input => input.value);
  }
  for (const list of ['accounts', 'videos', 'songs', 'gallery']) drawRows(list);
}

/** Shows only the fields that make sense now: data-if="status=Deceased", "status!=Active", "image". */
function showFields() {
  for (const node of form.querySelectorAll('[data-if]')) {
    const [, name, not, value] = node.dataset.if.match(/^(\w+)(?:(!?)=(.*))?$/);
    node.hidden = value === undefined ? !draft[name].length : (draft[name] === value) === (not === '!');
  }
}

form.addEventListener('input', event => {
  const { field } = event.target.dataset;
  if (!field) return;
  draft[field] = event.target.type === 'checkbox' ? event.target.checked : event.target.value;
  // The same text under another question
  for (const other of form.querySelectorAll(`[data-field=${field}]`)) if (other !== event.target && other.type !== 'checkbox') other.value = draft[field];
  changed();
});
form.addEventListener('submit', event => event.preventDefault());

// ---------------------------------------------------------------------------
// Lists
// ---------------------------------------------------------------------------

const FIELDS = {
  videos: [['link', 'Address', { placeholder: 'https://youtu.be/…' }], ['song', 'Song', {}], ['by', 'Original by', { placeholder: 'Producer or artist' }]],
  songs: [['title', 'Title', {}], ['links', 'Videos', { placeholder: 'YouTube, Niconico or both' }], ['date', 'Uploaded on', { type: 'date' }],
    ['translation', 'Translation', {}], ['note', 'Version or note', { placeholder: '-Piano ver.-' }], ['feat', 'With', { placeholder: 'Names, with commas' }],
    ['original', 'Original song', { type: 'checkbox' }]],
  gallery: [['file', 'File name on the wiki', { placeholder: 'Soraru 2.png' }], ['caption', 'Where it is from, and who drew it', {}]],
};
const ONE = { accounts: 'account', videos: 'video', songs: 'song', gallery: 'picture' };

function drawRows(list) {
  $(list).replaceChildren(...draft[list].map((row, i) => list === 'accounts' ? accountRow(row, i) : fieldRow(list, row, i)));
  if (list === 'accounts') $('accounts-help').hidden = draft.accounts.length < 2;
}

function removeButton(list, i, name) {
  return el('button', { type: 'button', className: 'icon-button', 'aria-label': `Remove ${name}`, onclick() {
    draft[list].splice(i, 1);
    drawRows(list);
    changed();
    const rows = $(list).querySelectorAll('.icon-button');
    (rows[Math.min(i, rows.length - 1)] ?? document.querySelector(`[data-add=${list}]`) ?? $('links')).focus();
  } }, icon('fa-solid fa-xmark'));
}

function fieldRow(list, row, i) {
  const fields = FIELDS[list].map(([name, label, props]) => {
    const check = props.type === 'checkbox';
    const input = el('input', { type: 'text', ...props, [check ? 'checked' : 'value']: row[name], oninput() {
      row[name] = check ? input.checked : input.value;
      changed();
    } });
    return check ? el('label', { className: 'check' }, input, label) : el('label', {}, label, input);
  });
  return el('li', { className: 'row' }, el('div', { className: 'grid' }, ...fields), removeButton(list, i, `${ONE[list]} ${i + 1}`));
}

function accountRow(account, i) {
  const site = siteOf(account.site), url = accountUrl(account), name = `${site.name} ${account.id}`;
  const id = url ? el('a', { href: url, target: '_blank', rel: 'noopener nofollow' }, account.id) : el('span', {}, account.id);
  return el('li', { className: 'account' }, icon(site.icon ?? 'fa-solid fa-link'), el('div', {}, el('b', {}, site.name), id),
    el('input', { type: 'text', className: 'note', value: account.note, placeholder: 'Note, like main', 'aria-label': `Note for ${name}`,
      oninput(event) { account.note = event.target.value; changed(); } }),
    site.closed ? el('span', { className: 'quiet' }, 'Site closed') : el('label', { className: 'check' }, el('input', { type: 'checkbox', checked: account.deleted,
      onchange(event) { account.deleted = event.target.checked; changed(); } }), 'Deleted'),
    removeButton('accounts', i, name));
}

for (const button of document.querySelectorAll('[data-add]')) {
  button.addEventListener('click', () => {
    const list = button.dataset.add;
    draft[list].push(emptyRow(list));
    drawRows(list);
    changed();
    $(list).lastElementChild.querySelector('input').focus();
  });
}

function addLinks() {
  const box = $('links');
  if (!box.value.trim()) return;
  const { accounts, problems } = readLinks(box.value, draft.accounts);
  draft.accounts.push(...accounts.map(account => ({ ...emptyRow('accounts'), ...account })));
  // What couldn't be read stays, to be corrected
  box.value = problems.filter(p => p.problem !== 'twice').map(p => p.text).join('\n');
  $('link-problems').replaceChildren(...problems.map(p => el('li', {}, el('q', {}, p.text), ' ' + PROBLEMS[p.problem])));
  if (accounts.length) { drawRows('accounts'); changed(); }
}
$('links').addEventListener('paste', () => setTimeout(addLinks));
$('links').addEventListener('change', addLinks);
$('add-links').addEventListener('click', () => { addLinks(); $('links').focus(); });

// ---------------------------------------------------------------------------
// The result
// ---------------------------------------------------------------------------

const known = new Map(); // title → is it on the wiki?
let text = '', shown = null, wikiWarnings = [], running = null, timer;

const fileTitle = name => 'File:' + pageTitle(name.replace(/^\[*(?:file|image):/i, '').trim());
const files = () => [draft.image, ...draft.gallery.map(picture => picture.file)].filter(name => /\.\w{3,4}\s*$/.test(name) && !BAD_TITLE.test(name)).map(fileTitle);
const title = () => { const name = pageName(draft); return name && !BAD_TITLE.test(name) ? pageTitle(name) : ''; };

function changed() {
  save();
  showFields();
  draw();
  clearTimeout(timer);
  timer = setTimeout(askWiki, 800);
}

/** Everything that doesn't need the wiki. */
function draw() {
  text = buildPage(draft, new Set([...known].filter(([, there]) => there).map(([name]) => name)));
  $('code').value = text;

  $('intro').textContent = `goes after "${title() || 'Name'} is an utaite."`;
  const exists = known.get(title()) === true;
  $('exists').hidden = !exists;
  if (exists) $('exists').replaceChildren(el('a', { href: pageUrl(title()), target: '_blank', rel: 'noopener' }, title()),
    ' already has a page. Is it the same singer? Then add to that page. If not, write another page name under "More names".');
  $('open').href = exists ? pageUrl(title()) : editUrl(title() || 'New page');
  $('open').hidden = !title();
  $('open').querySelector('span').textContent = exists ? 'See the page that is there' : 'Copy and open the wiki';

  const problems = isEmpty(draft) ? [] : [
    ...(exists ? [{ step: 'name', text: `${title()} already has a page.`, serious: true }] : []),
    ...checkDraft(draft),
    ...[...new Set(files())].filter(name => known.get(name) === false).map(name => ({ step: draft.image && name === fileTitle(draft.image) ? 'picture' : 'text',
      text: `${name.slice(5)} isn't on the wiki yet.`, serious: true })),
    ...wikiWarnings.map(warning => ({ step: 'accounts', text: warning, serious: true })),
  ].sort((a, b) => b.serious - a.serious);
  const checks = $('checks');
  checks.hidden = !problems.length;
  checks.querySelector('summary').textContent = `${problems.length} ${problems.length === 1 ? 'thing' : 'things'} to look at`;
  checks.querySelector('ul').replaceChildren(...problems.map(problem => el('li', { className: problem.serious ? 'serious' : '' },
    icon(problem.serious ? 'fa-solid fa-circle-exclamation' : 'fa-regular fa-lightbulb'),
    el('button', { type: 'button', onclick: () => goTo(problem.step) }, problem.text))));
  $('count').hidden = !problems.length;
  $('count').textContent = problems.length;
}

function goTo(step) {
  showResult(false);
  const card = $('step-' + step);
  card.scrollIntoView({ block: 'start' });
  card.querySelector('input, select, textarea').focus({ preventScroll: true });
}

const wantsPreview = () => !$('panel-preview').hidden && $('result').offsetParent !== null || document.body.classList.contains('show-result');

/** Looks up the names, then asks for the preview. */
async function askWiki() {
  running?.abort();
  const { signal } = running = new AbortController();
  const state = $('preview-state');
  try {
    const titles = [...new Set([title(), ...namesIn(draft), ...files()])].filter(name => name && !known.has(name));
    if (titles.length) {
      const found = await lookUp(titles, signal);
      if (signal.aborted) return;
      for (const [name, there] of found) known.set(name, there);
      draw();
    }
    const wanted = title() + '\n' + text;
    if (wanted === shown || !wantsPreview()) { state.textContent = ''; return; }
    state.textContent = 'Drawing…';
    const result = await preview(text, title(), signal);
    if (signal.aborted) return;
    shown = wanted;
    wikiWarnings = result.warnings;
    showPreview(result);
    draw();
    state.textContent = '';
  } catch (error) {
    if (signal.aborted) return;
    console.error(error);
    state.replaceChildren("Can't reach the wiki. The wikitext still works. ", el('button', { type: 'button', className: 'button', onclick: askWiki }, 'Try again'));
  }
}

// The frame can't run scripts (see its sandbox), so what the wiki sends stays harmless
let frame;
function showPreview({ html, styles }) {
  if (!frame) {
    frame = $('preview').contentDocument;
    frame.open();
    frame.write(`<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8"><base href="https://utaite.wiki/" target="_blank"><link rel="stylesheet" id="styles-end" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.5.2/css/all.min.css">
      <style>body::before, body::after { display: none !important; } .portable-infobox { max-width: 320px; margin-inline: auto !important; } body.skin-citizen { margin: 0; padding: 16px; font-family: Roboto, system-ui, 'Hiragino Sans', 'Yu Gothic UI', sans-serif; }</style></head>
      <body class="mediawiki ltr ns-0 ns-subject skin-citizen skin--responsive"><div id="mw-content-text" class="mw-body-content"></div></body></html>`);
    frame.close();
    showTheme();
  }
  // Only new ones, before the icons, so that nothing flashes
  const have = [...frame.querySelectorAll('link.wiki')];
  if (have.map(link => link.href).join() !== styles.map(href => new URL(href).href).join()) {
    for (const href of styles) {
      const link = frame.createElement('link');
      Object.assign(link, { rel: 'stylesheet', className: 'wiki', href });
      frame.getElementById('styles-end').before(link);
    }
    for (const link of have) link.remove();
  }
  frame.getElementById('mw-content-text').innerHTML = html;
}

function showTheme() {
  const dark = document.documentElement.classList.contains('dark');
  if (frame) frame.documentElement.className = `client-nojs citizen-v4 skin-theme-clientpref-${dark ? 'night' : 'day'}`;
}
$('theme').addEventListener('click', () => {
  const dark = document.documentElement.classList.toggle('dark');
  try { localStorage.setItem('theme', dark ? 'dark' : 'light'); } catch { /* only for this visit then */ }
  showTheme();
});

// Tabs
const tabs = [$('tab-preview'), $('tab-code')];
function choose(tab) {
  for (const other of tabs) {
    const on = other === tab;
    other.setAttribute('aria-selected', on);
    other.tabIndex = on ? 0 : -1;
    $(other.getAttribute('aria-controls')).hidden = !on;
  }
  if (tab === tabs[0]) askWiki();
}
for (const tab of tabs) {
  tab.addEventListener('click', () => choose(tab));
  tab.addEventListener('keydown', event => {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    const other = tabs[1 - tabs.indexOf(tab)];
    choose(other);
    other.focus();
  });
}

// On a phone the result covers the form
const phone = matchMedia('(max-width: 960px)');
function showResult(on) {
  if (on === document.body.classList.contains('show-result') || (on && !phone.matches)) return;
  document.body.classList.toggle('show-result', on);
  if (on) { $('close-result').focus(); askWiki(); } else $('show-result').focus({ preventScroll: true });
}
$('show-result').addEventListener('click', () => showResult(true));
$('close-result').addEventListener('click', () => showResult(false));
document.addEventListener('keydown', event => { if (event.key === 'Escape' && !$('reset-dialog').open) showResult(false); });
phone.addEventListener('change', event => { if (!event.matches) document.body.classList.remove('show-result'); askWiki(); });

// Copying
let toastTimer;
function toast(message) {
  $('toast').textContent = message;
  $('toast').classList.add('on');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => $('toast').classList.remove('on'), 3500);
}
async function copy(done) {
  try {
    await navigator.clipboard.writeText(text);
    toast(done);
  } catch {
    choose(tabs[1]);
    showResult(true);
    $('code').focus();
    $('code').select();
    toast(document.execCommand('copy') ? done : 'Copying didn\'t work. The text is selected: press Ctrl+C.');
  }
}
$('copy').addEventListener('click', () => copy('Copied. Paste it on the wiki.'));
$('open').addEventListener('click', () => { if (known.get(title()) !== true) copy('Copied. Paste it in the new tab.'); });

$('reset').addEventListener('click', () => $('reset-dialog').showModal());
$('reset-dialog').addEventListener('close', event => {
  if (event.target.returnValue !== 'yes') return;
  event.target.returnValue = '';
  draft = emptyDraft();
  $('links').value = '';
  $('link-problems').replaceChildren();
  wikiWarnings = [];
  fillForm();
  changed();
  scrollTo(0, 0);
});

fillForm();
changed();
