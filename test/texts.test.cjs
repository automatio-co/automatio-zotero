const { test } = require('node:test');
const assert = require('node:assert');
const { goalAbout, listWorks, noteHtml } = require('../dist-test/texts.cjs');

const work = (more = {}) => ({ title: 'A study', creators: 'Ann Lee, Bo Kim', year: '2020', publication: 'Journal', doi: '10.1/x', url: 'https://example.com', abstract: 'Some\n text', ...more });

test('a work is described with what a reader needs to find it', () => {
	assert.equal(listWorks([work()], 1000).text, '- A study. Ann Lee, Bo Kim. 2020. Journal. DOI 10.1/x. https://example.com\n  Abstract: Some text');
	assert.equal(listWorks([work({ title: '', creators: '', year: '', publication: '', doi: '', url: '', abstract: '' })], 1000).text, '- Without a title');
});

test('a big collection loses its abstracts first, then its last works, and says how many', () => {
	const works = Array.from({ length: 500 }, (_, index) => work({ title: `Study ${index}`, abstract: 'x'.repeat(5000) }));
	const { goal, left } = goalAbout('What do they agree on?', works);
	assert.ok(goal.length < 25_000);
	assert.ok(!goal.includes('Abstract:'));
	assert.ok(left > 0 && goal.includes(`Study ${499 - left}.`) && !goal.includes(`Study ${500 - left}.`));
	assert.equal(goalAbout('Q', [work()]).left, 0);
});

test('the answer becomes a note, and nothing in it can act', () => {
	const html = noteHtml('A <b> & c', 'See [here](https://example.com/?a=1&b=2), [no](javascript:alert(1)) <img src=x onerror=alert(1)>\n\n![p](https://example.com/p.png)\n\n| a |\n| --- |\n| b |');
	assert.match(html, /^<h1>A &lt;b&gt; &amp; c<\/h1>/);
	assert.match(html, /<a href="https:\/\/example.com\/\?a=1&amp;b=2">here<\/a>/);
	assert.ok(!html.includes('javascript:') && !html.includes('<img'));
	assert.match(html, /<table>/);
});
