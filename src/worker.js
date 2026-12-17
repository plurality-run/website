const path = '/api/demo-request';
const origin = 'https://plurality.run';
const maxBytes = 8192;
const emailPattern = /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9](?:[a-zA-Z0-9-]*[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]*[a-zA-Z0-9])?)+$/;

function result(status, title, detail, headers = {}) {
  return new Response(`<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex"><title>${title} | Plurality</title><main><h1>${title}</h1><p>${detail}</p><p><a href="/request-a-demo/">Back to the demo page</a></p></main></html>`, {
    status,
    headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store', 'Content-Security-Policy': "default-src 'none'; frame-ancestors 'none'; base-uri 'none'", 'X-Content-Type-Options': 'nosniff', ...headers },
  });
}

async function readFields(body) {
  const reader = body.getReader();
  const decoder = new TextDecoder('utf-8', { fatal: true });
  let size = 0;
  let text = '';
  while (true) {
    const { done, value } = await reader.read();
    if (done) return new URLSearchParams(text + decoder.decode());
    size += value.byteLength;
    if (size > maxBytes) {
      await reader.cancel();
      return null;
    }
    text += decoder.decode(value, { stream: true });
  }
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname !== path) return env.ASSETS.fetch(request);
    if (request.method !== 'POST') return result(405, 'Method not allowed', 'Use the demo request form.', { Allow: 'POST' });
    if (url.origin !== origin || request.headers.get('Origin') !== origin) return result(403, 'Request not allowed', 'Use the form on plurality.run.');
    if (!env.DEMO_EMAIL || !env.DEMO_RATE_LIMIT || !env.DEMO_REQUEST_TO) return result(503, 'Demo requests are not available', 'This form is not accepting requests right now.');
    if (request.headers.get('Content-Type')?.split(';')[0].trim().toLowerCase() !== 'application/x-www-form-urlencoded' || !request.body) {
      return result(415, 'Unsupported request', 'Use the demo request form.');
    }
    if (Number(request.headers.get('Content-Length')) > maxBytes) return result(413, 'Request too large', 'Please shorten your message.');
    let fields;
    try { fields = await readFields(request.body); }
    catch { return result(400, 'Invalid request', 'Please check the form fields.'); }
    if (!fields) return result(413, 'Request too large', 'Please shorten your message.');
    const name = fields.get('name')?.trim() ?? '';
    const email = fields.get('email')?.trim() ?? '';
    const workflow = fields.get('workflow')?.trim() ?? '';
    if (fields.get('website')) return result(400, 'Invalid request', 'Please check the form fields.');
    if (!name || name.length > 100 || /[\r\n\0]/.test(name) || email.length > 254 || !emailPattern.test(email) || workflow.length > 1000 || workflow.includes('\0')) {
      return result(400, 'Check your details', 'Enter your name and a valid email address, and keep the optional message under 1,000 characters.');
    }
    try {
      const client = request.headers.get('CF-Connecting-IP') ?? 'unknown';
      if (!(await env.DEMO_RATE_LIMIT.limit({ key: client })).success) return result(429, 'Too many requests', 'Please wait a minute before trying again.', { 'Retry-After': '60' });
    } catch {
      return result(503, 'Demo requests are not available', 'This form is not accepting requests right now.');
    }
    try {
      await env.DEMO_EMAIL.send({
        from: 'demo-requests@plurality.run',
        to: env.DEMO_REQUEST_TO,
        replyTo: email,
        subject: 'New Plurality demo request',
        text: `Name: ${name}\nEmail: ${email}\n\nWhat would you like to see?\n${workflow || '(Not provided)'}`,
      });
    } catch {
      return result(503, 'Could not confirm your request', 'We could not confirm that the request went through. If you submit again later, we may receive it twice.');
    }
    return new Response(null, { status: 303, headers: { Location: '/request-a-demo/thanks/', 'Cache-Control': 'no-store' } });
  },
};
