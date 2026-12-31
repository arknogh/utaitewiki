// The sites the infobox knows, and how to read an account from its address.
// Same list as Module:SNS/sites on the wiki.
//
//   key      our own name for the site
//   name     name for people
//   field    name of the field in {{Utaite}}
//   icon     Font Awesome class, if there is one
//   hosts    site -> patterns for the rest of the address; the first group is the ID
//   sub      the ID is in front of this: ID.booth.pm
//   url      address of an account, with %s for the ID
//   exact    upper and lower case are different accounts
//   from1    the first field already has a number: mylist1

export const SITES = [
  { key: 'yt-handle', name: 'YouTube', field: 'yth', icon: 'fa-brands fa-youtube', url: 'https://www.youtube.com/@%s',
    hosts: { 'youtube.com': [/^\/@([^/?#]+)/] } },
  { key: 'yt-channel', name: 'YouTube', field: 'ytc', icon: 'fa-brands fa-youtube', url: 'https://www.youtube.com/channel/%s', exact: true,
    hosts: { 'youtube.com': [/^\/channel\/(UC[\w-]+)/] } },
  { key: 'yt-user', name: 'YouTube', field: 'ytu', icon: 'fa-brands fa-youtube', url: 'https://www.youtube.com/user/%s',
    hosts: { 'youtube.com': [/^\/user\/([\w.-]+)/] } },
  // (before the user: /user/1/mylist/2 is a mylist)
  { key: 'mylist', name: 'Niconico mylist', field: 'mylist', from1: true, url: 'https://www.nicovideo.jp/mylist/%s',
    hosts: { 'nicovideo.jp': [/^\/mylist\/(\d+)/, /^\/user\/\d+\/mylist\/(\d+)/] } },
  { key: 'niconico', name: 'Niconico', field: 'nnd', url: 'https://www.nicovideo.jp/user/%s',
    hosts: { 'nicovideo.jp': [/^\/user\/(\d+)/] } },
  { key: 'bilibili', name: 'Bilibili', field: 'bili', icon: 'fa-brands fa-bilibili', url: 'https://space.bilibili.com/%s',
    hosts: { 'space.bilibili.com': [/^\/(\d+)/] } },
  { key: 'twitter', name: 'Twitter', field: 'x', icon: 'fa-brands fa-twitter', url: 'https://x.com/%s',
    hosts: { 'x.com': [/^\/@?(\w+)/], 'twitter.com': [/^\/@?(\w+)/] } },
  { key: 'instagram', name: 'Instagram', field: 'ig', icon: 'fa-brands fa-instagram', url: 'https://www.instagram.com/%s',
    hosts: { 'instagram.com': [/^\/([\w.]+)/] } },
  { key: 'tiktok', name: 'TikTok', field: 'tt', icon: 'fa-brands fa-tiktok', url: 'https://www.tiktok.com/@%s',
    hosts: { 'tiktok.com': [/^\/@([\w.-]+)/] } },
  { key: 'line', name: 'LINE', field: 'Line', icon: 'fa-brands fa-line', url: 'https://lin.ee/%s', exact: true,
    hosts: { 'lin.ee': [/^\/([\w-]+)/] } },
  { key: 'line-page', name: 'LINE page', field: 'LinePage', icon: 'fa-brands fa-line', url: 'https://page.line.me/%s', exact: true,
    hosts: { 'page.line.me': [/^\/([\w.-]+)/] } },
  { key: 'line-qr', name: 'LINE QR', field: 'lineqr', icon: 'fa-brands fa-line', url: 'https://line.me/R/ti/p/%s', exact: true,
    hosts: { 'line.me': [/^\/R\/ti\/p\/([\w.@~-]+)/i] } },
  { key: 'threads', name: 'Threads', field: 'Threads', icon: 'fa-brands fa-threads', url: 'https://www.threads.net/@%s',
    hosts: { 'threads.net': [/^\/@([\w.]+)/], 'threads.com': [/^\/@([\w.]+)/] } },
  { key: 'weibo', name: 'Weibo', field: 'Weibo', icon: 'fa-brands fa-weibo', url: 'https://weibo.com/u/%s',
    hosts: { 'weibo.com': [/^\/u\/(\d+)/, /^\/(\d+)/] } },
  { key: 'bluesky', name: 'Bluesky', field: 'bsky', icon: 'fa-brands fa-bluesky', url: 'https://bsky.app/profile/%s',
    hosts: { 'bsky.app': [/^\/profile\/([\w.:-]+)/] } },
  { key: 'ameba', name: 'Ameba', field: 'ameba', url: 'https://ameblo.jp/%s',
    hosts: { 'ameblo.jp': [/^\/([\w-]+)/], 'ameba.jp': [/^\/profile\/general\/([\w-]+)/],
      'profile.ameba.jp': [/^\/ameba\/([\w-]+)/, /^\/([\w-]+)/] } },
  { key: 'pixiv', name: 'Pixiv', field: 'pxv', icon: 'fa-brands fa-pixiv', url: 'https://www.pixiv.net/users/%s',
    hosts: { 'pixiv.net': [/^\/(?:\w+\/)?users\/(\d+)/, /^\/member\.php\?id=(\d+)/] } },
  { key: 'twitcast', name: 'TwitCasting', field: 'Twitcast', url: 'https://twitcasting.tv/%s',
    hosts: { 'twitcasting.tv': [/^\/([\w:]+)/] } },
  { key: 'twitch', name: 'Twitch', field: 'Twitch', icon: 'fa-brands fa-twitch', url: 'https://www.twitch.tv/%s',
    hosts: { 'twitch.tv': [/^\/(\w+)/] } },
  { key: 'chzzk', name: 'CHZZK', field: 'chzzk', url: 'https://chzzk.naver.com/%s',
    hosts: { 'chzzk.naver.com': [/^\/live\/([\da-f]+)/i, /^\/([\da-f]+)/i] } },
  { key: 'spotify', name: 'Spotify', field: 'Spotify', icon: 'fa-brands fa-spotify', url: 'https://open.spotify.com/artist/%s', exact: true,
    hosts: { 'open.spotify.com': [/^\/(?:intl-\w+\/)?artist\/([a-z\d]+)/i] } },
  { key: 'soundcloud', name: 'SoundCloud', field: 'sc', icon: 'fa-brands fa-soundcloud', url: 'https://soundcloud.com/%s',
    hosts: { 'soundcloud.com': [/^\/([\w-]+)/] } },
  { key: 'nana', name: 'nana', field: 'Nana', url: 'https://nana-music.com/users/%s',
    hosts: { 'nana-music.com': [/^\/users\/([\w-]+)/] } },
  { key: 'applemusic', name: 'Apple Music', field: 'applemusic', icon: 'fa-brands fa-apple', url: 'https://music.apple.com/jp/artist/%s',
    hosts: { 'music.apple.com': [/^\/\w+\/artist\/[^/]+\/(\d+)/, /^\/\w+\/artist\/(\d+)/],
      'itunes.apple.com': [/^\/\w+\/artist\/[^/]+\/(?:id)?(\d+)/, /^\/\w+\/artist\/(?:id)?(\d+)/] } },
  { key: 'tunecore', name: 'TuneCore', field: 'tunecore', url: 'https://www.tunecore.co.jp/artists/%s',
    hosts: { 'tunecore.co.jp': [/^\/artists?\/([^/?#]+)/] } },
  { key: 'piapro', name: 'Piapro', field: 'piapro', url: 'https://piapro.jp/%s',
    hosts: { 'piapro.jp': [/^\/([\w-]+)/] } },
  { key: 'booth', name: 'BOOTH', field: 'Booth', icon: 'fa-solid fa-store', url: 'https://%s.booth.pm/', sub: 'booth.pm' },
  { key: 'marshmallow', name: 'Marshmallow', field: 'Marshmallow', url: 'https://marshmallow-qa.com/%s',
    hosts: { 'marshmallow-qa.com': [/^\/([\w-]+)/] } },
  { key: 'fanbox', name: 'Fanbox', field: 'fanbox', url: 'https://%s.fanbox.cc', sub: 'fanbox.cc',
    hosts: { 'fanbox.cc': [/^\/@([\w-]+)/] } },
  { key: 'litlink', name: 'lit.link', field: 'litlink', url: 'https://lit.link/%s',
    hosts: { 'lit.link': [/^\/[a-z]{2}\/([^/?#]+)/, /^\/([^/?#]+)/] } },
  { key: 'nicommu', name: 'Niconico community', field: 'nicommu', from1: true, closed: true,
    hosts: { 'com.nicovideo.jp': [/^\/community\/(co\d+)/] } },
  { key: 'nico-channel', name: 'Niconico channel', field: 'nndch', url: 'https://ch.nicovideo.jp/%s',
    hosts: { 'ch.nicovideo.jp': [/^\/([\w-]+)/] } },
  // Anything else: the whole address
  { key: 'other', name: 'Website', field: 'othersns', icon: 'fa-solid fa-globe', url: '%s', exact: true },
];

const byKey = new Map(SITES.map(site => [site.key, site]));
export const siteOf = key => byKey.get(key);

// Pages of a site that look like the address of an account
const NOT_ACCOUNTS = new Set(['search', 'home', 'explore', 'hashtag', 'i', 'intent', 'share', 'p', 'reel', 'reels', 'stories',
  'tag', 'music', 'user', 'users', 'login', 'watch', 'video', 'videos', 'channel', 'community', 'settings', 'discover', 'directory', 't']);

// Sites whose other pages are never an account, on top of the ones in the list
const NO_ACCOUNT_HOSTS = new Set(['youtu.be', 'nico.ms', 'bilibili.com', 'b23.tv', 'vt.tiktok.com', 'vm.tiktok.com', 't.co']);

const ALIASES = { 'sp.nicovideo.jp': 'nicovideo.jp', 'mobile.twitter.com': 'twitter.com', 'music.youtube.com': 'youtube.com',
  'jp.pinterest.com': 'pinterest.com', 'm.weibo.cn': 'weibo.com', 'touch.pixiv.net': 'pixiv.net' };

const KNOWN_HOSTS = new Set([...SITES.flatMap(site => Object.keys(site.hosts ?? {})), ...SITES.flatMap(site => site.sub ?? []),
  ...NO_ACCOUNT_HOSTS]);

/** "x.com/ado" or "https://…" as { host, path, href }, or null if it isn't an address. */
export function readAddress(text) {
  const given = /^https?:\/\//i.test(text);
  if (!given && !/^[\w-]+(\.[\w-]+)+([/?#]|$)/.test(text)) return null;
  let url;
  try { url = new URL(given ? text : 'https://' + text); } catch { return null; }
  if (!url.hostname.includes('.')) return null;
  let host = url.hostname.toLowerCase().replace(/^www\./, '');
  host = ALIASES[host] ?? host;
  if (host.startsWith('m.') && KNOWN_HOSTS.has(host.slice(2))) host = host.slice(2);
  let path = url.pathname + url.search;
  try { path = decodeURIComponent(path); } catch { /* leave it as it is */ }
  return { host, path, href: url.href };
}

/** One address as { site, id }, or { problem } if it isn't of an account. */
export function readAccount(text) {
  const address = readAddress(text);
  if (!address) return { text, problem: 'which' };
  const { host, path, href } = address;
  for (const site of SITES) {
    if (site.sub && host.endsWith('.' + site.sub)) return { site: site.key, id: host.slice(0, -site.sub.length - 1) };
    for (const pattern of site.hosts?.[host] ?? []) {
      const id = path.match(pattern)?.[1];
      if (id && !NOT_ACCOUNTS.has(id.toLowerCase())) return { site: site.key, id };
    }
  }
  if (KNOWN_HOSTS.has(host)) return { text, problem: host === 'youtube.com' || host === 'youtu.be' ? 'youtube' : 'noaccount' };
  return { site: 'other', id: href };
}

const same = (a, b) => a.site === b.site && (siteOf(a.site).exact ? a.id === b.id : a.id.toLowerCase() === b.id.toLowerCase());

/**
 * Everything somebody pasted: addresses with any text around them.
 * @param {string} text
 * @param {{site: string, id: string}[]} have accounts that are there already
 * @returns {{ accounts: {site: string, id: string}[], problems: {text: string, problem: string}[] }}
 */
export function readLinks(text, have = []) {
  const accounts = [], problems = [];
  for (const line of text.split(/\r?\n/)) {
    // Links stuck together, and the brackets and commas around them
    const words = line.replace(/(\S)(?=https?:\/\/)/g, '$1 ').split(/[\s\u3000,、<>「」()（）"]+/)
      .map(word => word.replace(/[.。;:]+$/, '')).filter(Boolean);
    const addresses = words.filter(word => readAddress(word));
    if (!addresses.length) {
      if (line.trim()) problems.push({ text: line.trim(), problem: 'which' });
      continue;
    }
    for (const word of addresses) {
      const found = readAccount(word);
      if (found.problem) problems.push(found);
      else if ([...have, ...accounts].some(account => same(account, found))) problems.push({ text: word, problem: 'twice' });
      else accounts.push(found);
    }
  }
  return { accounts, problems };
}

export const PROBLEMS = {
  which: 'Which site is this? Paste the whole address.',
  youtube: "This isn't the address of a channel. Open the channel and copy the address with the @ in it.",
  noaccount: "This isn't the address of an account. Open the profile and copy that address.",
  twice: 'This one is already in the list.',
};

/** Address of an account, or null if its site is closed. */
export function accountUrl({ site, id }) {
  const { url } = siteOf(site);
  if (!url) return null;
  return url === '%s' ? id : url.replace('%s', () => encodeURIComponent(id).replace(/%40/g, '@').replace(/%3A/gi, ':'));
}

/** A YouTube or Niconico video, from its address or ID: { service, id }, or null. */
export function readVideo(text) {
  text = text.trim();
  if (/^(sm|nm|so)\d+$/.test(text)) return { service: 'niconico', id: text };
  if (/^[\w-]{11}$/.test(text)) return { service: 'youtube', id: text };
  const address = readAddress(text);
  if (!address) return null;
  const { host, path } = address;
  let id;
  if (host === 'youtu.be') id = path.match(/^\/([\w-]{11})(?![\w-])/)?.[1];
  if (host === 'youtube.com' || host === 'youtube-nocookie.com') {
    id = path.match(/^\/watch\?(?:.*&)?v=([\w-]{11})(?![\w-])/)?.[1] ?? path.match(/^\/(?:shorts|live|embed|v)\/([\w-]{11})(?![\w-])/)?.[1];
  }
  if (id) return { service: 'youtube', id };
  if (host === 'nicovideo.jp') id = path.match(/^\/watch\/((?:sm|nm|so)?\d+)/)?.[1];
  if (host === 'nico.ms') id = path.match(/^\/((?:sm|nm|so)\d+)/)?.[1];
  return id ? { service: 'niconico', id } : null;
}
