import {
  createCertificateKey,
  buildCertificate
} from '../src/certificate.js';

const MAX_BODY_BYTES = 8000;

function sendJson(res, status, payload) {
  res.status(status);

  res.setHeader(
    'Content-Type',
    'application/json; charset=utf-8'
  );

  res.end(JSON.stringify(payload));
}

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');

  res.setHeader(
    'X-Content-Type-Options',
    'nosniff'
  );

  // Only POST requests are accepted.
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');

    return sendJson(res, 405, {
      error: 'Method not allowed. Use POST.'
    });
  }

  try {
    let body = req.body;

    // Handle raw JSON request bodies.
    if (typeof body === 'string') {
      if (
        Buffer.byteLength(body, 'utf8') >
        MAX_BODY_BYTES
      ) {
        return sendJson(res, 413, {
          error: 'Request is too large.'
        });
      }

      body = JSON.parse(body);
    }

    if (
      !body ||
      typeof body !== 'object' ||
      Array.isArray(body)
    ) {
      return sendJson(res, 400, {
        error: 'A valid JSON request body is required.'
      });
    }

    if (
      Buffer.byteLength(JSON.stringify(body), 'utf8') >
      MAX_BODY_BYTES
    ) {
      return sendJson(res, 413, {
        error: 'Request is too large.'
      });
    }

    // Extract learner information.
    const name =
      typeof body.name === 'string'
        ? body.name.trim().replace(/\s+/g, ' ')
        : '';

    const email =
      typeof body.email === 'string'
        ? body.email.trim().toLowerCase()
        : '';

    const score = Number(body.score);

    const completedAt =
      typeof body.completedAt === 'string'
        ? body.completedAt
        : new Date().toISOString();

    // Validate learner details.
    if (name.length < 2 || name.length > 80) {
      return sendJson(res, 400, {
        error: 'Name must be between 2 and 80 characters.'
      });
    }

    if (
      !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email) ||
      email.length > 120
    ) {
      return sendJson(res, 400, {
        error: 'Enter a valid email address.'
      });
    }

    // Validate assessment result.
    if (
      !Number.isInteger(score) ||
      score < 4 ||
      score > 5
    ) {
      return sendJson(res, 403, {
        error: 'A passing assessment score is required.'
      });
    }

    // Generate or reuse the certificate key.
    const suppliedKey =
      typeof body.key === 'string'
        ? body.key.trim().toUpperCase()
        : '';

    const key = suppliedKey || createCertificateKey();

    if (!/^[ABCDEFGHJKLMNPQRSTUVWXYZ23456789]{12}$/.test(key)) {
      return sendJson(res, 400, {
        error: 'The supplied completion key is invalid.'
      });
    }

    // Generate the PDF.
    const pdf = await buildCertificate({
      name,
      email,
      score,
      completedAt,
      key
    });

    const safeKey = key.replace(/[^A-Z2-9]/g, '');

    // Return the PDF as a downloadable response.
    res.statusCode = 200;

    res.setHeader(
      'Content-Type',
      'application/pdf'
    );

    res.setHeader(
      'Content-Disposition',
      `attachment; filename="AI-Fundamentals-Certificate-${safeKey}.pdf"`
    );

    res.setHeader(
      'Content-Length',
      String(pdf.length)
    );

    res.setHeader(
      'X-Certificate-Key',
      safeKey
    );

    return res.end(pdf);

  } catch (error) {
    console.error(
      'Certificate generation failed:',
      error
    );

    return sendJson(res, 500, {
      error: 'The certificate could not be generated. Please try again.'
    });
  }
}