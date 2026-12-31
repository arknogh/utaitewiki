// From what was typed to the wikitext of the page. Follows Template:Utaite/preload.
import { SITES, readAddress, readVideo, siteOf } from './sites.js';

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

export const emptyDraft = () => ({
  japanese: '', romaji: '', page: '', english: '', nameInfo: '', aka: '',
  accounts: [], // { site, id, note, deleted }
  gender: '', genderOther: '', status: '', from: '', to: '',
  birthMonth: '', birthDay: '', birthYear: '', birthSource: '', deathMonth: '', deathDay: '', deathYear: '',
  affiliation: '', partner: '', otherActivity: '', country: '', fanName: '', fanMark: '',
  image: '', imageKind: '', imageText: '', artist: '', artistLink: '',
  videos: [], // { link, song, by }
  description: '', projects: '', discography: '', trivia: '', links: '',
  songs: [], // { title, links, translation, note, feat, date, original }
  songsChecked: '', noReprints: false,
  gallery: [], // { file, caption }
  state: 'auto', keepHeadings: true,
});

const ROWS = {
  accounts: { site: '', id: '', note: '', deleted: false },
  videos: { link: '', song: '', by: '' },
  songs: { title: '', links: '', translation: '', note: '', feat: '', date: '', original: false },
  gallery: { file: '', caption: '' },
};
export const emptyRow = list => ({ ...ROWS[list] });

/** A saved draft with every field there and of the right type, whatever was saved. */
export function cleanDraft(saved) {
  const fill = (empty, from) => {
    const out = {};
    for (const [name, value] of Object.entries(empty)) {
      if (Array.isArray(value)) {
        out[name] = (Array.isArray(from?.[name]) ? from[name] : []).filter(row => row && typeof row === 'object')
          .map(row => fill(ROWS[name], row));
      } else out[name] = typeof from?.[name] === typeof value ? from[name] : value;
    }
    return out;
  };
  const draft = fill(emptyDraft(), saved);
  draft.accounts = draft.accounts.filter(account => siteOf(account.site) && account.id);
  return draft;
}

export const isEmpty = draft => JSON.stringify(draft) === JSON.stringify(emptyDraft());
const rowFilled = row => Object.values(row).some(value => typeof value === 'string' && value.trim());

// ---------------------------------------------------------------------------
// Text
// ---------------------------------------------------------------------------

/**
 * Text that can go in a template without breaking it: links and templates in it
 * still work, but a loose | or an unclosed {{ can't end the field.
 * @param {boolean} unnamed also protects =, for fields without a name
 */
export function safe(text, unnamed = false) {
  const parts = [], open = [];
  const pattern = /<nowiki>[^]*?<\/nowiki>|<!--[^]*?-->|<!--|\{\{|\}\}|\[\[|\]\]|[|=]|[^<{}[\]|=]+|[^]/g;
  for (const [part] of text.matchAll(pattern)) {
    let out = part;
    if (part === '{{' || part === '[[') open.push({ part, at: parts.length });
    else if (part === '}}' || part === ']]') {
      if (open.at(-1)?.part === (part === '}}' ? '{{' : '[[')) open.pop();
      else out = part === '}}' ? '&#125;&#125;' : '&#93;&#93;';
    } else if (part === '|' && !open.length) out = '{{!}}';
    else if (part === '=' && unnamed && !open.length) out = '{{=}}';
    else if (part === '<!--') out = '&lt;!--';
    parts.push(out);
  }
  for (const { part, at } of open) parts[at] = part === '{{' ? '&#123;&#123;' : '&#91;&#91;';
  // After an unclosed bracket, the | behind it is loose too
  return open.length ? safe(parts.join(''), unnamed) : parts.join('');
}

const trim = text => text.replace(/[\s\u3000]+/g, ' ').trim();

/** The value of an infobox field. A name like *Nano would become a list. */
const value = text => safe(trim(text)).replace(/^[*#:;]/, '<nowiki>$&</nowiki>');

/** The lines of a box, without the bullets somebody may have typed. */
export function lines(text) {
  const all = text.split(/\r?\n/).map(trim).filter(Boolean);
  const listed = all.length > 1 && all.every(line => /^[*#]/.test(line));
  return all.map(line => line.replace(listed ? /^[*#]+\s*/ : /^[*#]+\s+/, '')).filter(Boolean);
}

const hasMarkup = text => /\[\[|\{\{|\[https?:|<\w/.test(text);

/** "Ado, Mafumafu" as separate names; text with links in it stays whole. */
export const names = text => hasMarkup(text) ? [] : text.split(/[,、\n]/).map(trim).filter(Boolean);

export const pageTitle = name => { const title = trim(name.replace(/_/g, ' ')); return title.charAt(0).toUpperCase() + title.slice(1); };

/** All the names in a draft that could be pages of the wiki. */
export function namesIn(draft) {
  const all = [draft.affiliation, draft.partner, ...draft.songs.map(song => song.feat)].flatMap(names);
  return [...new Set(all.map(pageTitle))].filter(title => !BAD_TITLE.test(title));
}

const linked = (text, pages) => names(text).map(name => pages.has(pageTitle(name)) ? `[[${name}]]` : value(name));

/** A source: an address, with a name if there is one. */
function source(text) {
  text = trim(text);
  if (!text || /<ref/i.test(text)) return text;
  return `<ref>${externalLink(text) ?? text}</ref>`;
}

/** "Name https://…" or "https://… Name" as a link, or null if there is no address. */
function externalLink(text) {
  if (/\[https?:/.test(text)) return text;
  const words = trim(text).split(' ');
  const at = words.findIndex(word => /^https?:\/\//i.test(word) && readAddress(word));
  if (at < 0) return null;
  const [address] = words.splice(at, 1);
  const name = words.join(' ').replace(/^[\s:–—|-]+|[\s:–—|-]+$/g, '').replace(/[[\]]/g, '');
  const url = address.replace(/[[\]|{}]/g, encodeURIComponent);
  return `[${url} ${name || readAddress(address).host}]`;
}

/** A fact with its source: an address at the end becomes a reference. */
function fact(text) {
  const found = hasMarkup(text) ? null : text.match(/^(.*\S)\s+\(?(https?:\/\/[^\s)]+)\)?$/);
  return found ? found[1] + source(found[2]) : text;
}

/** 2026-12-31 as "December 31, 2026" */
function longDate(date) {
  const [year, month, day] = date.split('-').map(Number);
  return `${MONTHS[month - 1]} ${day}, ${year}`;
}
const isDate = text => /^\d{4}-\d{2}-\d{2}$/.test(text);

// ---------------------------------------------------------------------------
// Parts of the page
// ---------------------------------------------------------------------------

export const pageName = draft => trim(draft.page) || trim(draft.romaji) || trim(draft.japanese);

const fileName = text => trim(text).replace(/^\[*(?:file|image):/i, '').replace(/\]+$/, '').trim();

/** The account fields: x, xi, xd, x2, x2i … */
function accountFields(accounts) {
  const count = {}, out = [];
  for (const site of SITES) {
    for (const account of accounts.filter(a => a.site === site.key)) {
      const number = count[site.key] = (count[site.key] ?? 0) + 1;
      const field = site.field + (number > 1 || site.from1 ? number : '');
      out.push([field, value(account.id)]);
      if (trim(account.note)) out.push([field + 'i', value(account.note)]);
      if (account.deleted && !site.closed) out.push([field + 'd', 'yes']);
    }
  }
  return out;
}

function years({ from, to, status }) {
  [from, to] = [trim(from), trim(to)];
  if (!from) return '';
  if (!to && (status === '' || status === 'Active')) to = 'present';
  return to && to !== from ? `${from}-${to}` : from;
}

const twoDigits = text => /^\d$/.test(text) ? '0' + text : text;

function infobox(draft, pages) {
  const { status, imageKind } = draft;
  const [japanese, romaji] = [trim(draft.japanese), trim(draft.romaji)];
  const artist = trim(draft.artistLink) && !hasMarkup(draft.artist)
    ? externalLink(`${draft.artistLink} ${draft.artist}`) ?? draft.artist : draft.artist;
  const list = (text, between) => names(text).length ? linked(text, pages).join(between) : value(text);
  const image = fileName(draft.image);
  const groups = [
    [
      ['gender', value(draft.gender === 'Other' ? draft.genderOther : draft.gender)],
      ['status', status === 'Deceased' ? 'Deceased' : status && `{{${status}}}`],
      ['years', value(years(draft))],
      ['fanmark', value(draft.fanMark)],
      ['fanname', value(draft.fanName)],
      ['affiliation', list(draft.affiliation, '<br>')],
      ['country', value(draft.country)],
    ],
    [
      ['officialjapname', value(japanese)],
      ['officialromajiname', romaji === japanese ? '' : value(romaji)],
      ['officialengname', value(draft.english)],
      ['officialnameinfo', value(draft.nameInfo)],
      ['aka', lines(draft.aka).map(value).join('<br>')],
    ],
    image ? [
      ['image', value(image)],
      ['imagesong', imageKind === 'song' ? value(draft.imageText) : ''],
      ['imagegroup', imageKind === 'group' ? value(draft.imageText) : ''],
      ['imagedescr', imageKind === 'custom' ? value(draft.imageText) : ''],
      [imageKind === 'fanart' ? 'otherillustrator' : 'officialillustrator', value(artist)],
    ] : [],
    [
      ['birthday', twoDigits(trim(draft.birthDay))],
      ['birthmonth', twoDigits(draft.birthMonth)],
      ['birthyear', value(draft.birthYear)],
      ['birthref', safe(source(draft.birthSource))],
      ...(status === 'Deceased' ? [
        ['deathday', twoDigits(trim(draft.deathDay))],
        ['deathmonth', twoDigits(draft.deathMonth)],
        ['deathyear', value(draft.deathYear)],
      ] : []),
    ],
    accountFields(draft.accounts),
    [
      ['partner', list(draft.partner, ', ')],
      ['otheractivity', value(draft.otherActivity)],
    ],
  ];
  const text = groups.map(group => group.filter(([, v]) => v).map(([name, v]) => `|${name.padEnd(20)}= ${v}\n`).join('')).filter(Boolean);
  return `{{Utaite\n${text.join('\n')}}}`;
}

function videos(draft) {
  const all = draft.videos.map(video => {
    const found = readVideo(video.link);
    if (!found) return null;
    const song = trim(video.song), by = trim(video.by);
    const about = song && `${pageName(draft) || 'Their'}${pageName(draft) ? "'s" : ''} Cover of ${song}${by ? ` (${by})` : ''}`;
    // (EmbedVideo takes text with = in it for a setting, and leaves it out)
    return `{{#ev:${found.service}|${found.id}|300|inline${about ? '|' + safe(about).replaceAll('=', '&#61;') : ''}}}`;
  }).filter(Boolean);
  if (!all.length) return '';
  return all.length === 1 ? all[0] : `<div style="text-align:center">${all.join('&nbsp;&nbsp;')}</div>`;
}

function profile(draft) {
  const name = trim(draft.romaji) || pageName(draft);
  const japanese = trim(draft.japanese);
  const start = name ? `'''${safe(name)}'''${japanese && japanese !== name ? ` ('''${safe(japanese)}''')` : ''} is an {{NNDict|Utaite}}.` : '';
  return [start, draft.description.trim()].filter(Boolean).join(' ');
}

/** The videos of a song: { yt, nnd } and the words that aren't videos. */
function songVideos(text) {
  const out = { yt: [], nnd: [], strange: [] };
  for (const word of text.replace(/(\S)(?=https?:\/\/)/g, '$1 ').split(/[\s,、]+/).filter(Boolean)) {
    const video = readVideo(word);
    if (video) out[video.service === 'youtube' ? 'yt' : 'nnd'].push(video.id); else out.strange.push(word);
  }
  return out;
}

function songLine(song, pages) {
  const title = trim(song.title).replace(/^["“](.*)["”]$/, '$1');
  const { yt, nnd } = songVideos(song.links);
  const note = trim(song.note);
  const singers = names(song.feat);
  const feat = singers.length > 8 ? `(${singers.length + 1} singers collab)`
    : singers.length ? linked(song.feat, pages).map(name => `{{feat|${safe(name, true)}}}`).join('') : safe(trim(song.feat));
  return ['#', `"${safe(title)}"`,
    yt.map(id => `{{yt|${id}}}`).join('') + nnd.map(id => `{{nnd|${id}}}`).join(''),
    trim(song.translation) && `(${safe(trim(song.translation).replace(/^\((.*)\)$/, '$1'))})`,
    note && (/^[-('{]/.test(note) ? safe(note) : `(${safe(note)})`),
    feat,
    isDate(song.date) && `(${song.date.replaceAll('-', '.')})`,
    song.original && '{{Orikyoku}}',
  ].filter(Boolean).join(' ');
}

function songList(draft, pages) {
  const songs = draft.songs.filter(rowFilled);
  if (songs.every(song => isDate(song.date))) songs.sort((a, b) => a.date.localeCompare(b.date));
  if (!songs.length && !draft.keepHeadings) return '';
  return `{{Playlist|${draft.noReprints ? 'notice = forbid|' : ''}content = \n${songs.map(song => songLine(song, pages)).join('\n') || '# '}\n}}`;
}

function gallery(draft) {
  const pictures = draft.gallery.filter(picture => fileName(picture.file));
  if (!pictures.length) return '';
  return `{{Gallery\n${pictures.map(p => `|${safe(fileName(p.file), true)}|${safe(trim(p.caption), true)}`).join('\n')}\n}}`;
}

/** What is still missing: the template for the top of the page. */
export function pageState(draft) {
  if (draft.state !== 'auto') return draft.state;
  const description = draft.description.trim() !== '', songs = draft.songs.some(rowFilled);
  if (!description) return songs && draft.songsChecked ? 'WIP|description' : 'WIP';
  return songs && draft.songsChecked ? '' : 'WIP|songlist';
}

/**
 * The whole page.
 * @param {ReturnType<typeof emptyDraft>} draft
 * @param {Set<string>} pages names that are pages of the wiki: these become links
 */
export function buildPage(draft, pages = new Set()) {
  const state = pageState(draft);
  const top = [
    isDate(draft.songsChecked) && `{{Uptodate|${longDate(draft.songsChecked)}}}`,
    state && `{{${state}}}`,
    draft.status === 'Deceased' && '{{Deceased}}',
  ].filter(Boolean).join('\n');
  const section = (title, text) => text || draft.keepHeadings ? `==${title}==${text ? '\n' + text : ''}` : '';
  return [
    top,
    infobox(draft, pages),
    videos(draft),
    section('Profile', profile(draft)),
    section('Affiliations and Collaboration Projects', lines(draft.projects).map(line => '# ' + line).join('\n')),
    section('List of Covered Songs', songList(draft, pages)),
    section('Discography', draft.discography.trim()),
    section('Gallery', gallery(draft)),
    section('Trivia', lines(draft.trivia).map(line => '* ' + fact(line)).join('\n')),
    section('External Links', lines(draft.links).map(line => '* ' + (externalLink(line) ?? line)).join('\n')),
    '{{ref}}',
  ].filter(Boolean).join('\n\n') + '\n';
}

// ---------------------------------------------------------------------------
// What to tell the person
// ---------------------------------------------------------------------------

export const BAD_TITLE = /[#<>[\]|{}]|^:|^\.{1,2}$/;

/**
 * Things to fix or think about: { step, text, serious }.
 * @param {number} thisYear
 */
export function checkDraft(draft, thisYear = new Date().getFullYear()) {
  const out = [];
  const say = (step, text, serious = false) => out.push({ step, text, serious });
  const name = pageName(draft);
  if (!name) say('name', 'The page needs a name.', true);
  else if (BAD_TITLE.test(name)) say('name', 'A page name can\'t have # < > [ ] | { } in it.', true);
  if (trim(draft.romaji) && !trim(draft.japanese)) {
    say('name', 'The infobox shows no name without the Japanese one. Is it always written in our letters? Then put it in both boxes.');
  }

  const day = Number(trim(draft.birthDay)), month = Number(draft.birthMonth);
  if (trim(draft.birthDay) && !draft.birthMonth || trim(draft.birthYear) && !draft.birthMonth) {
    say('about', 'The birthday doesn\'t show without the month.', true);
  }
  if (trim(draft.birthDay) && !(Number.isInteger(day) && day >= 1 && day <= new Date(2000, month || 1, 0).getDate())) {
    say('about', 'This day of birth doesn\'t exist.', true);
  }
  for (const [year, what] of [[draft.birthYear, 'year of birth'], [draft.from, 'first year'], [draft.to, 'last year'],
    [draft.status === 'Deceased' ? draft.deathYear : '', 'year of death']]) {
    if (trim(year) && !(/^\d{4}$/.test(trim(year)) && +year >= 1900 && +year <= thisYear)) {
      say('about', `The ${what} should be a year like ${thisYear - 5}.`, true);
    }
  }
  if (/^\d{4}$/.test(trim(draft.from)) && /^\d{4}$/.test(trim(draft.to)) && +draft.to < +draft.from) say('about', 'The last year is before the first one.', true);
  if (draft.birthMonth && !trim(draft.birthSource)) say('about', 'A birthday needs a source: a public post by the singer.');
  if (!draft.status) say('about', 'Without a status, the infobox says Active.');
  if (draft.status === 'Deceased' && !trim(draft.deathYear)) say('about', 'Add the year of death, or the infobox shows the wrong age.');
  if (draft.gender === 'Other' && !trim(draft.genderOther)) say('about', 'Write the gender, or choose "Not known".');

  if (trim(draft.image)) {
    if (!/\.\w{3,4}$/.test(fileName(draft.image))) say('picture', 'The file name needs its ending, like .png or .webp.', true);
    if (!trim(draft.artist)) say('picture', 'Who drew the picture? Every picture needs its artist.', draft.imageKind === 'fanart');
    if (draft.imageKind && draft.imageKind !== 'fanart' && !trim(draft.imageText)) say('picture', 'Finish the text under the picture.');
  }

  draft.videos.forEach((video, i) => {
    if (!rowFilled(video)) return;
    if (!readVideo(video.link)) say('video', `Video ${i + 1} needs a YouTube or Niconico address.`, true);
    else if (!trim(video.song)) say('video', `Which song is video ${i + 1}?`);
  });

  draft.songs.forEach((song, i) => {
    if (!rowFilled(song)) return;
    const which = trim(song.title) ? `"${trim(song.title)}"` : `Song ${i + 1}`;
    if (!trim(song.title)) say('text', `${which} needs a title.`, true);
    if (songVideos(song.links).strange.length) say('text', `${which} has an address that isn't a YouTube or Niconico video.`, true);
    if (!song.date) say('text', `${which} has no date.`);
  });
  if (draft.gallery.some(p => trim(p.file) && !/\.\w{3,4}$/.test(fileName(p.file)))) say('text', 'A picture in the gallery needs its ending, like .png or .webp.', true);
  if (draft.gallery.some(p => !trim(p.file) && trim(p.caption))) say('text', 'A picture in the gallery has no file name.', true);
  if (draft.songsChecked && draft.state === 'WIP|songlist') say('text', 'The page says that the song list is complete, and that it isn\'t. Choose one.', true);
  if (draft.songsChecked && !draft.songs.some(rowFilled)) say('text', 'The song list has a date, but no songs.', true);
  if (lines(draft.trivia).some(line => !/<ref|\{\{cite/i.test(fact(line)))) say('text', 'Trivia needs a source: put its address after the fact.');
  return out;
}
