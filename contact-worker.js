/**
 * Contact form endpoint for https://digitalus.github.io
 *
 * Browser  --POST application/json-->  this Worker  --Email Binding-->  Cloudflare Email Service  -->  inbox
 *
 * Nothing secret lives in this file. The addresses and allowed origins
 * come from [vars] in wrangler.toml, and the EMAIL binding is defined there.
 */

const LIMITS = { name: 100, email: 254, topic: 120, message: 5000 };

const DEFAULT_ORIGINS = [
  'https://digitalus.github.io',
  'http://localhost:4000',
  'http://127.0.0.1:4000',
];

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const DEFAULT_SUBJECT = ':GitHub-CONTACT';

import { EmailMessage } from "cloudflare:email";
import { createMimeMessage, Mailbox } from "mimetext";

export default {
  async fetch(request, env) {
    const origin = request.headers.get('Origin') || '';
    const allowed = allowedOrigins(env);
    const cors = corsHeaders(origin, allowed);

    if (request.method === 'OPTIONS') {
      if (origin && !allowed.includes(origin)) {
        return json({ success: false, error: 'origin_not_allowed' }, 403, cors);
      }
      return new Response(null, { status: 204, headers: cors });
    }

    if (request.method !== 'POST') {
      return json({ success: false, error: 'method_not_allowed' }, 405, {
        ...cors,
        Allow: 'POST, OPTIONS',
      });
    }

    // Browsers always preflight a JSON POST, so a request carrying a foreign
    // Origin means someone is calling us from a page they control.
    if (origin && !allowed.includes(origin)) {
      return json({ success: false, error: 'origin_not_allowed' }, 403, cors);
    }

    const contentType = (request.headers.get('Content-Type') || '').toLowerCase();
    if (!contentType.includes('application/json')) {
      return json(
        { success: false, error: 'unsupported_media_type', message: 'Send application/json.' },
        415,
        cors
      );
    }

    let payload;
    try {
      payload = await request.json();
    } catch {
      return json({ success: false, error: 'invalid_json' }, 400, cors);
    }
    if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
      return json({ success: false, error: 'invalid_json' }, 400, cors);
    }

    const fields = {
      name: clean(payload.name),
      email: clean(payload.email),
      topic: clean(payload.topic),
      message: clean(payload.message),
      company: clean(payload.company), // honeypot
    };

    // Bots fill hidden fields. Answer as if everything worked so they move on.
    if (fields.company) {
      return json({ success: true }, 200, cors);
    }

    const errors = validate(fields);
    if (Object.keys(errors).length > 0) {
      return json({ success: false, error: 'validation_failed', fields: errors }, 422, cors);
    }

    const config = {
      to: env.MAIL_TO,
      from: env.MAIL_FROM,
      subject: env.MAIL_SUBJECT || DEFAULT_SUBJECT,
    };
    const missing = ['to:MAIL_TO', 'from:MAIL_FROM'].filter((entry) => {
      const key = entry.split(':')[0];
      return !config[key];
    });
    if (missing.length > 0 || !env.EMAIL) {
      console.error('Contact form is missing configuration:', missing.map((m) => m.split(':')[1]).join(', '));
      return json(
        {
          success: false,
          error: 'not_configured',
          message: 'The contact form is not configured yet. Please use the email link instead.',
        },
        500,
        cors
      );
    }

    const emailObj = buildEmail(fields, config, request);
    
    try {
      const msg = createMimeMessage();
      msg.setSender(config.from);
      msg.setRecipient(config.to);
      msg.setSubject(config.subject);
      msg.setHeader('Reply-To', new Mailbox(fields.email));
      msg.addMessage({
        contentType: 'text/plain',
        data: emailObj.text,
      });

      const message = new EmailMessage(
        config.from,
        config.to,
        msg.asRaw()
      );

      await env.EMAIL.send(message);
    } catch (error) {
      console.error('Email send failed:', error && error.message);
      return json({ success: false, error: 'send_failed' }, 502, cors);
    }

    return json({ success: true }, 200, cors);
  },
};

function allowedOrigins(env) {
  const configured = String((env && env.ALLOWED_ORIGINS) || '')
    .split(',')
    .map((value) => value.trim())
    .filter(Boolean);
  return configured.length > 0 ? configured : DEFAULT_ORIGINS;
}

function corsHeaders(origin, allowed) {
  const headers = {
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Access-Control-Max-Age': '86400',
    Vary: 'Origin',
  };
  if (origin && allowed.includes(origin)) {
    headers['Access-Control-Allow-Origin'] = origin;
  }
  return headers;
}

function json(body, status, headers) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...headers, 'Content-Type': 'application/json; charset=utf-8' },
  });
}

function clean(value) {
  if (typeof value !== 'string') return '';
  return value.replace(/[\u0000-\u001f\u007f]/g, ' ').trim();
}

function validate(fields) {
  const errors = {};
  if (!fields.name) errors.name = 'Please tell me your name.';
  else if (fields.name.length > LIMITS.name) errors.name = `Please keep your name under ${LIMITS.name} characters.`;

  if (!fields.email) errors.email = 'Please add an email address so I can reply.';
  else if (fields.email.length > LIMITS.email || !EMAIL_RE.test(fields.email)) {
    errors.email = 'That email address does not look right.';
  }

  if (!fields.topic) errors.topic = 'Please add a topic.';
  else if (fields.topic.length > LIMITS.topic) errors.topic = `Please keep the topic under ${LIMITS.topic} characters.`;

  if (!fields.message) errors.message = 'Please write a message.';
  else if (fields.message.length > LIMITS.message) errors.message = `Please keep the message under ${LIMITS.message} characters.`;

  return errors;
}

function buildEmail(fields, config, request) {
  const ip = request.headers.get('CF-Connecting-IP') || 'unknown';
  const agent = request.headers.get('User-Agent') || 'unknown';
  const received = new Date().toISOString();

  const text = [
    `Name:  ${fields.name}`,
    `Email: ${fields.email}`,
    `Topic: ${fields.topic}`,
    '',
    '---',
    '',
    fields.message,
    '',
    '---',
    `Sent from the contact form on https://digitalus.github.io`,
    `Received: ${received}`,
    `IP: ${ip}`,
    `Browser: ${agent}`,
  ].join('\n');

  return {
    text,
  };
}
