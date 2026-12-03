(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.WordMasterLearningContext=api;})(globalThis,function(){
  'use strict';
  const companion = [
    ['Every journey begins with a single step.','每段旅程都从迈出一步开始。'],
    ['A little practice today makes tomorrow easier.','今天的一点练习，会让明天轻松一些。'],
    ['Take your time and notice the details.','慢慢来，留意眼前的细节。'],
    ['You can pause and begin again.','你可以停一停，再重新开始。'],
    ['There is always something new to discover.','总有新的事物等待发现。'],
    ['Keep a place in your day for learning.','在每天的生活中，为学习留一点时间。'],
    ['The path becomes clearer as you move forward.','随着你向前走，道路会越来越清晰。'],
  ];
  // Original supplementary examples for the early CET6 learning set.
  const examples={
    define:['Can you define this term in your own words?','你能用自己的话解释这个术语吗？'],
    fragrance:['The fragrance of fresh flowers filled the room.','鲜花的芳香弥漫了整个房间。'],
    theft:['The police are investigating the theft of a bicycle.','警方正在调查一起自行车盗窃案。'],
    crush:['Crush the garlic before adding it to the soup.','把大蒜压碎后再加入汤中。'],
    remainder:['She saved the remainder of the cake for tomorrow.','她把剩下的蛋糕留到了明天。'],
    remnant:['A remnant of the old wall still stands near the river.','河边仍矗立着一段旧墙的残迹。'],
    invariably:['He invariably arrives a few minutes early.','他总会提前几分钟到达。'],
    combination:['This dish uses a combination of herbs and spices.','这道菜混合使用了香草和香料。'],
    apology:['She offered an apology for arriving late.','她为迟到表示了歉意。'],
    vital:['Clean water is vital to human health.','洁净的水对人类健康至关重要。'],
    multiply:['Multiply the number by three.','把这个数乘以三。'],
    cholesterol:['The doctor advised him to lower his cholesterol.','医生建议他降低胆固醇水平。'],
    compartment:['She put her bag in the overhead compartment.','她把包放进了头顶的行李舱。'],
    glide:['We watched the birds glide over the lake.','我们看着鸟儿在湖面上滑翔。'],
    sneak:['He tried to sneak out without waking anyone.','他试着偷偷溜出去，不惊醒任何人。'],
    gloomy:['The sky looked gloomy before the storm.','暴风雨来临前，天空显得阴沉。'],
    loyalty:['Her loyalty to her friends never changed.','她对朋友的忠诚从未改变。'],
    bonus:['The company paid its employees a year-end bonus.','公司向员工发放了年终奖金。'],
    velocity:['The velocity of the train increased steadily.','火车的速度稳步提高。'],
    token:['Please accept this gift as a token of our gratitude.','请收下这份礼物，以表我们的谢意。'],
    aisle:['Please keep your bags out of the aisle.','请不要把包放在过道上。']
  };
  function parsePhrases(word) {
    if (!word) return [];
    let list = Array.isArray(word.phrases) ? word.phrases : null;
    if (!list && typeof word.phrases_json === 'string' && word.phrases_json.trim()) {
      try {
        const parsed = JSON.parse(word.phrases_json);
        if (Array.isArray(parsed)) list = parsed;
      } catch {
        list = null;
      }
    }
    if (!Array.isArray(list)) return [];
    return list
      .filter(p => p && typeof p.en === 'string' && p.en.trim() && typeof p.zh === 'string' && p.zh.trim())
      .slice(0, 3)
      .map(p => ({ en: p.en.trim(), zh: p.zh.trim() }));
  }
  function examSentence(word) {
    if (!word || !word.exam_example || !String(word.exam_example).trim()) return null;
    return {
      text: String(word.exam_example).trim(),
      translation: String(word.exam_example_translation || '').trim(),
      source: String(word.exam_example_source || '历年真题').trim(),
    };
  }
  function escapeRegex(s) {
    return String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  }
  function highlightWordHtml(text, word, escFn) {
    const safeEsc = typeof escFn === 'function'
      ? escFn
      : s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    const raw = String(text || '');
    const target = String(word?.headword || word?.answer_word || word?.word || '').trim().toLowerCase();
    if (!raw || !target || target.length < 2 || !/^[a-z][a-z' -]*$/i.test(target)) return safeEsc(raw);
    const forms = [escapeRegex(target)];
    if (!target.includes(' ') && target.length >= 3) {
      if (target.endsWith('y') && !/[aeiou]y$/.test(target)) {
        forms.push(escapeRegex(target.slice(0, -1)) + 'ie(?:s|d)');
      } else if (target.endsWith('e')) {
        forms.push(escapeRegex(target.slice(0, -1)) + '(?:ing|ed|es|er|est)');
      }
      forms.push(escapeRegex(target) + '(?:s|es|ed|ing|er|est|ly)');
    }
    const re = new RegExp(`\\b(?:${forms.join('|')})\\b`, 'gi');
    let out = '';
    let last = 0;
    let m;
    while ((m = re.exec(raw)) !== null) {
      out += safeEsc(raw.slice(last, m.index));
      out += `<mark class="study-word-hl">${safeEsc(m[0])}</mark>`;
      last = m.index + m[0].length;
    }
    out += safeEsc(raw.slice(last));
    return out;
  }
  function context(word,now=new Date()) {
    if(word.example) return {label:'语境例句',text:word.example,translation:word.example_translation||'',example:true};
    const key=String(word.headword||word.answer_word||word.word||'').trim().toLowerCase();
    const sample=word.source_file&&!word.homograph&&Object.hasOwn(examples,key)?examples[key]:null;
    if(sample)return {label:'语境例句',text:sample[0],translation:sample[1],example:true};
    const pair=companion[(now.getFullYear()+now.getMonth()+now.getDate())%companion.length];
    return {label:'今日伴读',text:pair[0],translation:pair[1],example:false};
  }
  function choiceSummary(meaning) {
    // Keep the dictionary record intact; quiz choices omit phrase notes and other POS entries.
    const core=String(meaning||'').split(/\|\||[｜]{2}/)[0]
      .replace(/^\s*(?:n|v|vt|vi|adj|adv|prep|pron|conj|num|art|int)\.\s*/i,'')
      .split(/\s+(?:n|v|vt|vi|adj|adv|prep|pron|conj|num|art|int)\.\s*/i)[0]
      .replace(/\b\d+\s*[.、)]\s*/g,'；')
      .replace(/[A-Za-z][A-Za-z’' -]*/g,'')
      .replace(/^[；;，,\s]+|[；;，,\s]+$/g,'')
      .replace(/[；;]\s*[；;]+/g,'；');
    return core || '释义待核验';
  }
  function series(rows,days,now=new Date()) {
    const map=new Map(rows.map(row=>[row.day,row]));
    return Array.from({length:days},(_,i)=>{
      const date=new Date(now.getFullYear(),now.getMonth(),now.getDate()-days+1+i);
      const day=`${date.getFullYear()}-${String(date.getMonth()+1).padStart(2,'0')}-${String(date.getDate()).padStart(2,'0')}`;
      const row=map.get(day)||{};const total=Number(row.total)||0,correct=Number(row.correct)||0;
      return {day,total,correct,new_words:Number(row.new_words)||0,accuracy:total?Math.round(correct/total*100):null};
    });
  }
  function normalizeWordSpeech(raw) {
    const original = String(raw ?? '').trim();
    if (!original) return '';
    let s = original
      .replace(/[\uE000-\uF8FF\u200B-\u200D\uFEFF]/g, '')
      .replace(/o[ˈ’']clock/gi, "o'clock")
      .replace(/’/g, "'")
      .trim();
    if (!s) return '';
    // Legacy source typo: practice(s)e -> practice
    s = s.replace(/^([A-Za-z]+)\(s\)e$/i, '$1');
    // Resolve attached optional-letter parens: council(l)or, question(n)aire, employe(e), epilog(ue), mountain(s)
    s = s.replace(/([A-Za-z]{2,})\(([a-z]{1,2})\)([a-z]*)/gi, (_, pre, mid, post) => {
      if (!post && mid.toLowerCase() === 's') return pre;
      return pre + mid + post;
    });
    // Strip inline IPA blocks: [ ... ], /...non-ASCII.../, or stray IPA stress marker
    s = s.replace(/\s*\[[^\]]*\]?.*$/, '');
    s = s.replace(/\/[^/]*[^\x00-\x7F][^/]*\/.*$/, '');
    s = s.replace(/\s*[ˈˌ][^\s]*.*$/, '');
    // Strip parenthetical inflections/notes: "awake (awoke,", "begin(began,begun)", "best（good,"
    s = s.replace(/\s*[（(].*$/, '');
    // Keep only primary headword before alias/variant separators
    s = s.replace(/\s*=.*$/, '');
    s = s.replace(/\s*\/.*$/, '');
    s = s.replace(/\s*[,，;；].*$/, '');
    // Strip trailing homograph index like "attribute 1", "desert 3"
    s = s.replace(/\s+\d+$/, '');
    s = s.replace(/[)\]]+$/, '').replace(/\s+/g, ' ').trim();
    return s || original;
  }
  function normalizeUtteranceSpeech(raw) {
    const s = String(raw ?? '')
      .replace(/[\uE000-\uF8FF\u200B-\u200D\uFEFF]/g, '')
      .replace(/o[ˈ’']clock/gi, "o'clock")
      .replace(/’/g, "'")
      .replace(/\bsb\.?'s\b/gi, "somebody's")
      .replace(/\bsb\.?(?=\s|$|[,.;:!?])/gi, 'somebody')
      .replace(/\bsth\.?(?=\s|$|[,.;:!?])/gi, 'something')
      .replace(/\s*(?:\.{3,}|…+)\s*/g, ', ')
      .replace(/\s*,\s*,+\s*/g, ', ')
      .replace(/^,\s*|\s*,\s*$/g, '')
      .replace(/\s+/g, ' ')
      .trim();
    return s;
  }
  function selectEnglishVoice(voices) {
    if (!Array.isArray(voices) || !voices.length) return null;
    const gb = voices.filter(v => /^en[-_]gb$/i.test(v?.lang || ''));
    if (gb.length) {
      return gb.find(v => /natural|neural|google|siri|daniel|serena|libby|ryan|sonia|kate|oliver/i.test(v?.name || '')) || gb[0];
    }
    const en = voices.filter(v => /^en(?:[-_]|$)/i.test(v?.lang || ''));
    if (en.length) {
      return en.find(v => /natural|neural|google|siri|samantha|aria|jenny|guy|alex/i.test(v?.name || '')) || en[0];
    }
    return null;
  }
  return {
    context,
    parsePhrases,
    examSentence,
    highlightWordHtml,
    normalizeWordSpeech,
    normalizeUtteranceSpeech,
    selectEnglishVoice,
    series,
    choiceSummary
  };
});
