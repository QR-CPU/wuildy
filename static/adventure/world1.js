'use strict';

(() => {
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const CN_NUM = [
    '一', '二', '三', '四', '五', '六', '七', '八', '九', '十',
    '十一', '十二', '十三', '十四', '十五', '十六', '十七', '十八', '十九', '二十',
    '廿一', '廿二', '廿三', '廿四', '廿五', '廿六', '廿七', '廿八',
  ];
  const MODE_LABEL = { meaning: '词义辨识', spelling: '英文默写', mixed: '辨义 + 默写交替' };
  const BOOK_KEY = 'wordmaster_selected_book';

  let worldState = null;
  let selectedStage = 1;
  let activeChapter = 1;
  let selectedBookId = null;
  let previewMode = false;
  let previewCleared = 0;
  let mistEnabled = true;

  // Stage quiz session (non-combat, wrong words enter local retry queue)
  let quiz = null;
  let catPet = null;

  // WebAudio atmosphere chimes (NO S/A/B/C scores — feedback by tone texture!)
  function playChime(tier) {
    try {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return;
      const ctx = new Ctx();
      const now = ctx.currentTime;
      const playTone = (freq, start, dur, type = 'sine', gain = 0.14) => {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = type;
        osc.frequency.setValueAtTime(freq, start);
        g.gain.setValueAtTime(0.001, start);
        g.gain.exponentialRampToValueAtTime(gain, start + 0.02);
        g.gain.exponentialRampToValueAtTime(0.0008, start + dur);
        osc.connect(g);
        g.connect(ctx.destination);
        osc.start(start);
        osc.stop(start + dur + 0.03);
      };
      if (tier === 'perfect') {
        // Clear pentatonic chime with crisp single ending note
        playTone(523.25, now, 0.35, 'triangle', 0.14);
        playTone(659.25, now + 0.11, 0.35, 'triangle', 0.14);
        playTone(783.99, now + 0.22, 0.75, 'sine', 0.18);
      } else if (tier === 'minor') {
        // Warm soft resonant cadence
        playTone(440.0, now, 0.45, 'sine', 0.13);
        playTone(523.25, now + 0.16, 0.85, 'sine', 0.13);
      } else if (tier === 'rough') {
        // Low playful woodblock / inkstone resonance
        playTone(220.0, now, 0.45, 'triangle', 0.15);
        playTone(196.0, now + 0.2, 0.75, 'triangle', 0.12);
      } else if (tier === 'ok') {
        playTone(622.25, now, 0.18, 'sine', 0.09);
      } else if (tier === 'miss') {
        playTone(233.08, now, 0.22, 'triangle', 0.09);
      } else if (tier === 'unfurl') {
        // Gentle guqin arpeggio + paper breeze shimmer when the handscroll opens
        const notes = [293.66, 329.63, 440.0, 587.33];
        notes.forEach((f, idx) => playTone(f, now + idx * 0.14, 0.72, 'sine', 0.075));
      }
    } catch {
      // Ignore audio block before user gesture
    }
  }

  // Handscroll Unfurling Ceremony ("展卷动画")
  let unfurlTimers = [];
  function clearUnfurlTimers() {
    unfurlTimers.forEach(id => clearTimeout(id));
    unfurlTimers = [];
  }

  function playScrollUnfurl({ withSound = false, forceFull = false, onDone = null } = {}) {
    const stage = document.getElementById('w1MapStage');
    const activeBook = worldState?.activeBook;
    const total = worldState?.totalStages || 14;
    const slipSub = document.getElementById('w1SlipSub');
    if (slipSub) {
      slipSub.textContent = activeBook ? `携《${activeBook.name}》· ${total} 关启笔` : '提笔展卷 · 墨染山河';
    }

    const playInFrame = () => {
      if (!stage) return;
      clearUnfurlTimers();
      if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
        stage.classList.remove('is-scroll-closed', 'is-scroll-opening');
        return;
      }
      stage.classList.remove('is-scroll-opening');
      stage.classList.add('is-scroll-closed');
      void stage.offsetWidth;
      unfurlTimers.push(setTimeout(() => {
        if (withSound) playChime('unfurl');
        stage.classList.remove('is-scroll-closed');
        stage.classList.add('is-scroll-opening');
      }, 420));
      unfurlTimers.push(setTimeout(() => {
        stage.classList.remove('is-scroll-opening');
        catPet?.playLeapIn();
        if (typeof onDone === 'function') onDone();
      }, 1680));
    };

    if (window.InkScrollCinematic) {
      // Ensure inner map frame is already open beneath fullscreen cinematic
      if (stage) stage.classList.remove('is-scroll-closed', 'is-scroll-opening');
      window.InkScrollCinematic.play({
        forceFull,
        withSound,
        worldBadge: '世界 01',
        worldName: worldState?.world?.name || '山河补墨',
        bookName: activeBook?.name || '',
        stageCount: total,
        onFrameFallback: playInFrame,
        onComplete: info => {
          if (!info?.compact) {
            catPet?.playLeapIn();
            if (typeof onDone === 'function') onDone();
          }
        },
      });
      return;
    }

    playInFrame();
  }

  function effectiveCleared() {
    return previewMode ? previewCleared : (worldState?.clearedCount || 0);
  }

  function stageStatus(stage) {
    const total = worldState?.totalStages || 14;
    if (!previewMode) return stage.status;
    if (stage.id <= previewCleared) return 'cleared';
    if (stage.id === Math.min(total, previewCleared + 1)) return 'current';
    return 'locked';
  }

  function renderMap() {
    if (!worldState) return;
    const total = worldState.totalStages || worldState.stages.length || 14;
    const cleared = Math.min(total, effectiveCleared());
    const currentId = Math.min(total, cleared + 1);
    const allStages = worldState.stages;
    const chapters = worldState.chapters || [{ id: 1, title: '全境补墨', startStage: 1, endStage: total }];
    if (activeChapter > chapters.length) activeChapter = 1;

    // Chapter tabs for epic 28-stage books
    const chBar = document.getElementById('w1ChapterBar');
    if (chBar) {
      if (chapters.length > 1) {
        chBar.hidden = false;
        chBar.innerHTML = chapters.map(ch => `
          <button type="button" class="w1-chapter-tab${ch.id === activeChapter ? ' is-active' : ''}" data-chapter="${ch.id}">
            ${esc(ch.title)}（第 ${ch.startStage}–${ch.endStage} 关 · 已通 ${ch.clearedCount}/${ch.totalStages}）
          </button>`).join('') +
          `<span class="w1-chapter-note">本书词量浩瀚，已自动展开双篇共 ${total} 关</span>`;
      } else {
        chBar.hidden = true;
      }
    }

    const stages = chapters.length > 1
      ? allStages.filter(s => (s.chapter || 1) === activeChapter)
      : allStages;
    const curStageObj = allStages.find(s => s.id === currentId) || stages[0];

    document.getElementById('w1ClearedCount').textContent = `${cleared} / ${total}`;
    const labelEl = document.getElementById('w1ProgressLabel');
    if (labelEl && worldState.activeBook) {
      labelEl.textContent = `${worldState.activeBook.plan.tierLabel} · 独立进度`;
    }
    const slider = document.getElementById('w1PreviewSlider');
    if (slider) slider.max = String(total);

    document.getElementById('w1ProgressDots').innerHTML = stages.map(s => {
      const st = stageStatus(s);
      return `<i class="${st === 'cleared' ? 'is-cleared' : st === 'current' ? 'is-current' : ''}"></i>`;
    }).join('');

    // SVG ink-reveal mist overlay ("落墨显影") for visible chapter stages
    const mistSvg = document.getElementById('w1MistSvg');
    const visibleAllCleared = stages.every(s => stageStatus(s) === 'cleared');
    if (!mistEnabled || visibleAllCleared) {
      mistSvg.innerHTML = '';
    } else {
      const revealed = stages.filter(s => stageStatus(s) !== 'locked');
      const holes = (revealed.length ? revealed : [stages[0]]).map(s => {
        const cx = (s.x * 10).toFixed(1);
        const cy = (s.y * 5.625).toFixed(1);
        const r = stageStatus(s) === 'cleared' ? 142 : 114;
        return `<circle cx="${cx}" cy="${cy}" r="${r}" fill="black"/>`;
      }).join('');
      mistSvg.innerHTML = `
        <defs>
          <filter id="w1InkBlur"><feGaussianBlur stdDeviation="28"/></filter>
          <mask id="w1InkMask">
            <rect width="1000" height="562.5" fill="white"/>
            <g filter="url(#w1InkBlur)">${holes}</g>
          </mask>
        </defs>
        <rect width="1000" height="562.5" fill="rgba(243,239,230,0.74)" mask="url(#w1InkMask)"/>`;
    }

    // SVG S-curve trail overlay for visible chapter
    const legs = (worldState.routeLegsByChapter && worldState.routeLegsByChapter[activeChapter]) || worldState.routeLegs || [];
    const chClearedCount = stages.filter(s => stageStatus(s) === 'cleared').length;
    const walkedPath = legs.slice(0, Math.max(0, chClearedCount - 1)).join(' ');
    const nextPath = chClearedCount > 0 && chClearedCount < stages.length ? (legs[chClearedCount - 1] || '') : '';
    const hintPath = legs.slice(Math.max(0, chClearedCount)).join(' ');
    document.getElementById('w1RouteSvg').innerHTML = `
      <path class="w1-route-hint" d="${hintPath}"/>
      <path class="w1-route-walked" d="${walkedPath}"/>
      <path class="w1-route-next" d="${nextPath}"/>`;

    // Stage pins (vermilion seals)
    document.getElementById('w1Pins').innerHTML = stages.map(s => {
      const st = stageStatus(s);
      const label = st === 'cleared' ? '已补墨 · 可重闯' : st === 'current' ? '当前关 · 点击补墨' : '待前面补墨后解锁';
      const sealText = st === 'locked' ? s.id : (CN_NUM[s.id - 1] || String(s.id));
      return `
        <button type="button"
          class="w1-pin is-${st}${s.final ? ' is-final' : ''}"
          style="left:${s.x}%;top:${s.y}%"
          data-stage="${s.id}"
          aria-pressed="${selectedStage === s.id}"
          aria-label="第${s.id}关 ${esc(s.name)}，${label}">
          <span class="w1-seal">${sealText}</span>
          <span class="w1-pin-tip">第 ${s.id} 关 · ${esc(s.name)}（${label}）</span>
        </button>`;
    }).join('');

    // Sync Little Ink Cat desktop pet with current chapter stages
    if (catPet) {
      catPet.syncWorld(worldState, {
        effectiveCleared,
        isPreview: () => previewMode,
        isQuizOpen: () => Boolean(quiz),
        visibleStages: stages,
      });
    }

    document.getElementById('w1ZoneCaption').textContent = curStageObj.zone;
    document.getElementById('w1MapHeadline').textContent = `${curStageObj.name} · ${cleared >= total ? '本书已补完此世界！' : '当前推进节点'}`;
    document.getElementById('w1MapSub').textContent = previewMode ? '预演模式 · 拖动滑杆查看显影效果' : '点击朱砂印章或把小墨猫拖到印章上开闯';

    // Stage directory list (shows all adapted stages for this book)
    const sumEl = document.getElementById('w1StageListSummary');
    if (sumEl) sumEl.textContent = `本书共 ${total} 关目录一览`;
    document.getElementById('w1StageList').innerHTML = allStages.map(s => {
      const st = stageStatus(s);
      return `<button type="button" data-list-stage="${s.id}" class="${selectedStage === s.id ? 'is-selected' : ''}">
        <strong>第${s.id}关</strong> ${esc(s.name)} ${st === 'cleared' ? '✓' : st === 'current' ? '●' : ''}
      </button>`;
    }).join('');

    renderDrawer();
  }

  function renderDrawer() {
    if (!worldState) return;
    const stage = worldState.stages.find(s => s.id === selectedStage) || worldState.stages[0];
    const st = stageStatus(stage);
    const activeBook = worldState.activeBook || worldState.books.find(b => b.id === selectedBookId);

    document.getElementById('w1StageKicker').textContent = `第 ${stage.id} 关 · ${stage.zone}`;
    document.getElementById('w1StageTitle').textContent = stage.name;
    document.getElementById('w1StageStory').textContent = stage.story;

    const tags = [
      `<span class="w1-tag">${stage.words} 词闯关</span>`,
      `<span class="w1-tag">${MODE_LABEL[stage.mode] || stage.mode}</span>`,
      `<span class="w1-tag ${st === 'cleared' ? 'is-red' : ''}">${st === 'cleared' ? `已补墨（通 ${stage.roundsDone || 1} 轮）` : st === 'current' ? '当前可闯' : '按顺序解锁'}</span>`,
    ];
    document.getElementById('w1StageMeta').innerHTML = tags.join('');

    const btn = document.getElementById('w1StartStageBtn');
    if (previewMode) {
      btn.disabled = true;
      btn.textContent = '退出预演后可正式闯关';
    } else if (st === 'locked') {
      btn.disabled = true;
      btn.textContent = `先通过第 ${worldState.currentStage} 关解锁`;
    } else {
      btn.disabled = false;
      btn.textContent = st === 'cleared' ? `再刷一轮「${stage.name}」→` : `开始「${stage.name}」补墨 →`;
    }

    const lastEl = document.getElementById('w1LastComment');
    if (!previewMode && stage.commentText) {
      lastEl.hidden = false;
      lastEl.innerHTML = `<strong>小墨猫上次评语：</strong>“${esc(stage.commentText)}”`;
    } else {
      lastEl.hidden = true;
    }

    // Little Ink Cat sidebar speech
    const eggCat = activeBook?.easterEgg?.catLine;
    document.getElementById('w1CatSpeech').textContent = st === 'locked'
      ? `第 ${stage.id} 关还埋在素宣里呢，先把第 ${worldState.currentStage} 关补完再说。`
      : (stage.catHint || eggCat || '墨研好了，开写吧。');

    // Book plan, easter egg & dynamic Book × World achievements
    if (activeBook) {
      const p = activeBook.plan;
      document.getElementById('w1BookPlan').textContent =
        `全书 ${p.totalWords} 词 → 自动适配「${p.tierLabel}」，每关约 ${p.wordsPerStage} 词（${p.quizWordsHint} · ${p.modeBias}）`;
      document.getElementById('w1BookEgg').textContent = activeBook.easterEgg?.note || '';
    }

    const achBox = document.getElementById('w1BookAchList');
    if (achBox) {
      const bAchs = worldState.bookAchievements || [];
      achBox.innerHTML = bAchs.length
        ? bAchs.map(a => `
            <div class="w1-book-ach-item${a.unlocked ? ' is-done' : ''}">
              <span>${a.unlocked ? '🏅' : '🔒'} ${esc(a.name)}</span>
              <strong>${a.progress}/${a.target}</strong>
            </div>`).join('')
        : '';
    }

    // Draw quota shortcut
    const q = worldState.quota;
    if (q) {
      document.getElementById('w1QuotaHeadline').textContent =
        q.availableDraws > 0 ? `可抽 ${q.availableDraws} 次第一世界卡牌` : `距下一次抽卡还差 ${q.wordsToNext} 词`;
      document.getElementById('w1QuotaSub').textContent =
        `每 10 词一抽 · 今日已抽 ${q.todayUsed}/${q.dailyCap} · 保底距 SR+ ${q.pity.srPityRemaining} 抽`;
    }
  }

  // ---- Non-combat Stage-Clearing Quiz ----
  async function startStageQuiz() {
    if (previewMode || !worldState) return;
    const stage = worldState.stages.find(s => s.id === selectedStage);
    if (!stage || stage.status === 'locked') return;

    const url = `/api/desktop/worlds/world1/stages/${stage.id}/quiz${selectedBookId ? `?bookId=${selectedBookId}` : ''}`;
    const res = await fetch(url, { cache: 'no-store' });
    const data = await res.json();
    if (!res.ok) {
      alert(data.error || '暂时无法开启本关词题');
      return;
    }

    quiz = {
      stage: data.stage,
      book: data.book,
      queue: data.questions.map(q => ({ ...q, retry: false })),
      totalUnique: data.questions.length,
      clearedIds: new Set(),
      answered: 0,
      firstCorrect: 0,
      wrongCount: 0,
      wrongWordIds: new Set(),
      wordWrongCounts: {},
      streak: 0,
      feedback: null,
      finished: null,
    };

    document.getElementById('w1QuizTitle').textContent = `第 ${stage.id} 关 · ${stage.name}`;
    document.getElementById('w1QuizModal').hidden = false;
    catPet?.onQuizOpen(stage);
    renderQuiz();
  }

  function normalizeAns(s) {
    return String(s || '').trim().toLowerCase().replace(/[’‘]/g, "'").replace(/\s+/g, ' ');
  }

  function renderQuiz() {
    if (!quiz) return;
    const pct = Math.round((quiz.clearedIds.size / Math.max(1, quiz.totalUnique)) * 100);
    document.getElementById('w1QuizBar').style.width = `${pct}%`;
    const body = document.getElementById('w1QuizBody');

    if (quiz.finished) {
      const r = quiz.finished;
      const achHtml = (r.newlyUnlockedAchievements || []).length
        ? `<div class="w1-ach-toast-list">${r.newlyUnlockedAchievements.map(a =>
            `<div class="w1-ach-toast">🏅 <strong>解锁成就：${esc(a.name)}</strong>（${esc(a.rarityTier.label)}）— ${esc(a.desc)}</div>`
          ).join('')}</div>`
        : '';
      body.innerHTML = `
        <div class="w1-clear-result">
          <div class="w1-clear-seal">${CN_NUM[r.stageNo - 1]}<br>已墨</div>
          <h3 style="margin:0 0 6px;font-family:var(--font-serif);font-size:22px">第 ${r.stageNo} 关「${esc(r.stageName)}」补墨完成</h3>
          <p style="margin:0;font-size:13px;color:var(--ink-muted)">本关共作答 ${r.answered} 次 · 首次答对 ${r.firstCorrect} 词 · 错词已全部回炉补稳${r.petReward?.earnedFish ? ` · 🐟 赚得 ${r.petReward.earnedFish} 条墨鱼干` : ''}</p>
          <div class="w1-clear-cat">
            <img src="/adventure/assets/little-ink-cat.png" alt="小墨猫">
            <div>
              <small style="color:var(--vermilion);font-size:11px;letter-spacing:0.08em">小墨猫通关评语（无评分，纯嘴损）</small>
              <p style="margin:4px 0 0;font-size:15px;font-weight:600">“${esc(r.comment.text)}”</p>
            </div>
          </div>
          ${achHtml}
          <div style="display:flex;gap:10px;margin-top:14px">
            <button type="button" class="w1-btn w1-btn-primary" id="w1QuizDoneClose">落印归卷 →</button>
            <a class="w1-btn w1-btn-ghost" href="/#/cards?world=world1">去世界 01 卡牌合集 ↗</a>
          </div>
        </div>`;
      document.getElementById('w1QuizDoneClose').onclick = () => {
        const total = worldState?.totalStages || 14;
        const fromStage = r.stageNo;
        const nextStage = r.stageNo < total && r.isFirstClear ? r.stageNo + 1 : r.stageNo;
        document.getElementById('w1QuizModal').hidden = true;
        quiz = null;
        catPet?.onQuizClose();
        if (nextStage !== fromStage) {
          selectedStage = nextStage;
          const nextObj = worldState?.stages?.find(s => s.id === nextStage);
          if (nextObj?.chapter) activeChapter = nextObj.chapter;
        }
        renderMap();
        catPet?.celebrateStageAdvance(fromStage, nextStage);
      };
      return;
    }

    const q = quiz.queue[0];
    if (!q) return;

    const streakBadge = (quiz.streak || 0) >= 2
      ? `<span class="w1-streak-pill">🔥 ${quiz.streak} 连对</span>`
      : '';
    const progressLine = `<p class="w1-quiz-progress-row">
      <span>本关补墨进度：<strong>${quiz.clearedIds.size} / ${quiz.totalUnique}</strong> 词${q.retry ? ' · <span style="color:var(--vermilion)">错词回炉，这次稳稳写进纸里</span>' : ''}</span>
      ${streakBadge}
    </p>`;

    if (quiz.feedback) {
      const fb = quiz.feedback;
      body.innerHTML = `
        ${progressLine}
        <div class="w1-quiz-feedback ${fb.ok ? 'is-ok' : 'is-wrong'}">
          <strong>${fb.ok ? '✓ 落墨干脆！' : '✕ 稍微滑了一笔，已放进本关回炉队列'}</strong>
          <div style="margin-top:6px;font-size:16px"><strong>${esc(fb.word)}</strong> ${fb.phonetic ? `<span>${esc(fb.phonetic)}</span>` : ''}</div>
          <div style="margin-top:3px">${esc(fb.meaning)}</div>
          ${fb.catTip ? `<div style="margin-top:6px;font-size:12.5px;opacity:0.9">🐱 小墨猫：${esc(fb.catTip)}</div>` : ''}
        </div>
        <button type="button" class="w1-btn w1-btn-primary" id="w1NextQBtn" style="margin-top:14px">下一词 (Enter) →</button>`;
      const nextBtn = document.getElementById('w1NextQBtn');
      nextBtn.onclick = advanceQuiz;
      nextBtn.focus();
      return;
    }

    if (q.mode === 'meaning') {
      body.innerHTML = `
        ${progressLine}
        <div class="w1-quiz-word-row">
          <div class="w1-quiz-word">${esc(q.answer)}</div>
          <button type="button" class="w1-speak-btn" id="w1SpeakWordBtn" title="重听发音（Space）">🔊</button>
        </div>
        <p class="w1-quiz-phonetic">${esc(q.phonetic || q.pos || '请选择最贴合的中文释义')} <span class="w1-kbd-tip">键盘 1–4 快选 · Space 听发音</span></p>
        <div class="w1-choices">
          ${q.choices.map((ch, idx) => `<button type="button" class="w1-choice-btn" data-choice="${idx}"><kbd class="w1-choice-kbd">${idx + 1}</kbd><span>${esc(ch)}</span></button>`).join('')}
        </div>`;
      document.getElementById('w1SpeakWordBtn')?.addEventListener('click', () => speakQuizWord(q.answer));
      body.querySelectorAll('[data-choice]').forEach(btn => {
        btn.onclick = () => submitAnswer(q.choices[Number(btn.dataset.choice)]);
      });
    } else {
      body.innerHTML = `
        ${progressLine}
        <p style="margin:0;font-size:12px;color:var(--vermilion)">英文默写 · 无倒计时，不扣血</p>
        <div class="w1-quiz-meaning">${esc(q.meaning)}</div>
        <p class="w1-quiz-phonetic">${esc(q.pos)} · 首字母 <strong>${esc(q.answer[0])}</strong>，共 ${q.answer.length} 个字母</p>
        <form class="w1-spell-form" id="w1SpellForm">
          <input id="w1SpellInput" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="输入英文单词…" required>
          <button type="submit" class="w1-btn w1-btn-primary" style="width:auto;padding:0 22px">落笔 ↵</button>
        </form>
        <button type="button" class="w1-chip-btn" id="w1RevealSkip" style="margin-top:10px">实在想不起来，看答案并回炉</button>`;
      const input = document.getElementById('w1SpellInput');
      input.focus();
      input.addEventListener('input', () => catPet?.onQuizUserTyping());
      document.getElementById('w1SpellForm').onsubmit = e => {
        e.preventDefault();
        submitAnswer(input.value);
      };
      document.getElementById('w1RevealSkip').onclick = () => submitAnswer('');
    }
  }

  function submitAnswer(val) {
    if (!quiz || quiz.feedback) return;
    const q = quiz.queue[0];
    const ok = q.mode === 'meaning'
      ? val === q.meaning
      : normalizeAns(val) === normalizeAns(q.answer);

    quiz.answered++;
    if (ok) {
      quiz.streak = (quiz.streak || 0) + 1;
      if (window.MociUX?.playTone) {
        window.MociUX.playTone(quiz.streak >= 3 && quiz.streak % 3 === 0 ? 'streak' : 'correct');
      } else {
        playChime('ok');
      }
      catPet?.onQuizAnswer({ ok: true, streak: quiz.streak, repeatWrongCount: 0, word: q.answer });
      if (!q.retry && !quiz.wrongWordIds.has(q.id)) quiz.firstCorrect++;
      quiz.clearedIds.add(q.id);
      quiz.queue.shift();
      if (quiz.queue.length === 0) {
        window.MociUX?.playTone?.('victory');
        finishQuiz();
        return;
      }
      quiz.feedback = null;
      renderQuiz();
    } else {
      if (window.MociUX?.playTone) window.MociUX.playTone('wrong');
      else playChime('miss');
      quiz.streak = 0;
      quiz.wrongCount++;
      quiz.wrongWordIds.add(q.id);
      quiz.wordWrongCounts[q.id] = (quiz.wordWrongCounts[q.id] || 0) + 1;
      const missed = quiz.queue.shift();
      missed.retry = true;
      // Re-insert 2 steps later for active recall
      const insertAt = Math.min(2, quiz.queue.length);
      quiz.queue.splice(insertAt, 0, missed);
      const sharpTip = catPet?.onQuizAnswer({
        ok: false,
        streak: 0,
        repeatWrongCount: quiz.wordWrongCounts[q.id],
        word: missed.answer,
      });
      quiz.feedback = {
        ok: false,
        word: missed.answer,
        phonetic: missed.phonetic,
        meaning: missed.meaning,
        catTip: sharpTip || '记混了吧？先盯两秒，待会儿本喵再拿出来考你。',
      };
      renderQuiz();
    }
  }

  function advanceQuiz() {
    if (!quiz) return;
    quiz.feedback = null;
    catPet?.onQuizAdvance();
    renderQuiz();
  }

  async function finishQuiz() {
    const payload = {
      bookId: selectedBookId,
      answered: quiz.answered,
      firstCorrect: quiz.firstCorrect,
      wrongCount: quiz.wrongCount,
    };
    const res = await fetch(`/api/desktop/worlds/world1/stages/${quiz.stage.id}/complete`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok) {
      alert(data.error || '通关结算失败');
      return;
    }
    worldState = data.worldState;
    data.petReward = catPet?.onQuizFinish({
      wrongCount: quiz.wrongCount,
      stageNo: data.stageNo,
      isFirstClear: data.isFirstClear,
    }) || null;
    quiz.finished = data;
    playChime(data.comment?.tier || 'minor');
    renderQuiz();
  }

  async function loadWorld({ playOpening = true } = {}) {
    if (!catPet && window.InkCatPet) {
      catPet = new window.InkCatPet({
        onDropLaunchStage(stageId) {
          selectedStage = stageId;
          renderMap();
          startStageQuiz();
        },
      });
    }
    try {
      const qsBook = Number(new URLSearchParams(window.location.search).get('bookId'));
      const savedBook = Number(localStorage.getItem(BOOK_KEY));
      if (!selectedBookId) selectedBookId = qsBook || savedBook || null;
    } catch {}

    const url = `/api/desktop/worlds/world1${selectedBookId ? `?bookId=${selectedBookId}` : ''}`;
    const res = await fetch(url, { cache: 'no-store' });
    if (!res.ok) throw new Error('世界地图加载失败');
    worldState = await res.json();
    selectedBookId = worldState.activeBook?.id || worldState.books[0]?.id || null;
    selectedStage = worldState.currentStage || 1;
    const curObj = worldState.stages.find(s => s.id === selectedStage) || worldState.stages[0];
    activeChapter = curObj?.chapter || 1;

    const sel = document.getElementById('w1BookSelect');
    sel.innerHTML = worldState.books.map(b =>
      `<option value="${b.id}">${esc(b.name)}（${b.totalWords} 词 · 适配 ${b.plan.stages} 关）</option>`
    ).join('');
    if (selectedBookId) sel.value = String(selectedBookId);

    const visibleStages = (worldState.chapters?.length || 1) > 1
      ? worldState.stages.filter(s => (s.chapter || 1) === activeChapter)
      : worldState.stages;

    renderMap();
    catPet?.syncWorld(worldState, {
      effectiveCleared,
      isPreview: () => previewMode,
      isQuizOpen: () => Boolean(quiz),
      firstLoad: playOpening,
      visibleStages,
    });
    if (playOpening) {
      playScrollUnfurl({
        withSound: false,
        forceFull: false,
        onDone: () => window.MociOnboarding?.maybeStartWorldGuide?.(),
      });
    }
  }

  // Event bindings
  document.getElementById('w1ChapterBar')?.addEventListener('click', e => {
    const tab = e.target.closest('[data-chapter]');
    if (!tab) return;
    activeChapter = Number(tab.dataset.chapter);
    const chStages = worldState?.stages?.filter(s => (s.chapter || 1) === activeChapter) || [];
    if (chStages.length && !chStages.some(s => s.id === selectedStage)) {
      selectedStage = chStages[0].id;
    }
    renderMap();
  });

  document.getElementById('w1Pins').addEventListener('click', e => {
    const pin = e.target.closest('[data-stage]');
    if (!pin) return;
    selectedStage = Number(pin.dataset.stage);
    renderMap();
  });

  document.getElementById('w1StageList').addEventListener('click', e => {
    const btn = e.target.closest('[data-list-stage]');
    if (!btn) return;
    selectedStage = Number(btn.dataset.listStage);
    const stObj = worldState?.stages?.find(s => s.id === selectedStage);
    if (stObj?.chapter) activeChapter = stObj.chapter;
    renderMap();
  });

  document.getElementById('w1BookSelect').addEventListener('change', async e => {
    selectedBookId = Number(e.target.value);
    try { localStorage.setItem(BOOK_KEY, String(selectedBookId)); } catch {}
    await fetch(`/api/desktop/worlds/world1/books/${selectedBookId}/bind`, { method: 'POST' }).catch(() => {});
    await loadWorld({ playOpening: false });
    catPet?.say(`已切换《${worldState?.activeBook?.name || '词书'}》，自动为你适配 ${worldState?.totalStages || 14} 关！`, { duration: 4200, mood: 'happy' });
  });

  document.getElementById('w1StartStageBtn').addEventListener('click', startStageQuiz);
  document.getElementById('w1CloseQuiz').addEventListener('click', () => {
    document.getElementById('w1QuizModal').hidden = true;
    quiz = null;
    catPet?.onQuizClose();
  });

  document.getElementById('w1ReplayUnfurl').addEventListener('click', () => {
    playScrollUnfurl({ withSound: true, forceFull: true });
  });

  document.getElementById('w1WorldGuideBtn')?.addEventListener('click', () => {
    window.MociOnboarding?.openWorldGuide?.();
  });

  function speakQuizWord(word) {
    if (!word || !('speechSynthesis' in window)) return;
    try {
      window.speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(String(word));
      u.lang = 'en-GB';
      u.rate = 0.94;
      window.speechSynthesis.speak(u);
    } catch {}
  }

  function centerMobileMapOnStage(stage) {
    if (!stage || window.innerWidth > 760) return;
    const viewport = document.getElementById('w1MapStage');
    if (!viewport || viewport.scrollWidth <= viewport.clientWidth + 10) return;
    const targetX = (stage.x / 100) * viewport.scrollWidth - viewport.clientWidth / 2;
    viewport.scrollTo({ left: Math.max(0, targetX), behavior: 'smooth' });
  }

  // Keyboard shortcuts inside World 1 quiz modal (1–4 pick, Space speak, Enter next)
  document.addEventListener('keydown', e => {
    const modal = document.getElementById('w1QuizModal');
    if (!quiz || !modal || modal.hidden) return;
    const activeTag = document.activeElement?.tagName;
    if (quiz.finished) {
      if (e.key === 'Enter') {
        e.preventDefault();
        document.getElementById('w1QuizDoneClose')?.click();
      }
      return;
    }
    if (quiz.feedback) {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        advanceQuiz();
      }
      return;
    }
    const q = quiz.queue[0];
    if (!q || q.mode !== 'meaning') return;
    if (activeTag === 'INPUT' || activeTag === 'TEXTAREA') return;
    if (['1', '2', '3', '4'].includes(e.key)) {
      const idx = Number(e.key) - 1;
      if (q.choices[idx] !== undefined) {
        e.preventDefault();
        submitAnswer(q.choices[idx]);
      }
    } else if (e.key === ' ') {
      e.preventDefault();
      speakQuizWord(q.answer);
    }
  });

  document.getElementById('w1LocateBtn').addEventListener('click', () => {
    const total = worldState?.totalStages || 14;
    selectedStage = Math.min(total, effectiveCleared() + 1);
    const stObj = worldState?.stages?.find(s => s.id === selectedStage);
    if (stObj?.chapter) activeChapter = stObj.chapter;
    renderMap();
    centerMobileMapOnStage(stObj);
  });

  document.getElementById('w1ToggleMist').addEventListener('click', e => {
    mistEnabled = !mistEnabled;
    e.currentTarget.setAttribute('aria-pressed', String(mistEnabled));
    e.currentTarget.textContent = mistEnabled ? '落墨显影：开' : '落墨显影：全览';
    renderMap();
  });

  document.getElementById('w1PreviewToggle').addEventListener('click', e => {
    previewMode = !previewMode;
    previewCleared = worldState?.clearedCount || 0;
    document.getElementById('w1PreviewSlider').value = String(previewCleared);
    document.getElementById('w1PreviewNum').textContent = String(previewCleared);
    document.getElementById('w1PreviewBar').hidden = !previewMode;
    e.currentTarget.setAttribute('aria-pressed', String(previewMode));
    e.currentTarget.textContent = previewMode ? '退出预演' : '预演全卷';
    renderMap();
  });

  document.getElementById('w1PreviewSlider').addEventListener('input', e => {
    const total = worldState?.totalStages || 14;
    previewCleared = Number(e.target.value);
    document.getElementById('w1PreviewNum').textContent = String(previewCleared);
    selectedStage = Math.min(total, previewCleared + 1);
    const stObj = worldState?.stages?.find(s => s.id === selectedStage);
    if (stObj?.chapter) activeChapter = stObj.chapter;
    renderMap();
  });

  loadWorld().then(() => {
    const cur = worldState?.stages?.find(s => s.id === selectedStage);
    setTimeout(() => centerMobileMapOnStage(cur), 380);
  }).catch(err => {
    document.getElementById('w1CatSpeech').textContent = `加载出错啦：${err.message}`;
  });
})();
