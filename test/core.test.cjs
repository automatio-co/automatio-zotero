const { test, before, after } = require('node:test');
const assert = require('node:assert');
const http = require('node:http');
const { AutomatioApi, TaskKeeper, newTask, researchGoal, resultText, toWebAddress, workingText } = require('../dist-test/core.cjs');

let server;
let api;
const seen = [];
let answers = [];

before(async () => {
	server = http.createServer((request, response) => {
		let body = '';
		request.on('data', (part) => (body += part));
		request.on('end', () => {
			seen.push({ method: request.method, url: request.url, key: request.headers.authorization, body: body && JSON.parse(body) });
			const [status, answer] = answers.shift();
			response.writeHead(status, { 'content-type': 'application/json' }).end(JSON.stringify(answer));
		});
	});
	await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
	api = new AutomatioApi(async () => ' test-key ', `http://127.0.0.1:${server.address().port}`);
});
after(() => server.close());

function run(replies, saved = []) {
	seen.length = 0;
	answers = [...replies];
	const log = { delivered: [], told: [], saved };
	const host = {
		load: async () => log.saved,
		save: async (tasks) => { log.saved = JSON.parse(JSON.stringify(tasks)); },
		deliver: async (task, text) => { log.delivered.push([task.place, text]); },
		tell: async (message) => { log.told.push(message); },
	};
	return { log, keeper: new TaskKeeper(api, host, 5) };
}

test('a task is started once, followed, and its result delivered', async () => {
	const { log, keeper } = run([[202, { jobId: 'j1' }], [200, { jobId: 'j1', status: 'running' }], [200, { jobId: 'j1', status: 'completed', result: ' Answer ' }]]);
	await keeper.add(newTask('Question', researchGoal('Question'), 'note1'));
	assert.deepEqual(log.delivered, [['note1', 'Answer']]);
	assert.deepEqual(log.saved, []);
	assert.equal(seen[0].key, 'Bearer test-key');
	assert.equal(seen.filter(({ method }) => method === 'POST').length, 1);
});

test('a start that failed on the way is repeated with the same key', async () => {
	const { log, keeper } = run([[503, { error: 'busy' }], [202, { jobId: 'j2' }], [200, { jobId: 'j2', status: 'completed', result: 'ok' }]]);
	await keeper.add(newTask('Q', 'Q', 'n'));
	assert.equal(seen[0].body.idempotencyKey, seen[1].body.idempotencyKey);
	assert.match(log.told[0], /busy.*kept/);
	assert.equal(log.delivered[0][1], 'ok');
});

test('a refused task takes its line away and says why', async () => {
	const { log, keeper } = run([[402, { error: 'No credits left', remedy: { action: 'Add credits.' } }]]);
	await keeper.add(newTask('Q', 'Q', 'n'));
	assert.deepEqual(log.delivered, [['n', '']]);
	assert.deepEqual(log.told, ['The task did not start. No credits left. Add credits.']);
});

test('a task that was waiting goes on after a restart, without a new start', async () => {
	const { log, keeper } = run([[200, { jobId: 'j3', status: 'completed', result: 'late' }]], [{ requestId: 'r', goal: 'g', title: 't', place: 'n', jobId: 'j3' }]);
	await keeper.resume();
	while (log.told.length === 0) await new Promise((resolve) => setTimeout(resolve, 5));
	assert.equal(seen[0].method, 'GET');
	assert.deepEqual(log.delivered, [['n', 'late']]);
});

test('every end of a task says what happened', () => {
	assert.match(resultText({ jobId: 'j', status: 'failed' }), /failed.*automatio\.ai\/chat\/j/);
	assert.match(resultText({ jobId: 'j', status: 'awaiting_input', result: 'Which one?' }), /^Which one\?\n\nThe agent needs an answer/);
	assert.match(resultText({ jobId: 'j', status: 'completed', result: 'x', resultWithheld: 'private' }), /does not hand/);
});

test('web addresses', () => {
	assert.equal(toWebAddress('example.com/a'), 'https://example.com/a');
	for (const text of ['', 'two words', 'javascript:alert(1)', 'localhost']) assert.equal(toWebAddress(text), undefined);
	assert.equal(workingText(newTask('a *b* <c>\nd', '', '')), 'Automatio is working on this: a b c');
});

test('a remark before the text stays out of the note', () => {
	const done = (result) => resultText({ jobId: 'j', status: 'completed', result });
	assert.equal(done('I have the facts. Here is the text:\n\n=== TEXT ===\n\nHeat pumps move heat.\n'), 'Heat pumps move heat.');
	assert.equal(done('**=== TEXT ===**\r\nA\n\nB'), 'A\n\nB');
	assert.equal(done('Title\n===\n\nA text without the line'), 'Title\n===\n\nA text without the line');
	assert.equal(done('The whole text\n\n=== TEXT ===\n'), 'The whole text');
	assert.match(researchGoal('Q'), /^- Write a line that holds only === TEXT ===/m);
});
