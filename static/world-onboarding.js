'use strict';

/**
 * 墨词 · 多世界「选书 × 选世界」联动桥接 + 交互式分步高光新手引导（Spotlight Tour）
 * 基于 Modern Web Guidance：原生 Top-Layer `<dialog popover="manual">` + 实时元素高光框 + 智能避让定位
 * 同时支持主界面 (index.html) 与世界地图页 (adventure/world1.html)
 */
(() => {
  const HOME_GUIDE_KEY = 'wordmaster_onboarding_home_v2';
  const WORLD_GUIDE_KEY = 'wordmaster_onboarding_w1_v2';
  const BOOK_KEY = 'wordmaster_selected_book';

  const HOME_STEPS = [
    {
      target: null,
      kicker: '引导 1 / 5 · 全站速览',
      title: '30 秒看懂墨词怎么用',
      catLine: '“4 个高亮一步步指给你看，看完立刻上手！”',
      body: '墨词集「今日背词」「世界闯关 & 抽卡」「英语训练（真题卷）」「电影院」于一体，常用按钮都在眼前。',
      highlights: [
        '按 Esc 可随时跳过，之后可在「更多」里重看',
      ],
    },
    {
      target: '.hub-action',
      kicker: '引导 2 / 5 · 今日背词',
      title: '每天先点「开始今日学习」',
      catLine: '“系统已按遗忘曲线算好复习和新词，直接点开始！”',
      body: '先复习到期词，再学今日新词；答错会自动出现「错题回炉」，详细路线与已学记录藏在底部「详情与更多」。',
      highlights: [
        '不用自己挑词，每天顺着这一张卡背完即可',
      ],
    },
    {
      target: '#homeWorldSpotlight',
      kicker: '引导 3 / 5 · 世界闯关 × 卡牌图鉴',
      title: '边闯关边攒卡，卡牌入口就在这',
      catLine: '“点我头像会互动！每答对 10 词点右边「卡牌图鉴」免费抽卡～”',
      body: '点「选世界闯关」拆信进入主题世界地图背词；点旁边的「卡牌图鉴」查看经典与世界卡册并免费抽卡。',
      highlights: [
        '换不同词书，世界会自动匹配对应的关卡数量',
      ],
    },
    {
      target: '.hub-plan',
      kicker: '引导 4 / 5 · 当前词库与计划',
      title: '在这里换词书、定计划、管词库',
      catLine: '“想导入自己的生词本？直接点右侧「管理词库」！”',
      body: '下拉直接切换正在背的词书；点「调整计划」按考试日期自动分配每日词量；点「管理词库」浏览或新建词书。',
      highlights: [
        '每本词书的复习进度与世界关数都独立保存',
      ],
    },
    {
      target: '.topbar-nav, .bottom-nav',
      kicker: '引导 5 / 5 · 主导航栏',
      title: '直达真题卷与电影院',
      catLine: '“看完引导按钮会自动收起，去「更多」还能看欠欠的负向成就哦！”',
      body: '顶栏固定「今日 / 世界闯关 / 英语训练（真题卷）/ 电影院」四大功能；学习数据、正负成就墙与重看引导都在「更多 ▾」里。',
      highlights: [
        '手机端底部导航同样一键直达，点 🔊 可开关轻音效',
      ],
    },
  ];

  const WORLD_STEPS = [
    {
      target: '#w1BookSelect',
      kicker: '世界指南 1 / 3 · 动态适配关数',
      title: '换一本词书，整座山河重新排关',
      catLine: '“看这里！不同词量会自动排成 6 / 10 / 14 / 28 关，每本书进度互不覆盖！”',
      body: '在这里随时切换你想带着闯关的词书。若是考研/专四等大部头，地图上方会出现「上篇 · 初墨 / 下篇 · 深墨」切换条，一共 28 关等你慢慢补墨。',
      highlights: [
        '点顶部「重看展卷」可随时回放五幕水墨开场大片',
        '点「预演全卷」可拖动滑杆提前欣赏整幅山河显影',
      ],
    },
    {
      target: '#w1MapStage',
      kicker: '世界指南 2 / 3 · 落墨补山河',
      title: '点朱砂印章开考，也能拎猫开考',
      catLine: '“按住我后颈拖到亮起的朱砂印章上松手，就能一秒开考，敢不敢试试？”',
      body: '点击长卷上亮起的朱砂印章即可开始一轮轻松词题（支持键盘 1–4 选答案、Space 听发音、Enter 下一题）。每过一关，对应区域的水墨山河就会真实显影！',
      highlights: [
        '答错不扣血，只会在本轮回炉记牢',
        '连对触发连击徽章与清脆水墨音效，通关还能赚墨鱼干',
      ],
    },
    {
      target: '.w1-cat-card',
      kicker: '世界指南 3 / 3 · 调教毒舌小墨猫',
      title: '切换三档火力，用墨鱼干投喂',
      catLine: '“空着手别想喂我！通关或连对 5 词才给鱼干，拿实力来驯服本喵吧！”',
      body: '右侧小墨猫面板支持 🍵温润 / 😼毒舌 / 🔥地狱 三档催学火力随时切换。攒够「墨鱼干」后点击投喂，即可提升默契等级与专属称号。',
      highlights: [
        '本世界 33 张专属水墨卡请在顶栏「世界 01 卡牌合集」中抽取',
        '随时点顶栏「? 引导」可重新打开本世界指南',
      ],
    },
  ];

  function ensureFallbackStyles() {
    if (document.getElementById('mociTourFallbackStyle')) return;
    // world1.html 不加载 ux-polish.css，这里自动注入精简样式保障两处一致
    if (document.querySelector('link[href*="ux-polish.css"]')) return;
    const style = document.createElement('style');
    style.id = 'mociTourFallbackStyle';
    style.textContent = `
      .moci-tour-backdrop { position: fixed; inset: 0; z-index: 1090; background: rgba(18, 17, 14, 0.56); }
      .moci-tour-backdrop.has-target { background: transparent; pointer-events: none; }
      .moci-tour-spotlight {
        position: fixed; z-index: 1095; border-radius: 16px; border: 2.5px solid #d9822b;
        box-shadow: 0 0 0 4px rgba(217, 130, 43, 0.28), 0 0 0 9999px rgba(18, 17, 14, 0.58);
        pointer-events: none; transition: all 0.26s cubic-bezier(0.22, 1, 0.36, 1);
      }
      dialog.moci-tour-popover {
        padding: 0; margin: 0; border: 0; background: transparent; color: #1e1d1a;
        overflow: visible; max-width: min(440px, calc(100vw - 24px)); width: min(440px, calc(100vw - 24px)); z-index: 1110;
      }
      dialog.moci-tour-popover:is(:popover-open, .\\:popover-open, .is-open) { display: block; position: fixed; }
      dialog.moci-tour-popover.is-centered:is(:popover-open, .\\:popover-open, .is-open) {
        top: 50%; left: 50%; transform: translate(-50%, -50%); max-width: min(520px, calc(100vw - 24px)); width: min(520px, calc(100vw - 24px));
      }
      .moci-tour-card {
        position: relative; background: linear-gradient(160deg, #fcfaf4, #f3ede0);
        border: 1.5px solid rgba(30, 29, 26, 0.24); border-radius: 18px; padding: 18px 20px 16px;
        box-shadow: 0 24px 64px rgba(12, 11, 8, 0.36); font-family: 'Noto Sans SC', 'PingFang SC', 'Microsoft YaHei', sans-serif;
      }
      .moci-tour-arrow {
        position: absolute; width: 14px; height: 14px; background: #faf6ec;
        border-left: 1.5px solid rgba(30, 29, 26, 0.22); border-top: 1.5px solid rgba(30, 29, 26, 0.22);
        transform: rotate(45deg); display: none;
      }
      .moci-tour-popover[data-placement="bottom"] .moci-tour-arrow { display: block; top: -8px; left: var(--tour-arrow-x, 32px); }
      .moci-tour-popover[data-placement="top"] .moci-tour-arrow { display: block; bottom: -8px; left: var(--tour-arrow-x, 32px); transform: rotate(225deg); }
      .moci-tour-popover[data-placement="right"] .moci-tour-arrow { display: block; left: -8px; top: var(--tour-arrow-y, 32px); transform: rotate(-45deg); }
      .moci-tour-popover[data-placement="left"] .moci-tour-arrow { display: block; right: -8px; top: var(--tour-arrow-y, 32px); transform: rotate(135deg); }
      .moci-tour-head { display: flex; align-items: center; justify-content: space-between; gap: 10px; margin-bottom: 10px; }
      .moci-tour-kicker { font-size: 11.5px; letter-spacing: 0.08em; color: #b43a2f; font-weight: 700; }
      .moci-tour-skip { border: 1px solid rgba(30, 29, 26, 0.18); background: #fff; color: #6b665e; padding: 3px 10px; border-radius: 999px; font-size: 12px; cursor: pointer; }
      .moci-tour-hero { display: grid; grid-template-columns: 64px minmax(0, 1fr); gap: 12px; align-items: center; padding: 10px 12px; border-radius: 12px; background: rgba(255,255,255,0.88); border: 1px solid rgba(30,29,26,0.1); margin-bottom: 10px; }
      .moci-tour-hero img { width: 64px; height: 64px; object-fit: contain; }
      .moci-tour-hero h2 { margin: 0 0 4px; font-family: 'Noto Serif SC', 'Songti SC', serif; font-size: 18px; color: #1e1d1a; }
      .moci-tour-catline { margin: 0; font-size: 12.5px; color: #8c281f; font-weight: 600; line-height: 1.45; }
      .moci-tour-body { margin: 0 0 10px; font-size: 13.5px; line-height: 1.66; color: #36332e; }
      .moci-tour-list { margin: 0 0 14px; padding: 9px 12px; list-style: none; border-radius: 10px; background: rgba(30,29,26,0.045); display: flex; flex-direction: column; gap: 5px; font-size: 12.5px; color: #46413a; }
      .moci-tour-list li::before { content: '✦ '; color: #b43a2f; font-weight: 700; }
      .moci-tour-foot { display: flex; align-items: center; justify-content: space-between; gap: 8px; flex-wrap: wrap; }
      .moci-tour-dots { display: flex; gap: 5px; }
      .moci-tour-dot { border: 0; padding: 0; width: 16px; height: 6px; border-radius: 999px; background: rgba(30,29,26,0.18); cursor: pointer; }
      .moci-tour-dot.is-on { width: 24px; background: #b43a2f; }
      .moci-tour-actions { display: flex; gap: 7px; flex-wrap: wrap; }
      .moci-tour-btn { border: 1px solid rgba(30,29,26,0.22); background: #fff; color: #1e1d1a; padding: 8px 13px; border-radius: 9px; font-size: 13px; font-weight: 600; cursor: pointer; text-decoration: none; }
      .moci-tour-btn.is-primary { background: #b43a2f; border-color: #b43a2f; color: #fff; }
    `;
    document.head.appendChild(style);
  }

  function syncGuideButtonVisibility() {
    const homeBtn = document.getElementById('openOnboardingBtn');
    if (homeBtn) {
      let seen = false;
      try { seen = localStorage.getItem(HOME_GUIDE_KEY) === '1'; } catch {}
      homeBtn.hidden = seen;
    }
    const worldBtn = document.getElementById('w1WorldGuideBtn');
    if (worldBtn) {
      let seen = false;
      try { seen = localStorage.getItem(WORLD_GUIDE_KEY) === '1'; } catch {}
      worldBtn.hidden = seen;
    }
  }

  let activeTourCleanup = null;

  function findVisibleTarget(selector) {
    if (!selector) return null;
    for (const el of document.querySelectorAll(selector)) {
      const rect = el.getBoundingClientRect();
      if (rect.width >= 8 && rect.height >= 8) return el;
    }
    return null;
  }

  function startSpotlightTour(steps, storageKey, { isHome = false, returnFocusTo = null } = {}) {
    if (activeTourCleanup) activeTourCleanup();
    ensureFallbackStyles();

    const supportsPopover = typeof HTMLElement !== 'undefined' && Object.hasOwn(HTMLElement.prototype, 'popover');

    const backdrop = document.createElement('div');
    backdrop.className = 'moci-tour-backdrop';
    backdrop.setAttribute('aria-hidden', 'true');

    const spotlight = document.createElement('div');
    spotlight.className = 'moci-tour-spotlight';
    spotlight.setAttribute('aria-hidden', 'true');
    spotlight.hidden = true;

    const dialog = document.createElement('dialog');
    dialog.className = 'moci-tour-popover';
    dialog.setAttribute('aria-labelledby', 'mociTourTitle');
    if (supportsPopover) {
      dialog.setAttribute('popover', 'manual');
    }

    document.body.append(backdrop, spotlight, dialog);

    let idx = 0;
    let rafId = 0;

    const cleanup = (markDone = true) => {
      if (markDone) {
        try { localStorage.setItem(storageKey, '1'); } catch {}
        syncGuideButtonVisibility();
      }
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', schedulePosition);
      window.removeEventListener('scroll', schedulePosition, true);
      document.removeEventListener('keydown', onKeyDown);
      try {
        if (supportsPopover && dialog.matches(':popover-open')) dialog.hidePopover();
      } catch {}
      dialog.classList.remove('is-open');
      dialog.remove();
      spotlight.remove();
      backdrop.remove();
      activeTourCleanup = null;
      if (returnFocusTo && !returnFocusTo.hidden && typeof returnFocusTo.focus === 'function' && document.contains(returnFocusTo)) {
        returnFocusTo.focus({ preventScroll: true });
      }
    };

    activeTourCleanup = () => cleanup(false);

    const positionPopover = () => {
      const step = steps[idx];
      const targetEl = findVisibleTarget(step.target);

      if (!targetEl) {
        spotlight.hidden = true;
        backdrop.classList.remove('has-target');
        dialog.classList.add('is-centered');
        dialog.removeAttribute('data-placement');
        dialog.style.top = '';
        dialog.style.left = '';
        return;
      }

      const rect = targetEl.getBoundingClientRect();
      const pad = 8;
      const sx = Math.max(4, rect.left - pad);
      const sy = Math.max(4, rect.top - pad);
      const sw = Math.min(window.innerWidth - 8, rect.width + pad * 2);
      const sh = Math.min(window.innerHeight - 8, rect.height + pad * 2);

      backdrop.classList.add('has-target');
      spotlight.hidden = false;
      spotlight.style.left = `${sx}px`;
      spotlight.style.top = `${sy}px`;
      spotlight.style.width = `${sw}px`;
      spotlight.style.height = `${sh}px`;

      dialog.classList.remove('is-centered');

      const gap = 16;
      const margin = 12;
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const cardRect = dialog.getBoundingClientRect();
      const cw = cardRect.width || Math.min(440, vw - 24);
      const ch = cardRect.height || 300;

      const spaceRight = vw - (sx + sw) - margin;
      const spaceLeft = sx - margin;
      const spaceBottom = vh - (sy + sh) - margin;
      const spaceTop = sy - margin;

      let placement = 'bottom';
      let left = sx;
      let top = sy + sh + gap;

      if (vw >= 900 && spaceRight >= cw + gap) {
        placement = 'right';
        left = sx + sw + gap;
        top = Math.min(Math.max(margin, sy + sh / 2 - ch / 2), vh - ch - margin);
      } else if (vw >= 900 && spaceLeft >= cw + gap) {
        placement = 'left';
        left = sx - cw - gap;
        top = Math.min(Math.max(margin, sy + sh / 2 - ch / 2), vh - ch - margin);
      } else if (spaceBottom >= ch + gap) {
        placement = 'bottom';
        top = sy + sh + gap;
        left = Math.min(Math.max(margin, sx + sw / 2 - cw / 2), vw - cw - margin);
      } else if (spaceTop >= ch + gap) {
        placement = 'top';
        top = sy - ch - gap;
        left = Math.min(Math.max(margin, sx + sw / 2 - cw / 2), vw - cw - margin);
      } else {
        // 视口极窄时稳妥贴底居中，避免裁切或完全遮挡焦点控件
        placement = 'bottom';
        left = Math.max(margin, (vw - cw) / 2);
        top = Math.max(margin, Math.min(vh - ch - margin, sy + sh + 10));
      }

      dialog.setAttribute('data-placement', placement);
      dialog.style.left = `${Math.round(left)}px`;
      dialog.style.top = `${Math.round(top)}px`;

      if (placement === 'bottom' || placement === 'top') {
        const arrowX = Math.min(Math.max(24, sx + sw / 2 - left - 7), cw - 36);
        dialog.style.setProperty('--tour-arrow-x', `${Math.round(arrowX)}px`);
      } else {
        const arrowY = Math.min(Math.max(24, sy + sh / 2 - top - 7), ch - 36);
        dialog.style.setProperty('--tour-arrow-y', `${Math.round(arrowY)}px`);
      }
    };

    const schedulePosition = () => {
      cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(positionPopover);
    };

    const onKeyDown = e => {
      if (e.key === 'Escape') {
        e.preventDefault();
        cleanup(true);
      } else if (e.key === 'ArrowRight') {
        if (idx < steps.length - 1) {
          idx++;
          renderStep();
        }
      } else if (e.key === 'ArrowLeft') {
        if (idx > 0) {
          idx--;
          renderStep();
        }
      }
    };

    const renderStep = () => {
      const s = steps[idx];
      const isLast = idx === steps.length - 1;
      const isFirst = idx === 0;
      const targetEl = findVisibleTarget(s.target);

      if (targetEl) {
        const rect = targetEl.getBoundingClientRect();
        const inView = rect.top >= 64 && rect.bottom <= window.innerHeight - 40;
        if (!inView) {
          targetEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
      }

      dialog.innerHTML = `
        <div class="moci-tour-card">
          <span class="moci-tour-arrow" aria-hidden="true"></span>
          <div class="moci-tour-head">
            <span class="moci-tour-kicker">${s.kicker}</span>
            <button type="button" class="moci-tour-skip" data-tour-close>跳过引导</button>
          </div>
          <div class="moci-tour-hero">
            <img src="/adventure/assets/little-ink-cat.png" alt="毒舌小墨猫">
            <div>
              <h2 id="mociTourTitle">${s.title}</h2>
              <p class="moci-tour-catline">${s.catLine}</p>
            </div>
          </div>
          <p class="moci-tour-body">${s.body}</p>
          <ul class="moci-tour-list">
            ${s.highlights.map(h => `<li>${h}</li>`).join('')}
          </ul>
          <div class="moci-tour-foot">
            <div class="moci-tour-dots" role="tablist" aria-label="引导步骤">
              ${steps.map((st, i) => `<button type="button" class="moci-tour-dot${i === idx ? ' is-on' : ''}" data-tour-step="${i}" aria-label="第 ${i + 1} 步：${st.title}" aria-current="${i === idx ? 'step' : 'false'}"></button>`).join('')}
            </div>
            <div class="moci-tour-actions">
              ${!isFirst ? '<button type="button" class="moci-tour-btn" data-tour-prev>上一步</button>' : ''}
              ${isLast && isHome ? '<a class="moci-tour-btn" href="#/adventure" data-tour-world>✉ 去拆信看世界</a>' : ''}
              <button type="button" class="moci-tour-btn is-primary" data-tour-next>${isFirst ? '开始 1 分钟导览 →' : isLast ? '明白了，开始学习！' : '下一步 →'}</button>
            </div>
          </div>
        </div>
      `;

      dialog.querySelector('[data-tour-close]')?.addEventListener('click', () => cleanup(true));
      dialog.querySelector('[data-tour-prev]')?.addEventListener('click', () => {
        if (idx > 0) {
          idx--;
          window.MociUX?.playTone?.('step');
          renderStep();
        }
      });
      dialog.querySelector('[data-tour-next]')?.addEventListener('click', () => {
        if (isLast) {
          window.MociUX?.playTone?.('victory');
          cleanup(true);
        } else {
          window.MociUX?.playTone?.('step');
          idx++;
          renderStep();
        }
      });
      dialog.querySelector('[data-tour-world]')?.addEventListener('click', () => {
        window.MociUX?.playTone?.('unseal');
        cleanup(true);
      });
      dialog.querySelectorAll('[data-tour-step]').forEach(dot => {
        dot.addEventListener('click', () => {
          const targetIdx = Number(dot.dataset.tourStep);
          if (Number.isInteger(targetIdx) && targetIdx !== idx) {
            idx = targetIdx;
            window.MociUX?.playTone?.('step');
            renderStep();
          }
        });
      });

      if (supportsPopover) {
        if (!dialog.matches(':popover-open')) dialog.showPopover();
      } else {
        dialog.classList.add('is-open');
      }

      positionPopover();
      // 平滑滚动结束后再次校准高光与弹窗位置
      setTimeout(schedulePosition, 260);
      dialog.querySelector('[data-tour-next]')?.focus({ preventScroll: true });
    };

    backdrop.addEventListener('click', () => cleanup(true));
    window.addEventListener('resize', schedulePosition);
    window.addEventListener('scroll', schedulePosition, true);
    document.addEventListener('keydown', onKeyDown);
    renderStep();
  }

  function openHomeTour(triggerEl = null) {
    const onHome = !location.hash || location.hash === '#/' || location.hash === '#';
    if (!onHome) {
      location.hash = '#/';
      setTimeout(() => {
        startSpotlightTour(HOME_STEPS, HOME_GUIDE_KEY, { isHome: true, returnFocusTo: triggerEl });
      }, 260);
      return;
    }
    startSpotlightTour(HOME_STEPS, HOME_GUIDE_KEY, { isHome: true, returnFocusTo: triggerEl });
  }

  // ---- 首页 & 万千世界大厅「选书 × 选世界」实时适配桥接 ----
  async function syncBookWorldSummary(explicitBookId = null) {
    const noteEl = document.getElementById('desktopWorldAdaptNote');
    const enterLink = document.getElementById('desktopWorldEnterLink');
    const portalDesc = document.getElementById('world1PortalAdaptDesc');
    const portalEnter = document.getElementById('world1PortalEnterBtn');
    const portalFoot = document.getElementById('world1PortalFoot');
    const spotBook = document.getElementById('homeSpotBookName');
    if (!noteEl && !portalDesc && !spotBook) return;

    const bookSelect = document.getElementById('desktopTodayBookSelect');
    const chosenId = Number(
      explicitBookId
      || bookSelect?.value
      || (() => { try { return localStorage.getItem(BOOK_KEY); } catch { return ''; } })()
    ) || null;

    try {
      const url = `/api/desktop/worlds${chosenId ? `?bookId=${chosenId}` : ''}`;
      const res = await fetch(url, { cache: 'no-store' });
      if (!res.ok) return;
      const data = await res.json();
      const book = data.activeBook;
      const w1 = (data.worlds || []).find(w => w.id === 'world1');
      if (!book || !w1) return;

      const worldHref = `/adventure/world1.html?bookId=${book.id}`;
      if (enterLink) enterLink.href = worldHref;
      if (portalEnter) portalEnter.href = worldHref;

      const p = book.plan;
      if (noteEl) {
        noteEl.textContent = `《${book.name}》× 山河补墨 → 适配 ${p.stages} 关（${p.tierLabel}）· 已通 ${book.clearedStages}/${p.stages} · 专属书世界成就 ${book.achievementCount} 项`;
      }
      if (portalDesc) {
        portalDesc.textContent = `当前同行词书《${book.name}》（${book.totalWords} 词）→ 已自动适配「${p.tierLabel}」，每本书进度独立保存，通关解锁专属「词书 × 世界」成就。`;
      }
      if (portalFoot) {
        portalFoot.textContent = `当前进度：${book.clearedStages}/${p.stages} 关 · 卡册 ${w1.cardsOwned}/${w1.totalCards} 张 · 余 ${w1.availableDraws} 抽`;
      }

      // 同步首屏王牌焦点卡（小墨猫 × 山河补墨 × 抽卡）
      const spotPlan = document.getElementById('homeSpotStagePlan');
      const spotDraw = document.getElementById('homeSpotDrawStat');
      const spotBubble = document.getElementById('homeSpotCatBubble');
      const spotCardBtn = document.getElementById('homeSpotCardBtn');
      if (spotBook) spotBook.textContent = book.name;
      if (spotPlan) spotPlan.textContent = `${book.clearedStages}/${p.stages} 关`;
      if (spotDraw) spotDraw.textContent = w1.availableDraws > 0 ? `余 ${w1.availableDraws} 抽` : `${w1.cardsOwned}/${w1.totalCards} 张`;
      if (spotCardBtn) {
        spotCardBtn.textContent = w1.availableDraws > 0
          ? `✦ 卡牌图鉴 (${w1.availableDraws}抽) ↗`
          : '✦ 卡牌图鉴 ↗';
      }
      if (spotBubble && book.easterEgg?.catLine && !spotBubble.dataset.userClicked) {
        spotBubble.textContent = `“${book.easterEgg.catLine}”`;
      }
    } catch {
      // Non-blocking decorative enhancement
    }
  }

  const HOME_CAT_ROASTS = [
    '“戳我没用，先点左边开始背词～”',
    '“每背对 10 词就能免费抽一张卡！”',
    '“点下方拆信，换个世界闯关吧。”',
    '“背完这一轮，本喵夸你一句。”',
    '“再摸鱼，错词就要找上门啦！”',
  ];

  function initHomeBridge() {
    const bookSelect = document.getElementById('desktopTodayBookSelect');
    const worldSelect = document.getElementById('desktopTodayWorldSelect');
    const guideBtn = document.getElementById('openOnboardingBtn');
    const spotCatBtn = document.getElementById('homeSpotCatBtn');
    const spotBubble = document.getElementById('homeSpotCatBubble');

    if (spotCatBtn && spotBubble) {
      let roastIdx = 0;
      spotCatBtn.addEventListener('click', () => {
        spotBubble.dataset.userClicked = '1';
        const line = HOME_CAT_ROASTS[roastIdx % HOME_CAT_ROASTS.length];
        roastIdx++;
        spotBubble.textContent = line;
        window.MociUX?.playTone?.('cat');
      });
    }

    if (bookSelect) {
      bookSelect.addEventListener('change', () => {
        setTimeout(() => syncBookWorldSummary(Number(bookSelect.value)), 60);
      });
      const mo = new MutationObserver(() => {
        if (bookSelect.options.length > 0) syncBookWorldSummary(Number(bookSelect.value));
      });
      mo.observe(bookSelect, { childList: true });
      setTimeout(() => syncBookWorldSummary(), 180);
      setTimeout(() => syncBookWorldSummary(), 900);
    }

    if (worldSelect) {
      worldSelect.addEventListener('change', async () => {
        const bId = Number(bookSelect?.value);
        if (bId && worldSelect.value === 'world1') {
          await fetch(`/api/desktop/worlds/world1/books/${bId}/bind`, { method: 'POST' }).catch(() => {});
          syncBookWorldSummary(bId);
        }
      });
    }

    window.addEventListener('hashchange', () => {
      if (location.hash === '#/adventure' || location.hash === '#/' || !location.hash) {
        syncBookWorldSummary();
      }
    });

    syncGuideButtonVisibility();

    if (guideBtn) {
      guideBtn.addEventListener('click', () => {
        openHomeTour(guideBtn);
      });
    }

    const replayBtn = document.getElementById('mociReplayGuideBtn');
    if (replayBtn) {
      replayBtn.addEventListener('click', () => {
        const panel = document.getElementById('mociMoreNavPanel');
        try { panel?.hidePopover?.(); } catch {}
        panel?.classList.remove('is-open');
        openHomeTour(document.getElementById('mociMoreNavBtn'));
      });
    }

    const mobileReplayBtn = document.getElementById('mociMobileReplayGuideBtn');
    if (mobileReplayBtn) {
      mobileReplayBtn.addEventListener('click', () => {
        const sheet = document.getElementById('mociMobileMoreSheet');
        try { sheet?.hidePopover?.(); } catch {}
        sheet?.classList.remove('is-open');
        openHomeTour(document.getElementById('mociMobileMoreBtn'));
      });
    }

    // 首次访问主界面自动启动分步高光导览（仅在今日首页触发，不打扰其他子页面）
    if (document.getElementById('desktopTodayHub')) {
      let seen = false;
      try { seen = localStorage.getItem(HOME_GUIDE_KEY) === '1'; } catch {}
      const onHome = !location.hash || location.hash === '#/' || location.hash === '#';
      if (!seen && onHome) {
        setTimeout(() => {
          const stillHome = !location.hash || location.hash === '#/' || location.hash === '#';
          if (stillHome) openHomeTour(guideBtn);
        }, 650);
      }
    }
  }

  window.MociOnboarding = {
    openHomeGuide: () => openHomeTour(document.getElementById('openOnboardingBtn')),
    openWorldGuide: () => startSpotlightTour(WORLD_STEPS, WORLD_GUIDE_KEY, {
      isHome: false,
      returnFocusTo: document.getElementById('w1WorldGuideBtn'),
    }),
    maybeStartWorldGuide: () => {
      let seen = false;
      try { seen = localStorage.getItem(WORLD_GUIDE_KEY) === '1'; } catch {}
      if (!seen) {
        setTimeout(() => {
          startSpotlightTour(WORLD_STEPS, WORLD_GUIDE_KEY, {
            isHome: false,
            returnFocusTo: document.getElementById('w1WorldGuideBtn'),
          });
        }, 550);
      }
    },
    syncBookWorldSummary,
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initHomeBridge);
  } else {
    initHomeBridge();
  }
})();
