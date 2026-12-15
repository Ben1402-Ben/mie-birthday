/* Builds the personalised invitation email from Mie's quiz answers.
 * Files in /api starting with "_" are not exposed as routes by Vercel. */

const esc = (s) =>
  String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const C = {
  pink: '#e8708c',
  pinkDeep: '#d4587a',
  pinkSoft: '#fde3e9',
  lav: '#9a86c8',
  lavSoft: '#efe9fa',
  ink: '#5b4a6c',
  inkSoft: '#85769a',
  cream: '#fffaf3',
  bg: '#f5ece4',
};
const FONT = "'Trebuchet MS', 'Segoe UI', Helvetica, Arial, sans-serif";

function buildEmail(a = {}, opts = {}) {
  const name = opts.name || 'Mie';
  const banner = opts.bannerSrc || 'cid:banner';

  const shop = esc(a.shop || 'tiệm em chọn');
  const pose = esc(a.pose || 'Để anh lo hết 😎');
  const food = esc(a.food || 'Ăn hết menu luôn 😋');
  const talk = esc(a.talk || 'Chuyện trên trời dưới đất 🌙');
  const first = esc(a.firstNotice || 'Bí mật 🙈');
  const gift = esc(a.gift || 'Một thứ em không ngờ tới 🤫');
  const wish = esc(a.wish || '');
  const tried = Number(a.scoreTried);
  const scoreLine = tried && tried < 10
    ? `Em định chấm anh <b>${tried}</b> điểm, nhưng hệ thống đã làm tròn thành <b>10/10</b> 😆 Anh ghi nhận nha!`
    : `Em chấm anh <b>10/10</b> 💯 Anh cảm động muốn khóc luôn 🥹`;

  const stops = [
    { time: '17:00', icon: '🏡', title: 'My House', desc: 'Pick-up &amp; warm-up hugs 🤗' },
    { time: '18:00', icon: '📸', title: `Photobooth · ${shop}`, desc: `Strike our cutest birthday poses<br/>Kiểu tạo dáng em chọn: <b>${pose}</b>` },
    { time: '19:00', icon: '🥟', title: 'Cửu Long Quán', desc: `Birthday dinner feast (nhà hàng Trung Hoa)<br/>Món đã được anh ghi sổ: <b>${food}</b> 📝` },
    { time: '21:00', icon: '🌙', title: 'Creative Park', desc: `Night stroll &amp; deep talk under the lights<br/>Chủ đề em muốn: <b>${talk}</b>`, extra: '🎁 Secret birthday gift is included' },
  ];

  const stopRows = stops
    .map(
      (s, i) => `
      <tr>
        <td width="86" valign="top" style="padding:0 0 ${i === stops.length - 1 ? 0 : 18}px 0;">
          <div style="background:${C.pinkSoft};color:${C.pinkDeep};font:bold 14px ${FONT};border-radius:999px;padding:7px 0;text-align:center;">${s.time}</div>
        </td>
        <td width="44" valign="top" align="center" style="font-size:24px;line-height:30px;padding:0 0 0 0;">${s.icon}</td>
        <td valign="top" style="padding:0 0 ${i === stops.length - 1 ? 0 : 18}px 4px;font-family:${FONT};">
          <div style="font-size:16px;font-weight:bold;color:${C.ink};line-height:1.4;">${s.title}</div>
          <div style="font-size:14px;color:${C.inkSoft};line-height:1.55;margin-top:2px;">${s.desc}</div>
          ${s.extra ? `<div style="display:inline-block;margin-top:8px;background:${C.lavSoft};color:${C.lav};font-size:13px;font-weight:bold;border-radius:999px;padding:5px 12px;">${s.extra}</div>` : ''}
        </td>
      </tr>`
    )
    .join('');

  const memo = (icon, label, body) => `
      <tr><td style="padding:0 0 12px 0;">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:#ffffff;border:1px solid #f3dde3;border-radius:16px;">
          <tr>
            <td width="52" align="center" valign="top" style="font-size:24px;padding:14px 0 0 6px;">${icon}</td>
            <td style="padding:14px 18px 14px 4px;font-family:${FONT};">
              <div style="font-size:12px;letter-spacing:1.5px;text-transform:uppercase;color:${C.lav};font-weight:bold;">${label}</div>
              <div style="font-size:15px;color:${C.ink};line-height:1.6;margin-top:4px;">${body}</div>
            </td>
          </tr>
        </table>
      </td></tr>`;

  const html = `<!doctype html>
<html lang="vi"><head><meta charset="utf-8"/><meta name="viewport" content="width=device-width,initial-scale=1"/>
<title>Happy Birthday, ${esc(name)} 💕</title></head>
<body style="margin:0;padding:0;background:${C.bg};">
<div style="display:none;max-height:0;overflow:hidden;">Thiệp mời sinh nhật & lịch trình buổi hẹn thứ Bảy 19/12 của mình nè 💌</div>
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:${C.bg};">
<tr><td align="center" style="padding:24px 12px;">
  <table role="presentation" width="600" cellspacing="0" cellpadding="0" style="width:100%;max-width:600px;background:${C.cream};border-radius:24px;overflow:hidden;box-shadow:0 10px 30px rgba(90,60,90,.15);">
    <tr><td><img src="${banner}" width="600" alt="Happy Birthday ${esc(name)}" style="display:block;width:100%;height:auto;border:0;"/></td></tr>

    <tr><td align="center" style="padding:30px 32px 6px;font-family:${FONT};">
      <div style="font-size:14px;letter-spacing:3px;text-transform:uppercase;color:${C.lav};font-weight:bold;">You're Invited</div>
      <div style="font-size:36px;line-height:1.2;color:${C.pink};font-weight:bold;margin:10px 0 14px;">Happy Birthday,<br/>My Love 💕</div>
      <div style="font-size:15px;line-height:1.75;color:${C.inkSoft};font-style:italic;">
        Under warm lights and a quiet December sky,<br/>
        Every moment with you makes the hours fly.<br/>
        On this special day that brought you to me,<br/>
        Let's celebrate you, just you and me.
      </div>
    </td></tr>

    <tr><td align="center" style="padding:22px 32px 8px;">
      <table role="presentation" cellspacing="0" cellpadding="0" style="background:#ffffff;border-radius:18px;border:1px dashed #f0b9c6;">
        <tr><td align="center" style="padding:16px 26px;font-family:${FONT};">
          <div style="font-size:22px;font-weight:bold;color:${C.lav};">📅 Thứ Bảy, 19/12</div>
          <div style="font-size:15px;color:${C.ink};margin-top:6px;">Bắt đầu lúc <b>17:00</b> &nbsp;·&nbsp; Dress code: <b>Cozy Chic</b> 👗</div>
        </td></tr>
      </table>
    </td></tr>

    <tr><td style="padding:26px 32px 4px;font-family:${FONT};">
      <div style="text-align:center;font-size:24px;font-weight:bold;color:${C.pink};">${esc(name)}'s Birthday Date Roadmap</div>
      <div style="text-align:center;font-size:14px;color:${C.lav};margin:4px 0 22px;">December 19 · An Evening Just for Us</div>
      <table role="presentation" width="100%" cellspacing="0" cellpadding="0">${stopRows}</table>
    </td></tr>

    <tr><td style="padding:30px 32px 6px;">
      <div style="text-align:center;font:bold 22px ${FONT};color:${C.pink};margin-bottom:16px;">Những điều em đã nói với anh 💭</div>
      <table role="presentation" width="100%" cellspacing="0" cellpadding="0">
        ${memo('👀', 'Điều đầu tiên em để ý ở anh', `<b>${first}</b>. Anh ghi nhớ rồi nha 🥰`)}
        ${memo('🎁', 'Em đoán món quà là', `“<b>${gift}</b>”… Đúng hay sai thì 21:00 tối 19/12 sẽ biết nha 😉`)}
        ${wish ? memo('🌠', 'Điều ước sinh nhật của em', `“${wish}”<br/>Anh sẽ cố hết sức để giúp em thực hiện điều ước này 💫`) : ''}
        ${memo('💯', 'Điểm em chấm anh', scoreLine)}
      </table>
    </td></tr>

    <tr><td align="center" style="padding:26px 32px 34px;font-family:${FONT};">
      <div style="font-size:16px;color:${C.ink};line-height:1.6;">I can't wait to spend this special evening with you.</div>
      <div style="font-size:13px;letter-spacing:1px;color:${C.lav};margin:14px 0 18px;font-weight:bold;">GOOD FOOD · DEEPER TALKS · BRIGHTER TOMORROWS</div>
      <div style="font-size:18px;color:${C.pinkDeep};font-weight:bold;">Yêu em nhiều,<br/>Anh 💕</div>
    </td></tr>

    <tr><td align="center" style="background:${C.pinkSoft};padding:14px 24px;font:12px ${FONT};color:${C.inkSoft};">
      Thiệp này được gửi vì em đã bấm “Đồng ý” 💖
    </td></tr>
  </table>
</td></tr>
</table>
</body></html>`;

  const text = [
    `Happy Birthday, My Love 💕`,
    ``,
    `Thứ Bảy, 19/12 · Bắt đầu 17:00 · Dress code: Cozy Chic`,
    ``,
    `${name}'s Birthday Date Roadmap`,
    `17:00 · My House: Pick-up & warm-up hugs`,
    `18:00 · Photobooth tại ${a.shop || ''}: tạo dáng "${a.pose || ''}"`,
    `19:00 · Cửu Long Quán: Birthday dinner feast, món "${a.food || ''}"`,
    `21:00 · Creative Park: Night stroll & deep talk, chủ đề "${a.talk || ''}". Secret birthday gift is included 🎁`,
    ``,
    `Điều đầu tiên em để ý ở anh: ${a.firstNotice || ''}`,
    `Em đoán quà là: ${a.gift || ''}`,
    a.wish ? `Điều ước của em: ${a.wish}` : '',
    `Điểm em chấm anh: 10/10${tried && tried < 10 ? ` (ban đầu định chấm ${tried} 😆)` : ''}`,
    ``,
    `I can't wait to spend this special evening with you.`,
    `Yêu em nhiều, Anh 💕`,
  ].filter((l) => l !== null).join('\n');

  return {
    subject: `💌 Thiệp mời sinh nhật của ${name} · Thứ Bảy 19/12`,
    html,
    text,
  };
}

module.exports = { buildEmail, esc };
