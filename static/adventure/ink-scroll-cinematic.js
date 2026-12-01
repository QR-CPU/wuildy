'use strict';

/**
 * 五幕华丽水墨风 · 世界展开动态引擎（墨词多世界通用，首用于世界 01《山河补墨》）
 * 幕次：
 *   1. 素宣滴墨（Canvas 有机渗墨晕染 + 墨点飞溅）
 *   2. 动态题字与朱砂落印（世界 01 · 山河补墨 + 携《当前词书》· N 关启笔 + 朱砂微尘）
 *   3. 紫檀双轴滚动推卷 + 流动水墨云岚推散
 *   4. 飞墨竹叶斜掠 + 渐融真实长卷
 *   5. 毒舌小墨猫纵身入画
 * 规则：当天首次进入或点击「重看展卷」播放全屏五幕大片；当天再进自动切画框极速展卷；点击任意处或按 ESC 立即跳过。
 */
(() => {
  const PLAYED_DAY_KEY = 'wordmaster_w1_cinematic_day';

  function todayStamp() {
    const d = new Date();
    return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
  }

  function playInkSound(kind) {
    try {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return;
      const ctx = new Ctx();
      const now = ctx.currentTime;
      const tone = (f1, f2, dur, type = 'sine', vol = 0.08, delay = 0) => {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = type;
        osc.frequency.setValueAtTime(f1, now + delay);
        if (f2 !== f1) osc.frequency.exponentialRampToValueAtTime(Math.max(40, f2), now + delay + dur);
        g.gain.setValueAtTime(0.0008, now + delay);
        g.gain.exponentialRampToValueAtTime(vol, now + delay + 0.03);
        g.gain.exponentialRampToValueAtTime(0.0005, now + delay + dur);
        osc.connect(g);
        g.connect(ctx.destination);
        osc.start(now + delay);
        osc.stop(now + delay + dur + 0.04);
      };
      if (kind === 'drop') {
        tone(185, 88, 0.36, 'sine', 0.11);
      } else if (kind === 'seal') {
        tone(130, 62, 0.28, 'triangle', 0.12);
        tone(523.25, 523.25, 0.85, 'sine', 0.06, 0.05);
      } else if (kind === 'unfurl') {
        const notes = [293.66, 329.63, 440.0, 587.33, 659.25];
        notes.forEach((f, idx) => tone(f, f, 0.85, 'sine', 0.065, idx * 0.12));
      }
    } catch {
      // Autoplay audio lock before gesture is fine
    }
  }

  function buildOverlayDOM({ worldBadge, worldName, bookName, stageCount }) {
    const el = document.createElement('div');
    el.className = 'w1-cine-overlay';
    el.setAttribute('role', 'dialog');
    el.setAttribute('aria-label', `${worldName} 水墨展卷动画`);

    const subText = bookName
      ? `携《${bookName}》· ${stageCount} 关启笔`
      : `提笔展卷 · ${stageCount} 关墨染山河`;

    el.innerHTML = `
      <div class="w1-cine-paper"></div>
      <canvas class="w1-cine-canvas" aria-hidden="true"></canvas>
      <div class="w1-cine-rollers" aria-hidden="true">
        <div class="w1-cine-roller is-left">
          <i class="w1-cine-cap is-top"></i>
          <span class="w1-cine-shaft"></span>
          <i class="w1-cine-cap is-bot"></i>
        </div>
        <div class="w1-cine-roller is-right">
          <i class="w1-cine-cap is-top"></i>
          <span class="w1-cine-shaft"></span>
          <i class="w1-cine-cap is-bot"></i>
        </div>
      </div>
      <div class="w1-cine-calligraphy" aria-hidden="true">
        <span class="w1-cine-world-seal">${worldBadge}</span>
        <strong class="w1-cine-title">${worldName}</strong>
        <small class="w1-cine-sub">${subText}</small>
        <span class="w1-cine-redstamp">墨词</span>
      </div>
      <button type="button" class="w1-cine-skip">轻触任意处跳过 · ESC</button>
    `;
    return el;
  }

  function runCanvasInkDrama(canvas, getElapsed) {
    const ctx = canvas.getContext('2d');
    if (!ctx) return () => {};
    let rafId = 0;
    let stopped = false;

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(window.innerWidth * dpr);
      canvas.height = Math.floor(window.innerHeight * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();

    const W = () => window.innerWidth;
    const H = () => window.innerHeight;

    // 预生成有机墨花瓣参数（第一幕滴墨晕染）
    const petals = Array.from({ length: 16 }, (_, i) => ({
      angle: (i / 16) * Math.PI * 2 + (Math.random() - 0.5) * 0.25,
      distFactor: 0.28 + Math.random() * 0.72,
      radiusFactor: 0.35 + Math.random() * 0.55,
      alpha: 0.08 + Math.random() * 0.14,
    }));

    // 飞墨细点
    const splatters = Array.from({ length: 28 }, () => ({
      angle: Math.random() * Math.PI * 2,
      speed: 75 + Math.random() * 210,
      r: 1.2 + Math.random() * 3.8,
      delay: 110 + Math.random() * 220,
    }));

    // 朱砂落印微尘（第二幕 920ms 起）
    const sealDust = Array.from({ length: 22 }, () => ({
      angle: Math.random() * Math.PI * 2,
      dist: 18 + Math.random() * 68,
      r: 1 + Math.random() * 2.6,
    }));

    // 流动水墨云雾粒子（第三幕 1350ms 起随画轴推向两侧）
    const mistPuffs = Array.from({ length: 24 }, (_, i) => ({
      side: i % 2 === 0 ? -1 : 1,
      yRatio: 0.08 + Math.random() * 0.84,
      r: 55 + Math.random() * 115,
      drift: (Math.random() - 0.5) * 40,
      alpha: 0.07 + Math.random() * 0.11,
    }));

    // 飞墨竹叶（第四幕 2100ms 起斜掠过画卷）
    const leaves = Array.from({ length: 11 }, () => ({
      startX: -40 - Math.random() * 180,
      startY: Math.random() * 0.85,
      vx: 0.55 + Math.random() * 0.45,
      vy: 0.14 + Math.random() * 0.16,
      len: 16 + Math.random() * 18,
      rot: -0.5 + Math.random() * 1.1,
      spin: (Math.random() - 0.5) * 2.2,
      alpha: 0.28 + Math.random() * 0.36,
    }));

    const draw = () => {
      if (stopped) return;
      const ms = getElapsed();
      const w = W();
      const h = H();
      const cx = w / 2;
      const cy = h / 2;
      ctx.clearRect(0, 0, w, h);

      // Act 1 & 2: 有机墨滴晕染（0 ~ 1900ms，之后随卷轴推开淡出）
      if (ms < 2250) {
        const bloomT = Math.min(1, ms / 820);
        const easeBloom = 1 - Math.pow(1 - bloomT, 3);
        const fadeOut = ms > 1420 ? Math.max(0, 1 - (ms - 1420) / 720) : 1;
        const baseR = Math.min(w, h) * 0.27 * easeBloom;

        ctx.save();
        ctx.globalAlpha = fadeOut;
        // 外圈极淡宣纸水痕
        const halo = ctx.createRadialGradient(cx, cy, baseR * 0.15, cx, cy, baseR * 1.38);
        halo.addColorStop(0, 'rgba(26, 25, 22, 0.20)');
        halo.addColorStop(0.55, 'rgba(30, 29, 26, 0.09)');
        halo.addColorStop(1, 'rgba(30, 29, 26, 0)');
        ctx.fillStyle = halo;
        ctx.beginPath();
        ctx.arc(cx, cy, baseR * 1.38, 0, Math.PI * 2);
        ctx.fill();

        // 不规则有机墨瓣
        for (const p of petals) {
          const px = cx + Math.cos(p.angle) * baseR * p.distFactor * 0.52;
          const py = cy + Math.sin(p.angle) * baseR * p.distFactor * 0.52;
          const pr = Math.max(10, baseR * p.radiusFactor);
          const grad = ctx.createRadialGradient(px, py, 2, px, py, pr);
          grad.addColorStop(0, `rgba(22, 21, 19, ${p.alpha})`);
          grad.addColorStop(0.65, `rgba(28, 27, 24, ${p.alpha * 0.45})`);
          grad.addColorStop(1, 'rgba(28, 27, 24, 0)');
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.arc(px, py, pr, 0, Math.PI * 2);
          ctx.fill();
        }

        // 飞溅细墨点
        ctx.fillStyle = 'rgba(24, 23, 20, 0.48)';
        for (const sp of splatters) {
          if (ms < sp.delay) continue;
          const st = Math.min(1, (ms - sp.delay) / 620);
          const e = 1 - Math.pow(1 - st, 3);
          const x = cx + Math.cos(sp.angle) * sp.speed * e;
          const y = cy + Math.sin(sp.angle) * sp.speed * e;
          ctx.beginPath();
          ctx.arc(x, y, sp.r * (0.4 + 0.6 * e), 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      // Act 2: 朱砂落印微尘（920ms ~ 1700ms）
      if (ms >= 900 && ms < 1750) {
        const st = Math.min(1, (ms - 900) / 720);
        const e = 1 - Math.pow(1 - st, 2.5);
        ctx.save();
        ctx.globalAlpha = Math.max(0, 1 - st) * 0.82;
        ctx.fillStyle = '#b43a2f';
        const sx = cx + 44;
        const sy = cy + 68;
        for (const d of sealDust) {
          const x = sx + Math.cos(d.angle) * d.dist * e;
          const y = sy + Math.sin(d.angle) * d.dist * e;
          ctx.beginPath();
          ctx.arc(x, y, d.r, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      // Act 3: 紫檀双轴推卷时的水墨云岚（1300ms ~ 2750ms）
      if (ms >= 1300 && ms < 2850) {
        const t = Math.min(1, (ms - 1300) / 1180);
        const e = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
        const alphaScale = ms > 2250 ? Math.max(0, 1 - (ms - 2250) / 550) : Math.min(1, (ms - 1300) / 260);
        const edgeOffset = e * (w * 0.52);

        ctx.save();
        ctx.globalAlpha = alphaScale;
        for (const m of mistPuffs) {
          const mx = cx + m.side * (edgeOffset + 12) + m.drift * e;
          const my = m.yRatio * h;
          const grad = ctx.createRadialGradient(mx, my, 4, mx, my, m.r);
          grad.addColorStop(0, `rgba(28, 27, 24, ${m.alpha})`);
          grad.addColorStop(0.6, `rgba(42, 40, 36, ${m.alpha * 0.45})`);
          grad.addColorStop(1, 'rgba(42, 40, 36, 0)');
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.arc(mx, my, m.r, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      // Act 4: 淡墨竹叶斜掠画卷（2000ms ~ 3150ms）
      if (ms >= 2000 && ms < 3200) {
        const lt = (ms - 2000) / 1150;
        const fade = lt > 0.7 ? Math.max(0, 1 - (lt - 0.7) / 0.3) : Math.min(1, lt / 0.15);
        ctx.save();
        for (const lf of leaves) {
          const x = lf.startX + lt * w * 1.25 * lf.vx;
          const y = lf.startY * h + lt * h * 0.35 * lf.vy + Math.sin(lt * 7 + lf.len) * 14;
          ctx.save();
          ctx.translate(x, y);
          ctx.rotate(lf.rot + lt * lf.spin);
          ctx.globalAlpha = lf.alpha * fade;
          ctx.fillStyle = '#201f1c';
          ctx.beginPath();
          ctx.moveTo(-lf.len * 0.5, 0);
          ctx.quadraticCurveTo(0, -lf.len * 0.24, lf.len * 0.5, 0);
          ctx.quadraticCurveTo(0, lf.len * 0.24, -lf.len * 0.5, 0);
          ctx.fill();
          ctx.restore();
        }
        ctx.restore();
      }

      rafId = requestAnimationFrame(draw);
    };

    rafId = requestAnimationFrame(draw);
    return () => {
      stopped = true;
      cancelAnimationFrame(rafId);
    };
  }

  let activeCleanup = null;

  function play({
    forceFull = false,
    withSound = false,
    worldBadge = '世界 01',
    worldName = '山河补墨',
    bookName = '',
    stageCount = 14,
    onFrameFallback = null,
    onComplete = null,
  } = {}) {
    if (activeCleanup) activeCleanup();

    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (reduced) {
      if (onComplete) onComplete({ skipped: true });
      return;
    }

    // 当天已看过且非手动点「重看展卷」→ 自动走画框内轻快版，不耽误日常刷词
    let playedToday = false;
    try {
      playedToday = localStorage.getItem(PLAYED_DAY_KEY) === todayStamp();
    } catch {}

    if (!forceFull && playedToday) {
      if (typeof onFrameFallback === 'function') onFrameFallback();
      if (typeof onComplete === 'function') setTimeout(() => onComplete({ compact: true }), 1400);
      return;
    }

    try { localStorage.setItem(PLAYED_DAY_KEY, todayStamp()); } catch {}

    const overlay = buildOverlayDOM({ worldBadge, worldName, bookName, stageCount });
    document.body.appendChild(overlay);
    const canvas = overlay.querySelector('.w1-cine-canvas');

    const startTime = performance.now();
    const stopCanvas = runCanvasInkDrama(canvas, () => performance.now() - startTime);
    const timers = [];
    let finished = false;

    const finish = (skipped = false) => {
      if (finished) return;
      finished = true;
      timers.forEach(clearTimeout);
      window.removeEventListener('keydown', onKey);
      overlay.classList.add('is-leaving');
      setTimeout(() => {
        stopCanvas();
        overlay.remove();
        if (activeCleanup === cleanup) activeCleanup = null;
        if (typeof onComplete === 'function') onComplete({ skipped });
      }, skipped ? 200 : 380);
    };

    const cleanup = () => finish(true);
    activeCleanup = cleanup;

    const onKey = e => {
      if (e.key === 'Escape' || e.key === ' ' || e.key === 'Enter') {
        e.preventDefault();
        finish(true);
      }
    };
    window.addEventListener('keydown', onKey);
    overlay.addEventListener('click', () => finish(true));

    // 启动分幕时间轴
    requestAnimationFrame(() => {
      overlay.classList.add('is-act-ink');
      if (withSound) playInkSound('drop');
    });

    // Act 2: 题字浮现 + 朱砂落印
    timers.push(setTimeout(() => {
      overlay.classList.add('is-act-title');
    }, 480));
    timers.push(setTimeout(() => {
      overlay.classList.add('is-act-seal');
      if (withSound) playInkSound('seal');
    }, 900));

    // Act 3: 紫檀双轴向两侧推开，纸面透出山河
    timers.push(setTimeout(() => {
      overlay.classList.add('is-act-unfurl');
      if (withSound) playInkSound('unfurl');
    }, 1350));

    // Act 4 & 5: 收尾并交接给地图 + 小墨猫纵身入画
    timers.push(setTimeout(() => {
      finish(false);
    }, 3050));
  }

  window.InkScrollCinematic = { play };
})();
