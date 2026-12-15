(function () {
  const NAME = 'Mie';

  // ---------- Scenes (painted backgrounds + particle mood) ----------
  const SCENES = {
    welcome:    { pos: '66% 50%', fx: { petal: 38 } },
    sky:        { pos: '62% 50%', fx: { fluff: 34, petal: 8 } },
    photobooth: { pos: '72% 50%', fx: { sparkle: 30, petal: 6 } },
    restaurant: { pos: '45% 60%', fx: { ember: 34 } },
    park:       { pos: '60% 50%', fx: { firefly: 46 } },
    gift:       { pos: '64% 55%', fx: { sparkle: 44 } },
    stars:      { pos: '45% 40%', fx: { firefly: 26 }, shooting: true },
    final:      { pos: '50% 45%', fx: { petal: 30, heart: 12 } },
  };

  // ---------- Quiz ----------
  const STEPS = [
    { id: 'welcome', scene: 'welcome', type: 'intro' },
    {
      id: 'firstNotice', scene: 'sky', type: 'choice',
      q: 'Điều đầu tiên em để ý ở anh là gì?',
      options: ['Nụ cười 😊', 'Đôi mắt 👀', 'Sự hài hước 🤭', 'Bí mật, không nói đâu 🙈'],
    },
    {
      id: 'shop', scene: 'photobooth', type: 'text',
      q: 'Hôm hẹn mình đi chụp photobooth ở tiệm nào nè? 📸',
      placeholder: 'Nhập tên tiệm photobooth em thích…',
      hint: 'Em chọn tiệm nào, anh chở em tới tiệm đó 🛵',
      max: 80,
    },
    {
      id: 'pose', scene: 'photobooth', type: 'choice',
      q: (a) => `Ở ${a.shop ? '“' + esc(a.shop) + '”' : 'tiệm photobooth'}, em muốn tạo dáng kiểu gì nhất?`,
      options: ['Bắn tim 🫶', 'Mặt xấu cực mạnh 🤪', 'Hôn má bất ngờ 😘', 'Để anh lo hết 😎'],
    },
    {
      id: 'food', scene: 'restaurant', type: 'choice',
      q: 'Ăn món gì ở Cửu Long Quán thì em mới chịu về? 🥢',
      options: ['Há cảo / dimsum 🥟', 'Vịt quay 🦆', 'Mì xào 🍜', 'Ăn hết menu luôn 😋'],
    },
    {
      id: 'talk', scene: 'park', type: 'choice',
      q: 'Đi dạo ở Creative Park, em muốn mình nói chuyện về gì?',
      options: ['Kế hoạch tương lai 🌟', 'Kỷ niệm đã qua 💭', 'Chuyện trên trời dưới đất 🌙', 'Không cần nói, nắm tay là đủ 🤝'],
    },
    {
      id: 'gift', scene: 'gift', type: 'choice', other: true,
      q: 'Em đoán món quà tối nay là gì kaka 🎁',
      options: ['Gấu bông 🧸', 'Trang sức 💍', 'Hoa 💐', 'Một thứ em không ngờ tới 🤫'],
    },
    {
      id: 'wish', scene: 'stars', type: 'text', multiline: true,
      q: 'Sinh nhật năm nay em ước điều gì? 🌠',
      placeholder: 'Thì thầm điều ước vào đây nha… anh hứa giữ bí mật 🤫',
      max: 300,
    },
    { id: 'score', scene: 'welcome', type: 'score', q: 'Chấm điểm người yêu em hôm nay đi 😏' },
    { id: 'yes', scene: 'final', type: 'yesno', q: 'Vậy… em có đồng ý đi hẹn sinh nhật với anh không? 💌' },
    { id: 'email', scene: 'final', type: 'email' },
    { id: 'done', scene: 'final', type: 'done' },
  ];
  const QUESTION_COUNT = STEPS.filter((s) => !['intro', 'email', 'done'].includes(s.type)).length;

  const answers = {};
  let index = 0;
  let busy = false;

  const $ = (sel, root = document) => root.querySelector(sel);
  const card = $('#card');
  const scenesEl = $('#scenes');
  const musicBtn = $('#musicToggle');

  function esc(s) {
    return String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }

  // ---------- Scene layers ----------
  const sceneNodes = {};
  for (const [key, cfg] of Object.entries(SCENES)) {
    const el = document.createElement('div');
    el.className = 'scene';
    el.innerHTML = `<div class="img" style="background-image:url('/assets/scenes/${key}.webp');background-position:${cfg.pos}"></div>`;
    scenesEl.appendChild(el);
    sceneNodes[key] = el;
  }
  let currentScene = null;
  function setScene(key) {
    if (key === currentScene) return;
    if (currentScene) sceneNodes[currentScene].classList.remove('active');
    // restart the "dolly-in" on the new scene
    const n = sceneNodes[key];
    n.classList.remove('active'); void n.offsetWidth; n.classList.add('active');
    currentScene = key;
    FX.setScene(SCENES[key]);
  }

  // ---------- Rendering ----------
  function progressDots() {
    const qi = index; // steps 1..QUESTION_COUNT are questions
    let html = '<div class="progress">';
    for (let i = 1; i <= QUESTION_COUNT; i++) html += `<i class="${i < qi ? 'done' : i === qi ? 'now' : ''}"></i>`;
    return html + '</div>';
  }
  const backBtn = () => (index > 1 && index <= QUESTION_COUNT ? '<button class="back" data-back>‹ Quay lại</button>' : '');
  const decos = (a = '🌸', b = '✨', c = '🍃', d = '💗') =>
    `<span class="deco tl">${a}</span><span class="deco tr">${b}</span><span class="deco bl">${c}</span><span class="deco br">${d}</span>`;

  function view(step) {
    const raw = typeof step.q === 'function' ? step.q(answers) : step.q;
    const q = raw ? raw.replace(/ (\S+)$/, '\u00a0$1') : raw;
    switch (step.type) {
      case 'intro':
        return `${decos()}
          <div class="kicker">Có thư cho em nè</div>
          <h1>Hi ${NAME} 💕</h1>
          <p class="sub">Anh có vài câu hỏi nhỏ muốn hỏi em.<br/>Trả lời thật lòng nha, có quà đó ✨</p>
          <button class="btn primary big pulse" data-start>Bắt đầu ✨</button>
          <p class="small">🎧 Bật âm thanh lên để nghe nhạc nha</p>`;

      case 'choice': {
        const sel = answers[step.id];
        const isOther = step.other && sel && !step.options.includes(sel);
        return `${backBtn()}${progressDots()}
          <div class="kicker">Câu ${index}/${QUESTION_COUNT}</div>
          <h2>${q}</h2>
          <div class="options">
            ${step.options.map((o) => `<button class="opt ${sel === o ? 'selected' : ''}" data-opt="${esc(o)}">${esc(o).replace(/ (\S+)$/, '&nbsp;$1')}</button>`).join('')}
            ${step.other ? `<button class="opt other ${isOther ? 'selected' : ''}" data-other>Ý khác ✍️</button>
              <div class="other-wrap ${isOther ? 'show' : ''}">
                <input class="field" id="otherInput" maxlength="120" placeholder="Em đoán là…" value="${isOther ? esc(sel) : ''}" />
                <div class="row"><button class="btn primary" data-other-next>Chốt đáp án 🎯</button></div>
              </div>` : ''}
          </div>`;
      }

      case 'text': {
        const v = answers[step.id] || '';
        const input = step.multiline
          ? `<textarea class="field" id="textInput" maxlength="${step.max}" placeholder="${esc(step.placeholder)}">${esc(v)}</textarea>`
          : `<input class="field" id="textInput" maxlength="${step.max}" placeholder="${esc(step.placeholder)}" value="${esc(v)}" autocomplete="off" />`;
        return `${backBtn()}${progressDots()}
          <div class="kicker">Câu ${index}/${QUESTION_COUNT}</div>
          <h2>${q}</h2>
          ${input}
          ${step.hint ? `<p class="hint">${step.hint}</p>` : ''}
          <div class="row"><button class="btn primary" data-text-next ${v.trim() ? '' : 'disabled'}>Tiếp ✨</button></div>`;
      }

      case 'score':
        return `${backBtn()}${progressDots()}
          <div class="kicker">Câu ${index}/${QUESTION_COUNT}</div>
          <h2>${q}</h2>
          <div class="score-value" id="scoreVal">5</div>
          <input type="range" min="1" max="10" step="1" value="5" id="score" aria-label="Điểm" />
          <div class="scale-labels"><span>1</span><span>10</span></div>
          <div class="score-msg" id="scoreMsg">Kéo trái tim để chấm điểm nha…</div>
          <div class="row"><button class="btn primary" data-score-next disabled>Tiếp ✨</button></div>`;

      case 'yesno':
        return `${decos('💌', '🌙', '🌸', '✨')}${backBtn()}${progressDots()}
          <div class="kicker">Câu cuối cùng</div>
          <h2>${q}</h2>
          <p class="sub" style="margin-bottom:0">Thứ Bảy, 19/12 · bắt đầu lúc 17:00 · Dress code: Cozy Chic</p>
          <div class="yesno">
            <button class="btn primary big yes" data-yes>Đồng ý 💖</button>
            <button class="btn no" data-no>Không</button>
          </div>
          <div class="no-msg" id="noMsg"></div>`;

      case 'email':
        return `${decos('💌', '🕊️', '🌸', '✨')}
          <div class="envelope">💌</div>
          <h2>Yay! Anh biết mà 🥰</h2>
          <p class="sub">Để anh gửi thiệp mời và lịch trình buổi hẹn qua email cho em nhé.</p>
          <input class="field" id="emailInput" type="email" inputmode="email" autocomplete="email" placeholder="email.cua.em@gmail.com" value="${esc(answers.email || '')}" />
          <div class="error" id="emailErr"></div>
          <div class="row"><button class="btn primary big" data-send>Gửi thiệp cho em 💌</button></div>`;

      case 'done':
        return `${decos('🎉', '💖', '🌸', '✨')}
          <div class="envelope">💌</div>
          <h2>Thiệp đã bay tới hộp thư của em rồi!</h2>
          <p class="sub" style="margin-bottom:6px">Hẹn em <b>17:00, thứ Bảy 19/12</b> nha. Dress code: <b>Cozy Chic</b> ✨</p>
          <ul class="roadmap">
            <li><span class="t">17:00</span><span class="d"><b>My House</b> · Pick-up & warm-up hugs 🤗</span></li>
            <li><span class="t">18:00</span><span class="d"><b>Photobooth</b> · ${esc(answers.shop || '')}</span></li>
            <li><span class="t">19:00</span><span class="d"><b>Cửu Long Quán</b> · Birthday dinner feast 🥟</span></li>
            <li><span class="t">21:00</span><span class="d"><b>Creative Park</b> · Night stroll & deep talk 🌙<br/>🎁 Secret birthday gift is included</span></li>
          </ul>
          <p class="small">Không thấy thư thì em xem trong mục Spam / Quảng cáo nha 💕</p>`;
    }
  }

  function render(dir = 1) {
    const step = STEPS[index];
    setScene(step.scene);
    removeFlyingNo();
    card.classList.add('leave');
    setTimeout(() => {
      card.innerHTML = view(step);
      card.scrollTop = 0;
      card.classList.remove('leave');
      card.classList.add('enter');
      void card.offsetWidth;
      card.classList.remove('enter');
      bind(step);
      busy = false;
    }, index === 0 && !card.innerHTML ? 0 : 360);
  }

  function next() { if (index < STEPS.length - 1) { index++; render(1); } }
  function back() { if (index > 1) { index--; render(-1); } }

  function centerOf(el) {
    const r = el.getBoundingClientRect();
    return [r.left + r.width / 2, r.top + r.height / 2];
  }

  // ---------- Interactions ----------
  function bind(step) {
    const b = $('[data-back]', card);
    if (b) b.onclick = back;

    if (step.type === 'intro') {
      $('[data-start]', card).onclick = (e) => {
        Music.start();
        musicBtn.classList.add('show', 'playing');
        FX.burst(e.clientX, e.clientY, 26);
        next();
      };
    }

    if (step.type === 'choice') {
      card.querySelectorAll('[data-opt]').forEach((btn) => {
        btn.onclick = (e) => {
          if (busy) return;
          busy = true;
          card.querySelectorAll('.opt').forEach((o) => o.classList.remove('selected'));
          btn.classList.add('selected');
          answers[step.id] = btn.dataset.opt;
          FX.burst(e.clientX || centerOf(btn)[0], e.clientY || centerOf(btn)[1], 16, 6);
          setTimeout(next, 520);
        };
      });
      const other = $('[data-other]', card);
      if (other) {
        const wrap = $('.other-wrap', card);
        const input = $('#otherInput', card);
        other.onclick = () => {
          card.querySelectorAll('.opt').forEach((o) => o.classList.remove('selected'));
          other.classList.add('selected');
          wrap.classList.add('show');
          input.focus();
        };
        const submit = () => {
          const v = input.value.trim();
          if (!v) { input.focus(); return; }
          answers[step.id] = v;
          FX.burst(...centerOf(input), 16, 6);
          setTimeout(next, 400);
        };
        $('[data-other-next]', card).onclick = submit;
        input.onkeydown = (e) => { if (e.key === 'Enter') submit(); };
      }
    }

    if (step.type === 'text') {
      const input = $('#textInput', card);
      const btn = $('[data-text-next]', card);
      input.oninput = () => { btn.disabled = !input.value.trim(); };
      const submit = () => {
        const v = input.value.trim();
        if (!v) return;
        answers[step.id] = v;
        FX.burst(...centerOf(btn), 16, 6);
        next();
      };
      btn.onclick = submit;
      input.onkeydown = (e) => { if (e.key === 'Enter' && !step.multiline) submit(); };
      setTimeout(() => { if (window.innerWidth > 700) input.focus(); }, 400);
    }

    if (step.type === 'score') bindScore();
    if (step.type === 'yesno') bindYesNo();
    if (step.type === 'email') bindEmail();
    if (step.type === 'done') setTimeout(() => FX.celebrate(5), 300);
  }

  // Whatever she picks, the score gets "rounded up" to 10 😆
  function bindScore() {
    const range = $('#score', card), val = $('#scoreVal', card), msg = $('#scoreMsg', card), btn = $('[data-score-next]', card);
    let tried = null, animating = false;
    const lines = (v) => (v <= 3 ? 'Ơ kìa?! 😳' : v <= 6 ? 'Hmm… anh buồn á 🥺' : v <= 9 ? 'Gần đúng rồi đó… 🤏' : 'Chuẩn không cần chỉnh 💯');
    const show = (v) => {
      val.textContent = v; val.classList.add('bump'); setTimeout(() => val.classList.remove('bump'), 140);
      range.style.setProperty('--p', ((v - 1) / 9) * 100 + '%');
    };
    show(5);
    range.oninput = () => { if (animating) return; show(range.value); msg.textContent = lines(+range.value); };
    let finished = false;
    const release = () => {
      if (animating || finished) return;
      const v = +range.value;
      if (tried === null) tried = v;
      if (v >= 10) {
        msg.textContent = tried < 10 ? 'Đúng rồi, phải vậy chứ 😌💯' : 'Biết ngay mà 😆💯';
        finish();
        return;
      }
      animating = true;
      msg.textContent = 'Hệ thống đang tự động làm tròn… 🤖';
      let cur = v;
      const iv = setInterval(() => {
        cur++; range.value = cur; show(cur);
        if (cur >= 10) {
          clearInterval(iv); animating = false;
          msg.textContent = `Em định chấm ${tried} hả? Hệ thống làm tròn lên 10 rồi nha 😌`;
          finish();
        }
      }, 140);
    };
    const finish = () => {
      finished = true;
      answers.score = 10;
      answers.scoreTried = tried;
      btn.disabled = false;
      FX.burst(...centerOf(val), 22, 7);
    };
    range.addEventListener('change', release);
    btn.onclick = next;
  }

  // ---------- The famous runaway "Không" button ----------
  const NO_TEXTS = ['Không', 'Chắc chưa? 🤨', 'Nghĩ lại đi mà 🥺', 'Bấm nhầm rồi kìa', 'Không được đâu 😤', 'Thôi mà 🥹', 'Hong cho chọn 🙅', 'Đuổi theo mệt hông? 😝'];
  const NO_MSGS = ['', 'Ơ, nút đó bị lỗi rồi 🤭', 'Nút "Không" đang nghỉ phép 🏖️', 'Bấm nút hồng đi mà 👉💖', 'Anh buồn đó nha 🥺', 'Thêm vài lần nữa là nó thành "Có" luôn 😏'];
  let flyingNo = null;
  function removeFlyingNo() { if (flyingNo) { flyingNo.remove(); flyingNo = null; } }

  function bindYesNo() {
    const yes = $('[data-yes]', card), no = $('[data-no]', card), msg = $('#noMsg', card);
    let dodges = 0;

    const sayYes = (e) => {
      const [x, y] = e && e.clientX ? [e.clientX, e.clientY] : centerOf(yes);
      FX.burst(x, y, 60, 13);
      FX.celebrate(2);
      removeFlyingNo();
      answers.yes = true;
      setTimeout(next, 900);
    };
    yes.onclick = sayYes;

    let lastDodge = 0;
    const dodge = (e) => {
      if (e) { e.preventDefault(); e.stopPropagation(); }
      const now = performance.now();
      if (now - lastDodge < 300) return;
      lastDodge = now;
      dodges++;
      if (dodges >= 9) {
        // gives up and becomes a second "yes"
        no.textContent = 'Thôi được rồi… Có! 💖';
        no.classList.remove('no'); no.classList.add('primary');
        no.onclick = sayYes;
        no.onpointerenter = no.onpointerdown = no.ontouchstart = null;
        msg.textContent = 'Nút "Không" đã đầu hàng 🏳️😆';
        return;
      }
      if (!no.classList.contains('flying')) {
        const r = no.getBoundingClientRect();
        no.style.left = r.left + 'px'; no.style.top = r.top + 'px';
        document.body.appendChild(no);
        no.classList.add('flying');
        flyingNo = no;
        void no.offsetWidth;
      }
      no.textContent = NO_TEXTS[dodges % NO_TEXTS.length];
      msg.textContent = NO_MSGS[Math.min(dodges, NO_MSGS.length - 1)];
      yes.style.transform = `scale(${Math.min(1 + dodges * 0.1, 1.7)})`;

      const nr = no.getBoundingClientRect();
      const yr = yes.getBoundingClientRect();
      const pad = 14;
      let x, y, tries = 0;
      do {
        x = pad + Math.random() * (window.innerWidth - nr.width - pad * 2);
        y = pad + 60 + Math.random() * (window.innerHeight - nr.height - pad * 2 - 60);
        tries++;
      } while (tries < 40 && (
        (x < yr.right + 20 && x + nr.width > yr.left - 20 && y < yr.bottom + 20 && y + nr.height > yr.top - 20) ||
        Math.hypot(x - nr.left, y - nr.top) < 120
      ));
      no.style.left = x + 'px';
      no.style.top = y + 'px';
    };
    no.onpointerenter = (e) => { if (e.pointerType === 'mouse') dodge(e); };
    no.onpointerdown = dodge;
    no.onclick = dodge;
  }

  // ---------- Email ----------
  function bindEmail() {
    const input = $('#emailInput', card), btn = $('[data-send]', card), err = $('#emailErr', card);
    setTimeout(() => { if (window.innerWidth > 700) input.focus(); }, 400);
    const send = async () => {
      const email = input.value.trim();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
        err.textContent = 'Email chưa đúng rồi nè, em kiểm tra lại nha 🥺';
        input.focus();
        return;
      }
      err.textContent = '';
      answers.email = email;
      btn.disabled = true;
      btn.innerHTML = 'Đang gửi thư <span class="spinner-dots"></span> 🕊️';
      try {
        const res = await fetch('/api/send', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email, answers }),
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok || !data.ok) throw new Error(data.error || 'Gửi thất bại');
        FX.burst(...centerOf(btn), 40, 10);
        next();
      } catch (e) {
        err.textContent = 'Ối, thư bị lạc đường rồi 😢 Em thử lại giúp anh nha. (' + e.message + ')';
        btn.disabled = false;
        btn.textContent = 'Gửi lại 💌';
      }
    };
    btn.onclick = send;
    input.onkeydown = (e) => { if (e.key === 'Enter') send(); };
  }

  // ---------- Music toggle ----------
  musicBtn.onclick = () => {
    const on = Music.toggle();
    musicBtn.classList.toggle('muted', !on);
    musicBtn.classList.toggle('playing', on);
  };

  // ---------- Boot: preload scenes, then reveal ----------
  function preload(src) {
    return new Promise((res) => { const i = new Image(); i.onload = i.onerror = res; i.src = src; });
  }
  const first = preload('/assets/scenes/welcome.webp');
  Promise.race([first, new Promise((r) => setTimeout(r, 4000))]).then(() => {
    render();
    setTimeout(() => $('#loader').classList.add('hide'), 250);
    Object.keys(SCENES).filter((k) => k !== 'welcome').forEach((k) => preload(`/assets/scenes/${k}.webp`));
  });
})();
