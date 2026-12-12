const { test } = require('node:test');
const assert = require('node:assert/strict');
const { createContactApp } = require('../server/contact.cjs');
const valid = { name: 'Marcio', email: 'marcio@example.com', message: 'Olá, gostaria de um orçamento.' };
const configured = { EMAIL_HOST: 'smtp.example.com', EMAIL_USER: 'site@example.com', EMAIL_PASS: 'test-only', RECIPIENT_EMAIL: 'owner@example.com' };

async function withApp(options, run) {
  const server = createContactApp(options).listen(0, '127.0.0.1');
  await new Promise(resolve => server.once('listening', resolve));
  const request = (body, { path = '/api/contact', method = 'POST', headers = {} } = {}) => fetch(`http://127.0.0.1:${server.address().port}${path}`, {
    method, headers: { 'Content-Type': 'application/json', ...headers },
    ...(method !== 'GET' ? { body: typeof body === 'string' ? body : JSON.stringify(body) } : {}),
  });
  try { await run(request); } finally { await new Promise(resolve => server.close(resolve)); }
}

test('rejects invalid field types, empty fields and header injections without crashing', async () => {
  await withApp({ env: {} }, async request => {
    for (const body of [null, [], {}, { ...valid, name: 1 }, { ...valid, message: {} }, { ...valid, email: 'no' }, { ...valid, name: ' \n ' }, { ...valid, name: 'x\r\nBcc:y' }, { ...valid, message: 'x'.repeat(5001) }]) {
      assert.equal((await request(body)).status, 400);
    }
  });
});
test('handles malformed JSON, oversized bodies, content type and method', async () => {
  await withApp({ env: {} }, async request => {
    assert.equal((await request('{')).status, 400);
    assert.equal((await request({ ...valid, message: 'x'.repeat(17000) })).status, 413);
    assert.equal((await request(valid, { headers: { 'Content-Type': 'text/plain' } })).status, 415);
    const get = await request(null, { method: 'GET' });
    assert.equal(get.status, 405);
    assert.equal(get.headers.get('allow'), 'POST');
  });
});
test('unconfigured SMTP returns safe JSON and honeypot never sends', async () => {
  await withApp({ env: {}, createTransport: () => { throw Error('must not send'); } }, async request => {
    assert.equal((await request(valid)).status, 503);
    assert.equal((await request({ ...valid, website: 'spam' })).status, 200);
  });
});
test('both runtime paths work, mail is plain text, TLS is verified', async () => {
  for (const port of [587, 465]) {
    let transport;
    const mails = [];
    await withApp({ env: { ...configured, EMAIL_PORT: String(port) }, createTransport: options => {
      transport = options;
      return { sendMail: async mail => { mails.push(mail); } };
    } }, async request => {
      for (const path of ['/', '/api/contact']) {
        assert.equal((await request({ ...valid, message: '<img src=x onerror=alert(1)>' }, { path })).status, 200);
      }
      assert.equal(transport.tls.rejectUnauthorized, true);
      assert.equal(transport.secure, port === 465);
      assert.equal(transport.requireTLS, port === 587);
      assert.equal(mails.length, 2);
      assert.equal(mails[0].html, undefined);
      assert.match(mails[0].text, /<img/);
      assert.deepEqual(mails[0].replyTo, { name: valid.name, address: valid.email });
    });
  }
});
test('SMTP failure does not expose secrets', async () => {
  await withApp({ env: configured, createTransport: () => ({ sendMail: async () => { throw Error('secret-password'); } }) }, async request => {
    const response = await request(valid);
    assert.equal(response.status, 502);
    assert.ok(!(await response.text()).includes('secret-password'));
  });
});
test('rate limit blocks excessive requests and origin policy is enforced', async () => {
  await withApp({ env: { SITE_ORIGIN: 'https://example.com' }, limit: 2 }, async request => {
    assert.equal((await request(valid, { headers: { Origin: 'https://other.example' } })).status, 403);
    assert.equal((await request(valid)).status, 503);
    const response = await request(valid);
    assert.equal(response.status, 429);
    assert.ok(response.headers.get('retry-after'));
  });
});
