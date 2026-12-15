/* POST /api/send  { email, answers }
 * Sends the personalised invitation from your Gmail via an App Password.
 * Env vars (set in Vercel → Project → Settings → Environment Variables):
 *   GMAIL_USER          your Gmail address
 *   GMAIL_APP_PASSWORD  16-char App Password (https://myaccount.google.com/apppasswords)
 *   SENDER_NAME         optional display name (default "Anh 💌")
 *   NOTIFY_SELF         optional, "false" to stop BCC-ing yourself
 */
const path = require('path');
const fs = require('fs');
const nodemailer = require('nodemailer');
const { buildEmail } = require('./_email');

const FIELDS = ['firstNotice', 'shop', 'pose', 'food', 'talk', 'gift', 'wish', 'score', 'scoreTried'];
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

function clean(answers) {
  const out = {};
  for (const k of FIELDS) {
    if (answers && answers[k] != null) out[k] = String(answers[k]).slice(0, 300).trim();
  }
  return out;
}

module.exports = async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ ok: false, error: 'Method not allowed' });
  }

  let body = req.body;
  if (typeof body === 'string') {
    try { body = JSON.parse(body); } catch { body = {}; }
  }
  const email = String(body?.email || '').trim();
  if (!EMAIL_RE.test(email) || email.length > 200) {
    return res.status(400).json({ ok: false, error: 'Email không hợp lệ' });
  }
  const answers = clean(body?.answers);
  const { subject, html, text } = buildEmail(answers);

  const bannerPath = path.join(process.cwd(), 'assets', 'email', 'welcome_banner.jpg');
  const attachments = fs.existsSync(bannerPath)
    ? [{ filename: 'happy-birthday.jpg', path: bannerPath, cid: 'banner' }]
    : [];

  const user = process.env.GMAIL_USER;
  const pass = process.env.GMAIL_APP_PASSWORD;

  if (!user || !pass) {
    // Local testing without credentials: write the email to disk instead of sending.
    if (process.env.DRY_RUN === '1') {
      const outDir = path.join(process.cwd(), 'preview');
      fs.mkdirSync(outDir, { recursive: true });
      fs.writeFileSync(path.join(outDir, 'last-email.html'), html.replace('cid:banner', '../assets/email/welcome_banner.jpg'));
      fs.writeFileSync(path.join(outDir, 'last-email.json'), JSON.stringify({ to: email, subject, answers }, null, 2));
      return res.status(200).json({ ok: true, dryRun: true });
    }
    return res.status(500).json({ ok: false, error: 'Server chưa cấu hình Gmail' });
  }

  try {
    const transporter = nodemailer.createTransport({
      service: 'gmail',
      auth: { user, pass: pass.replace(/\s+/g, '') },
    });
    await transporter.sendMail({
      from: { name: process.env.SENDER_NAME || 'Anh 💌', address: user },
      to: email,
      bcc: process.env.NOTIFY_SELF === 'false' ? undefined : user,
      replyTo: user,
      subject,
      html,
      text,
      attachments,
    });
    return res.status(200).json({ ok: true });
  } catch (err) {
    console.error('sendMail failed:', err);
    return res.status(502).json({ ok: false, error: 'Không gửi được email' });
  }
};
