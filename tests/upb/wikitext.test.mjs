import test from 'node:test';
import assert from 'node:assert/strict';
import { buildPage, checkDraft, cleanDraft, emptyDraft, isEmpty, lines, namesIn, safe } from '../../upb/wikitext.js';

const draft = more => ({ ...emptyDraft(), ...more });
const page = (more, pages) => buildPage(draft(more), new Set(pages));
const has = (text, part) => assert.ok(text.includes(part), `${part}\nis missing in\n${text}`);
const hasNot = (text, part) => assert.ok(!text.includes(part), `${part}\nshould not be in\n${text}`);
const field = (text, name) => text.match(new RegExp(`^\\|${name} *= (.*)$`, 'm'))?.[1];

test('an empty form gives the empty layout, without placeholders or notes', () => {
  assert.equal(buildPage(emptyDraft()), `{{WIP}}

{{Utaite
}}

==Profile==

==Affiliations and Collaboration Projects==

==List of Covered Songs==
{{Playlist|content = 
# 
}}

==Discography==

==Gallery==

==Trivia==

==External Links==

{{ref}}
`);
  assert.equal(page({ keepHeadings: false }), '{{WIP}}\n\n{{Utaite\n}}\n\n{{ref}}\n');
});

test('names', () => {
  const text = page({ japanese: 'そらる', romaji: 'Soraru', description: 'He has a low voice.' });
  assert.equal(field(text, 'officialjapname'), 'そらる');
  assert.equal(field(text, 'officialromajiname'), 'Soraru');
  has(text, "'''Soraru''' ('''そらる''') is an {{NNDict|Utaite}}. He has a low voice.");
  const same = page({ japanese: 'Ado', romaji: 'Ado' });
  assert.equal(field(same, 'officialromajiname'), undefined);
  has(same, "'''Ado''' is an");
  assert.equal(field(page({ japanese: '*Luna' }), 'officialjapname'), '<nowiki>*</nowiki>Luna');
});

test('accounts get numbers, notes and deleted marks', () => {
  const text = page({ accounts: [
    { site: 'twitter', id: 'a', note: 'main', deleted: false }, { site: 'twitter', id: 'b', note: '', deleted: true },
    { site: 'mylist', id: '1', note: 'covers', deleted: false }, { site: 'other', id: 'https://a.example/?b=1|2', note: '', deleted: false },
  ] });
  assert.equal(field(text, 'x'), 'a');
  assert.equal(field(text, 'xi'), 'main');
  assert.equal(field(text, 'x2'), 'b');
  assert.equal(field(text, 'x2i'), undefined);
  assert.equal(field(text, 'x2d'), 'yes');
  assert.equal(field(text, 'mylist1'), '1');
  assert.equal(field(text, 'mylist1i'), 'covers');
  assert.equal(field(text, 'othersns'), 'https://a.example/?b=1{{!}}2');
});

test('nothing typed can break the infobox', () => {
  assert.equal(safe('a | b'), 'a {{!}} b');
  assert.equal(safe('[[A|b]] and {{CD|x}}'), '[[A|b]] and {{CD|x}}');
  assert.equal(safe('a }} b'), 'a &#125;&#125; b');
  assert.equal(safe('a {{ b | c'), 'a &#123;&#123; b {{!}} c');
  assert.equal(safe('[[a | b'), '&#91;&#91;a {{!}} b');
  assert.equal(safe('{{a [[b}}'), '&#123;&#123;a &#91;&#91;b&#125;&#125;');
  assert.equal(safe('a <!-- b'), 'a &lt;!-- b');
  assert.equal(safe('a=b [[c=d]]', true), 'a{{=}}b [[c=d]]');
  assert.equal(safe('[[a=b', true), '&#91;&#91;a{{=}}b');
  assert.equal(safe('<nowiki>|</nowiki>'), '<nowiki>|</nowiki>');
});

test('names become links only if the wiki has the page', () => {
  const text = page({ affiliation: 'After the Rain, Nobody', partner: 'mafumafu、[no' }, ['After the Rain', 'Mafumafu']);
  assert.equal(field(text, 'affiliation'), '[[After the Rain]]<br>Nobody');
  assert.equal(field(text, 'partner'), '[[mafumafu]], [no');
  assert.equal(field(page({ partner: '[[A|b]], c' }), 'partner'), '[[A|b]], c');
  assert.deepEqual(namesIn(draft({ affiliation: 'after the Rain, a|b', partner: '[[A]], B' })), ['After the Rain']);
});

test('birthday, years and status', () => {
  const text = page({ birthDay: '3', birthMonth: '11', birthYear: '1988', birthSource: 'https://ameblo.jp/x Blog', from: '2008', status: 'Hiatus' });
  assert.equal(field(text, 'birthday'), '03');
  assert.equal(field(text, 'birthmonth'), '11');
  assert.equal(field(text, 'birthref'), '<ref>[https://ameblo.jp/x Blog]</ref>');
  assert.equal(field(text, 'years'), '2008');
  assert.equal(field(text, 'status'), '{{Hiatus}}');
  assert.equal(field(page({ from: '2008', status: 'Active' }), 'years'), '2008-present');
  const late = page({ status: 'Deceased', deathYear: '2021', deathMonth: '12', deathDay: '18' });
  has(late, '{{Deceased}}\n\n{{Utaite');
  assert.equal(field(late, 'status'), 'Deceased');
  assert.equal(field(late, 'deathyear'), '2021');
  hasNot(page({ status: 'Active', deathYear: '2021' }), 'death');
});

test('the picture', () => {
  const own = page({ image: 'File:A b.png', imageKind: 'song', imageText: '[[Song]]', artist: 'Mai', artistLink: 'https://x.com/mai' });
  assert.equal(field(own, 'image'), 'A b.png');
  assert.equal(field(own, 'imagesong'), '[[Song]]');
  assert.equal(field(own, 'officialillustrator'), '[https://x.com/mai Mai]');
  const fan = page({ image: 'A.png', imageKind: 'fanart', artist: 'Mai' });
  assert.equal(field(fan, 'otherillustrator'), 'Mai');
  assert.equal(field(fan, 'officialillustrator'), undefined);
  hasNot(page({ artist: 'Mai' }), 'illustrator');
});

test('videos', () => {
  const yt = { link: 'https://youtu.be/dQw4w9WgXcQ', song: 'Senbonzakura', by: 'Kurousa-P' };
  has(page({ romaji: 'Test', videos: [yt] }), "\n\n{{#ev:youtube|dQw4w9WgXcQ|300|inline|Test's Cover of Senbonzakura (Kurousa-P)}}\n\n");
  has(page({ videos: [yt, { link: 'sm9', song: '', by: '' }] }), '&nbsp;&nbsp;{{#ev:niconico|sm9|300|inline}}</div>');
  has(page({ romaji: 'Test', videos: [{ ...yt, by: '=LOVE' }] }), 'Senbonzakura (&#61;LOVE)}}');
  hasNot(page({ videos: [{ link: 'nope', song: 'a', by: '' }] }), '#ev');
});

test('songs', () => {
  const song = { title: '"Suji Chigai"', links: 'https://youtu.be/dQw4w9WgXcQ sm9', translation: 'Misguidance', note: '-Piano ver.-', feat: 'Soraru, Komeru', date: '2011-05-08', original: true };
  const older = { title: 'Old', links: '', translation: '', note: 'Anime OP', feat: '', date: '2010-01-02', original: false };
  const text = page({ songs: [song, older], noReprints: true }, ['Soraru']);
  has(text, `{{Playlist|notice = forbid|content = 
# "Old" (Anime OP) (2010.01.02)
# "Suji Chigai" {{yt|dQw4w9WgXcQ}}{{nnd|sm9}} (Misguidance) -Piano ver.- {{feat|[[Soraru]]}}{{feat|Komeru}} (2011.05.08) {{Orikyoku}}
}}`);
  has(page({ songs: [{ ...older, feat: '=LOVE, ≠ME' }] }, ['≠ME']), '{{feat|{{=}}LOVE}}{{feat|[[≠ME]]}}');
  has(page({ songs: [{ ...older, feat: 'a,b,c,d,e,f,g,h,i' }] }), '(10 singers collab)');
});

test('the top of the page says what is missing', () => {
  const songs = [{ title: 'A', links: '', translation: '', note: '', feat: '', date: '2011-05-08', original: false }];
  has(page({ description: 'x' }), '{{WIP|songlist}}\n');
  has(page({ songs, songsChecked: '2026-12-31' }), '{{Uptodate|December 31, 2026}}\n{{WIP|description}}\n');
  assert.ok(page({ songs, songsChecked: '2026-12-01', description: 'x' }).startsWith('{{Uptodate|December 1, 2026}}\n\n{{Utaite'));
  has(page({ state: 'empty' }), '{{empty}}');
});

test('gallery, trivia and links', () => {
  has(page({ gallery: [{ file: 'A.png', caption: 'From [https://a.example/?b=1 here]' }, { file: '', caption: '' }] }),
    '{{Gallery\n|A.png|From [https://a.example/?b{{=}}1 here]\n}}');
  has(page({ trivia: '* One https://a.example/1\n* Two<ref>x</ref>' }), '* One<ref>[https://a.example/1 a.example]</ref>\n* Two<ref>x</ref>');
  has(page({ links: 'Blog: https://a.example/\nhttps://b.example/ Shop' }), '* [https://a.example/ Blog]\n* [https://b.example/ Shop]');
  assert.deepEqual(lines('*Luna sings'), ['*Luna sings']);
  assert.deepEqual(lines('#a\n#b\n\n'), ['a', 'b']);
});

test('old or broken saves are repaired', () => {
  assert.ok(isEmpty(cleanDraft(null)));
  assert.ok(isEmpty(cleanDraft({ romaji: 5, songs: 'x', accounts: [null, { site: 'gone', id: 'x' }], other: 1 })));
  assert.deepEqual(cleanDraft({ accounts: [{ site: 'twitter', id: 'a' }] }).accounts, [{ site: 'twitter', id: 'a', note: '', deleted: false }]);
});

test('says what is wrong', () => {
  const texts = more => checkDraft(draft({ romaji: 'A', japanese: 'あ', status: 'Active', ...more }), 2026).map(p => p.text).join('\n');
  assert.equal(texts({}), '');
  assert.match(texts({ birthDay: '5' }), /without the month/);
  assert.match(texts({ birthDay: '31', birthMonth: '2' }), /doesn't exist/);
  assert.equal(texts({ birthDay: '29', birthMonth: '2', birthSource: 'x' }), '');
  assert.match(texts({ birthMonth: '2' }), /needs a source/);
  assert.match(texts({ from: '20' }), /should be a year/);
  assert.match(texts({ from: '2020', to: '2010' }), /before the first/);
  assert.match(texts({ image: 'A' }), /ending/);
  assert.match(texts({ page: 'A#b' }), /can't have/);
  assert.match(texts({ status: '' }), /says Active/);
  assert.match(texts({ trivia: 'x' }), /source/);
});
