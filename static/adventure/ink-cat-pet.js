'use strict';

/**
 * 伴行小墨猫 · 世界内动态毒舌桌宠引擎（第一世界《山河补墨》专用）
 * - 默认基于现有透明底素材做 CSS/JS 动态表现（呼吸/小跑/打盹/炸毛/拎后颈/欢呼/爪印/粒子）
 * - 预留 SPRITES 多动作映射表，后续补齐多姿态图片即可一键切换为多帧动作桌宠
 */
(() => {
  const PET_STORE_KEY = 'wordmaster_w1_inkcat_v1';
  const MODES = ['roam', 'guard', 'hidden']; // 自由漫游 / 乖乖站岗 / 回砚睡觉
  const MODE_LABEL = { roam: '猫猫：自由漫游', guard: '猫猫：乖乖站岗', hidden: '猫猫：回砚睡觉' };

  const SPICE_META = {
    gentle: { label: '温润书童', icon: '🍵', desc: '轻度调侃，温柔鼓励为主' },
    sharp: { label: '毒舌小墨', icon: '😼', desc: '嘴毒傲娇，做好了别扭夸你' },
    hell: { label: '地狱监学', icon: '🔥', desc: '火力全开，专治摸鱼拖延' },
  };

  // 预留方案 B 多动作换肤接口：未来替换为不同动作的透明 PNG 即可自动按状态切换
  const DEFAULT_SPRITE = '/adventure/assets/little-ink-cat.png';
  const SPRITES = {
    idle: DEFAULT_SPRITE,
    walk: DEFAULT_SPRITE,
    sleep: DEFAULT_SPRITE,
    happy: DEFAULT_SPRITE,
    angry: DEFAULT_SPRITE,
    drag: DEFAULT_SPRITE,
    cheer: DEFAULT_SPRITE,
    judge: DEFAULT_SPRITE,
  };

  const TITLES = [
    { minFed: 0, name: '新来磨墨生' },
    { minFed: 2, name: '半熟抄书客' },
    { minFed: 5, name: '摸鱼戒断者' },
    { minFed: 10, name: '默写狠人' },
    { minFed: 18, name: '毒舌驯猫师' },
    { minFed: 30, name: '山河词圣' },
  ];

  // 景点定制吐槽（小猫溜达到对应关卡附近触发）
  const LANDMARK_LINES = {
    1: '山门门槛都快被你盯穿了，什么时候迈步？',
    2: '竹影小径看着安静，最适合躲着背五个词。',
    3: '青石板路滑得很，背词别跟走冰面似的打滑。',
    4: '小桥流水配背词，听着挺风雅，前提是别光看水发呆。',
    5: '梯田一层一层往上耕，词库也是一词一词往上攒。',
    6: '半山亭可不是给你长椅午睡用的，歇两秒赶紧接着爬。',
    7: '松涛阵阵，听见没？松树都在替你数今天背了几词。',
    8: '险崖栈道走得稳，全靠平时词根扎得深。',
    9: '飞瀑声大，正好盖住你念错重音时的尴尬。',
    10: '云桥这儿风大，没记牢的单词可别被吹跑了。',
    11: '古刹钟声一响，该清清脑子把错词补稳了。',
    12: '天门石阶看着高，其实拆成十几词一关也就一眨眼。',
    13: '临巅关隘近在眼前，这时候掉链子本猫第一个笑你。',
    14: '云巅双亭都站上来了，行啊，这卷山河算你补活了。',
  };

  // 分档毒舌语料库
  const LINES = {
    tap: {
      gentle: [
        '我在呢！今天挑好哪一关落墨了吗？',
        '别光戳我啦，一起去补完这一关好不好？',
        '每答对 10 个词就能抽一张新卡，慢慢攒很快的。',
        '墨已经研匀啦，点一下朱砂印就能开闯。',
      ],
      sharp: [
        '戳我又不会掉单词出来，去点朱砂印章呀。',
        '手速这么快，怎么一到默写就变慢动作？',
        '你这眼神——是不是又在想“明天再背”？门都没有。',
        '墨都快干在砚台里了，大侠您何时起笔？',
        '再点我一次，我就把你最怕的那几个长难词排第一题。',
      ],
      hell: [
        '戳猫能过四六级吗？不能就麻溜点「开始补墨」！',
        '手指头挺灵活呀，用来点选项怎么老抖？',
        '今天这进度条稳如泰山，你是打算靠意念背词？',
        '别跟一只墨猫套近乎，拿通关朱砂印来跟我说话！',
        '词书都在书架上落灰了，你还有闲情逸致戳我肚子？',
      ],
    },
    petHappy: {
      gentle: [
        '呼噜噜……好舒服，等会儿陪你稳稳过关。',
        '蹭蹭你～摸完这两下咱们就去背几个词吧！',
        '唔，手暖暖的，本猫心情大好！',
      ],
      sharp: [
        '呼噜……咳！看在你手法还行的份上，赏你摸两下。',
        '别得意，摸舒服了我照样盯着你默写不放水。',
        '嗯……算你会来事，一会儿答错我少笑你两秒。',
      ],
      hell: [
        '哼，别以为顺毛就能贿赂监学……好吧，仅限三秒。',
        '呼噜——停！企图用摸猫逃避背词，你的算盘珠子崩我脸上了。',
      ],
    },
    petRevolt: {
      gentle: [
        '好啦好啦再摸毛要翘起来啦，快去补一关墨嘛！',
        '再撸我就躲回砚台里咯，先背完这一关再接着撸～',
      ],
      sharp: [
        '手这么闲怎么不去敲字母？把我毛撸秃了能帮你过关吗！',
        '放肆！监学是给你用来解压摸鱼的吗？赶紧点开闯关！',
        '摸五下了还不动笔，你是来逛猫咖的还是来背单词的？',
      ],
      hell: [
        '够了！再摸一下我直接给你加十道默写！去背词！',
        '把撸猫的劲头拿出一半来背词，这十四关早通关两轮了！',
        '警告！摸鱼指数爆表，立刻把鼠标移到「开始补墨」上！',
      ],
    },
    dragStart: {
      gentle: [
        '呀！把我拎起来啦？要把我放到哪一关呀？',
        '飞起来咯～直接把我丢到朱砂印上就能开闯哦！',
      ],
      sharp: [
        '放爪！刚舔顺的后颈毛全被你揪乱了！',
        '有这拎猫的力气，默写早满分了！赶紧放印章上干活！',
        '喂喂喂！把我拖到朱砂印上松手，咱俩立刻开考！',
      ],
      hell: [
        '敢拎监学后颈，胆子肥了？把我放关卡印上立刻赎罪！',
        '别晃了！把我扔到朱砂印上去，否则今天就别想安生摸鱼！',
      ],
    },
    dropLocked: {
      gentle: [
        '第 {n} 关还在素宣里藏着呢，咱们先把第 {cur} 关补完吧～',
      ],
      sharp: [
        '想跳级去第 {n} 关？先问问第 {cur} 关答不答应！',
        '路还没铺到第 {n} 关呢，老实滚回第 {cur} 关补墨！',
      ],
      hell: [
        '第 {cur} 关都没拿下就想空降第 {n} 关？梦里什么都有，回去补墨！',
      ],
    },
    dropOpen: {
      gentle: [
        '收到！这就陪你开启第 {n} 关「{name}」～',
      ],
      sharp: [
        '算你识相，第 {n} 关「{name}」，这就开考！',
        '啪！盖爪确认，第 {n} 关「{name}」现在开始，别掉链子！',
      ],
      hell: [
        '总算肯上场了！第 {n} 关「{name}」，让我看看你今天长进几分！',
      ],
    },
    dropBlank: {
      gentle: [
        '啪嗒～这儿风景不错，歇一秒我就继续巡逻啦。',
      ],
      sharp: [
        '把我扔空地上干嘛？直接拖到朱砂印上才算干正事！',
        '抖抖毛……下次请把我空投到关卡印章，谢谢。',
      ],
      hell: [
        '空投偏离靶心！朱砂印就在旁边，别装看不见！',
      ],
    },
    idleNudge: {
      gentle: [
        '发呆一小会儿啦，要不要趁手感热补几词？',
        '画卷等你提笔呢，就背一小关很快的～',
      ],
      sharp: [
        '地图再好看也不能替你记单词，朱砂印都快长草了。',
        '盯了二十秒一个字没背，你这是在给屏幕相面吗？',
        '友情提示：盯着长卷看不会自动涨词汇量哦。',
      ],
      hell: [
        '二十秒没动静了！摸鱼雷达已拉响，快点开闯关！',
        '时间一分一秒过去，你的单词还一动不动躺书里呢！',
      ],
    },
    sleepStart: {
      gentle: [
        '呼……你先忙，我蜷这儿眯一会儿，随时点我醒来。',
      ],
      sharp: [
        '行，你发呆，我睡觉，咱俩比赛谁先长蘑菇……zZz',
        '等你动笔等到花都谢了，本猫先补个觉……zZz',
      ],
      hell: [
        '彻底摆烂是吧？那我也躺平，醒来记得欠我一关墨……zZz',
      ],
    },
    wakeUp: {
      gentle: [
        '唔！醒啦醒啦，咱们这就去背单词吗？',
      ],
      sharp: [
        '谁揪我胡子！本猫没睡，只是在闭目复习词根！',
        '吓我一跳！吵醒监学是要拿一关补墨赔罪的！',
      ],
      hell: [
        '终于想起有我这只猫了？吵醒我了，现在立刻开考一关！',
      ],
    },
    noFish: {
      gentle: [
        '兜里暂时还没有墨鱼干呢，通关 1 关或连对 5 词就能拿到一条哦！',
      ],
      sharp: [
        '无功不受禄，空着手也想收买监学？先补完一关墨赚条鱼干再来！',
        '零条鱼干还敢点投喂？先去通关或连对 5 词挣粮饷！',
      ],
      hell: [
        '一条鱼干都没有，拿空气喂猫？麻溜去背词通关换墨鱼干！',
      ],
    },
    feedOk: {
      gentle: [
        '嗷呜～墨鱼干好香！默契 +1，今天也一起加油！',
        '嚼嚼嚼……谢谢投喂，本猫现在干劲满满！',
      ],
      sharp: [
        '嚼嚼嚼……看在你靠实力背词赚来的份上，本猫勉强收下！',
        '嗯，这鱼干带点墨香，味道不错——下关继续保持，不许松懈！',
        '算你还有点良心没饿着监学，哼，下一关我给你加加油好了。',
      ],
      hell: [
        '嚼嚼……还算够塞牙缝！吃了你的鱼干，下一关我盯得更紧哦！',
        '不错，用真本事换来的鱼干才香！赶紧再赢两条回来！',
      ],
    },
    quizStart: {
      gentle: [
        '第 {n} 关限时开始啦！看准倒计时落墨，超时会扣墨值并打回重背哦～',
      ],
      sharp: [
        '限时开考！沙漏已经倒下，超时不仅扣墨值，本猫还要把词打回不熟悉重背！',
        '开考！每题都卡着表呢，敢超时发呆就等着听本猫阴阳你吧。',
      ],
      hell: [
        '限时监考正式开始！第 {n} 关，谁超时谁扣墨值，生词直接踢回 0% 重背！',
      ],
    },
    quizTimeout: {
      gentle: [
        '哎呀，整整 {sec} 秒悄悄溜走啦～看来「{word}」还没混脸熟呢，墨值 -{cost}，先打回不熟悉重新背吧～',
        '时间到咯～稍微犹豫了一点点，墨值 -{cost}，「{word}」已帮你放回不熟悉队列再多见几面！',
      ],
      sharp: [
        '哇，整整 {sec} 秒一动不动，您是在跟「{word}」深情对视呢？墨值 -{cost}，打回不熟悉重背吧您嘞～',
        '没事没事不着急，反正天亮前总能想起来的嘛～只是这 {sec} 秒白给了，先扣 {cost} 墨值，「{word}」打回生词堆重背哦。',
        '哦～原来您打算靠眼神感化「{word}」呀？可惜沙漏不吃这套，墨值 -{cost}，老实打回不熟悉重新背！',
        '太优雅了，愣是把限时闯关玩成了静坐冥想～扣 {cost} 墨值，「{word}」已贴心为您清回 0% 熟悉度重背呢。',
      ],
      hell: [
        '好家伙，{sec} 秒过去连手指都没动一下，大脑是在缓冲还是已经关机了？墨值 -{cost}，「{word}」滚回不熟悉重新背！',
        '真是令人感动的松弛感呢～沙漏都流干了还在装深沉！墨值 -{cost}，「{word}」直接打回 0% 重背，背不牢别想过！',
        '啧啧啧，别人闯关靠脑子，您闯关靠发呆熬时间是吧？扣 {cost} 墨值，「{word}」已踢回不熟悉池子重背！',
      ],
    },
    quizTimeoutFail: {
      gentle: [
        '哎呀，墨值刚好用光啦～这次先回去把超时的词再顺一遍，等下回来肯定稳过！',
      ],
      sharp: [
        '啧啧，墨值都归零咯～不愧是您，硬生生靠超时把自己送出考场了呢！先把打回不熟悉的词背牢再来吧～',
        '恭喜达成「墨尽人亡」成就～开玩笑的，不过墨值确实扣光了，先回背词页把这几个词背熟再来找本猫报仇吧！',
      ],
      hell: [
        '墨值 0！全场静默！您这速度连乌龟都忍不住回头等您了～赶紧回背词页把打回的词背牢再来重考！',
      ],
    },
    quizFirstMiss: {
      gentle: [
        '没关系，稍微记混了一点，盯两秒待会儿再见它一次就稳了。',
        '这一笔滑了一点点，已放回炉队列，慢慢来～',
      ],
      sharp: [
        '啧，这词长得也不像双胞胎呀，睁大眼再认两秒。',
        '闭着眼选的吧？已记小本本，两题后我再拿出来考你。',
        '爪子一滑还是脑子一滑？盯紧了，下回不许再栽！',
      ],
      hell: [
        '错得挺干脆呀！给我盯着中文释义默念三遍，一会儿回炉复查！',
        '这都能选歪？已塞进回炉队列，跑不了的！',
      ],
    },
    quizRepeatMiss: {
      gentle: [
        '哎呀，这老熟人又绊了你一下，这次咱们慢慢看清拼写和意思～',
      ],
      sharp: [
        '三秒前刚见过面，转头又装不认识？金鱼记忆都没你潇洒！',
        '二进宫了兄弟！这词都快跟你拜把子了，这次一定记住它！',
        '同一个坑连跳两次，你跟这单词是有特殊感情吗？',
      ],
      hell: [
        '又错同一个词？！你这记忆力是拿漏勺装的吗？盯死它！',
        '梅开二度！本猫毛都要炸了，这次不背牢不许过下一题！',
      ],
    },
    quizHesitate: {
      gentle: [
        '想不起来也没关系，大胆试一下，错了也能马上学一遍～',
      ],
      sharp: [
        '再盯下去这单词都要退休了，蒙也先给个痛快！',
        '十多秒了，你是打算跟这几个字母大眼瞪小眼到天亮？',
      ],
      hell: [
        '发什么呆呢！键盘长刺了吗？赶紧落笔，别磨蹭！',
      ],
    },
    quizStreak3: {
      gentle: [
        '哇，3 连对啦！手感越来越顺，继续保持～',
      ],
      sharp: [
        '哟，3 连对！今天脑子居然开机了？别断啊！',
        '哼，连对三题，看来刚才没白骂你，继续！',
      ],
      hell: [
        '连对 3 题，勉强及格热身！别飘，继续保持这速度！',
      ],
    },
    quizStreak5: {
      gentle: [
        '太棒了，5 连对！奖励你 1 条墨鱼干，待会儿回地图喂我呀～',
      ],
      sharp: [
        '行啊你，5 连对！爪子都快跟不上你落墨了——赏你 1 条墨鱼干记账上！',
        '咳……连对五题确实有点东西，特批 1 条墨鱼干，别骄傲！',
      ],
      hell: [
        '5 连对？！太阳打西边出来了？行，破例奖你 1 条墨鱼干，别停！',
      ],
    },
    quizClearPerfect: {
      gentle: [
        '零失误满分落印！太厉害啦，墨鱼干 +2 条奉上！',
      ],
      sharp: [
        '咳……零失误？算你有点东西，勉强赏你最红的朱砂印 + 2 条墨鱼干！',
      ],
      hell: [
        '全对过关……行，本监学今天闭嘴五分钟，奖你 2 条墨鱼干，下关继续！',
      ],
    },
    quizClearNormal: {
      gentle: [
        '稳稳补完一关！错词也全回炉记牢了，墨鱼干 +1 条～',
      ],
      sharp: [
        '虽然中间晃了两下，好歹没当逃兵。赏 1 条墨鱼干，下回争取零失误！',
      ],
      hell: [
        '总算啃下来了！先记你 1 条墨鱼干，刚才错那几个词明天我还要抽查！',
      ],
    },
    welcomeBack: {
      gentle: [
        '好久不见！回来继续给山河补墨啦，墨砚还温着呢～',
      ],
      sharp: [
        '哟，稀客呀，我还以为你把词书捐给博物馆了呢。',
        '消失这么久终于舍得露面？快补一关墨交公粮！',
      ],
      hell: [
        '失踪人口回归！词库都快长蜘蛛网了，今天不补两关别想溜！',
      ],
    },
    lateNight: {
      gentle: [
        '夜深啦，补完这一关就早点休息，明天记忆会更牢哦～',
      ],
      sharp: [
        '大半夜偷偷卷给谁看呢？补完这关赶紧睡，明天忘了我照样笑你。',
      ],
      hell: [
        '半夜突击是吧？行，盯你把这关补完立刻滚去睡觉，明天验收！',
      ],
    },
    spiceSwitch: {
      gentle: '好呀，切到「温润书童」啦，今天温柔陪你背单词～',
      sharp: '切回「毒舌小墨」了。丑话说前头，摸鱼我可不留情面哦。',
      hell: '「地狱监学」已上岗！收起所有偷懒念头，现在就去背词！',
    },
  };

  function pick(arr) {
    if (!Array.isArray(arr) || !arr.length) return '';
    return arr[Math.floor(Math.random() * arr.length)];
  }

  function fmt(tpl, vars = {}) {
    return String(tpl || '').replace(/\{(\w+)\}/g, (_, k) => (vars[k] !== undefined ? vars[k] : ''));
  }

  function loadStore() {
    const def = {
      mode: 'roam',
      spice: 'sharp',
      muted: false,
      fish: 0,
      fedTotal: 0,
      lastVisitAt: 0,
    };
    try {
      const raw = JSON.parse(localStorage.getItem(PET_STORE_KEY) || 'null');
      if (!raw || typeof raw !== 'object') return def;
      return {
        mode: MODES.includes(raw.mode) ? raw.mode : def.mode,
        spice: SPICE_META[raw.spice] ? raw.spice : def.spice,
        muted: Boolean(raw.muted),
        fish: Math.max(0, Number(raw.fish) || 0),
        fedTotal: Math.max(0, Number(raw.fedTotal) || 0),
        lastVisitAt: Number(raw.lastVisitAt) || 0,
      };
    } catch {
      return def;
    }
  }

  function saveStore(s) {
    try {
      localStorage.setItem(PET_STORE_KEY, JSON.stringify(s));
    } catch {
      // ignore storage quota errors
    }
  }

  function currentTitle(fedTotal) {
    let best = TITLES[0].name;
    for (const t of TITLES) {
      if (fedTotal >= t.minFed) best = t.name;
    }
    return best;
  }

  // 轻柔 WebAudio 桌宠音效（零外链，纯合成）
  function playPetSound(kind, muted) {
    if (muted) return;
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
        g.gain.setValueAtTime(0.001, now + delay);
        g.gain.exponentialRampToValueAtTime(vol, now + delay + 0.025);
        g.gain.exponentialRampToValueAtTime(0.0008, now + delay + dur);
        osc.connect(g);
        g.connect(ctx.destination);
        osc.start(now + delay);
        osc.stop(now + delay + dur + 0.03);
      };

      if (kind === 'meow') {
        tone(560, 790, 0.14, 'triangle', 0.075);
        tone(760, 520, 0.16, 'sine', 0.06, 0.11);
      } else if (kind === 'purr') {
        tone(175, 195, 0.16, 'sine', 0.055);
        tone(195, 165, 0.18, 'sine', 0.05, 0.15);
      } else if (kind === 'hiss') {
        tone(340, 210, 0.14, 'sawtooth', 0.045);
        tone(250, 175, 0.16, 'triangle', 0.05, 0.09);
      } else if (kind === 'fish') {
        tone(523.25, 659.25, 0.12, 'triangle', 0.08);
        tone(659.25, 880, 0.18, 'sine', 0.08, 0.1);
      } else if (kind === 'knock') {
        tone(290, 240, 0.09, 'triangle', 0.07);
        tone(310, 250, 0.09, 'triangle', 0.065, 0.12);
      }
    } catch {
      // ignore audio lock
    }
  }

  class InkCatPet {
    constructor(opts) {
      this.opts = opts;
      this.store = loadStore();
      this.worldState = null;
      this.effectiveCleared = () => 0;
      this.isPreview = () => false;
      this.isQuizOpen = () => false;

      // 地图物理位置（百分比 0..100）
      this.pos = { x: 11, y: 82 };
      this.facingLeft = false;
      this.state = 'idle'; // idle | walk | sleep | happy | angry | drag | cheer
      this.walkToken = 0;
      this.bubbleTimer = null;
      this.roamTimer = null;
      this.idleWatchTimer = null;
      this.quizHesitateTimer = null;
      this.lastActivityAt = Date.now();
      this.idleNudged = false;

      // 撸猫检测
      this.petScore = 0;
      this.petResetTimer = null;
      this.rubDist = 0;
      this.lastRubPt = null;

      // 拖拽状态
      this.drag = null;

      // DOM 引用
      this.stageEl = document.getElementById('w1MapStage');
      this.canvasEl = document.getElementById('w1ScrollCanvas');
      this.petEl = document.getElementById('w1CatPet');
      this.spriteEl = document.getElementById('w1CatSprite');
      this.bubbleEl = document.getElementById('w1CatBubble');
      this.fxEl = document.getElementById('w1CatFx');
      this.trailEl = document.getElementById('w1CatTrail');

      // 侧边栏与工具栏控件
      this.modeBtn = document.getElementById('w1CatModeBtn');
      this.muteBtn = document.getElementById('w1CatMuteBtn');
      this.sidebarSpeechEl = document.getElementById('w1CatSpeech');
      this.sidebarAvatarEl = document.getElementById('w1SidebarCatAvatar');
      this.spiceGroupEl = document.getElementById('w1CatSpiceGroup');
      this.fishBtn = document.getElementById('w1CatFishBtn');
      this.fishCountEl = document.getElementById('w1CatFishCount');
      this.titleBadgeEl = document.getElementById('w1CatTitleBadge');

      // 答题监考条
      this.quizBarEl = document.getElementById('w1QuizCatBar');
      this.quizCatImg = document.getElementById('w1QuizCatImg');
      this.quizCatText = document.getElementById('w1QuizCatText');
      this.quizCatTag = document.getElementById('w1QuizCatTag');

      this.bindUI();
      this.syncControls();
      this.startTimers();
    }

    get spice() {
      return this.store.spice;
    }

    line(bucket, vars) {
      const group = LINES[bucket];
      if (!group) return '';
      const arr = group[this.spice] || group.sharp || [];
      return fmt(pick(arr), vars);
    }

    setSpriteState(nextState, holdMs = 0) {
      this.state = nextState;
      if (this.petEl) {
        this.petEl.dataset.state = nextState;
        this.petEl.classList.toggle('is-facing-left', this.facingLeft);
      }
      if (this.spriteEl) {
        const wanted = SPRITES[nextState] || DEFAULT_SPRITE;
        if (this.spriteEl.getAttribute('src') !== wanted) {
          this.spriteEl.setAttribute('src', wanted);
        }
      }
      if (holdMs > 0) {
        const expected = nextState;
        setTimeout(() => {
          if (this.state === expected && !this.drag) {
            this.setSpriteState('idle');
          }
        }, holdMs);
      }
    }

    setQuizCatMood(mood, text) {
      if (!this.quizBarEl) return;
      this.quizBarEl.dataset.mood = mood || 'judge';
      if (this.quizCatText && text) this.quizCatText.textContent = text;
      if (this.quizCatTag) {
        const meta = SPICE_META[this.spice];
        this.quizCatTag.textContent = `${meta.icon} ${meta.label} · 现场监考`;
      }
      // 触发轻微再动画
      if (this.quizCatImg) {
        this.quizCatImg.classList.remove('is-pop');
        void this.quizCatImg.offsetWidth;
        this.quizCatImg.classList.add('is-pop');
      }
    }

    spawnFx(symbol, variant = 'ink') {
      if (!this.fxEl || this.store.mode === 'hidden') return;
      const el = document.createElement('span');
      el.className = `w1-cat-particle is-${variant}`;
      el.textContent = symbol;
      el.style.left = `${35 + Math.random() * 30}%`;
      this.fxEl.appendChild(el);
      setTimeout(() => el.remove(), 1250);
    }

    spawnPawprint(x, y, angleDeg = 0) {
      if (!this.trailEl || this.store.mode === 'hidden') return;
      const paw = document.createElement('span');
      paw.className = 'w1-cat-paw';
      paw.style.left = `${x.toFixed(2)}%`;
      paw.style.top = `${y.toFixed(2)}%`;
      paw.style.transform = `translate(-50%, -50%) rotate(${Math.round(angleDeg)}deg)`;
      paw.innerHTML = `<svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true">
        <ellipse cx="12" cy="15.5" rx="4.6" ry="3.8" fill="currentColor"/>
        <circle cx="6.2" cy="10.2" r="2" fill="currentColor"/>
        <circle cx="10" cy="7.2" r="2.1" fill="currentColor"/>
        <circle cx="14.5" cy="7.3" r="2.1" fill="currentColor"/>
        <circle cx="18" cy="10.5" r="1.9" fill="currentColor"/>
      </svg>`;
      this.trailEl.appendChild(paw);
      setTimeout(() => paw.remove(), 4600);
    }

    say(text, { duration = 4600, syncSidebar = true, mood = null } = {}) {
      if (!text) return;
      if (syncSidebar && this.sidebarSpeechEl) {
        this.sidebarSpeechEl.textContent = text;
      }
      if (this.bubbleEl && this.store.mode !== 'hidden') {
        this.bubbleEl.textContent = text;
        this.bubbleEl.classList.toggle('is-below', this.pos.y < 24);
        this.bubbleEl.classList.toggle('is-align-left', this.pos.x < 22);
        this.bubbleEl.classList.toggle('is-align-right', this.pos.x > 78);
        this.bubbleEl.classList.add('is-show');
        clearTimeout(this.bubbleTimer);
        this.bubbleTimer = setTimeout(() => {
          this.bubbleEl.classList.remove('is-show');
        }, duration);
      }
      if (mood && !this.drag) {
        this.setSpriteState(mood, Math.min(duration, 2000));
      }
    }

    placeAt(x, y, { instant = false } = {}) {
      this.pos.x = Math.max(5, Math.min(95, x));
      this.pos.y = Math.max(10, Math.min(93, y));
      if (!this.petEl) return;
      this.petEl.classList.toggle('is-instant', instant);
      this.petEl.style.left = `${this.pos.x.toFixed(2)}%`;
      this.petEl.style.top = `${this.pos.y.toFixed(2)}%`;
    }

    // 沿若干坐标点丝滑小跑（一路留水墨爪印）
    async walkPath(waypoints, { speedPctPerSec = 15, onArrive = null } = {}) {
      if (!waypoints || !waypoints.length || this.store.mode === 'hidden') return;
      const myToken = ++this.walkToken;
      this.setSpriteState('walk');

      const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
      if (reduced) {
        const last = waypoints[waypoints.length - 1];
        this.placeAt(last.x, last.y, { instant: true });
        this.setSpriteState('idle');
        if (onArrive) onArrive();
        return;
      }

      for (const wp of waypoints) {
        if (myToken !== this.walkToken || this.drag || this.store.mode === 'hidden') return;
        const startX = this.pos.x;
        const startY = this.pos.y;
        const dx = wp.x - startX;
        const dy = wp.y - startY;
        const dist = Math.hypot(dx, dy);
        if (dist < 0.6) continue;

        this.facingLeft = dx < -0.3;
        if (this.petEl) this.petEl.classList.toggle('is-facing-left', this.facingLeft);

        const durMs = Math.max(320, (dist / speedPctPerSec) * 1000);
        const angle = (Math.atan2(dy, dx) * 180) / Math.PI + 90;
        let lastPawDist = 0;

        await new Promise(resolve => {
          const t0 = performance.now();
          const step = now => {
            if (myToken !== this.walkToken || this.drag || this.store.mode === 'hidden') {
              resolve();
              return;
            }
            const t = Math.min(1, (now - t0) / durMs);
            // 柔和缓动
            const ease = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
            const nx = startX + dx * ease;
            const ny = startY + dy * ease;
            this.placeAt(nx, ny, { instant: true });

            const covered = dist * ease;
            if (covered - lastPawDist >= 4.2) {
              lastPawDist = covered;
              this.spawnPawprint(nx, ny + 1.2, angle);
            }

            if (t < 1) {
              requestAnimationFrame(step);
            } else {
              resolve();
            }
          };
          requestAnimationFrame(step);
        });
      }

      if (myToken === this.walkToken && !this.drag) {
        this.setSpriteState('idle');
        if (onArrive) onArrive();
      }
    }

    // 同步世界状态（初始化或关卡更新时调用）
    syncWorld(worldState, { effectiveCleared, isPreview, isQuizOpen, firstLoad = false, visibleStages = null } = {}) {
      this.worldState = worldState;
      this.visibleStages = Array.isArray(visibleStages) && visibleStages.length ? visibleStages : (worldState?.stages || []);
      if (effectiveCleared) this.effectiveCleared = effectiveCleared;
      if (isPreview) this.isPreview = isPreview;
      if (isQuizOpen) this.isQuizOpen = isQuizOpen;

      const total = this.worldState?.totalStages || this.visibleStages.length || 14;
      const cleared = this.effectiveCleared();
      const currentId = Math.min(total, cleared + 1);
      const targetStage = this.visibleStages.find(s => s.id === currentId)
        || this.visibleStages.find(s => s.status === 'current')
        || this.visibleStages[this.visibleStages.length - 1]
        || this.visibleStages[0];

      if (targetStage && (firstLoad || this.store.mode === 'guard' || this.isPreview())) {
        this.walkToken++;
        this.placeAt(targetStage.x, targetStage.y, { instant: firstLoad });
      }

      if (firstLoad) {
        this.greetOnArrival();
      }
    }

    playLeapIn() {
      if (!this.petEl || this.store.mode === 'hidden') return;
      this.petEl.classList.remove('is-leap-in');
      void this.petEl.offsetWidth;
      this.petEl.classList.add('is-leap-in');
      setTimeout(() => {
        this.spawnFx('墨', 'ink');
        this.spawnFx('✦', 'red');
      }, 360);
      setTimeout(() => {
        this.petEl?.classList.remove('is-leap-in');
      }, 780);
    }

    greetOnArrival() {
      const now = Date.now();
      const prev = this.store.lastVisitAt;
      this.store.lastVisitAt = now;
      saveStore(this.store);

      const hour = new Date().getHours();
      const daysAway = prev ? (now - prev) / (1000 * 60 * 60 * 24) : 0;

      // 延迟等展卷展开后再冒泡
      setTimeout(() => {
        if (this.isQuizOpen()) return;
        const q = this.worldState?.quota;
        if (daysAway >= 1.1) {
          this.say(this.line('welcomeBack'), { duration: 5500, mood: 'angry' });
        } else if (hour >= 23 || hour < 5) {
          this.say(this.line('lateNight'), { duration: 5500, mood: 'idle' });
        } else if (q && q.wordsToNext > 0 && q.wordsToNext <= 3) {
          this.say(`就差 ${q.wordsToNext} 个词就能抽第一世界新卡了！你忍心让保底在池子里吃灰？`, { duration: 5500, mood: 'cheer' });
        } else if (q && q.availableDraws >= 2) {
          this.say(`兜里揣着 ${q.availableDraws} 发抽卡不去抽，留着过年发霉呀？`, { duration: 5200 });
        } else if ((this.worldState?.clearedCount || 0) === 0) {
          this.say(this.spice === 'gentle'
            ? '山河长卷展开啦！点击第 1 关朱砂印，或者直接把我拖过去开闯吧～'
            : '墨砚还是干的呢！点第 1 关朱砂印，或者直接拎我后颈丢过去开考！', { duration: 5500 });
        }
      }, 1950);
    }

    // 过关跑图仪式：沿着山路一路小跑到新关卡
    celebrateStageAdvance(fromStageNo, toStageNo) {
      const stages = this.visibleStages?.length ? this.visibleStages : (this.worldState?.stages || []);
      if (!stages.length) return;
      const from = stages.find(s => s.id === fromStageNo) || stages[0];
      const to = stages.find(s => s.id === toStageNo) || stages[stages.length - 1];
      if (!to) return;

      if (from && to.id !== from.id) {
        // 中间插入轻微弧线点让跑动更自然
        const midX = (from.x + to.x) / 2;
        const midY = (from.y + to.y) / 2 - 2.5;
        this.walkPath([{ x: midX, y: midY }, { x: to.x, y: to.y }], {
          speedPctPerSec: 17,
          onArrive: () => {
            this.setSpriteState('cheer', 1800);
            this.spawnFx('✦', 'red');
            this.spawnFx('墨', 'ink');
            playPetSound('meow', this.store.muted);
            this.say(`跑到第 ${to.id} 关「${to.name}」啦！趁热打铁继续补墨？`, { duration: 5200 });
          },
        });
      } else {
        this.setSpriteState('cheer', 1600);
        this.spawnFx('✦', 'red');
      }
    }

    // 根据真实学习数据挑一句最戳心的点击台词
    buildSmartTapLine() {
      const q = this.worldState?.quota;
      const cleared = this.effectiveCleared();
      const roll = Math.random();

      if (q && q.wordsToNext > 0 && q.wordsToNext <= 3 && roll < 0.45) {
        return this.spice === 'gentle'
          ? `再答对 ${q.wordsToNext} 个词就能抽卡啦，冲一把吧！`
          : `就差 ${q.wordsToNext} 个词又能抽一发！手别停，快去把那几个词收了！`;
      }
      if (q && q.availableDraws > 0 && roll < 0.35) {
        return this.spice === 'gentle'
          ? `你现在有 ${q.availableDraws} 次第一世界抽卡机会哦，背完这关可以去抽～`
          : `揣着 ${q.availableDraws} 发抽卡不抽，是在等卡片自己长腿跑进卡册吗？`;
      }
      if (cleared === 0 && roll < 0.35 && this.spice !== 'gentle') {
        return '今天还没盖下第一枚朱砂印呢，打算靠眼神把单词看熟？';
      }
      return this.line('tap');
    }

    // 奖励墨鱼干（必须靠背词通关 / 连对赢得）
    awardFish(count, reason) {
      if (!count || count <= 0) return;
      this.store.fish += count;
      saveStore(this.store);
      this.syncControls();
      this.spawnFx(`🐟+${count}`, 'gold');
      if (reason) {
        this.say(reason, { duration: 4800, mood: 'cheer' });
      }
    }

    feedFish() {
      this.touchActivity();
      if (this.store.fish <= 0) {
        playPetSound('hiss', this.store.muted);
        this.setSpriteState('angry', 1500);
        this.spawnFx('✕', 'red');
        this.say(this.line('noFish'), { duration: 4800 });
        this.pulseStartButton();
        return;
      }
      this.store.fish -= 1;
      this.store.fedTotal += 1;
      saveStore(this.store);
      this.syncControls();
      playPetSound('fish', this.store.muted);
      this.setSpriteState('happy', 2000);
      this.spawnFx('♥', 'red');
      this.spawnFx('🐟', 'gold');
      this.say(`${this.line('feedOk')}（累计投喂 ${this.store.fedTotal} 条 · 称号「${currentTitle(this.store.fedTotal)}」）`, {
        duration: 5200,
      });
    }

    pulseStartButton() {
      const btn = document.getElementById('w1StartStageBtn');
      if (!btn || btn.disabled) return;
      btn.classList.remove('is-cat-nudge');
      void btn.offsetWidth;
      btn.classList.add('is-cat-nudge');
      setTimeout(() => btn.classList.remove('is-cat-nudge'), 1400);
    }

    // ---- 答题监考钩子 ----
    onQuizOpen(stage) {
      this.touchActivity();
      this.clearQuizHesitate();
      this.setQuizCatMood('judge', this.line('quizStart', { n: stage.id, name: stage.name }));
      this.armQuizHesitate();
    }

    onQuizClose() {
      this.clearQuizHesitate();
    }

    onQuizUserTyping() {
      this.touchActivity();
      this.armQuizHesitate();
    }

    onQuizAnswer({ ok, streak, repeatWrongCount, word }) {
      this.touchActivity();
      this.clearQuizHesitate();

      if (ok) {
        if (streak === 5) {
          this.awardFish(1);
          playPetSound('fish', this.store.muted);
          this.setQuizCatMood('cheer', this.line('quizStreak5'));
        } else if (streak === 3) {
          playPetSound('meow', this.store.muted);
          this.setQuizCatMood('happy', this.line('quizStreak3'));
        } else if (streak > 5 && streak % 5 === 0) {
          this.awardFish(1);
          playPetSound('fish', this.store.muted);
          this.setQuizCatMood('cheer', `${streak} 连对封神啦！再赏你 1 条墨鱼干，本猫服气！`);
        } else {
          this.setQuizCatMood('happy', streak >= 2
            ? `连对 ${streak} 词，稳住这节奏！`
            : (this.spice === 'gentle' ? '答对啦，落墨干脆！' : '嗯，这词算你过了，下一题别松懈。'));
        }
        this.armQuizHesitate();
        return null;
      }

      // 答错：区分首次错 vs 同词二次以上重错
      const tip = repeatWrongCount >= 2
        ? this.line('quizRepeatMiss', { word })
        : this.line('quizFirstMiss', { word });
      playPetSound(repeatWrongCount >= 2 ? 'hiss' : 'knock', this.store.muted);
      this.setQuizCatMood('angry', tip);
      return tip;
    }

    onQuizTimeout({ word, sec, cost = 20, inkLeft = 0, inkDepleted = false }) {
      this.touchActivity();
      this.clearQuizHesitate();
      const tip = inkDepleted
        ? this.line('quizTimeoutFail', { word, sec, cost, ink: inkLeft })
        : this.line('quizTimeout', { word, sec, cost, ink: inkLeft });
      playPetSound('hiss', this.store.muted);
      this.setQuizCatMood('timeout', tip);
      return tip;
    }

    onQuizAdvance() {
      this.touchActivity();
      this.armQuizHesitate();
    }

    onQuizFinish({ wrongCount, timeoutCount = 0, stageNo, isFirstClear }) {
      this.clearQuizHesitate();
      const perfect = wrongCount === 0 && timeoutCount === 0;
      const earnedFish = perfect ? 2 : 1;
      this.awardFish(earnedFish);
      const line = perfect ? this.line('quizClearPerfect') : this.line('quizClearNormal');
      this.setQuizCatMood('cheer', line);
      return { earnedFish, perfect, line, nextStageNo: isFirstClear && stageNo < 14 ? stageNo + 1 : stageNo };
    }

    armQuizHesitate() {
      this.clearQuizHesitate();
      if (!this.isQuizOpen()) return;
      const waitMs = this.spice === 'hell' ? 9000 : this.spice === 'sharp' ? 12000 : 16000;
      this.quizHesitateTimer = setTimeout(() => {
        if (!this.isQuizOpen()) return;
        playPetSound('knock', this.store.muted);
        this.setQuizCatMood('angry', this.line('quizHesitate'));
      }, waitMs);
    }

    clearQuizHesitate() {
      if (this.quizHesitateTimer) {
        clearTimeout(this.quizHesitateTimer);
        this.quizHesitateTimer = null;
      }
    }

    // ---- 巡逻与发呆定时器 ----
    touchActivity() {
      this.lastActivityAt = Date.now();
      this.idleNudged = false;
      if (this.state === 'sleep') {
        this.setSpriteState('idle');
      }
    }

    startTimers() {
      // 全局轻量活动监听（防误判发呆）
      ['pointerdown', 'keydown'].forEach(ev => {
        window.addEventListener(ev, () => {
          this.lastActivityAt = Date.now();
          this.idleNudged = false;
        }, { passive: true });
      });

      // 发呆监控：22s 催学，48s 蜷缩打盹
      this.idleWatchTimer = setInterval(() => {
        if (this.store.mode === 'hidden' || this.isQuizOpen() || this.isPreview() || this.drag) return;
        const idleSec = (Date.now() - this.lastActivityAt) / 1000;
        const nudgeSec = this.spice === 'hell' ? 16 : this.spice === 'sharp' ? 22 : 30;
        const sleepSec = this.spice === 'hell' ? 40 : 48;

        if (idleSec >= sleepSec && this.state !== 'sleep') {
          this.walkToken++;
          this.setSpriteState('sleep');
          this.spawnFx('zZz', 'ink');
          this.say(this.line('sleepStart'), { duration: 4800, syncSidebar: false });
        } else if (idleSec >= nudgeSec && !this.idleNudged && this.state === 'idle') {
          this.idleNudged = true;
          playPetSound('knock', this.store.muted);
          this.say(this.line('idleNudge'), { duration: 4800 });
          this.pulseStartButton();
        } else if (this.state === 'sleep' && Math.random() < 0.45) {
          this.spawnFx('z', 'ink');
        }
      }, 4000);

      // 自主沿已解锁路线巡逻
      this.scheduleRoam();
    }

    scheduleRoam() {
      clearTimeout(this.roamTimer);
      const delay = 7500 + Math.random() * 5500;
      this.roamTimer = setTimeout(() => {
        this.tryRoamStep();
        this.scheduleRoam();
      }, delay);
    }

    tryRoamStep() {
      const stages = this.visibleStages?.length ? this.visibleStages : (this.worldState?.stages || []);
      if (
        this.store.mode !== 'roam' ||
        this.state !== 'idle' ||
        this.drag ||
        this.isQuizOpen() ||
        this.isPreview() ||
        !stages.length
      ) {
        return;
      }

      const cleared = this.effectiveCleared();
      const total = this.worldState?.totalStages || stages.length;
      const maxUnlockedId = Math.min(total, cleared + 1);
      const unlocked = stages.filter(s => s.id <= maxUnlockedId);

      if (unlocked.length <= 1) {
        const s0 = unlocked[0] || stages[0];
        const tx = s0.x + (Math.random() * 8 - 4);
        const ty = s0.y + (Math.random() * 6 - 3);
        this.walkPath([{ x: tx, y: ty }], { speedPctPerSec: 10 });
        return;
      }

      const pickIdx = Math.floor(Math.random() * unlocked.length);
      const target = unlocked[pickIdx];
      if (!target) return;

      let nearestIdx = 0;
      let minD = Infinity;
      for (let i = 0; i < unlocked.length; i++) {
        const d = Math.hypot(unlocked[i].x - this.pos.x, unlocked[i].y - this.pos.y);
        if (d < minD) {
          minD = d;
          nearestIdx = i;
        }
      }

      const path = [];
      const step = pickIdx >= nearestIdx ? 1 : -1;
      for (let i = nearestIdx + step; step > 0 ? i <= pickIdx : i >= pickIdx; i += step) {
        path.push({ x: unlocked[i].x, y: unlocked[i].y });
      }
      if (!path.length) {
        path.push({ x: target.x + (Math.random() * 4 - 2), y: target.y + (Math.random() * 4 - 2) });
      }

      this.walkPath(path, {
        speedPctPerSec: 13,
        onArrive: () => {
          const lm = target.landmarkId || target.id;
          if (Math.random() < 0.55 && LANDMARK_LINES[lm]) {
            this.say(LANDMARK_LINES[lm], { duration: 4200, syncSidebar: false });
          }
        },
      });
    }

    // ---- 交互绑定（点击、撸猫、拎后颈拖拽、火力切换、墨鱼干） ----
    bindUI() {
      if (this.petEl) {
        this.petEl.addEventListener('pointerdown', e => this.onPetPointerDown(e));
        this.petEl.addEventListener('pointermove', e => this.onPetHoverRub(e));
        this.petEl.addEventListener('pointerleave', () => {
          this.lastRubPt = null;
          this.rubDist = 0;
        });
      }

      window.addEventListener('pointermove', e => this.onWindowPointerMove(e));
      window.addEventListener('pointerup', e => this.onWindowPointerUp(e));
      window.addEventListener('pointercancel', e => this.onWindowPointerUp(e));

      if (this.modeBtn) {
        this.modeBtn.addEventListener('click', () => {
          const idx = MODES.indexOf(this.store.mode);
          this.store.mode = MODES[(idx + 1) % MODES.length];
          saveStore(this.store);
          this.syncControls();
          if (this.store.mode === 'guard' && this.worldState) {
            const cur = Math.min(14, this.effectiveCleared() + 1);
            const st = this.worldState.stages[cur - 1];
            if (st) this.walkPath([{ x: st.x, y: st.y }], { speedPctPerSec: 18 });
            this.say('行，我乖乖蹲当前关旁边站岗，不乱跑。', { duration: 3200 });
          } else if (this.store.mode === 'roam') {
            this.say('自由巡逻模式启动！谁摸鱼我第一个知道。', { duration: 3200 });
          }
        });
      }

      if (this.muteBtn) {
        this.muteBtn.addEventListener('click', () => {
          this.store.muted = !this.store.muted;
          saveStore(this.store);
          this.syncControls();
        });
      }

      if (this.spiceGroupEl) {
        this.spiceGroupEl.addEventListener('click', e => {
          const btn = e.target.closest('[data-spice]');
          if (!btn) return;
          const sp = btn.dataset.spice;
          if (!SPICE_META[sp]) return;
          this.store.spice = sp;
          saveStore(this.store);
          this.syncControls();
          playPetSound(sp === 'hell' ? 'hiss' : 'meow', this.store.muted);
          this.say(LINES.spiceSwitch[sp], { duration: 4200, mood: sp === 'hell' ? 'angry' : 'happy' });
        });
      }

      if (this.fishBtn) {
        this.fishBtn.addEventListener('click', () => this.feedFish());
      }

      if (this.sidebarAvatarEl) {
        this.sidebarAvatarEl.addEventListener('click', () => this.handlePetTap());
      }

      if (this.quizCatImg) {
        this.quizCatImg.addEventListener('click', () => {
          playPetSound('meow', this.store.muted);
          this.setQuizCatMood('angry', this.spice === 'gentle'
            ? '专心看题哦，答完这题再陪你玩～'
            : '考试期间不许逗监考猫！看题！');
        });
      }
    }

    syncControls() {
      if (this.petEl) {
        this.petEl.hidden = this.store.mode === 'hidden';
      }
      if (this.modeBtn) {
        this.modeBtn.textContent = MODE_LABEL[this.store.mode];
        this.modeBtn.setAttribute('aria-pressed', String(this.store.mode !== 'hidden'));
      }
      if (this.muteBtn) {
        this.muteBtn.textContent = this.store.muted ? '猫声：关' : '猫声：开';
        this.muteBtn.setAttribute('aria-pressed', String(!this.store.muted));
      }
      if (this.spiceGroupEl) {
        this.spiceGroupEl.querySelectorAll('[data-spice]').forEach(btn => {
          const active = btn.dataset.spice === this.store.spice;
          btn.classList.toggle('is-active', active);
          btn.setAttribute('aria-pressed', String(active));
        });
      }
      if (this.fishCountEl) {
        this.fishCountEl.textContent = String(this.store.fish);
      }
      if (this.fishBtn) {
        this.fishBtn.classList.toggle('has-fish', this.store.fish > 0);
      }
      if (this.titleBadgeEl) {
        this.titleBadgeEl.textContent = `称号：${currentTitle(this.store.fedTotal)}`;
      }
    }

    onPetHoverRub(e) {
      if (this.drag || this.store.mode === 'hidden') return;
      if (!this.lastRubPt) {
        this.lastRubPt = { x: e.clientX, y: e.clientY };
        return;
      }
      const d = Math.hypot(e.clientX - this.lastRubPt.x, e.clientY - this.lastRubPt.y);
      this.lastRubPt = { x: e.clientX, y: e.clientY };
      this.rubDist += d;
      if (this.rubDist >= 115) {
        this.rubDist = 0;
        this.registerPetting();
      }
    }

    registerPetting() {
      this.touchActivity();
      this.petScore += 1;
      clearTimeout(this.petResetTimer);
      this.petResetTimer = setTimeout(() => { this.petScore = 0; }, 9000);

      if (this.petScore >= 4) {
        // 撸过头触发毒舌反噬！
        this.petScore = 0;
        this.walkToken++;
        playPetSound('hiss', this.store.muted);
        this.setSpriteState('angry', 2200);
        this.spawnFx('💢', 'red');
        this.say(this.line('petRevolt'), { duration: 4800 });
        this.pulseStartButton();
        return;
      }

      playPetSound('purr', this.store.muted);
      this.setSpriteState('happy', 1500);
      this.spawnFx('♥', 'red');
      this.say(this.line('petHappy'), { duration: 3600 });
    }

    handlePetTap() {
      const wasSleeping = this.state === 'sleep';
      this.touchActivity();

      if (wasSleeping) {
        playPetSound('hiss', this.store.muted);
        this.setSpriteState('angry', 1800);
        this.spawnFx('!', 'red');
        this.say(this.line('wakeUp'), { duration: 4500 });
        return;
      }

      this.petScore += 1;
      clearTimeout(this.petResetTimer);
      this.petResetTimer = setTimeout(() => { this.petScore = 0; }, 9000);

      if (this.petScore >= 5) {
        this.petScore = 0;
        playPetSound('hiss', this.store.muted);
        this.setSpriteState('angry', 2200);
        this.spawnFx('💢', 'red');
        this.say(this.line('petRevolt'), { duration: 4800 });
        this.pulseStartButton();
        return;
      }

      playPetSound('meow', this.store.muted);
      this.setSpriteState('cheer', 900);
      this.spawnFx('墨', 'ink');
      this.say(this.buildSmartTapLine(), { duration: 4600 });
    }

    onPetPointerDown(e) {
      if (e.button !== 0 || this.store.mode === 'hidden') return;
      e.preventDefault();
      e.stopPropagation();
      this.touchActivity();
      this.drag = {
        pointerId: e.pointerId,
        startX: e.clientX,
        startY: e.clientY,
        moved: false,
        hoveredStage: null,
      };
    }

    findNearbyStage(pctX, pctY) {
      const stages = this.visibleStages?.length ? this.visibleStages : (this.worldState?.stages || []);
      if (!stages.length) return null;
      let best = null;
      let bestDist = 7.2; // 命中半径（百分比）
      for (const s of stages) {
        const d = Math.hypot(s.x - pctX, s.y - pctY);
        if (d < bestDist) {
          bestDist = d;
          best = s;
        }
      }
      return best;
    }

    highlightDropPin(stageId) {
      document.querySelectorAll('.w1-pin.is-cat-drop').forEach(el => el.classList.remove('is-cat-drop'));
      if (!stageId) return;
      const pin = document.querySelector(`.w1-pin[data-stage="${stageId}"]`);
      if (pin) pin.classList.add('is-cat-drop');
    }

    onWindowPointerMove(e) {
      if (!this.drag || e.pointerId !== this.drag.pointerId) return;
      const distPx = Math.hypot(e.clientX - this.drag.startX, e.clientY - this.drag.startY);
      if (!this.drag.moved && distPx < 7) return;

      if (!this.drag.moved) {
        this.drag.moved = true;
        this.walkToken++;
        this.setSpriteState('drag');
        playPetSound('hiss', this.store.muted);
        this.say(this.line('dragStart'), { duration: 3600, syncSidebar: false });
      }

      const rect = this.canvasEl?.getBoundingClientRect();
      if (!rect || !rect.width || !rect.height) return;
      const pctX = ((e.clientX - rect.left) / rect.width) * 100;
      const pctY = ((e.clientY - rect.top) / rect.height) * 100;
      this.placeAt(pctX, pctY, { instant: true });

      const near = this.findNearbyStage(this.pos.x, this.pos.y);
      this.drag.hoveredStage = near;
      this.highlightDropPin(near ? near.id : null);
    }

    onWindowPointerUp(e) {
      if (!this.drag || e.pointerId !== this.drag.pointerId) return;
      const info = this.drag;
      this.drag = null;
      this.highlightDropPin(null);

      if (!info.moved) {
        this.handlePetTap();
        return;
      }

      this.setSpriteState('idle');
      const target = info.hoveredStage;
      if (!target) {
        this.say(this.line('dropBlank'), { duration: 3600 });
        return;
      }

      if (this.isPreview()) {
        this.say('预演模式下不能开考，先退出预演再把我丢印章上！', { duration: 3600 });
        return;
      }

      const cleared = this.effectiveCleared();
      const total = this.worldState?.totalStages || 14;
      const curId = Math.min(total, cleared + 1);
      if (target.id > curId) {
        playPetSound('hiss', this.store.muted);
        this.setSpriteState('angry', 1600);
        this.spawnFx('✕', 'red');
        this.say(this.line('dropLocked', { n: target.id, cur: curId }), { duration: 4600 });
        const stages = this.visibleStages?.length ? this.visibleStages : (this.worldState?.stages || []);
        const curStage = stages.find(s => s.id === curId) || stages[0];
        if (curStage) {
          setTimeout(() => this.walkPath([{ x: curStage.x, y: curStage.y }], { speedPctPerSec: 20 }), 550);
        }
        return;
      }

      // 拖到已解锁关卡 → 直接选中并开闯！
      this.placeAt(target.x, target.y, { instant: false });
      playPetSound('meow', this.store.muted);
      this.setSpriteState('cheer', 1200);
      this.spawnFx('印', 'red');
      this.say(this.line('dropOpen', { n: target.id, name: target.name }), { duration: 3600 });
      if (typeof this.opts?.onDropLaunchStage === 'function') {
        setTimeout(() => this.opts.onDropLaunchStage(target.id), 320);
      }
    }
  }

  window.InkCatPet = InkCatPet;
})();
