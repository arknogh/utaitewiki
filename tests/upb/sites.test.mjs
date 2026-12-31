import test from 'node:test';
import assert from 'node:assert/strict';
import { SITES, accountUrl, readAccount, readLinks, readVideo } from '../../upb/sites.js';

const is = (text, site, id) => assert.deepEqual(readAccount(text), { site, id }, text);

test('reads the address of an account on every site', () => {
  is('https://www.youtube.com/@soraruYT', 'yt-handle', 'soraruYT');
  is('https://youtube.com/@soraruYT/videos?si=abc', 'yt-handle', 'soraruYT');
  is('https://www.youtube.com/@%E3%81%9D%E3%82%89%E3%82%8B', 'yt-handle', 'そらる');
  is('https://www.youtube.com/channel/UCzPEM7MmmuB6lN6p7Bn-Aqg', 'yt-channel', 'UCzPEM7MmmuB6lN6p7Bn-Aqg');
  is('https://www.youtube.com/user/soraru', 'yt-user', 'soraru');
  is('https://www.nicovideo.jp/user/1796335', 'niconico', '1796335');
  is('https://sp.nicovideo.jp/user/1796335?ref=x', 'niconico', '1796335');
  is('https://www.nicovideo.jp/user/1796335/mylist/7359936', 'mylist', '7359936');
  is('https://com.nicovideo.jp/community/co55853', 'nicommu', 'co55853');
  is('https://ch.nicovideo.jp/soraru', 'nico-channel', 'soraru');
  is('https://x.com/soraruru?s=21', 'twitter', 'soraruru');
  is('https://mobile.twitter.com/soraruru', 'twitter', 'soraruru');
  is('https://x.com/soraruru/status/123', 'twitter', 'soraruru');
  is('x.com/soraruru', 'twitter', 'soraruru');
  is('https://www.instagram.com/soraru_official/?igsh=a', 'instagram', 'soraru_official');
  is('https://open.spotify.com/intl-ja/artist/2hRrM4EVq5bjYRHQvX7goz?si=1', 'spotify', '2hRrM4EVq5bjYRHQvX7goz');
  is('https://music.apple.com/jp/artist/%E3%81%9D%E3%82%89%E3%82%8B/550411604', 'applemusic', '550411604');
  is('https://line.me/R/ti/p/%40soraru', 'line-qr', '@soraru');
  is('https://soraru.booth.pm/items/1', 'booth', 'soraru');
  is('https://soraru.fanbox.cc/', 'fanbox', 'soraru');
  is('https://www.fanbox.cc/@soraru', 'fanbox', 'soraru');
  is('https://www.pixiv.net/en/users/570203', 'pixiv', '570203');
  is('https://space.bilibili.com/448436523', 'bilibili', '448436523');
});

test('a site nobody knows is a website', () => {
  is('https://soraruru.jp/', 'other', 'https://soraruru.jp/');
  is('soraruru.jp', 'other', 'https://soraruru.jp/');
});

test('says so when the address is not of an account', () => {
  assert.equal(readAccount('https://www.youtube.com/watch?v=AiPZKqzOKiI').problem, 'youtube');
  assert.equal(readAccount('https://youtu.be/AiPZKqzOKiI').problem, 'youtube');
  assert.equal(readAccount('https://www.instagram.com/p/abc/').problem, 'noaccount');
  assert.equal(readAccount('https://x.com/i/status/1').problem, 'noaccount');
  assert.equal(readAccount('https://x.com/').problem, 'noaccount');
  assert.equal(readAccount('@soraru').problem, 'which');
});

test('finds the links in pasted text', () => {
  const { accounts, problems } = readLinks('Twitter: https://x.com/ado (main)\r\nhttps://x.com/adohttps://www.twitch.tv/ado\n\nado\nhttps://X.com/ADO');
  assert.deepEqual(accounts, [{ site: 'twitter', id: 'ado' }, { site: 'twitch', id: 'ado' }]);
  assert.deepEqual(problems.map(p => p.problem), ['twice', 'which', 'twice']);
});

test('upper and lower case count where the site says so', () => {
  assert.equal(readLinks('https://lin.ee/Ab https://lin.ee/aB').accounts.length, 2);
});

test('the address of an account can be read again', () => {
  for (const site of SITES.filter(s => s.url && s.key !== 'other')) {
    const id = { 'yt-channel': 'UCabc', chzzk: 'abc123', 'line-qr': '@abc' }[site.key]
      ?? (['niconico', 'mylist', 'bilibili', 'weibo', 'pixiv', 'applemusic'].includes(site.key) ? '123' : 'abc');
    is(accountUrl({ site: site.key, id }), site.key, id);
  }
});

test('reads videos', () => {
  const yt = { service: 'youtube', id: 'dQw4w9WgXcQ' };
  for (const text of ['dQw4w9WgXcQ', 'https://www.youtube.com/watch?v=dQw4w9WgXcQ&t=3', 'https://www.youtube.com/watch?list=a&v=dQw4w9WgXcQ',
    'https://youtu.be/dQw4w9WgXcQ?si=1', 'https://youtube.com/shorts/dQw4w9WgXcQ', 'https://m.youtube.com/watch?v=dQw4w9WgXcQ']) {
    assert.deepEqual(readVideo(text), yt, text);
  }
  const nico = { service: 'niconico', id: 'sm9' };
  for (const text of ['sm9', 'https://www.nicovideo.jp/watch/sm9?ref=1', 'https://nico.ms/sm9', 'https://sp.nicovideo.jp/watch/sm9']) {
    assert.deepEqual(readVideo(text), nico, text);
  }
  assert.equal(readVideo('https://x.com/ado'), null);
  assert.equal(readVideo('some song'), null);
});
