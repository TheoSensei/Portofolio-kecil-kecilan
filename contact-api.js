const { MongoClient } = require('mongodb');

const MAX_BODY_BYTES = 16 * 1024;
const DATABASE_SELECTION_TIMEOUT_MS = 5000;
const EMAIL_REQUEST_TIMEOUT_MS = 5000;
let clientPromise;
const resendEndpoint = 'https://api.resend.com/emails';

class RequestError extends Error {
  constructor(statusCode, message) {
    super(message);
    this.statusCode = statusCode;
  }
}

function sendJson(response, statusCode, body) {
  response.writeHead(statusCode, { 'Content-Type': 'application/json; charset=utf-8' });
  response.end(JSON.stringify(body));
}

async function readRequestBody(request) {
  if (request.body && typeof request.body === 'object' && !Buffer.isBuffer(request.body)) {
    return request.body;
  }

  const contentType = request.headers['content-type'] || '';
  if (!contentType.startsWith('application/x-www-form-urlencoded')) {
    throw new RequestError(415, 'Format permintaan tidak didukung.');
  }

  if (typeof request.body === 'string' || Buffer.isBuffer(request.body)) {
    const body = Buffer.isBuffer(request.body) ? request.body : Buffer.from(request.body);
    if (body.length > MAX_BODY_BYTES) {
      throw new RequestError(413, 'Ukuran pesan terlalu besar.');
    }
    return Object.fromEntries(new URLSearchParams(body.toString('utf8')));
  }

  let size = 0;
  const chunks = [];
  for await (const chunk of request) {
    size += chunk.length;
    if (size > MAX_BODY_BYTES) {
      throw new RequestError(413, 'Ukuran pesan terlalu besar.');
    }
    chunks.push(chunk);
  }

  return Object.fromEntries(new URLSearchParams(Buffer.concat(chunks).toString('utf8')));
}

function getClient() {
  const uri = process.env.MONGODB_URI;
  if (!uri) {
    throw new Error('MONGODB_URI is not configured');
  }

  if (!clientPromise) {
    const client = new MongoClient(uri, {
      serverSelectionTimeoutMS: DATABASE_SELECTION_TIMEOUT_MS
    });
    clientPromise = client.connect().catch((error) => {
      clientPromise = undefined;
      throw error;
    });
  }

  return clientPromise;
}

function escapeHtml(value) {
  return value.replace(/[&<>"']/g, (character) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;'
  })[character]);
}

async function sendNotification({ nama, email, pesan }) {
  const text = `Nama: ${nama}\nEmail: ${email}\n\nPesan:\n${pesan}`;
  const html = [
    `<p><strong>Nama:</strong> ${escapeHtml(nama)}</p>`,
    `<p><strong>Email:</strong> ${escapeHtml(email)}</p>`,
    '<p><strong>Pesan:</strong></p>',
    `<p>${escapeHtml(pesan).replace(/\n/g, '<br>')}</p>`
  ].join('');
  const response = await fetch(resendEndpoint, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
      'Content-Type': 'application/json'
    },
    signal: AbortSignal.timeout(EMAIL_REQUEST_TIMEOUT_MS),
    body: JSON.stringify({
      from: process.env.RESEND_FROM_EMAIL || 'Portfolio <onboarding@resend.dev>',
      to: [process.env.CONTACT_EMAIL_TO],
      reply_to: email,
      subject: `Pesan baru dari ${nama}`,
      text,
      html
    })
  });

  if (!response.ok) {
    throw new Error(`Resend returned HTTP ${response.status}`);
  }
}

async function handleContact(request, response) {
  if (request.method !== 'POST') {
    response.setHeader('Allow', 'POST');
    sendJson(response, 405, { status: 'error', message: 'Metode permintaan tidak diizinkan.' });
    return;
  }

  try {
    const body = await readRequestBody(request);
    const nama = typeof body.nama === 'string' ? body.nama.trim() : '';
    const email = typeof body.email === 'string' ? body.email.trim() : '';
    const pesan = typeof body.pesan === 'string' ? body.pesan.trim() : '';

    if (!nama || !email || !pesan) {
      throw new RequestError(400, 'Semua kolom wajib diisi.');
    }

    if (nama.length > 100 || email.length > 100 || pesan.length > 300) {
      throw new RequestError(400, 'Panjang data melebihi batas yang diizinkan.');
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      throw new RequestError(400, 'Format email tidak valid.');
    }

    const missingConfiguration = ['MONGODB_URI', 'RESEND_API_KEY', 'CONTACT_EMAIL_TO']
      .filter((key) => !process.env[key]?.trim());
    if (missingConfiguration.length > 0) {
      console.error('Contact service is missing configuration:', missingConfiguration.join(', '));
      sendJson(response, 500, {
        status: 'error',
        message: 'Layanan kontak belum dikonfigurasi. Silakan coba lagi nanti.'
      });
      return;
    }

    const client = await getClient();
    await client.db('portofolio').collection('pesan').insertOne({
      nama,
      email,
      pesan,
      createdAt: new Date()
    });

    try {
      await sendNotification({ nama, email, pesan });
      sendJson(response, 200, {
        status: 'sukses',
        message: 'Pesan berhasil disimpan dan notifikasi email telah dikirim.'
      });
    } catch (error) {
      console.error(
        'Pesan tersimpan, tetapi notifikasi email gagal:',
        error instanceof Error ? error.message : 'Unknown error'
      );
      sendJson(response, 200, {
        status: 'sukses',
        notification: 'gagal',
        message: 'Pesan sudah tersimpan, tetapi notifikasi email gagal dikirim. Pesan tidak perlu dikirim ulang.'
      });
    }
  } catch (error) {
    if (error instanceof RequestError) {
      sendJson(response, error.statusCode, { status: 'error', message: error.message });
      return;
    }

    const isDatabaseUnavailable = error instanceof Error && error.name === 'MongoServerSelectionError';
    console.error('Gagal menyimpan pesan kontak:', error instanceof Error ? error.name : 'Unknown error');
    sendJson(response, isDatabaseUnavailable ? 503 : 500, {
      status: 'error',
      message: isDatabaseUnavailable
        ? 'Database sedang tidak dapat dihubungi. Periksa koneksi MongoDB Atlas dan coba lagi.'
        : 'Pesan gagal disimpan. Periksa konfigurasi MongoDB Atlas.'
    });
  }
}

module.exports = { handleContact, sendNotification };
