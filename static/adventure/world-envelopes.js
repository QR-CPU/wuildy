'use strict';

/**
 * 墨词 · 万千词境「一世界一信封」选择弹窗
 * 点击「世界闯关」时弹出，每个世界拥有专属主题信封供用户拆封挑选
 */
(() => {
  const BOOK_KEY = 'wordmaster_selected_book';
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  let maskEl = null;
  let state = {
    bookId: '',
    bookName: '当前词书',
    wordCount: 0,
    w1Stages: 10,
    w1Tier: '标准篇',
    w1Chapters: 1,
    fogCompleted: 0,
    fogStageId: 1,
    openedWorld: null,
  };

  function getSelectedBookId() {
    const sel = document.getElementById('desktopTodayBookSelect');
    if (sel && sel.value) return sel.value;
    try { return localStorage.getItem(BOOK_KEY) || ''; } catch { return ''; }
  }

  async function refreshLiveMeta() {
    const bookId = getSelectedBookId();
    state.bookId = bookId;
    try {
      const [worldsRes, campRes] = await Promise.all([
        fetch(`/api/desktop/worlds${bookId ? `?bookId=${encodeURIComponent(bookId)}` : ''}`, { cache: 'no-store' }),
        fetch('/api/adventure/campaign', { cache: 'no-store' }),
      ]);
      if (worldsRes.ok) {
        const w = await worldsRes.json();
        const activeBook = w.activeBook || w.selectedBook;
        if (activeBook) {
          state.bookId = String(activeBook.id || bookId || '');
          state.bookName = activeBook.name || '当前词书';
          state.wordCount = Number(activeBook.totalWords || activeBook.wordCount) || 0;
        }
        const w1 = (w.worlds || []).find(x => x.id === 'world1');
        const plan = w1?.bookPlan || activeBook?.plan || w1?.adaptation;
        if (plan) {
          state.w1Stages = plan.stages || plan.stageCount || w1?.stageCount || 10;
          state.w1Tier = plan.tierLabel || '标准篇';
          state.w1Chapters = plan.chapterCount || plan.chapters || 1;
        }
      }
      if (campRes.ok) {
        const c = await campRes.json();
        state.fogCompleted = Math.max(0, Math.min(14, Number(c.completed) || 0));
        state.fogStageId = Math.max(1, Math.min(14, Number(c.current) || 1));
      }
    } catch {
      // keep safe defaults
    }
  }

  function ensureMask() {
    if (maskEl) return maskEl;
    maskEl = document.createElement('div');
    maskEl.id = 'worldEnvelopeModal';
    maskEl.className = 'we-mask';
    maskEl.hidden = true;
    maskEl.setAttribute('role', 'dialog');
    maskEl.setAttribute('aria-modal', 'true');
    maskEl.setAttribute('aria-label', '选择世界来信');
    maskEl.addEventListener('click', e => {
      if (e.target === maskEl) close();
    });
    document.addEventListener('keydown', e => {
      if (e.key === 'Escape' && maskEl && !maskEl.hidden) close();
    });
    document.body.appendChild(maskEl);
    return maskEl;
  }

  function world1Href() {
    return `/adventure/world1.html${state.bookId ? `?bookId=${encodeURIComponent(state.bookId)}` : ''}`;
  }

  function renderEnvelopesGrid() {
    const w1Plan = `${state.w1Tier} · ${state.w1Stages} 关${state.w1Chapters > 1 ? '（上下双篇）' : ''}`;
    const fogProgress = `已行 ${state.fogCompleted} / 14 关`;

    return `
      <div class="we-grid" role="list" aria-label="世界来信列表">
        <button type="button" class="we-env we-env--world1" data-we-pick="world1" role="listitem">
          <span class="we-env-flap" aria-hidden="true"></span>
          <span class="we-env-pocket" aria-hidden="true"></span>
          <span class="we-env-seal" aria-hidden="true">墨</span>
          <img class="we-env-cat" src="/adventure/assets/little-ink-cat.png" alt="" aria-hidden="true">
          <div class="we-env-top">
            <span class="we-env-badge">WORLD 01 · 生宣墨函</span>
            <span class="we-env-status">已开放</span>
          </div>
          <div class="we-env-bottom">
            <h3 class="we-env-name">山河补墨</h3>
            <p class="we-env-tagline">纯黑白水墨长卷 · 毒舌小墨猫伴行催学 · 33 张四级水墨卡</p>
            <div class="we-env-meta">
              <span>适配：${esc(w1Plan)}</span>
              <span class="we-env-cta">轻触拆封 →</span>
            </div>
          </div>
        </button>

        <button type="button" class="we-env we-env--fog" data-we-pick="fog" role="listitem">
          <span class="we-env-flap" aria-hidden="true"></span>
          <span class="we-env-pocket" aria-hidden="true"></span>
          <span class="we-env-seal" aria-hidden="true">M</span>
          <span class="we-env-postmark" aria-hidden="true">旧邮路<br>001</span>
          <div class="we-env-top">
            <span class="we-env-badge">经典旅程 · 羊皮蜡封</span>
            <span class="we-env-status">已开放</span>
          </div>
          <div class="we-env-bottom">
            <h3 class="we-env-name">雾桥来信</h3>
            <p class="we-env-tagline">旅行与咒语 · 从旧邮亭穿过古林与迷雾，走完十四段行路</p>
            <div class="we-env-meta">
              <span>${esc(fogProgress)} · 渡火营地</span>
              <span class="we-env-cta">轻触拆封 →</span>
            </div>
          </div>
        </button>

        <button type="button" class="we-env we-env--world2" data-we-pick="world2" role="listitem">
          <span class="we-env-flap" aria-hidden="true"></span>
          <span class="we-env-pocket" aria-hidden="true"></span>
          <span class="we-env-seal" aria-hidden="true">✦</span>
          <div class="we-env-top">
            <span class="we-env-badge">WORLD 02 · 星夜烫金函</span>
            <span class="we-env-status">敬请期待</span>
          </div>
          <div class="we-env-bottom">
            <h3 class="we-env-name">第二世界 · 筹备中</h3>
            <p class="we-env-tagline">全新美学画风 · 新性格伴行桌宠 · 独立专属世界卡池</p>
            <div class="we-env-meta">
              <span>多词书弹性适配筹备中</span>
              <span class="we-env-cta">抢先拆看预告 →</span>
            </div>
          </div>
        </button>

        <button type="button" class="we-env we-env--world3" data-we-pick="world3" role="listitem">
          <span class="we-env-flap" aria-hidden="true"></span>
          <span class="we-env-pocket" aria-hidden="true"></span>
          <span class="we-env-seal" aria-hidden="true"><span>?</span></span>
          <div class="we-env-top">
            <span class="we-env-badge">WORLD 03+ · 幽翠秘境函</span>
            <span class="we-env-status">敬请期待</span>
          </div>
          <div class="we-env-bottom">
            <h3 class="we-env-name">更多平行词境</h3>
            <p class="we-env-tagline">一个世界一封信、一套卡池与一段旅程，后续陆续寄达</p>
            <div class="we-env-meta">
              <span>每一本词书皆可跨界闯关</span>
              <span class="we-env-cta">查看未来规划 →</span>
            </div>
          </div>
        </button>
      </div>`;
  }

  function renderOpenedWorld(id) {
    if (id === 'world1') {
      const w1Plan = `${state.bookName}（${state.wordCount} 词）自动适配 ${state.w1Stages} 关 · ${state.w1Tier}`;
      return `
        <article class="we-opened we-opened--world1">
          <button type="button" class="we-opened-back" data-we-back>← 返回全部信封</button>
          <div class="we-opened-body">
            <div class="we-opened-visual">
              <img src="/adventure/assets/world1-scroll-map.webp" alt="山河补墨水墨长卷">
            </div>
            <div>
              <p class="we-kicker">已拆封 · WORLD 01 · 朱砂印启</p>
              <h3 class="we-opened-title">山河补墨</h3>
              <p class="we-opened-copy">宣纸已铺展，毒舌小墨猫正蹲在砚台边等你落墨。不是打怪扣血，而是每答对一轮词汇就为纯黑白长卷补上一笔新墨，通关还能赢墨鱼干、点亮词书专属勋章。</p>
              <div class="we-opened-pills">
                <span>${esc(w1Plan)}</span>
                <span>毒舌动态小墨猫</span>
                <span>33 张专属水墨卡</span>
              </div>
              <div class="we-opened-actions">
                <a class="we-btn-primary" href="${esc(world1Href())}">展开《山河补墨》世界 →</a>
                <a class="we-btn-secondary" href="#/cards?world=world1" data-we-dismiss>查看世界 01 卡牌合集 ↗</a>
              </div>
            </div>
          </div>
        </article>`;
    }

    if (id === 'fog') {
      return `
        <article class="we-opened we-opened--fog">
          <button type="button" class="we-opened-back" data-we-back>← 返回全部信封</button>
          <div class="we-opened-body">
            <div class="we-opened-visual">
              <img src="/adventure/assets/mist-campaign-map-v4-dusk.webp" alt="雾桥来信地图">
            </div>
            <div>
              <p class="we-kicker">已拆封 · 经典旅程 · 旧邮路第 001 封</p>
              <h3 class="we-opened-title">旅行与咒语 · 雾桥来信</h3>
              <p class="we-opened-copy">旧邮路的守信人寄来这封蜡封信件：每天完成学习计划，沿着十四段路标走过低地、古林与雪山，途中可在渡火营地休整，并拾取散落在路旁的五封线索残笺。</p>
              <div class="we-opened-pills">
                <span>当前进度：${state.fogCompleted} / 14 关</span>
                <span>渡火营地休整</span>
                <span>沿途拾笺解谜</span>
              </div>
              <div class="we-opened-actions">
                <a class="we-btn-primary" href="/adventure/journey.html?stage=${state.fogStageId}">展开雾桥旅程 →</a>
                <button type="button" class="we-btn-secondary" data-we-reread-fog>重读原版蜡封来信</button>
              </div>
            </div>
          </div>
        </article>`;
    }

    if (id === 'world2') {
      return `
        <article class="we-opened we-opened--world2">
          <button type="button" class="we-opened-back" data-we-back>← 返回全部信封</button>
          <div class="we-opened-body">
            <div class="we-opened-visual" style="background:radial-gradient(circle,#293a6b,#121931);font-size:48px;color:#f3d796">✦</div>
            <div>
              <p class="we-kicker" style="color:#f3d796">WORLD 02 · 星夜来信 · 敬请期待</p>
              <h3 class="we-opened-title">第二世界正在筹备中</h3>
              <p class="we-opened-copy">这封烫金星夜信函尚未盖上最终启程印——全新的视觉世界观、全新性格的互动桌宠、独立卡池与「词书 × 世界」联动成就正在打磨中，很快就会寄到你的书桌前！</p>
              <div class="we-opened-pills">
                <span>全新画风世界</span>
                <span>独立世界卡牌合集</span>
                <span>新性格动态桌宠</span>
              </div>
              <div class="we-opened-actions">
                <a class="we-btn-primary" href="${esc(world1Href())}">先去世界 01《山河补墨》逛逛 →</a>
                <button type="button" class="we-btn-secondary" data-we-back>换一封信看看</button>
              </div>
            </div>
          </div>
        </article>`;
    }

    return `
      <article class="we-opened we-opened--world3">
        <button type="button" class="we-opened-back" data-we-back>← 返回全部信封</button>
        <div class="we-opened-body">
          <div class="we-opened-visual" style="background:radial-gradient(circle,#264c44,#122220);font-size:44px;color:#cbece2">✧</div>
          <div>
            <p class="we-kicker" style="color:#cbece2">WORLD 03+ · 更多平行词境 · 敬请期待</p>
            <h3 class="we-opened-title">更多世界，陆续寄达</h3>
            <p class="we-opened-copy">在墨词，背单词不只是刷列表，而是在一个个风格迥异的平行世界里穿行。未来每开启一个新世界，都会以一封专属主题信封的方式呈现在这里，并自带独立卡牌合集与词书适配。</p>
            <div class="we-opened-pills">
              <span>一世界一信封</span>
              <span>一世界一卡池</span>
              <span>多词书进度独立保存</span>
            </div>
            <div class="we-opened-actions">
              <a class="we-btn-primary" href="${esc(world1Href())}">立即启程世界 01 →</a>
              <button type="button" class="we-btn-secondary" data-we-back>返回信封墙</button>
            </div>
          </div>
        </div>
      </article>`;
  }

  function paint() {
    const mask = ensureMask();
    const bookText = state.wordCount > 0
      ? `当前携书：<strong>${esc(state.bookName)}</strong>（${state.wordCount} 词 · 世界 01 自动排布 ${state.w1Stages} 关）`
      : `当前携书：<strong>${esc(state.bookName)}</strong>（进入世界后可随时切换词书）`;

    mask.innerHTML = `
      <div class="we-dialog">
        <div class="we-head">
          <div>
            <p class="we-kicker">MOCI WORLD POST · 万千词境来信</p>
            <h2 class="we-title">${state.openedWorld ? '信函已启封' : '拆一封信，选一个世界启程'}</h2>
            <p class="we-sub">${state.openedWorld ? '确认启程方向，或返回挑选另一封世界来信。' : '一封信对应一个独立世界：轻触你心仪的主题信封，拆封查看并进入闯关。'}</p>
          </div>
          <button type="button" class="we-close" data-we-close aria-label="关闭世界来信弹窗">×</button>
        </div>

        <div class="we-book-strip">
          <span>📚 ${bookText}</span>
          <span>每个世界进度与卡牌合集完全独立</span>
        </div>

        ${state.openedWorld ? renderOpenedWorld(state.openedWorld) : renderEnvelopesGrid()}

        <div class="we-foot">
          <span>提示：随时可在世界大厅右上角点「✉ 拆信选世界」重新唤出此弹窗</span>
          <button type="button" class="we-foot-close" data-we-close>暂不拆信，留在大厅看看</button>
        </div>
      </div>`;

    mask.querySelectorAll('[data-we-close], [data-we-dismiss]').forEach(btn => {
      btn.addEventListener('click', () => close());
    });

    mask.querySelectorAll('[data-we-pick]').forEach(card => {
      card.addEventListener('click', () => {
        const id = card.dataset.wePick;
        card.classList.add('is-unsealing');
        setTimeout(() => {
          state.openedWorld = id;
          paint();
        }, 280);
      });
    });

    mask.querySelectorAll('[data-we-back]').forEach(btn => {
      btn.addEventListener('click', () => {
        state.openedWorld = null;
        paint();
      });
    });

    mask.querySelector('[data-we-reread-fog]')?.addEventListener('click', () => {
      close();
      document.getElementById('rereadLetter')?.click();
    });
  }

  async function open() {
    if (document.documentElement.classList.contains('is-android-app')) return;
    state.openedWorld = null;
    const mask = ensureMask();
    paint();
    mask.hidden = false;
    await refreshLiveMeta();
    if (!mask.hidden && !state.openedWorld) paint();
  }

  function close() {
    if (maskEl) maskEl.hidden = true;
    state.openedWorld = null;
  }

  window.MociWorldEnvelopes = { open, close };

  document.addEventListener('DOMContentLoaded', () => {
    document.getElementById('openWorldEnvelopesBtn')?.addEventListener('click', () => open());
  });
})();
