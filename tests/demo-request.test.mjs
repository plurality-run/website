import assert from 'node:assert/strict';
import test from 'node:test';
import worker from '../src/worker.js';

const origin = 'https://plurality.run';
function submit(overrides = {}, fields = {name: 'Test Visitor', email: 'test@example.org', workflow: 'Sample handoff'}) {
  return new Request(`${overrides.url ?? origin}/api/demo-request`, {
    method: 'POST',
    headers: {Origin: origin, 'CF-Connecting-IP': '192.0.2.1', ...overrides.headers},
    body: overrides.body ?? new URLSearchParams(fields),
  });
}
function fixture() {
  const sent = [];
  return {sent, env: {
    DEMO_REQUEST_TO: 'owner@example.net',
    DEMO_RATE_LIMIT: {limit: async () => ({success: true})},
    DEMO_EMAIL: {send: async (message) => { sent.push(message); return {messageId: 'test'}; }},
    ASSETS: {fetch: async () => new Response('static')},
  }};
}

test('demo request sends only to the configured inbox with a visitor Reply-To', async () => {
  const {env, sent} = fixture();
  const response = await worker.fetch(submit({}, {name: 'Test', email: 'test@example.org', to: 'other@example.net'}), env);
  assert.equal(response.status, 303);
  assert.equal(response.headers.get('Location'), '/request-a-demo/thanks/');
  assert.equal(response.headers.get('Cache-Control'), 'no-store');
  assert.equal(sent.length, 1);
  assert.equal(sent[0].from, 'demo-requests@plurality.run');
  assert.equal(sent[0].to, 'owner@example.net');
  assert.equal(sent[0].replyTo, 'test@example.org');
});

test('disallowed hosts, invalid input, and throttling never invoke email', async () => {
  const {env, sent} = fixture();
  assert.equal((await worker.fetch(submit({url: 'https://preview.workers.dev'}), env)).status, 403);
  assert.equal((await worker.fetch(submit({headers: {Origin: 'https://elsewhere.example'}}), env)).status, 403);
  assert.equal((await worker.fetch(submit({}, {name:'Test', email:'invalid'}), env)).status, 400);
  assert.equal((await worker.fetch(submit({}, {name:'Test', email:'test@example.org', website:'robot'}), env)).status, 400);
  assert.equal((await worker.fetch(submit({body: 'x'.repeat(8193), headers: {'Content-Type':'application/x-www-form-urlencoded'}}), env)).status, 413);
  env.DEMO_RATE_LIMIT.limit = async () => ({success: false});
  assert.equal((await worker.fetch(submit(), env)).status, 429);
  assert.deepEqual(sent, []);
});

test('unconfigured or uncertain send does not report success; static requests are unchanged', async () => {
  const {env, sent} = fixture();
  assert.equal((await worker.fetch(submit(), {...env, DEMO_REQUEST_TO: undefined})).status, 503);
  assert.equal(await (await worker.fetch(new Request(origin), env)).text(), 'static');
  let attempts = 0;
  env.DEMO_EMAIL.send = async () => { attempts++; throw new Error('internal details'); };
  const response = await worker.fetch(submit(), env);
  assert.equal(response.status, 503);
  assert.doesNotMatch(await response.text(), /internal details|Thanks for your request/);
  assert.equal(attempts, 1);
  assert.deepEqual(sent, []);
});
