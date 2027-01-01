const { test } = require('node:test');
const assert = require('node:assert');
const { readFileSync } = require('node:fs');
const { t, useLanguage } = require('../dist-test/language.cjs');

const read = (path) => readFileSync(`${__dirname}/../${path}`, 'utf8');
const sources = ['src/core.ts', 'src/texts.ts', 'src/plugin.ts'].map(read).join('\n');

test('every text of the plugin has a Chinese version, and keeps its place for a value', () => {
	const texts = [...sources.matchAll(/\bt\('((?:[^'\\]|\\.)*)'/g)].map(([, text]) => text.replace(/\\n/g, '\n'));
	assert.ok(texts.length > 30);
	useLanguage('zh-CN');
	for (const text of texts) {
		assert.notEqual(t(text), text, text);
		assert.equal(t(text, 'VALUE').includes('VALUE'), text.includes('{0}'), text);
	}
});

test('other languages read English, and a value is taken as it is', () => {
	for (const language of ['en-US', 'de', 'zh-TW', undefined]) {
		useLanguage(language);
		assert.equal(t('Related work: {0}', '$& costs $1'), 'Related work: $& costs $1');
	}
});

test('the menus have the same entries in both languages', () => {
	const ids = (language) => read(`addon/locale/${language}/automatio.ftl`).match(/^[\w-]+(?= =)/gm);
	assert.deepEqual(ids('zh-CN'), ids('en-US'));
});
