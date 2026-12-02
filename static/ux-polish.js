'use strict';

/**
 * 墨词 · 丝滑交互引擎 (ux-polish.js)
 * - 零下载 Web Audio 水墨轻音效（可一键静音）
 * - 顶部极细朱砂异步加载进度条
 * - 主页 ↔ 世界 01 墨雾过渡转场 + 空闲资源预热
 * - 卡牌详情支持左右键 / 手机滑动切卡
 */
(() => {
  const MUTE_KEY = 'moci_ux_muted_v1';
  let audioCtx = null;
  let muted = false;
  try { muted = localStorage.getItem(MUTE_KEY) === '1'; } catch {}

  function ensureAudio() {
    if (muted) return null;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    if (!audioCtx) audioCtx = new AC();
    if (audioCtx.state === 'suspended') audioCtx.resume().catch(() => {});
    return audioCtx;
  }

  function note(ctx, freq, startOffset, duration, gainPeak = 0.055, type = 'sine', endFreq = null) {
    const t0 = ctx.currentTime + startOffset;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (endFreq) osc.frequency.exponentialRampToValueAtTime(endFreq, t0 + duration);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(gainPeak, t0 + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);
    osc.connect(g);
    g.connect(ctx.destination);
    osc.start(t0);
    osc.stop(t0 + duration + 0.02);
  }

  function playTone(kind = 'tap') {
    const ctx = ensureAudio();
    if (!ctx) return;
    try {
      if (kind === 'tap') {
        note(ctx, 520, 0, 0.08, 0.032, 'triangle', 420);
      } else if (kind === 'unseal') {
        note(ctx, 440, 0, 0.14, 0.04, 'sine', 660);
        note(ctx, 660, 0.06, 0.18, 0.035, 'triangle');
      } else if (kind === 'correct') {
        note(ctx, 587.33, 0, 0.11, 0.045, 'sine');
        note(ctx, 880, 0.065, 0.18, 0.045, 'sine');
      } else if (kind === 'wrong') {
        note(ctx, 230, 0, 0.16, 0.042, 'triangle', 165);
      } else if (kind === 'streak') {
        note(ctx, 587.33, 0, 0.1, 0.045, 'sine');
        note(ctx, 739.99, 0.06, 0.11, 0.045, 'sine');
        note(ctx, 1046.5, 0.12, 0.24, 0.052, 'sine');
      } else if (kind === 'victory') {
        [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
          note(ctx, f, i * 0.08, 0.26, 0.048, 'sine');
        });
      }
    } catch {
      // ignore audio autoplay restrictions
    }
  }

  function syncMuteButtons() {
    document.querySelectorAll('#mociSoundToggle, [data-moci-sound-toggle]').forEach(btn => {
      btn.setAttribute('aria-pressed', String(muted));
      btn.textContent = muted ? '🔇' : '🔊';
      btn.title = muted ? '已静音（点击开启水墨轻音效）' : '点击静音水墨轻音效';
    });
  }

  function toggleMute() {
    muted = !muted;
    try { localStorage.setItem(MUTE_KEY, muted ? '1' : '0'); } catch {}
    syncMuteButtons();
    if (!muted) playTone('tap');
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

  // ---- 全局轻触交互监听（信封、按钮、进世界转场） ----
  function bindGlobalPolish() {
    syncMuteButtons();
    document.addEventListener('click', e => {
      if (e.target.closest('#mociSoundToggle, [data-moci-sound-toggle]')) {
        toggleMute();
        return;
      }
      if (e.target.closest('[data-we-pick]')) {
        playTone('unseal');
        return;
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
          window.MociWorldCards?.stepCardDetail?.(dx < 0 ? 1 : -1);
        }
      }, { passive: true });
      document.addEventListener('keydown', e => {
        if (cardModal.classList.contains('hidden')) return;
        if (e.key === 'ArrowRight') window.MociWorldCards?.stepCardDetail?.(1);
        else if (e.key === 'ArrowLeft') window.MociWorldCards?.stepCardDetail?.(-1);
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
