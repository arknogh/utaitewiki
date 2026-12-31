// Everything that asks utaite.wiki. Nothing here saves anything on the wiki.
import { pageTitle } from './wikitext.js';

export const WIKI = 'https://utaite.wiki';

async function ask(params, signal) {
  const response = await fetch(`${WIKI}/w/api.php?origin=*`, {
    method: 'POST', signal, body: new URLSearchParams({ format: 'json', formatversion: '2', ...params }),
  });
  if (!response.ok) throw new Error(`The wiki answered ${response.status}`);
  const data = await response.json();
  if (data.error) throw new Error(data.error.info);
  return data;
}

const plain = html => new DOMParser().parseFromString(html, 'text/html').body.textContent.trim();

// The API leaves these out. The first one has the colors of the Citizen 4 preview;
// load.php skips names it doesn't know, so it does no harm when that is over
const ALWAYS = ['skins.citizen.tokens.new', 'site.styles'];

/** Addresses of the style sheets, in the order of a real article: skin, gadgets, site. */
function styleSheets(modules) {
  const all = [...new Set([...modules, ...ALWAYS])].filter(name => !/^(user|noscript)/.test(name)).sort();
  const gadget = name => name.startsWith('ext.gadget.'), site = name => name === 'site.styles';
  return [all.filter(name => !gadget(name) && !site(name)), all.filter(gadget), all.filter(site)].filter(part => part.length)
    .map(part => `${WIKI}/w/load.php?lang=en&only=styles&skin=citizen&modules=${encodeURIComponent(part.join('|'))}`);
}

/** The page as the wiki draws it: { html, styles, warnings }. */
export async function preview(text, title, signal) {
  const { parse } = await ask({ action: 'parse', preview: '1', contentmodel: 'wikitext', title: title || 'New page', text, useskin: 'citizen',
    prop: 'text|modules|parsewarnings', disablelimitreport: '1', disableeditsection: '1' }, signal);
  return {
    html: parse.text,
    styles: styleSheets(parse.modulestyles),
    // Warnings can hold escaped HTML twice over
    warnings: parse.parsewarnings.map(warning => plain(plain(warning)).replace(/^Script warning:\s*/, '')),
  };
}

/** Which of these pages and files the wiki has. @returns {Promise<Map<string, boolean>>} */
export async function lookUp(titles, signal) {
  const found = new Map();
  for (let i = 0; i < titles.length; i += 50) {
    const part = titles.slice(i, i + 50);
    const { query } = await ask({ action: 'query', titles: part.join('|') }, signal);
    const renamed = new Map((query.normalized ?? []).map(({ from, to }) => [from, to]));
    const pages = new Map((query.pages ?? []).map(page => [page.title, !page.invalid && (!page.missing || page.known === true)]));
    for (const title of part) found.set(title, pages.get(renamed.get(title) ?? title) ?? false);
  }
  return found;
}

const address = title => encodeURIComponent(pageTitle(title).replace(/ /g, '_')).replace(/%2F/g, '/').replace(/%3A/g, ':');
export const pageUrl = title => `${WIKI}/wiki/${address(title)}`;
export const editUrl = title => `${WIKI}/w/index.php?title=${address(title)}&action=edit`;
