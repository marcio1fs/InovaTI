const express = require('express');
const rateLimit = require('express-rate-limit');
const nodemailer = require('nodemailer');

function createContactApp({ env = process.env, createTransport = nodemailer.createTransport, limit = 10 } = {}) {
  const app = express();
  app.disable('x-powered-by');
  app.use((req, res, next) => {
    res.set('Cache-Control', 'no-store');
    res.set('X-Content-Type-Options', 'nosniff');
    next();
  });
  const limiter = rateLimit({
    windowMs: 15 * 60 * 1000, limit,
    standardHeaders: 'draft-7', legacyHeaders: false,
    // Vercel supplies x-vercel-forwarded-for at its trusted ingress; do not trust arbitrary X-Forwarded-For.
    keyGenerator: req => env.VERCEL === '1'
      ? (req.headers['x-vercel-forwarded-for'] || req.ip).split(',')[0].trim()
      : req.ip,
    message: { error: 'Muitas solicitações. Tente novamente em 15 minutos.' },
  });
  app.all(['/', '/api/contact'], limiter, (req, res, next) => {
    if (req.method !== 'POST') return res.set('Allow', 'POST').status(405).json({ error: 'Método não permitido.' });
    if (env.SITE_ORIGIN && req.headers.origin && req.headers.origin !== env.SITE_ORIGIN) {
      return res.status(403).json({ error: 'Origem não permitida.' });
    }
    if (!req.is('application/json')) return res.status(415).json({ error: 'Envie os dados em JSON.' });
    next();
  }, express.json({ limit: '16kb', strict: true }), async (req, res) => {
    try {
      const body = req.body;
      if (!body || Array.isArray(body) || typeof body !== 'object') {
        return res.status(400).json({ error: 'Dados inválidos.' });
      }
      // Honeypot: do not send mail when this hidden field is filled.
      if (typeof body.website === 'string' && body.website !== '') {
        return res.json({ message: 'Mensagem recebida.' });
      }
      const limits = { name: 100, email: 254, message: 5000 };
      for (const [field, max] of Object.entries(limits)) {
        if (typeof body[field] !== 'string' || !body[field].trim() || body[field].length > max) {
          return res.status(400).json({ error: 'Preencha nome (até 100), e-mail (até 254) e mensagem (até 5000 caracteres).' });
        }
      }
      const name = body.name.trim();
      const email = body.email.trim();
      const message = body.message.trim();
      if (/[\r\n\x00-\x1f\x7f]/.test(name + email) || !/^[^\s@<>(),;:\\"\[\]]+@[^\s@<>(),;:\\"\[\]]+\.[^\s@<>(),;:\\"\[\]]+$/.test(email)) {
        return res.status(400).json({ error: 'Insira um nome e um endereço de e-mail válidos.' });
      }
      const port = Number(env.EMAIL_PORT || 587);
      if (!['EMAIL_HOST', 'EMAIL_USER', 'EMAIL_PASS', 'RECIPIENT_EMAIL'].every(key => env[key]) || ![465, 587].includes(port)) {
        return res.status(503).json({ error: 'Contato temporariamente indisponível. Utilize o e-mail ou WhatsApp abaixo.' });
      }
      const transporter = createTransport({
        host: env.EMAIL_HOST, port, secure: port === 465, requireTLS: port === 587,
        auth: { user: env.EMAIL_USER, pass: env.EMAIL_PASS },
        tls: { rejectUnauthorized: true, minVersion: 'TLSv1.2' },
        connectionTimeout: 10000, greetingTimeout: 10000, socketTimeout: 15000,
        disableFileAccess: true, disableUrlAccess: true,
      });
      await transporter.sendMail({
        from: { name: 'Contato InovaTI', address: env.EMAIL_USER },
        to: env.RECIPIENT_EMAIL,
        replyTo: { name, address: email },
        subject: 'Nova mensagem pelo site InovaTI',
        text: `Nome: ${name}\nE-mail: ${email}\n\nMensagem:\n${message}`,
        disableFileAccess: true, disableUrlAccess: true,
      });
      return res.json({ message: 'Mensagem enviada com sucesso!' });
    } catch {
      console.error('Falha no envio do contato. Verifique o provedor SMTP.');
      return res.status(502).json({ error: 'Não foi possível enviar. Tente novamente ou utilize os outros canais abaixo.' });
    }
  });
  app.use((err, req, res, next) => {
    if (res.headersSent) return next(err);
    const status = err.type === 'entity.too.large' ? 413 : 400;
    res.status(status).json({ error: status === 413 ? 'Mensagem muito grande.' : 'JSON inválido.' });
  });
  return app;
}
module.exports = { createContactApp };
