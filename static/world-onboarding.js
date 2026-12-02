'use strict';

/**
 * 墨词 · 多世界「选书 × 选世界」联动桥接 + 毒舌小墨猫新手引导（Onboarding）
 * 同时支持主界面 (index.html) 与世界地图页 (adventure/world1.html)
 */
(() => {
  const HOME_GUIDE_KEY = 'wordmaster_onboarding_home_v1';
  const WORLD_GUIDE_KEY = 'wordmaster_onboarding_w1_v1';
  const BOOK_KEY = 'wordmaster_selected_book';

  const HOME_STEPS = [
    {
      kicker: '新手引导 1 / 4 · 选书 × 选世界',
      title: '先挑词书，再选同行世界',
      catLine: '“别光盯着屏幕发呆！选好想背的词书，再挑个世界，本猫马上按词量给你排好关卡。”',
      body: '在首页「当前学习词库」下方可以顺手选择「同行闯关世界」（目前开放世界 01《山河补墨》，更多不同画风的世界敬请期待）。不同词书进入同一世界时，会自动适配 6 / 10 / 14 / 28 关，每本书进度独立保存！',
      highlights: ['短词书自动精简 6 关，大部头自动扩展双篇 28 关', '每本「词书 × 世界」都有专属定制成就勋章'],
    },
    {
      kicker: '新手引导 2 / 4 · 世界补墨与毒舌桌宠',
      title: '不是打怪，是落墨补山河',
      catLine: '“答错不扣血，只回炉记牢；但你敢摸鱼发呆，我可不会客气哦。”',
      body: '点进《山河补墨》世界，点击朱砂印章即可开启一轮轻松词题（约 6~10 词）。画卷里的黑猫是活的桌宠：单击听毒舌催学、鼠标来回蹭可撸猫（撸过头会炸毛催你学习），按住拎起后颈拖到朱砂印章上还能直接开考！',
      highlights: ['支持 🍵温润 / 😼毒舌 / 🔥地狱 三档火力随时切换', '通关或连对 5 词自动赚「墨鱼干」，靠实力投喂解锁称号'],
    },
    {
      kicker: '新手引导 3 / 4 · 抽卡图鉴与三层成就',
      title: '每答对 10 个词，免费抽一张藏卡',
      catLine: '“背词攒抽数、保底不落空，重复抽到还能揭开卡背隐藏故事！”',
      body: '无论在「今日学习」还是「世界闯关」，每累计答对 10 个词自动获得 1 次抽卡机会，去「卡牌」页抽取世界 01 的 33 张四级水墨藏卡（N/R/SR/UR，10 抽 SR+ 软保底，35 抽 UR 保底）。所有进度实时汇总进三层「成就」墙。',
      highlights: ['抽卡纯观赏收集，绝不打乱艾宾浩斯复习曲线', '成就只累加不替代，全对与带错坚持通关可同时拥有'],
    },
    {
      kicker: '新手引导 4 / 4 · 英语训练与电影院',
      title: '背累了？来点听力与电影调剂',
      catLine: '“废话讲完啦！现在点下方按钮直接开闯，还是先回首页挑本词书？”',
      body: '顶栏还藏着两处宝藏：「英语训练」内置四六级、专四等离线听力与读写练习；「电影院」支持边看片边积累地道表达。以后随时点顶栏的「? 引导」都能再叫我出来讲一遍。',
      highlights: ['随时可点击顶栏「? 引导」重新查看本指南', '全部学习记录均安全保存在你的本机，离线也能流畅用'],
    },
  ];

  const WORLD_STEPS = [
    {
      kicker: '世界指南 1 / 3 · 动态适配关数',
      title: '换一本词书，整座山河重新排关',
      catLine: '“看见右边选书栏没？不同词量会自动排成 6 / 10 / 14 / 28 关，每本书进度互不覆盖！”',
      body: '点击地图上亮起的朱砂印章（或右侧「开始补墨」按钮）就能开闯。若你选的是考研/专四专八等大部头，地图上方会出现「上篇 · 初墨 / 下篇 · 深墨」切换条，一共 28 关等你慢慢攻克。',
      highlights: ['点顶部「重看展卷」随时回放全屏五幕水墨大片', '点「预演全卷」可拖动滑杆提前预览整幅山河显影'],
    },
    {
      kicker: '世界指南 2 / 3 · 调戏毒舌小墨猫',
      title: '点、摸、拎后颈，样样都能玩',
      catLine: '“警告：连撸我五下还不背词，我是真的会炸毛催你干活的！”',
      body: '画卷里的小墨猫会沿着已解锁山路自己巡逻并留下水墨爪印。按住它不放可以“拎后颈”拖拽——直接拖到已解锁的朱砂印章上松手，就能一秒开考！想专注时，顶部工具栏可切「乖乖站岗」或「回砚睡觉」。',
      highlights: ['答题弹窗里小墨猫会全程蹲角落监考，精准吐槽二进宫错词', '通关后会踩着小爪印一路小跑到下一关'],
    },
    {
      kicker: '世界指南 3 / 3 · 火力档位与墨鱼干',
      title: '靠背词赢墨鱼干，驯服毒舌监学',
      catLine: '“空着手别想喂我！通关一关或连对 5 词才给鱼干，去拿实力说话！”',
      body: '右侧小墨猫面板可随时切换 🍵温润 / 😼毒舌 / 🔥地狱 三档催学火力。通关或连对 5 词赢得「墨鱼干」后，点「喂墨鱼干」即可提升默契称号。更多平行世界也在筹备中，敬请期待！',
      highlights: ['本世界 33 张专属水墨卡请在「抽卡·图鉴」页抽取', '随时点顶栏「? 引导」可再次打开本指南'],
    },
  ];

  function ensureSharedModalStyles() {
    if (document.getElementById('mociOnboardingStyle')) return;
    const style = document.createElement('style');
    style.id = 'mociOnboardingStyle';
    style.textContent = `
      .moci-ob-mask {
        position: fixed;
        inset: 0;
        z-index: 120;
        display: grid;
        place-items: center;
        padding: 18px;
        background: rgba(20, 19, 16, 0.58);
        backdrop-filter: blur(6px);
        animation: mociObFade 0.22s ease;
      }
      @keyframes mociObFade { from { opacity: 0; } to { opacity: 1; } }
      .moci-ob-card {
        width: min(560px, 100%);
        background: linear-gradient(160deg, #fcfaf4, #f3ede0);
        color: #1e1d1a;
        border: 1.5px solid rgba(30, 29, 26, 0.24);
        border-radius: 18px;
        padding: 24px 26px 22px;
        box-shadow: 0 26px 70px rgba(15, 14, 11, 0.34);
        font-family: 'Noto Sans SC', 'PingFang SC', 'Microsoft YaHei', sans-serif;
      }
      .moci-ob-head {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 12px;
        margin-bottom: 14px;
      }
      .moci-ob-kicker {
        font-size: 11.5px;
        letter-spacing: 0.1em;
        color: #b43a2f;
        font-weight: 700;
      }
      .moci-ob-skip {
        border: 1px solid rgba(30, 29, 26, 0.18);
        background: #fff;
        color: #6b665e;
        padding: 4px 11px;
        border-radius: 999px;
        font-size: 12px;
        cursor: pointer;
      }
      .moci-ob-hero {
        display: grid;
        grid-template-columns: 82px minmax(0, 1fr);
        gap: 14px;
        align-items: center;
        padding: 12px 14px;
        border-radius: 14px;
        background: rgba(255, 255, 255, 0.85);
        border: 1px solid rgba(30, 29, 26, 0.1);
        margin-bottom: 14px;
      }
      .moci-ob-hero img {
        width: 82px;
        height: 82px;
        object-fit: contain;
        filter: drop-shadow(0 6px 10px rgba(0, 0, 0, 0.16));
      }
      .moci-ob-hero h2 {
        margin: 0 0 6px;
        font-family: 'Noto Serif SC', 'Songti SC', serif;
        font-size: 21px;
        color: #1e1d1a;
      }
      .moci-ob-catline {
        margin: 0;
        font-size: 13px;
        color: #8c281f;
        font-weight: 600;
        line-height: 1.5;
      }
      .moci-ob-body {
        margin: 0 0 12px;
        font-size: 14px;
        line-height: 1.72;
        color: #36332e;
      }
      .moci-ob-list {
        margin: 0 0 18px;
        padding: 10px 14px;
        list-style: none;
        border-radius: 10px;
        background: rgba(30, 29, 26, 0.045);
        display: flex;
        flex-direction: column;
        gap: 6px;
        font-size: 12.5px;
        color: #4f4a42;
      }
      .moci-ob-list li::before {
        content: '✦ ';
        color: #b43a2f;
        font-weight: 700;
      }
      .moci-ob-foot {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 10px;
        flex-wrap: wrap;
      }
      .moci-ob-dots {
        display: flex;
        gap: 6px;
      }
      .moci-ob-dots i {
        display: block;
        width: 18px;
        height: 5px;
        border-radius: 999px;
        background: rgba(30, 29, 26, 0.16);
      }
      .moci-ob-dots i.is-on {
        background: #b43a2f;
        width: 26px;
      }
      .moci-ob-actions {
        display: flex;
        gap: 8px;
      }
      .moci-ob-btn {
        border: 1px solid rgba(30, 29, 26, 0.22);
        background: #fff;
        color: #1e1d1a;
        padding: 9px 16px;
        border-radius: 10px;
        font-size: 13.5px;
        font-weight: 600;
        cursor: pointer;
        text-decoration: none;
      }
      .moci-ob-btn.is-primary {
        background: #b43a2f;
        border-color: #b43a2f;
        color: #fff;
      }
      .moci-ob-btn.is-primary:hover { background: #8c281f; }
    `;
    document.head.appendChild(style);
  }

  function showGuideModal(steps, storageKey, { isHome = false } = {}) {
    ensureSharedModalStyles();
    document.querySelector('.moci-ob-mask')?.remove();

    let idx = 0;
    const mask = document.createElement('div');
    mask.className = 'moci-ob-mask';
    mask.setAttribute('role', 'dialog');
    mask.setAttribute('aria-modal', 'true');

    const close = () => {
      try { localStorage.setItem(storageKey, '1'); } catch {}
      mask.remove();
    };

    const render = () => {
      const s = steps[idx];
      const isLast = idx === steps.length - 1;
      const savedBook = (() => { try { return localStorage.getItem(BOOK_KEY) || ''; } catch { return ''; } })();
      const worldUrl = `/adventure/world1.html${savedBook ? `?bookId=${encodeURIComponent(savedBook)}` : ''}`;

      mask.innerHTML = `
        <div class="moci-ob-card">
          <div class="moci-ob-head">
            <span class="moci-ob-kicker">${s.kicker}</span>
            <button type="button" class="moci-ob-skip" data-ob-close>跳过引导</button>
          </div>
          <div class="moci-ob-hero">
            <img src="/adventure/assets/little-ink-cat.png" alt="伴行小墨猫">
            <div>
              <h2>${s.title}</h2>
              <p class="moci-ob-catline">${s.catLine}</p>
            </div>
          </div>
          <p class="moci-ob-body">${s.body}</p>
          <ul class="moci-ob-list">
            ${s.highlights.map(h => `<li>${h}</li>`).join('')}
          </ul>
          <div class="moci-ob-foot">
            <div class="moci-ob-dots">
              ${steps.map((_, i) => `<i class="${i === idx ? 'is-on' : ''}"></i>`).join('')}
            </div>
            <div class="moci-ob-actions">
              ${idx > 0 ? '<button type="button" class="moci-ob-btn" data-ob-prev>上一步</button>' : ''}
              ${isLast && isHome ? `<a class="moci-ob-btn" href="${worldUrl}" data-ob-go>去《山河补墨》世界 →</a>` : ''}
              <button type="button" class="moci-ob-btn is-primary" data-ob-next>${isLast ? '明白了，开背！' : '下一步 →'}</button>
            </div>
          </div>
        </div>
      `;

      mask.querySelector('[data-ob-close]')?.addEventListener('click', close);
      mask.querySelector('[data-ob-go]')?.addEventListener('click', () => {
        try { localStorage.setItem(storageKey, '1'); } catch {}
      });
      mask.querySelector('[data-ob-prev]')?.addEventListener('click', () => {
        if (idx > 0) { idx--; render(); }
      });
      mask.querySelector('[data-ob-next]')?.addEventListener('click', () => {
        if (isLast) close();
        else { idx++; render(); }
      });
    };

    mask.addEventListener('click', e => {
      if (e.target === mask) close();
    });
    render();
    document.body.appendChild(mask);
  }

  // ---- 首页 & 万千世界大厅「选书 × 选世界」实时适配桥接 ----
  async function syncBookWorldSummary(explicitBookId = null) {
    const noteEl = document.getElementById('desktopWorldAdaptNote');
    const enterLink = document.getElementById('desktopWorldEnterLink');
    const portalDesc = document.getElementById('world1PortalAdaptDesc');
    const portalEnter = document.getElementById('world1PortalEnterBtn');
    const portalFoot = document.getElementById('world1PortalFoot');
    if (!noteEl && !portalDesc) return;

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
      const spotBook = document.getElementById('homeSpotBookName');
      const spotPlan = document.getElementById('homeSpotStagePlan');
      const spotDraw = document.getElementById('homeSpotDrawStat');
      const spotBubble = document.getElementById('homeSpotCatBubble');
      const spotCardBtn = document.getElementById('homeSpotCardBtn');
      if (spotBook) spotBook.textContent = book.name;
      if (spotPlan) spotPlan.textContent = `${book.clearedStages}/${p.stages} 关 · ${p.stages} 关制`;
      if (spotDraw) spotDraw.textContent = w1.availableDraws > 0 ? `可抽 ${w1.availableDraws} 次！` : `${w1.cardsOwned}/${w1.totalCards} 张`;
      if (spotCardBtn) {
        spotCardBtn.textContent = w1.availableDraws > 0
          ? `✦ 去抽卡（余 ${w1.availableDraws} 抽）↗`
          : '✦ 卡牌合集 ↗';
      }
      if (spotBubble && book.easterEgg?.catLine && !spotBubble.dataset.userClicked) {
        spotBubble.innerHTML = `<strong>小墨猫：</strong>“${book.easterEgg.catLine}”`;
      }
    } catch {
      // Non-blocking decorative enhancement
    }
  }

  const HOME_CAT_ROASTS = [
    '戳我没用，单词不会自己长进脑子里的！快点右边开始今日学习～',
    '每背对 10 个词就能免费抽一张水墨卡，你确定还要发呆吗？',
    '点「拆信进世界闯关」挑封信吧，山河长卷都快干成白纸啦！',
    '今天背完这一轮，本喵破例夸你一句聪明。',
    '再摸鱼我就把你上次背错的词贴满整幅山水画哦！',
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
        spotBubble.innerHTML = `<strong>小墨猫：</strong>“${line}”`;
        window.MociUX?.playTone?.('tap');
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
      // Initial sync after app.js populates options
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

    if (guideBtn) {
      guideBtn.addEventListener('click', () => {
        showGuideModal(HOME_STEPS, HOME_GUIDE_KEY, { isHome: true });
      });
    }

    // 首次访问桌面主界面自动弹出新手引导（仅弹一次）
    if (document.getElementById('desktopTodayHub')) {
      let seen = false;
      try { seen = localStorage.getItem(HOME_GUIDE_KEY) === '1'; } catch {}
      if (!seen) {
        setTimeout(() => {
          showGuideModal(HOME_STEPS, HOME_GUIDE_KEY, { isHome: true });
        }, 700);
      }
    }
  }

  window.MociOnboarding = {
    openHomeGuide: () => showGuideModal(HOME_STEPS, HOME_GUIDE_KEY, { isHome: true }),
    openWorldGuide: () => showGuideModal(WORLD_STEPS, WORLD_GUIDE_KEY, { isHome: false }),
    maybeStartWorldGuide: () => {
      let seen = false;
      try { seen = localStorage.getItem(WORLD_GUIDE_KEY) === '1'; } catch {}
      if (!seen) {
        setTimeout(() => showGuideModal(WORLD_STEPS, WORLD_GUIDE_KEY, { isHome: false }), 550);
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
