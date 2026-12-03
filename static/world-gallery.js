'use strict';

(function initWorldGallery() {
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const RARITY_LABEL = { N: 'N · 素宣纯墨', R: 'R · 暖宣浅绛', SR: 'SR · 细绢青绿', UR: 'UR · 洒金泥金' };
  const lockedArtHtml = (rarity = 'N') => `
    <div class="w1-locked-art" data-rarity="${esc(rarity)}" aria-hidden="true">
      <svg viewBox="0 0 64 64" class="w1-lock-icon" focusable="false">
        <rect x="13" y="8" width="38" height="48" rx="5" />
        <path d="M23 8V5.5A9 9 0 0 1 41 5.5V8M25 30v-3a7 7 0 0 1 14 0v3M21 30h22v15H21z" />
        <path d="M32 36v4" />
      </svg>
      <span class="w1-locked-label">未解锁</span>
      <small class="w1-locked-sub">落墨抽卡解锁</small>
    </div>`;

  const WorldCards = {
    mode: 'legacy', // 'legacy' (原版默认) | 'world1' | 'world2'
    filter: 'all',  // 'all' | 'UR' | 'SR' | 'R' | 'N' | 'wuyue' | 'cat-chronicle'
    previewAll: false,
    data: null,

    async render(preferredMode) {
      const mount = document.getElementById('world1CardsSection');
      const legacyHero = document.getElementById('cardsNormalHero');
      const legacyStyle = document.querySelector('.card-gallery-style');
      const legacyChapters = document.getElementById('journalChapters');
      const legacyHeading = document.getElementById('journalAlbumHeading');
      const legacyGrid = document.getElementById('cardsGrid');
      const switcher = document.getElementById('worldCardsSwitcher');

      if (!mount || !switcher) return;
      if (preferredMode && ['legacy', 'world1', 'world2'].includes(preferredMode)) {
        this.mode = preferredMode;
      }
      switcher.hidden = false;
      switcher.querySelectorAll('[data-world-mode]').forEach(btn => {
        btn.setAttribute('aria-pressed', String(btn.dataset.worldMode === this.mode));
      });

      const showLegacy = this.mode === 'legacy';
      mount.hidden = showLegacy;
      if (legacyHero) legacyHero.classList.toggle('hidden', !showLegacy);
      if (legacyStyle) legacyStyle.classList.toggle('hidden', !showLegacy);
      if (legacyChapters) legacyChapters.classList.toggle('hidden', !showLegacy);
      if (legacyHeading) legacyHeading.classList.toggle('hidden', !showLegacy);
      if (legacyGrid) legacyGrid.classList.toggle('hidden', !showLegacy);

      if (showLegacy) return;

      if (this.mode === 'world2') {
        this.paintComingSoon();
        return;
      }

      if (this.data) {
        this.paint();
      } else {
        mount.innerHTML = '<p style="padding:20px;color:#7c776d">正在展开《山河补墨》卡牌合集……</p>';
      }
      try {
        const res = await fetch('/api/desktop/worlds/world1/cards', { cache: 'no-store' });
        if (!res.ok) throw new Error('世界 01 卡牌合集读取失败');
        this.data = await res.json();
        if (this.mode === 'world1') this.paint();
      } catch (err) {
        if (!this.data) mount.innerHTML = `<p style="padding:20px;color:#b43a2f">${esc(err.message)}</p>`;
      }
    },

    paintComingSoon() {
      const mount = document.getElementById('world1CardsSection');
      if (!mount) return;
      mount.innerHTML = `
        <section class="world-soon-collection">
          <div class="coming-worlds-grid" style="margin-bottom:18px">
            <article class="coming-world-card">
              <span class="coming-world-badge">WORLD 02 · 卡牌合集筹备中</span>
              <h2>世界 02 · 专属卡牌合集（敬请期待）</h2>
              <p>每个世界都拥有自己独立的卡池、稀有度画风与收集图鉴，不会覆盖或删改原有的「经典墨藏」和「世界 01 · 山河补墨」卡牌。</p>
              <small>一个世界 · 一套独立卡池 · 独立抽卡与收集进度</small>
            </article>
            <article class="coming-world-card">
              <span class="coming-world-badge">WORLD 03+ · 更多世界敬请期待</span>
              <h2>更多主题世界卡牌合集</h2>
              <p>未来每开放一个全新词境世界，都会在这里自动新增对应的专属卡牌合集标签，你可以自由切换收藏。</p>
              <small>所有已收集卡牌永久保留，彼此完全独立</small>
            </article>
          </div>
          <div class="world-soon-actions">
            <button type="button" class="w1-draw-primary" data-jump-collection="legacy">返回经典墨藏（62 张）</button>
            <button type="button" class="w1-draw-secondary" data-jump-collection="world1">查看世界 01 · 山河补墨合集（33 张）</button>
          </div>
        </section>`;
      mount.querySelectorAll('[data-jump-collection]').forEach(btn => {
        btn.onclick = () => {
          this.mode = btn.dataset.jumpCollection;
          this.render();
        };
      });
    },

    paint() {
      const mount = document.getElementById('world1CardsSection');
      const d = this.data;
      if (!mount || !d) return;
      const q = d.quota;

      const filtered = d.cards.filter(c => {
        if (this.filter === 'all') return true;
        if (['UR', 'SR', 'R', 'N'].includes(this.filter)) return c.rarity === this.filter;
        return c.series === this.filter;
      });

      const wuyue = d.series.find(s => s.id === 'wuyue') || { owned: 0, total: 5 };
      const cats = d.series.find(s => s.id === 'cat-chronicle') || { owned: 0, total: 3 };

      mount.innerHTML = `
        <section class="w1-gallery-hero">
          <div>
            <p class="w1-gallery-kicker">WORLD 01 · 山河补墨卡池（纯收集观赏，不干涉关卡与复习）</p>
            <h2>山河补墨 · 四级水墨图鉴</h2>
            <div class="w1-gallery-stats">
              <div class="w1-stat-box"><span>图鉴进度</span><strong>${d.uniqueOwned} / ${d.totalCards}</strong></div>
              <div class="w1-stat-box"><span>可抽次数</span><strong style="color:#b43a2f">${q.availableDraws} 次</strong></div>
              <div class="w1-stat-box"><span>每 10 词进度</span><strong>${q.progressInCurrentTen} / ${q.wordsPerDraw}</strong></div>
              <div class="w1-stat-box"><span>今日已抽</span><strong>${q.todayUsed} / ${q.dailyCap}</strong></div>
            </div>
            <p class="w1-pity-line">
              概率：N 60% · R 26% · SR 11% · UR 3% ｜ 软保底：距 SR+ 还差 <strong>${q.pity.srPityRemaining}</strong> 抽，距 UR 还差 <strong>${q.pity.urPityRemaining}</strong> 抽 ｜ 可重复抽卡逐层解锁更深文案
            </p>
          </div>
          <div class="w1-draw-actions">
            <button type="button" class="w1-draw-primary" id="w1RealDrawBtn" ${q.availableDraws > 0 ? '' : 'disabled'}>
              ${q.availableDraws > 0 ? `✦ 落墨抽卡（余 ${q.availableDraws} 抽）` : `再答对 ${q.wordsToNext} 词可抽`}
            </button>
            <button type="button" class="w1-draw-secondary" id="w1SimDrawBtn">试抽体验一次（不保存）</button>
            <button type="button" class="w1-draw-secondary" id="w1PreviewAllBtn">${this.previewAll ? '退出全图鉴预览' : '预览全部 33 张卡面'}</button>
          </div>
        </section>

        <div class="w1-filter-bar">
          <div class="w1-filter-pills">
            <button type="button" class="w1-filter-pill" data-w1-filter="all" aria-pressed="${this.filter === 'all'}">全部 (${d.totalCards})</button>
            <button type="button" class="w1-filter-pill" data-w1-filter="UR" aria-pressed="${this.filter === 'UR'}">UR 泥金 (${d.rarityCounts.UR}/${d.rarityTotals.UR})</button>
            <button type="button" class="w1-filter-pill" data-w1-filter="SR" aria-pressed="${this.filter === 'SR'}">SR 青绿 (${d.rarityCounts.SR}/${d.rarityTotals.SR})</button>
            <button type="button" class="w1-filter-pill" data-w1-filter="R" aria-pressed="${this.filter === 'R'}">R 浅绛 (${d.rarityCounts.R}/${d.rarityTotals.R})</button>
            <button type="button" class="w1-filter-pill" data-w1-filter="N" aria-pressed="${this.filter === 'N'}">N 纯墨 (${d.rarityCounts.N}/${d.rarityTotals.N})</button>
            <button type="button" class="w1-filter-pill" data-w1-filter="wuyue" aria-pressed="${this.filter === 'wuyue'}">五岳系列 (${wuyue.owned}/${wuyue.total})</button>
            <button type="button" class="w1-filter-pill" data-w1-filter="cat-chronicle" aria-pressed="${this.filter === 'cat-chronicle'}">宣纸猫影 (${cats.owned}/${cats.total})</button>
          </div>
        </div>

        <div class="w1-card-grid">
          ${filtered.map(c => {
            const shownOwned = c.owned || this.previewAll;
            const dots = Array.from({ length: c.totalLayers }, (_, idx) =>
              `<i class="${idx < c.unlockedLayers ? 'is-open' : ''}"></i>`
            ).join('');
            return `
              <button type="button" class="w1-card${shownOwned ? '' : ' is-locked'}" data-rarity="${esc(c.rarity)}" data-w1-slug="${esc(c.slug)}">
                <div class="w1-card-art">
                  ${shownOwned ? `<img src="${esc(c.image)}" alt="${esc(c.title)}" loading="lazy">` : lockedArtHtml(c.rarity)}
                  <span class="w1-rarity-badge" data-rarity="${esc(c.rarity)}">${esc(c.rarity)}</span>
                  ${c.count > 0 ? `<span class="w1-count-badge">×${c.count}</span>` : ''}
                </div>
                <div class="w1-card-meta">
                  <strong>${shownOwned ? esc(c.title) : '未解锁'}</strong>
                  <small>
                    <span>${esc(c.category)}${shownOwned && c.narrative_role ? ' · ' + esc(c.narrative_role) : ''}</span>
                    <span class="w1-layer-dots" title="重复抽到解锁更深描述">${dots}</span>
                  </small>
                </div>
              </button>`;
          }).join('')}
        </div>`;

      mount.querySelectorAll('[data-w1-filter]').forEach(btn => {
        btn.onclick = () => { this.filter = btn.dataset.w1Filter; this.paint(); };
      });
      mount.querySelectorAll('[data-w1-slug]').forEach(btn => {
        btn.onclick = () => this.openCardDetail(btn.dataset.w1Slug);
      });
      document.getElementById('w1RealDrawBtn')?.addEventListener('click', () => this.doDraw(false));
      document.getElementById('w1SimDrawBtn')?.addEventListener('click', () => this.doDraw(true));
      document.getElementById('w1PreviewAllBtn')?.addEventListener('click', () => {
        this.previewAll = !this.previewAll;
        this.paint();
      });
    },

    async doDraw(simulate) {
      const res = await fetch('/api/desktop/worlds/world1/cards/draw', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ simulate }),
      });
      const r = await res.json();
      if (!res.ok) {
        alert(r.error || '抽卡失败');
        return;
      }
      if (!simulate) {
        const reload = await fetch('/api/desktop/worlds/world1/cards', { cache: 'no-store' });
        if (reload.ok) this.data = await reload.json();
        this.paint();
      }
      this.openDrawResult(r);
    },

    openDrawResult(r) {
      const c = r.card;
      const modal = document.getElementById('cardModal');
      const reveal = document.getElementById('cardReveal');
      if (!modal || !reveal) return;

      const achHtml = (r.newlyUnlockedAchievements || []).length
        ? `<div style="margin:12px 0;padding:10px 12px;border-radius:10px;background:rgba(169,130,55,0.14);border:1px solid rgba(169,130,55,0.35);font-size:13px">
            ${r.newlyUnlockedAchievements.map(a => `<div>🏅 <strong>解锁成就：${esc(a.name)}</strong>（${esc(a.rarityTier.label)}）</div>`).join('')}
           </div>`
        : '';

      reveal.innerHTML = `
        <article class="w1-modal-detail">
          <div class="w1-modal-detail-art" style="border-color:${c.rarity === 'UR' ? '#c59638' : c.rarity === 'SR' ? '#387a7e' : c.rarity === 'R' ? '#a47943' : '#777'}">
            <img src="${esc(c.image)}" alt="${esc(c.title)}">
          </div>
          <div>
            <p style="margin:0 0 4px;font-size:12px;color:#b43a2f;letter-spacing:0.08em">
              ${r.simulated ? '试抽体验 · 不写入记录' : (r.isDuplicate ? `重复收录 · 已拥有 ×${r.newCount}` : '新卡收入 · 第一世界《山河补墨》')}
              ${r.pityTriggered ? ` · 触发 ${esc(r.pityTriggered)} 保底！` : ''}
            </p>
            <h2 style="margin:4px 0 8px;font-family:'Noto Serif SC',serif;font-size:24px">${esc(c.title)}</h2>
            <p style="margin:0 0 12px;font-size:13px;color:#6b655c">
              <strong>${esc(RARITY_LABEL[c.rarity] || c.rarity)}</strong> · ${esc(c.category)}${c.narrative_role ? ' · ' + esc(c.narrative_role) : ''}
            </p>
            <blockquote style="margin:0 0 14px;padding:12px 14px;background:#fff;border-left:3px solid #b43a2f;border-radius:8px;font-size:15px">
              ${esc(c.flavor)}
            </blockquote>
            ${r.layerUnlocked && r.newlyUnlockedLayerText ? `
              <div style="padding:10px 12px;border-radius:10px;background:rgba(180,58,47,0.08);border:1px solid rgba(180,58,47,0.28);font-size:13.5px;margin-bottom:12px">
                <strong>✦ 重复解锁新层次：</strong>${esc(r.newlyUnlockedLayerText)}
              </div>` : ''}
            ${achHtml}
            <div style="display:flex;gap:10px;margin-top:16px">
              <button type="button" class="w1-draw-primary" id="w1RevealClose" style="padding:10px 20px;font-size:14px">收入图鉴</button>
              <button type="button" class="w1-draw-secondary" id="w1RevealAgain">${r.simulated ? '再试抽一次' : '再抽一张'}</button>
            </div>
          </div>
        </article>`;

      modal.classList.remove('hidden');
      document.getElementById('w1RevealClose').onclick = () => modal.classList.add('hidden');
      document.getElementById('w1RevealAgain').onclick = () => this.doDraw(r.simulated);
    },

    openCardDetail(slug) {
      const c = this.data?.cards?.find(x => x.slug === slug);
      if (!c) return;
      this.activeDetailSlug = slug;
      const modal = document.getElementById('cardModal');
      const reveal = document.getElementById('cardReveal');
      if (!modal || !reveal) return;
      const shownOwned = c.owned || this.previewAll;
      const thresholds = [2, 3, 5];

      reveal.innerHTML = `
        <article class="w1-modal-detail">
          <div class="w1-modal-detail-art${shownOwned ? '' : ' is-locked'}">
            ${shownOwned ? `<img src="${esc(c.image)}" alt="${esc(c.title)}">` : lockedArtHtml(c.rarity)}
          </div>
          <div>
            <p style="margin:0 0 4px;font-size:12px;color:#8c281f">${esc(RARITY_LABEL[c.rarity] || c.rarity)} · ${esc(c.category)}${shownOwned && c.narrative_role ? ' · ' + esc(c.narrative_role) : ''}</p>
            <h2 style="margin:4px 0 8px;font-family:'Noto Serif SC',serif;font-size:24px">${shownOwned ? esc(c.title) : '未解锁'}</h2>
            <p style="margin:0 0 12px;font-size:13px;color:#6b655c">
              ${c.owned ? `已收集 ×${c.count} 张 · 解锁 ${c.unlockedLayers}/${c.totalLayers} 层深读` : (this.previewAll ? '预览模式 · 尚未真实收集' : '未解锁 · 每答对 10 词可免费抽卡一次')}
            </p>
            <blockquote style="margin:0 0 12px;padding:12px 14px;background:#fff;border-left:3px solid #1e1d1a;border-radius:8px;font-size:14.5px">
              ${shownOwned ? esc(c.flavor) : '收进图鉴后显现题句。'}
            </blockquote>
            ${shownOwned && c.senses ? `<p style="margin:0 0 10px;font-size:13px;color:#5b564e"><strong>感官札记：</strong>${esc(c.senses)}</p>` : ''}
            <div class="w1-layers-list">
              ${(c.detail_layers || []).map((layerText, i) => {
                const need = thresholds[i] || (i + 2);
                const open = i < c.unlockedLayers || this.previewAll;
                return `<div class="w1-layer-item${open ? '' : ' is-locked'}">
                  <strong style="font-size:12px;display:block;margin-bottom:3px">第 ${i + 1} 层深读（累计抽到 ${need} 张解锁）</strong>
                  ${open ? esc(layerText) : `还差 ${Math.max(1, need - c.count)} 张即可揭开这一层。`}
                </div>`;
              }).join('')}
            </div>
            <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center">
              <button type="button" class="w1-draw-secondary" id="w1DetailPrev">← 上一张</button>
              <button type="button" class="w1-draw-secondary" id="w1DetailNext">下一张 →</button>
              <button type="button" class="w1-draw-secondary" id="w1DetailClose" style="margin-left:auto">关闭详情</button>
            </div>
          </div>
        </article>`;

      modal.classList.remove('hidden');
      document.getElementById('w1DetailPrev').onclick = () => this.stepCardDetail(-1);
      document.getElementById('w1DetailNext').onclick = () => this.stepCardDetail(1);
      document.getElementById('w1DetailClose').onclick = () => {
        this.activeDetailSlug = null;
        modal.classList.add('hidden');
      };
    },

    stepCardDetail(dir) {
      if (this.mode !== 'world1' || !this.activeDetailSlug || !this.data?.cards?.length) return;
      const list = this.data.cards;
      const idx = list.findIndex(x => x.slug === this.activeDetailSlug);
      if (idx < 0) return;
      const next = list[(idx + dir + list.length) % list.length];
      window.MociUX?.playTone?.('tap');
      this.openCardDetail(next.slug);
    },
  };

  const AchievementsView = {
    category: 'all',
    data: null,

    async render() {
      const mount = document.getElementById('achievementsMount');
      if (!mount) return;
      if (this.data) {
        this.paint();
      } else {
        mount.innerHTML = '<p style="padding:20px;color:#7c776d">正在核对累加成就……</p>';
      }
      try {
        const res = await fetch('/api/desktop/achievements', { cache: 'no-store' });
        if (!res.ok) throw new Error('成就读取失败');
        this.data = await res.json();
        this.paint();
      } catch (err) {
        if (!this.data) mount.innerHTML = `<p style="padding:20px;color:#b43a2f">${esc(err.message)}</p>`;
      }
    },

    paint() {
      const mount = document.getElementById('achievementsMount');
      const d = this.data;
      if (!mount || !d) return;

      const list = d.items.filter(i => {
        if (this.category === 'all') return true;
        if (this.category === 'positive') return !i.negative && i.scope !== 'negative';
        if (this.category === 'global') return i.scope === 'global';
        if (this.category === 'world1') return i.scope === 'world1';
        if (this.category === 'book_world') return i.scope === 'book_world';
        if (this.category === 'negative') return Boolean(i.negative || i.scope === 'negative');
        if (this.category === '隐藏') return Boolean(i.hidden || i.category === '隐藏');
        if (this.category === 'coming_soon') return false;
        return i.category === this.category;
      }).slice().sort((a, b) => {
        if (a.unlocked !== b.unlocked) return a.unlocked ? -1 : 1;
        if (a.unlocked && b.unlocked) return String(b.unlockedAt || '').localeCompare(String(a.unlockedAt || ''));
        if (a.hidden !== b.hidden) return a.hidden ? 1 : -1;
        const pa = a.progress / Math.max(1, a.target);
        const pb = b.progress / Math.max(1, b.target);
        if (pb !== pa) return pb - pa;
        return (b.estRate || 0) - (a.estRate || 0);
      });
      const negUnlocked = d.negativeUnlocked ?? d.items.filter(i => i.negative && i.unlocked).length;
      const negTotal = d.negativeTotal ?? d.items.filter(i => i.negative).length;
      const posUnlocked = d.positiveUnlocked ?? d.items.filter(i => !i.negative && i.unlocked).length;
      const posTotal = d.positiveTotal ?? d.items.filter(i => !i.negative).length;
      const hiddenUnlocked = d.items.filter(i => i.hidden && i.unlocked).length;
      const hiddenTotal = d.items.filter(i => i.hidden).length;
      const filterTabs = [
        { key: 'all', label: `全部 (${d.total})` },
        { key: 'negative', label: `😈 反向欠欠榜 (${negUnlocked}/${negTotal})` },
        { key: 'positive', label: `🏆 正向荣耀榜 (${posUnlocked}/${posTotal})` },
        { key: 'global', label: '通用成长' },
        { key: 'world1', label: '世界 01' },
        { key: 'book_world', label: '词书联动' },
        { key: '隐藏', label: `❓ 隐藏彩蛋 (${hiddenUnlocked}/${hiddenTotal})` },
        { key: 'coming_soon', label: '更多世界' },
      ];
      mount.innerHTML = `
        <section class="ach-hero">
          <div>
            <p class="w1-gallery-kicker">STEAM-STYLE ACHIEVEMENTS · 正负双榜</p>
            <h1>墨词成就墙</h1>
            <p style="margin:0;color:#5b564e;font-size:13px">认真背词解锁正向荣耀勋章，摸鱼、超时、吃保底解锁欠欠反向成就——Steam 式全收集，已点亮自动置顶。</p>
          </div>
          <div class="ach-hero-stats">
            <div class="w1-stat-box">
              <span>总点亮</span>
              <strong style="color:#b43a2f">${d.unlocked} / ${d.total}</strong>
            </div>
            <div class="w1-stat-box ach-stat-pos">
              <span>🏆 正向荣耀</span>
              <strong>${posUnlocked} / ${posTotal}</strong>
            </div>
            <div class="w1-stat-box ach-stat-neg">
              <span>😈 反向踩雷</span>
              <strong>${negUnlocked} / ${negTotal}</strong>
            </div>
          </div>
        </section>

        <div class="w1-filter-pills" style="margin-bottom:16px">
          ${filterTabs.map(tab =>
            `<button type="button" class="w1-filter-pill${tab.key === 'negative' ? ' is-neg-tab' : tab.key === 'positive' ? ' is-pos-tab' : ''}" data-ach-cat="${tab.key}" aria-pressed="${this.category === tab.key}">${tab.label}</button>`
          ).join('')}
        </div>

        ${this.category === 'coming_soon' ? `
          <div class="ach-coming-soon">
            <strong>WORLD 02+ · 更多世界成就筹备中</strong>
            <p>未来开放新世界后，每个世界都会拥有独立探索勋章与词书联动成就。</p>
          </div>
        ` : `
        <div class="ach-grid">
          ${list.map(item => {
            const pct = Math.min(100, Math.round((item.progress / Math.max(1, item.target)) * 100));
            const isNeg = Boolean(item.negative || item.scope === 'negative');
            const isHiddenLocked = Boolean(item.hidden && !item.unlocked);
            const scopeTag = isNeg
              ? '😈 反向欠欠榜'
              : item.scope === 'book_world'
                ? `词书联动 · ${item.bookName || '自选词书'}`
                : item.scope === 'world1'
                  ? '世界 01'
                  : '通用成长';
            const icon = isHiddenLocked
              ? (isNeg ? '🕵️ ' : '❓ ')
              : isNeg
                ? (item.unlocked ? '😈 ' : '🫣 ')
                : (item.unlocked ? '🏅 ' : '🔒 ');
            const badgeText = isHiddenLocked
              ? (isNeg ? '隐藏反向' : '隐藏彩蛋')
              : isNeg
                ? (item.roastTag || '欠欠认证')
                : item.rarityTier.label;
            const badgeTier = isHiddenLocked ? 'hidden' : (isNeg ? 'negative' : item.rarityTier.key);
            const descText = isHiddenLocked
              ? (isNeg ? '隐藏反向成就 · 触发某个离谱翻车条件后自动点亮' : '隐藏成就 · 达成神秘条件后自动点亮')
              : item.desc;
            return `
              <article class="ach-card${item.unlocked ? ' is-unlocked' : ''}${isNeg ? ' is-negative' : ''}${isHiddenLocked ? ' is-hidden-locked' : ''}">
                <div class="ach-card-top">
                  <strong style="font-size:15px">${icon}${esc(item.name)}</strong>
                  <span class="ach-tier" data-tier="${esc(badgeTier)}">${esc(badgeText)}</span>
                </div>
                <p style="margin:0;font-size:12.5px;color:#5b564e">${esc(descText)}</p>
                <div class="ach-progress-track"><span style="width:${isHiddenLocked ? 0 : pct}%"></span></div>
                <small style="display:flex;justify-content:space-between;color:#7c776d;font-size:11px;gap:8px;flex-wrap:wrap">
                  <span>${esc(scopeTag)}${isHiddenLocked ? ' · 进度保密' : ` · ${item.progress} / ${item.target}`}</span>
                  <span>${item.unlocked ? `${isNeg ? '踩雷于' : '已解锁'} ${String(item.unlockedAt || '').slice(0, 10)}` : `Steam 参考率 ${item.estRate}%`}</span>
                </small>
              </article>`;
          }).join('')}
        </div>`}`;

      mount.querySelectorAll('[data-ach-cat]').forEach(btn => {
        btn.onclick = () => { this.category = btn.dataset.achCat; this.paint(); };
      });
    },
  };

  window.MociWorldCards = WorldCards;
  window.MociAchievementsView = AchievementsView;

  document.addEventListener('DOMContentLoaded', () => {
    const switcher = document.getElementById('worldCardsSwitcher');
    if (switcher) {
      switcher.addEventListener('click', e => {
        const btn = e.target.closest('[data-world-mode]');
        if (!btn) return;
        WorldCards.mode = btn.dataset.worldMode;
        WorldCards.render();
      });
    }
  });
})();
