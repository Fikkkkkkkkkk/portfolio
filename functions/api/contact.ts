// Cloudflare Pages Function: POST /api/contact — the in-game mailbox form.
// Sends the message to Fikri's inbox through Resend (https://resend.com). The address is never in the site:
// set these in Cloudflare Pages > Settings > Environment variables (as secrets):
//   RESEND_API_KEY  — Resend API key
//   CONTACT_TO      — the inbox that receives messages
//   CONTACT_FROM    — a sender on a domain verified in Resend, e.g. "Portfolio <mailbox@fikkkkkkkkkk.site>"
// shortcut: no rate limiting beyond the honeypot; add a Cloudflare rate-limiting rule on /api/contact if spam shows up.

interface Env {
  RESEND_API_KEY?: string;
  CONTACT_TO?: string;
  CONTACT_FROM?: string;
}

const json = (status: number, body: object) =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });

export const onRequestPost = async ({ request, env }: { request: Request; env: Env }) => {
  let data: Record<string, unknown>;
  try {
    data = await request.json();
  } catch {
    return json(400, { error: 'Bad request.' });
  }
  const field = (k: string) => (typeof data[k] === 'string' ? (data[k] as string).trim() : '');
  const name = field('name').replace(/[\r\n]+/g, ' ');
  const email = field('email');
  const message = field('message');

  if (field('website')) return json(200, { ok: true }); // honeypot filled in: a bot, pretend it worked
  if (!name || name.length > 100) return json(400, { error: 'Please add your name (up to 100 characters).' });
  if (email.length > 200 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return json(400, { error: 'Please enter a valid email address.' });
  if (message.length < 10 || message.length > 4000) return json(400, { error: 'The message should be 10 to 4000 characters.' });
  if (!env.RESEND_API_KEY || !env.CONTACT_TO || !env.CONTACT_FROM) return json(503, { error: 'The mailbox is not set up yet.' });

  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${env.RESEND_API_KEY}`, 'content-type': 'application/json' },
    body: JSON.stringify({
      from: env.CONTACT_FROM,
      to: [env.CONTACT_TO],
      reply_to: email,
      subject: `Portfolio mailbox: message from ${name}`,
      text: `From: ${name} <${email}>\n\n${message}`,
    }),
  });
  if (!res.ok) return json(502, { error: "Couldn't send right now — please try again later." });
  return json(200, { ok: true });
};
