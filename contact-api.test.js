const assert = require('node:assert/strict');
const { Readable } = require('node:stream');
const { after, test } = require('node:test');
const { handleContact, sendNotification } = require('./contact-api');

const originalMongoUri = process.env.MONGODB_URI;
const originalResendApiKey = process.env.RESEND_API_KEY;
const originalContactEmail = process.env.CONTACT_EMAIL_TO;
process.env.MONGODB_URI = '';
process.env.RESEND_API_KEY = '';
process.env.CONTACT_EMAIL_TO = '';
after(() => {
  for (const [key, value] of [
    ['MONGODB_URI', originalMongoUri],
    ['RESEND_API_KEY', originalResendApiKey],
    ['CONTACT_EMAIL_TO', originalContactEmail]
  ]) {
    if (value === undefined) delete process.env[key];
    else process.env[key] = value;
  }
});

async function invoke(method, fields = {}) {
  const request = Readable.from([
    Buffer.from(new URLSearchParams(fields).toString())
  ]);
  request.method = method;
  request.headers = { 'content-type': 'application/x-www-form-urlencoded' };

  const response = {
    headers: {},
    setHeader(name, value) {
      this.headers[name] = value;
    },
    writeHead(statusCode, headers) {
      this.statusCode = statusCode;
      Object.assign(this.headers, headers);
    },
    end(body) {
      this.body = JSON.parse(body);
    }
  };

  await handleContact(request, response);
  return response;
}

test('rejects methods other than POST', async () => {
  const response = await invoke('GET');

  assert.equal(response.statusCode, 405);
  assert.equal(response.headers.Allow, 'POST');
});

test('requires all contact fields', async () => {
  const response = await invoke('POST');

  assert.equal(response.statusCode, 400);
  assert.equal(response.body.status, 'error');
});

test('rejects invalid email addresses', async () => {
  const response = await invoke('POST', {
    nama: 'Test',
    email: 'not-an-email',
    pesan: 'Pesan uji'
  });

  assert.equal(response.statusCode, 400);
  assert.equal(response.body.message, 'Format email tidak valid.');
});

test('reports missing service configuration for valid contact data', async () => {
  const response = await invoke('POST', {
    nama: 'Test',
    email: 'test@example.com',
    pesan: 'Pesan uji'
  });

  assert.equal(response.statusCode, 500);
  assert.equal(response.body.status, 'error');
});

test('sends an escaped email notification through Resend', async () => {
  const originalFetch = global.fetch;
  const originalApiKey = process.env.RESEND_API_KEY;
  const originalRecipient = process.env.CONTACT_EMAIL_TO;
  let request;
  process.env.RESEND_API_KEY = 'test-api-key';
  process.env.CONTACT_EMAIL_TO = 'owner@example.com';
  global.fetch = async (url, options) => {
    request = { url, options };
    return { ok: true, status: 200 };
  };

  try {
    await sendNotification({
      nama: '<b>Ayu</b>',
      email: 'ayu@example.com',
      pesan: 'Halo <script>alert(1)</script>'
    });
  } finally {
    global.fetch = originalFetch;
    if (originalApiKey === undefined) delete process.env.RESEND_API_KEY;
    else process.env.RESEND_API_KEY = originalApiKey;
    if (originalRecipient === undefined) delete process.env.CONTACT_EMAIL_TO;
    else process.env.CONTACT_EMAIL_TO = originalRecipient;
  }

  const body = JSON.parse(request.options.body);
  assert.equal(request.url, 'https://api.resend.com/emails');
  assert.equal(request.options.headers.Authorization, 'Bearer test-api-key');
  assert.deepEqual(body.to, ['owner@example.com']);
  assert.equal(body.reply_to, 'ayu@example.com');
  assert.match(body.html, /&lt;b&gt;Ayu&lt;\/b&gt;/);
  assert.doesNotMatch(body.html, /<script>/);
});

test('reports an email provider rejection', async () => {
  const originalFetch = global.fetch;
  const originalApiKey = process.env.RESEND_API_KEY;
  const originalRecipient = process.env.CONTACT_EMAIL_TO;
  process.env.RESEND_API_KEY = 'test-api-key';
  process.env.CONTACT_EMAIL_TO = 'owner@example.com';
  global.fetch = async () => ({ ok: false, status: 403 });

  try {
    await assert.rejects(
      sendNotification({
        nama: 'Test',
        email: 'test@example.com',
        pesan: 'Pesan uji'
      }),
      /Resend returned HTTP 403/
    );
  } finally {
    global.fetch = originalFetch;
    if (originalApiKey === undefined) delete process.env.RESEND_API_KEY;
    else process.env.RESEND_API_KEY = originalApiKey;
    if (originalRecipient === undefined) delete process.env.CONTACT_EMAIL_TO;
    else process.env.CONTACT_EMAIL_TO = originalRecipient;
  }
});

test('uses a bounded timeout for email requests', async () => {
  const originalFetch = global.fetch;
  const originalApiKey = process.env.RESEND_API_KEY;
  const originalRecipient = process.env.CONTACT_EMAIL_TO;
  process.env.RESEND_API_KEY = 'test-api-key';
  process.env.CONTACT_EMAIL_TO = 'owner@example.com';
  let requestSignal;
  global.fetch = async (_url, options) => {
    requestSignal = options.signal;
    return { ok: true, status: 200 };
  };

  try {
    await sendNotification({
      nama: 'Test',
      email: 'test@example.com',
      pesan: 'Pesan uji'
    });
  } finally {
    global.fetch = originalFetch;
    if (originalApiKey === undefined) delete process.env.RESEND_API_KEY;
    else process.env.RESEND_API_KEY = originalApiKey;
    if (originalRecipient === undefined) delete process.env.CONTACT_EMAIL_TO;
    else process.env.CONTACT_EMAIL_TO = originalRecipient;
  }

  assert.ok(requestSignal instanceof AbortSignal);
  assert.equal(requestSignal.aborted, false);
});
