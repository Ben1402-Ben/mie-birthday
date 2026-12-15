/* Particle + parallax engine: gives the painted 2D scenes depth and motion.
 * Particles live at different depths (z). Small z = far away (behind the card,
 * slow, small, moves little with the pointer); big z = close (in front of the
 * card, larger, blurrier, moves a lot with the pointer). */
(function () {
  const back = document.getElementById('fx-back');
  const front = document.getElementById('fx-front');
  const bctx = back.getContext('2d');
  const fctx = front.getContext('2d');
  const scenesEl = document.getElementById('scenes');
  const tiltEl = document.getElementById('cardTilt');
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  let W = 0, H = 0, DPR = 1;
  function resize() {
    DPR = Math.min(window.devicePixelRatio || 1, 2);
    W = window.innerWidth; H = window.innerHeight;
    for (const c of [back, front]) {
      c.width = W * DPR; c.height = H * DPR;
    }
    bctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    fctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  }
  window.addEventListener('resize', resize);
  resize();

  // ---------- pointer / tilt parallax ----------
  let tx = 0, ty = 0, px = 0, py = 0;
  window.addEventListener('pointermove', (e) => {
    tx = (e.clientX / W) * 2 - 1;
    ty = (e.clientY / H) * 2 - 1;
  }, { passive: true });
  window.addEventListener('deviceorientation', (e) => {
    if (e.gamma == null) return;
    tx = Math.max(-1, Math.min(1, e.gamma / 25));
    ty = Math.max(-1, Math.min(1, (e.beta - 45) / 25));
  }, { passive: true });

  // ---------- particles ----------
  const rand = (a, b) => a + Math.random() * (b - a);
  const PETAL_COLORS = ['#f9c6d3', '#f7b3c4', '#fbd9e2', '#f4a6b9', '#ffe1ea'];
  const HEART_COLORS = ['#f58aa4', '#ee6f8e', '#f9b0c2', '#c9a7ee'];
  let particles = [];
  let targets = {};
  let shooting = false, shootTimer = 0, stars = [];

  function make(type, opts = {}) {
    const z = opts.z ?? (Math.random() < 0.18 ? rand(1.05, 1.6) : rand(0.35, 0.95));
    const p = { type, z, life: 0, alpha: 0, dying: false, rot: rand(0, Math.PI * 2), vr: rand(-0.02, 0.02), t: rand(0, 1000) };
    p.x = opts.x ?? rand(-0.1, 1.1) * W;
    p.y = opts.y ?? rand(-0.1, 1.1) * H;
    switch (type) {
      case 'petal':
        p.size = rand(5, 9) * z; p.vx = rand(0.25, 0.8) * z; p.vy = rand(0.35, 0.9) * z;
        p.color = PETAL_COLORS[(Math.random() * PETAL_COLORS.length) | 0];
        if (opts.y == null && Math.random() < 0.5) p.y = rand(-0.2, 0) * H;
        break;
      case 'fluff':
        p.size = rand(2, 4) * z; p.vx = rand(0.6, 1.4) * z; p.vy = rand(-0.15, 0.15);
        break;
      case 'firefly':
        p.size = rand(1.6, 3) * z; p.vx = rand(-0.25, 0.25); p.vy = rand(-0.25, 0.1);
        p.y = opts.y ?? rand(0.35, 1) * H;
        break;
      case 'sparkle':
        p.size = rand(2, 5) * z; p.vx = rand(-0.1, 0.1); p.vy = rand(-0.35, -0.08);
        break;
      case 'ember':
        p.size = rand(1.5, 3.2) * z; p.vx = rand(-0.15, 0.15); p.vy = rand(-0.5, -0.15);
        p.y = opts.y ?? rand(0.3, 1.1) * H;
        break;
      case 'heart':
        p.size = rand(7, 13) * z; p.vx = rand(-0.2, 0.2); p.vy = rand(-0.7, -0.3) * z;
        p.color = HEART_COLORS[(Math.random() * HEART_COLORS.length) | 0];
        if (opts.y == null) p.y = rand(0.6, 1.15) * H;
        break;
      case 'burst': {
        const a = rand(0, Math.PI * 2), s = rand(3, opts.power || 9);
        p.vx = Math.cos(a) * s; p.vy = Math.sin(a) * s - rand(2, 5);
        p.size = rand(6, 12); p.z = 1.2;
        p.shape = Math.random() < 0.6 ? 'heart' : 'petal';
        p.color = (p.shape === 'heart' ? HEART_COLORS : PETAL_COLORS)[(Math.random() * 4) | 0];
        p.maxLife = rand(70, 120);
        break;
      }
    }
    return p;
  }

  function setScene(cfg) {
    targets = Object.assign({}, cfg.fx || {});
    if (reduced) for (const k in targets) targets[k] = Math.ceil(targets[k] / 4);
    if (W < 600) for (const k in targets) targets[k] = Math.ceil(targets[k] * 0.65);
    shooting = !!cfg.shooting;
    // let particles that don't belong to the new scene fade away
    const counts = {};
    for (const p of particles) {
      if (p.type === 'burst') continue;
      counts[p.type] = (counts[p.type] || 0) + 1;
      if (counts[p.type] > (targets[p.type] || 0)) p.dying = true;
    }
  }

  function burst(x, y, n = 24, power) {
    for (let i = 0; i < n; i++) particles.push(make('burst', { x, y, power }));
  }

  function celebrate(seconds = 4) {
    const end = performance.now() + seconds * 1000;
    (function loop() {
      burst(rand(0.1, 0.9) * W, rand(0.15, 0.6) * H, 18, 8);
      if (performance.now() < end) setTimeout(loop, 380);
    })();
  }

  // ---------- drawing ----------
  function drawHeart(ctx, s) {
    ctx.beginPath();
    ctx.moveTo(0, s * 0.35);
    ctx.bezierCurveTo(-s, -s * 0.35, -s * 0.45, -s * 1.05, 0, -s * 0.45);
    ctx.bezierCurveTo(s * 0.45, -s * 1.05, s, -s * 0.35, 0, s * 0.35);
    ctx.fill();
  }
  function drawPetal(ctx, s) {
    ctx.beginPath();
    ctx.ellipse(0, 0, s, s * 0.55, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  function drawSparkle(ctx, s) {
    ctx.beginPath();
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2;
      ctx.lineTo(Math.cos(a) * s * 2, Math.sin(a) * s * 2);
      ctx.lineTo(Math.cos(a + Math.PI / 4) * s * 0.45, Math.sin(a + Math.PI / 4) * s * 0.45);
    }
    ctx.closePath();
    ctx.fill();
  }
  function glow(ctx, r, color) {
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, r);
    g.addColorStop(0, color);
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill();
  }

  function spawnShootingStar() {
    stars.push({ x: rand(0.1, 0.9) * W, y: rand(0.02, 0.3) * H, vx: rand(-9, -6), vy: rand(2.5, 4), life: 0, max: rand(45, 70) });
  }

  let last = performance.now();
  function frame(now) {
    const dt = Math.min(3, (now - last) / 16.67); last = now;
    // smooth parallax + gentle autonomous sway so it always feels alive
    const sway = Math.sin(now / 4200) * 0.18;
    px += (tx + sway - px) * 0.05;
    py += (ty + Math.cos(now / 5100) * 0.12 - py) * 0.05;
    scenesEl.style.transform = `translate3d(${-px * 22}px, ${-py * 14}px, 0)`;
    tiltEl.style.transform = `rotateY(${px * 4}deg) rotateX(${-py * 3}deg) translateZ(0)`;

    // top up particle counts
    const counts = {};
    for (const p of particles) if (!p.dying && p.type !== 'burst') counts[p.type] = (counts[p.type] || 0) + 1;
    for (const k in targets) {
      let need = targets[k] - (counts[k] || 0);
      while (need-- > 0 && Math.random() < 0.25) particles.push(make(k));
    }

    bctx.clearRect(0, 0, W, H);
    fctx.clearRect(0, 0, W, H);

    if (shooting) {
      shootTimer -= dt;
      if (shootTimer <= 0) { spawnShootingStar(); shootTimer = rand(80, 200); }
    }
    stars = stars.filter((s) => {
      s.life += dt; s.x += s.vx * dt; s.y += s.vy * dt;
      const a = Math.sin((s.life / s.max) * Math.PI);
      const grad = bctx.createLinearGradient(s.x, s.y, s.x - s.vx * 14, s.y - s.vy * 14);
      grad.addColorStop(0, `rgba(255,255,240,${a})`);
      grad.addColorStop(1, 'rgba(255,255,240,0)');
      bctx.strokeStyle = grad; bctx.lineWidth = 2; bctx.lineCap = 'round';
      bctx.beginPath(); bctx.moveTo(s.x, s.y); bctx.lineTo(s.x - s.vx * 14, s.y - s.vy * 14); bctx.stroke();
      return s.life < s.max;
    });

    const next = [];
    for (const p of particles) {
      p.life += dt; p.t += dt;
      const ctx = p.z > 1 ? fctx : bctx;
      if (p.type === 'burst') {
        p.vy += 0.18 * dt; p.vx *= 0.985; p.x += p.vx * dt; p.y += p.vy * dt; p.rot += 0.08 * dt;
        p.alpha = 1 - p.life / p.maxLife;
        if (p.alpha <= 0) continue;
      } else {
        const wob = Math.sin(p.t / 40) ;
        switch (p.type) {
          case 'petal': p.x += (p.vx + wob * 0.4 * p.z) * dt; p.y += p.vy * dt; p.rot += p.vr * dt * 2; break;
          case 'fluff': p.x += p.vx * dt; p.y += (p.vy + wob * 0.3) * dt; break;
          case 'firefly': p.x += (p.vx + Math.sin(p.t / 55) * 0.35) * dt; p.y += (p.vy + Math.cos(p.t / 70) * 0.25) * dt; break;
          case 'sparkle': p.x += (p.vx + wob * 0.15) * dt; p.y += p.vy * dt; break;
          case 'ember': p.x += (p.vx + wob * 0.25) * dt; p.y += p.vy * dt; break;
          case 'heart': p.x += (p.vx + wob * 0.5) * dt; p.y += p.vy * dt; break;
        }
        const target = p.dying ? 0 : 1;
        p.alpha += (target - p.alpha) * 0.03 * dt;
        if (p.dying && p.alpha < 0.02) continue;
        // recycle when off-screen
        const m = 40;
        if (p.x > W + m || p.x < -m || p.y > H + m || p.y < -m * 2) {
          if (p.dying) continue;
          Object.assign(p, make(p.type, { z: p.z }));
          if (p.type === 'petal') { p.x = Math.random() < 0.5 ? rand(-0.2, 0.9) * W : -m; p.y = p.x < 0 ? rand(0, 0.7) * H : -m; }
          else if (p.type === 'fluff') { p.x = -m; p.y = rand(0.05, 0.9) * H; }
          else if (p.type === 'sparkle' || p.type === 'ember' || p.type === 'heart') { p.y = H + m * 0.9; p.x = rand(0, W); }
          p.alpha = 0;
        }
      }

      // parallax offset grows with depth
      const ox = -px * 30 * p.z, oy = -py * 18 * p.z;
      ctx.save();
      ctx.translate(p.x + ox, p.y + oy);
      ctx.globalAlpha = Math.max(0, Math.min(1, p.alpha));
      if (p.z > 1.25 && p.type !== 'burst') ctx.filter = 'blur(1.5px)';
      switch (p.type === 'burst' ? p.shape : p.type) {
        case 'petal':
          ctx.rotate(p.rot); ctx.fillStyle = p.color || '#f9c6d3'; drawPetal(ctx, p.size); break;
        case 'heart':
          ctx.rotate(Math.sin(p.t / 30) * 0.25 + (p.type === 'burst' ? p.rot * 0.2 : 0)); ctx.fillStyle = p.color; drawHeart(ctx, p.size); break;
        case 'fluff':
          ctx.globalAlpha *= 0.85; glow(ctx, p.size * 2.4, 'rgba(255,255,255,0.95)'); break;
        case 'firefly': {
          const pulse = 0.55 + 0.45 * Math.sin(p.t / 18);
          ctx.globalAlpha *= pulse; glow(ctx, p.size * 5, 'rgba(232,255,150,0.9)');
          ctx.fillStyle = '#fbffd6'; ctx.beginPath(); ctx.arc(0, 0, p.size * 0.7, 0, Math.PI * 2); ctx.fill();
          break;
        }
        case 'sparkle': {
          const tw = 0.4 + 0.6 * Math.abs(Math.sin(p.t / 22));
          ctx.globalAlpha *= tw; ctx.rotate(p.t / 80); ctx.fillStyle = '#fff6d8'; drawSparkle(ctx, p.size * 0.8);
          glow(ctx, p.size * 2.5, 'rgba(255,230,180,0.5)');
          break;
        }
        case 'ember':
          ctx.globalAlpha *= 0.6 + 0.4 * Math.sin(p.t / 20); glow(ctx, p.size * 4, 'rgba(255,190,110,0.85)'); break;
      }
      ctx.restore();
      next.push(p);
    }
    particles = next;
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);

  window.FX = { setScene, burst, celebrate };
})();
