'use strict';

/**
 * 墨词 · 古琴五声水墨音效 + 极简顶栏悬浮菜单 + 丝滑交互引擎 (ux-polish.js)
 * - 零下载 Web Audio 古琴/古筝五声音阶、宣纸轻拂、墨滴与小猫轻喵合成（带主总线柔化防爆音）
 * - 原生 `popover="auto"` 顶栏「更多 ▾」菜单（带锚点定位与智能视口回退）
 * - 顶部极细朱砂异步加载进度条 & 主页 ↔ 世界 01 墨雾转场 + 空闲资源预热
 * - 卡牌详情支持左右键 / 手机滑动切卡
 */
(() => {
  const MUTE_KEY = 'moci_ux_muted_v1';
  let audioCtx = null;
  let masterBus = null;
  let paperNoiseBuf = null;
  let muted = false;
  try { muted = localStorage.getItem(MUTE_KEY) === '1'; } catch {}

  function ensureAudio() {
    if (muted) return null;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    if (!audioCtx) {
      audioCtx = new AC();
      // 主柔化总线：轻压缩 + 6.8kHz 温润低通，久听不刺耳
      const lowpass = audioCtx.createBiquadFilter();
      lowpass.type = 'lowpass';
      lowpass.frequency.value = 6800;
      lowpass.Q.value = 0.6;

      const comp = audioCtx.createDynamicsCompressor();
      comp.threshold.value = -16;
      comp.knee.value = 18;
      comp.ratio.value = 3;
      comp.attack.value = 0.004;
      comp.release.value = 0.14;

      lowpass.connect(comp);
      comp.connect(audioCtx.destination);
      masterBus = lowpass;

      // 预生成 0.2s 细腻宣纸噪声缓冲
      const len = Math.floor(audioCtx.sampleRate * 0.2);
      paperNoiseBuf = audioCtx.createBuffer(1, len, audioCtx.sampleRate);
      const data = paperNoiseBuf.getChannelData(0);
      let prev = 0;
      for (let i = 0; i < len; i++) {
        const white = Math.random() * 2 - 1;
        prev = 0.72 * prev + 0.28 * white; // 温润粉红倾向
        data[i] = prev;
      }
    }
    if (audioCtx.state === 'suspended') audioCtx.resume().catch(() => {});
    return audioCtx;
  }

  /**
   * 拨弦古琴/古筝音色：基频 + 温暖二倍泛音 + 低通亮度自然衰减
   */
  function pluck(ctx, freq, startOffset, duration = 0.32, gainPeak = 0.048) {
    const t0 = ctx.currentTime + startOffset;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(Math.min(5400, freq * 5.2), t0);
    filter.frequency.exponentialRampToValueAtTime(Math.max(420, freq * 1.45), t0 + duration);

    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(gainPeak, t0 + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);

    const osc1 = ctx.createOscillator();
    osc1.type = 'triangle';
    osc1.frequency.setValueAtTime(freq, t0);

    const osc2 = ctx.createOscillator();
    osc2.type = 'sine';
    osc2.frequency.setValueAtTime(freq * 2, t0);
    const g2 = ctx.createGain();
    g2.gain.value = 0.24;

    osc1.connect(filter);
    osc2.connect(g2);
    g2.connect(filter);
    filter.connect(g);
    g.connect(masterBus);

    osc1.start(t0);
    osc2.start(t0);
    osc1.stop(t0 + duration + 0.03);
    osc2.stop(t0 + duration + 0.03);
  }

  /**
   * 宣纸轻拂 / 墨笔触纸质感
   */
  function brush(ctx, startOffset, duration = 0.075, startFreq = 1200, endFreq = 2200, gainPeak = 0.022) {
    if (!paperNoiseBuf) return;
    const t0 = ctx.currentTime + startOffset;
    const src = ctx.createBufferSource();
    src.buffer = paperNoiseBuf;

    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.Q.value = 1.4;
    bp.frequency.setValueAtTime(startFreq, t0);
    bp.frequency.exponentialRampToValueAtTime(endFreq, t0 + duration);

    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(gainPeak, t0 + Math.min(0.015, duration * 0.3));
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);

    src.connect(bp);
    bp.connect(g);
    g.connect(masterBus);
    src.start(t0);
    src.stop(t0 + duration + 0.02);
  }

  /**
   * 柔和玉磬 / 水滴音色
   */
  function bell(ctx, freq, startOffset, duration = 0.22, gainPeak = 0.038, endFreq = null) {
    const t0 = ctx.currentTime + startOffset;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, t0);
    if (endFreq) osc.frequency.exponentialRampToValueAtTime(endFreq, t0 + duration);

    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(gainPeak, t0 + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);

    osc.connect(g);
    g.connect(masterBus);
    osc.start(t0);
    osc.stop(t0 + duration + 0.02);
  }

  // 中国传统五声音阶（C 宫调：C D E G A）
  const PENTATONIC = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1174.66];
  let streakStep = 0;

  function playTone(kind = 'tap', meta = 0) {
    const ctx = ensureAudio();
    if (!ctx) return;
    try {
      if (kind === 'tap') {
        // 墨滴木磬轻敲 + 极轻宣纸触感
        brush(ctx, 0, 0.028, 1600, 900, 0.012);
        pluck(ctx, 440, 0, 0.11, 0.026);
      } else if (kind === 'menu') {
        // 竹简轻展
        brush(ctx, 0, 0.045, 950, 1850, 0.014);
        pluck(ctx, 587.33, 0, 0.16, 0.028);
        pluck(ctx, 783.99, 0.042, 0.2, 0.026);
      } else if (kind === 'step') {
        // 砚台墨滴回响（用于新手引导翻步）
        bell(ctx, 659.25, 0, 0.14, 0.03, 783.99);
        bell(ctx, 1046.5, 0.045, 0.18, 0.022);
      } else if (kind === 'flip') {
        // 宣纸翻页 + 玉坠清响（用于抽卡/翻卡/切换卡册）
        brush(ctx, 0, 0.085, 880, 2400, 0.026);
        pluck(ctx, 880, 0.035, 0.22, 0.028);
      } else if (kind === 'unseal') {
        // 拆蜡展卷 + 古筝五声上行琶音
        brush(ctx, 0, 0.11, 1400, 3200, 0.03);
        [587.33, 659.25, 783.99, 880.0, 1174.66].forEach((f, i) => {
          pluck(ctx, f, 0.025 + i * 0.048, 0.36, 0.036);
        });
      } else if (kind === 'correct') {
        // 玉磬古琴清鸣（答对词）
        pluck(ctx, 659.25, 0, 0.22, 0.04);
        pluck(ctx, 880.0, 0.06, 0.3, 0.044);
        bell(ctx, 1318.5, 0.065, 0.22, 0.016);
      } else if (kind === 'wrong') {
        // 温润木鱼轻叩（答错轻提醒，绝不刺耳）
        streakStep = 0;
        const t0 = ctx.currentTime;
        const osc = ctx.createOscillator();
        const lp = ctx.createBiquadFilter();
        const g = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(215, t0);
        osc.frequency.exponentialRampToValueAtTime(148, t0 + 0.14);
        lp.type = 'lowpass';
        lp.frequency.value = 520;
        g.gain.setValueAtTime(0.0001, t0);
        g.gain.linearRampToValueAtTime(0.045, t0 + 0.008);
        g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.16);
        osc.connect(lp);
        lp.connect(g);
        g.connect(masterBus);
        osc.start(t0);
        osc.stop(t0 + 0.18);
      } else if (kind === 'streak') {
        // 五声步步高（随连对数攀升）
        const idx = typeof meta === 'number' && meta > 0
          ? Math.min(PENTATONIC.length - 1, meta - 1)
          : (streakStep++ % PENTATONIC.length);
        const base = PENTATONIC[idx];
        const next = PENTATONIC[Math.min(PENTATONIC.length - 1, idx + 1)];
        pluck(ctx, base, 0, 0.22, 0.04);
        pluck(ctx, next, 0.055, 0.28, 0.044);
        bell(ctx, next * 1.5, 0.1, 0.26, 0.022);
      } else if (kind === 'victory') {
        // 山河古筝清响（通关 / 完成一轮 / 完成引导）
        brush(ctx, 0, 0.09, 1100, 2600, 0.02);
        [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5].forEach((f, i) => {
          pluck(ctx, f, i * 0.055, 0.52, 0.042);
        });
        bell(ctx, 1567.98, 0.34, 0.55, 0.02);
      } else if (kind === 'cat') {
        // 小墨猫傲娇轻喵（柔和滑音）
        const t0 = ctx.currentTime;
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(590, t0);
        osc.frequency.exponentialRampToValueAtTime(980, t0 + 0.075);
        osc.frequency.exponentialRampToValueAtTime(700, t0 + 0.18);
        g.gain.setValueAtTime(0.0001, t0);
        g.gain.linearRampToValueAtTime(0.042, t0 + 0.025);
        g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.19);
        osc.connect(g);
        g.connect(masterBus);
        osc.start(t0);
        osc.stop(t0 + 0.21);
      }
    } catch {
      // ignore audio autoplay restrictions
    }
  }

  function syncMuteButtons() {
    document.querySelectorAll('#mociSoundToggle, [data-moci-sound-toggle]').forEach(btn => {
      btn.setAttribute('aria-pressed', String(muted));
      const iconSpan = btn.querySelector('span');
      if (iconSpan && btn.querySelector('strong')) {
        iconSpan.textContent = muted ? '🔇' : '🔊';
      } else {
        btn.textContent = muted ? '🔇' : '🔊';
      }
      btn.title = muted ? '已静音（点击开启古琴水墨轻音效）' : '古琴水墨轻音效已开启（点击静音）';
    });
  }

  function toggleMute() {
    muted = !muted;
    try { localStorage.setItem(MUTE_KEY, muted ? '1' : '0'); } catch {}
    syncMuteButtons();
    if (!muted) playTone('menu');
  }

  // ---- 顶栏「更多 ▾」原生 Popover 菜单控制（带锚点定位回退 & 当前页高亮） ----
  function bindMoreNavPopover() {
    const btn = document.getElementById('mociMoreNavBtn');
    const panel = document.getElementById('mociMoreNavPanel');
    if (!btn || !panel) return;

    const supportsPopover = typeof HTMLElement !== 'undefined' && Object.hasOwn(HTMLElement.prototype, 'popover');
    const supportsAnchor = typeof CSS !== 'undefined' && CSS.supports && CSS.supports('position-area', 'block-end');

    const positionFallback = () => {
      if (supportsAnchor) return;
      const r = btn.getBoundingClientRect();
      const pr = panel.getBoundingClientRect();
      const pw = pr.width || 224;
      const ph = pr.height || 220;
      const left = Math.max(12, Math.min(window.innerWidth - pw - 12, r.right - pw));
      const top = r.bottom + 8 + ph > window.innerHeight ? Math.max(12, r.top - ph - 8) : r.bottom + 8;
      panel.style.left = `${Math.round(left)}px`;
      panel.style.top = `${Math.round(top)}px`;
    };

    const syncMoreActive = () => {
      const hash = location.hash || '#/';
      const inMore = /^#\/(stats|achievements|books|book|cards)\b/.test(hash);
      btn.classList.toggle('is-active', inMore);
      const mobileMoreBtn = document.getElementById('mociMobileMoreBtn');
      if (mobileMoreBtn) mobileMoreBtn.classList.toggle('is-active', inMore);
      document.querySelectorAll('.topbar-nav > a[data-nav]').forEach(a => {
        if (a.classList.contains('active')) a.setAttribute('aria-current', 'page');
        else a.removeAttribute('aria-current');
      });
    };

    if (supportsPopover) {
      panel.addEventListener('toggle', e => {
        const isOpen = e.newState === 'open';
        btn.setAttribute('aria-expanded', String(isOpen));
        if (isOpen) {
          positionFallback();
          playTone('menu');
        }
      });
    } else {
      btn.addEventListener('click', () => {
        const open = !panel.classList.contains('is-open');
        panel.classList.toggle('is-open', open);
        btn.setAttribute('aria-expanded', String(open));
        if (open) {
          positionFallback();
          playTone('menu');
        }
      });
      document.addEventListener('click', e => {
        if (panel.classList.contains('is-open') && !panel.contains(e.target) && !btn.contains(e.target)) {
          panel.classList.remove('is-open');
          btn.setAttribute('aria-expanded', 'false');
        }
      });
    }

    panel.addEventListener('click', e => {
      if (e.target.closest('a')) {
        playTone('tap');
        try { if (supportsPopover && panel.matches(':popover-open')) panel.hidePopover(); } catch {}
        panel.classList.remove('is-open');
      }
    });

    window.addEventListener('hashchange', syncMoreActive);
    setTimeout(syncMoreActive, 60);
    syncMoreActive();

    // 手机底部「更多」原生 Popover 面板
    const mobileBtn = document.getElementById('mociMobileMoreBtn');
    const mobileSheet = document.getElementById('mociMobileMoreSheet');
    if (mobileBtn && mobileSheet) {
      if (supportsPopover) {
        mobileSheet.addEventListener('toggle', e => {
          const isOpen = e.newState === 'open';
          mobileBtn.setAttribute('aria-expanded', String(isOpen));
          if (isOpen) playTone('menu');
        });
      } else {
        mobileBtn.addEventListener('click', () => {
          const open = !mobileSheet.classList.contains('is-open');
          mobileSheet.classList.toggle('is-open', open);
          mobileBtn.setAttribute('aria-expanded', String(open));
          if (open) playTone('menu');
        });
      }
      mobileSheet.addEventListener('click', e => {
        if (e.target.closest('a, #mociMobileReplayGuideBtn')) {
          playTone('tap');
          try { if (supportsPopover && mobileSheet.matches(':popover-open')) mobileSheet.hidePopover(); } catch {}
          mobileSheet.classList.remove('is-open');
        }
      });
    }
  }

  // ---- 顶部极细朱砂加载条 ----
  let topBar = null;
  let pendingApi = 0;
  let barTimer = null;

  function ensureTopBar() {
    if (topBar) return topBar;
    topBar = document.createElement('div');
    topBar.className = 'moci-top-progress';
    topBar.setAttribute('aria-hidden', 'true');
    document.body.appendChild(topBar);
    return topBar;
  }

  function beginRequest() {
    pendingApi++;
    if (pendingApi === 1) {
      clearTimeout(barTimer);
      barTimer = setTimeout(() => {
        if (pendingApi > 0) ensureTopBar().classList.add('is-active');
      }, 150);
    }
  }

  function endRequest() {
    pendingApi = Math.max(0, pendingApi - 1);
    if (pendingApi === 0) {
      clearTimeout(barTimer);
      if (topBar) topBar.classList.remove('is-active');
    }
  }

  if (typeof window.fetch === 'function' && !window.__mociFetchWrapped) {
    window.__mociFetchWrapped = true;
    const origFetch = window.fetch.bind(window);
    window.fetch = function wrappedFetch(input, init) {
      const url = typeof input === 'string' ? input : (input && input.url) || '';
      const track = url.includes('/api/');
      if (track) beginRequest();
      return origFetch(input, init).finally(() => {
        if (track) endRequest();
      });
    };
  }

  // ---- 跨页墨雾过渡转场 ----
  function showInkVeilAndGo(href, label = '正在展开山河长卷…') {
    let veil = document.getElementById('mociInkVeil');
    if (!veil) {
      veil = document.createElement('div');
      veil.id = 'mociInkVeil';
      veil.className = 'moci-ink-veil';
      document.body.appendChild(veil);
    }
    veil.textContent = label;
    playTone('unseal');
    requestAnimationFrame(() => veil.classList.add('is-show'));
    setTimeout(() => { window.location.href = href; }, 220);
  }

  // ---- 空闲时预热世界 01 资源 ----
  function prefetchWorldAssets() {
    if (location.pathname.includes('/adventure/world1.html')) return;
    const urls = ['/adventure/world1.html', '/adventure/assets/world1-scroll-map.webp'];
    urls.forEach(href => {
      if (document.querySelector(`link[rel="prefetch"][href="${href}"]`)) return;
      const link = document.createElement('link');
      link.rel = 'prefetch';
      link.href = href;
      document.head.appendChild(link);
    });
  }

  // ---- 主学习页（#view-study）温和音效联动 ----
  function bindStudyAcoustics() {
    const studyDone = document.getElementById('studyDone');
    if (studyDone) {
      let wasHidden = studyDone.classList.contains('hidden');
      new MutationObserver(() => {
        const isHidden = studyDone.classList.contains('hidden');
        if (wasHidden && !isHidden) playTone('victory');
        wasHidden = isHidden;
      }).observe(studyDone, { attributes: true, attributeFilter: ['class'] });
    }

    const studyStage = document.getElementById('studyStage');
    if (studyStage) {
      let lastCueTime = 0;
      new MutationObserver(mutations => {
        const now = Date.now();
        if (now - lastCueTime < 180) return;
        for (const m of mutations) {
          for (const node of m.addedNodes) {
            if (!(node instanceof HTMLElement)) continue;
            if (node.matches('.quiz-feedback.ok, .spell-result.ok') || node.querySelector?.('.quiz-feedback.ok, .spell-result.ok')) {
              lastCueTime = now;
              playTone('correct');
              return;
            }
            if (node.matches('.quiz-feedback.err, .spell-result.err') || node.querySelector?.('.quiz-feedback.err, .spell-result.err')) {
              lastCueTime = now;
              playTone('wrong');
              return;
            }
          }
          if (m.type === 'attributes' && m.target instanceof HTMLElement) {
            if (m.target.classList.contains('right') || m.target.classList.contains('is-correct')) {
              lastCueTime = now;
              playTone('correct');
              return;
            }
            if (m.target.classList.contains('wrong') || m.target.classList.contains('is-wrong')) {
              lastCueTime = now;
              playTone('wrong');
              return;
            }
          }
        }
      }).observe(studyStage, { childList: true, subtree: true, attributes: true, attributeFilter: ['class'] });
    }
  }

  // ---- 全局轻触交互监听（顶栏、抽卡、信封、折叠面板、进世界转场） ----
  function bindGlobalPolish() {
    syncMuteButtons();
    bindMoreNavPopover();
    bindStudyAcoustics();

    document.addEventListener('toggle', e => {
      if (e.target instanceof HTMLDetailsElement && (e.target.id === 'homeMoreDisclosure' || e.target.id === 'hubActionMore')) {
        playTone('menu');
      }
    }, true);

    document.addEventListener('click', e => {
      if (e.target.closest('#mociSoundToggle, [data-moci-sound-toggle]')) {
        toggleMute();
        return;
      }
      if (e.target.closest('[data-we-pick]')) {
        playTone('unseal');
        return;
      }
      if (e.target.closest('.world-switcher-tab, .w1-card, .card-tile, .w1-draw-primary, .w1-draw-secondary, #drawCardBtn')) {
        playTone('flip');
        return;
      }
      if (e.target.closest('.topbar-nav > a, #hubStart, #hubEditPlan, .home-spot-secondary')) {
        playTone('tap');
      }
      const worldLink = e.target.closest('a[href*="/adventure/world1.html"]');
      if (worldLink && !e.ctrlKey && !e.metaKey && !e.shiftKey && !e.altKey && e.button === 0 && !location.pathname.includes('/adventure/world1.html')) {
        e.preventDefault();
        showInkVeilAndGo(worldLink.href, '落墨启程 · 展开山河长卷…');
      }
    });

    // 卡牌详情弹窗左右滑动切卡（针对世界 01 卡册）
    const cardModal = document.getElementById('cardModal');
    if (cardModal) {
      let touchStartX = 0;
      let touchStartY = 0;
      cardModal.addEventListener('touchstart', e => {
        if (!e.touches || e.touches.length !== 1) return;
        touchStartX = e.touches[0].clientX;
        touchStartY = e.touches[0].clientY;
      }, { passive: true });
      cardModal.addEventListener('touchend', e => {
        if (!e.changedTouches || e.changedTouches.length !== 1) return;
        const dx = e.changedTouches[0].clientX - touchStartX;
        const dy = e.changedTouches[0].clientY - touchStartY;
        if (Math.abs(dx) > 54 && Math.abs(dx) > Math.abs(dy) * 1.4) {
          playTone('flip');
          window.MociWorldCards?.stepCardDetail?.(dx < 0 ? 1 : -1);
        }
      }, { passive: true });
      document.addEventListener('keydown', e => {
        if (cardModal.classList.contains('hidden')) return;
        if (e.key === 'ArrowRight') { playTone('flip'); window.MociWorldCards?.stepCardDetail?.(1); }
        else if (e.key === 'ArrowLeft') { playTone('flip'); window.MociWorldCards?.stepCardDetail?.(-1); }
        else if (e.key === 'Escape') cardModal.classList.add('hidden');
      });
    }

    if ('requestIdleCallback' in window) {
      requestIdleCallback(prefetchWorldAssets, { timeout: 2500 });
    } else {
      setTimeout(prefetchWorldAssets, 1600);
    }
  }

  window.MociUX = { playTone, toggleMute, isMuted: () => muted, showInkVeilAndGo };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', bindGlobalPolish);
  } else {
    bindGlobalPolish();
  }
})();
