'use strict';

(function exposeWorld1Catalog(root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.MociWorld1Catalog = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function createWorld1Catalog() {
  const WORLD_ID = 'world1';

  const WORLD = Object.freeze({
    id: WORLD_ID,
    badge: 'WORLD 01',
    name: '山河补墨',
    subtitle: '第一世界 · 素宣山水与伴行小墨猫',
    theme: 'ink-scroll',
    status: 'available',
    description: '一卷正在褪色的东方山河长卷。每记牢一组词，便为山河补回一笔墨色；尾巴沾墨的毒舌小墨猫一路随行，替你看着字，也顺手损你两句。',
    mapAsset: '/adventure/assets/world1-scroll-map.webp',
    companionAsset: '/adventure/assets/little-ink-cat.png',
    companionName: '小墨猫',
    stageCount: 14,
  });

  // Multi-world registry (World 01 open; future worlds marked coming soon)
  const WORLDS = Object.freeze([
    WORLD,
    Object.freeze({
      id: 'world2',
      badge: 'WORLD 02',
      name: '第二世界 · 敬请期待',
      subtitle: '全新画风平行世界正在酝酿中',
      theme: 'coming-soon',
      status: 'coming_soon',
      description: '截然不同的美术风格、全新性格伴行桌宠、独立卡池与词书适配规则正在筹备中。敬请期待下一段跨界旅途！',
      mapAsset: '',
      companionAsset: '',
      companionName: '神秘同行者',
      stageCount: 0,
    }),
    Object.freeze({
      id: 'world3',
      badge: 'WORLD 03+',
      name: '更多世界 · 敬请期待',
      subtitle: '万千词境，后续陆续开放',
      theme: 'coming-soon',
      status: 'coming_soon',
      description: '未来你可以带着同一本词书穿梭于多个主题世界，每个世界都有独立的地图玩法、桌宠互动与专属词书成就。',
      mapAsset: '',
      companionAsset: '',
      companionName: '未揭晓',
      stageCount: 0,
    }),
  ]);

  // 14 landmarks anchored directly onto /adventure/assets/world1-scroll-map.webp (2048x1152, 16:9)
  const STAGES = Object.freeze([
    { id: 1,  zone: '第一境 · 墨院启程', name: '墨院山门', x: 13.0, y: 83.0, words: 6,  mode: 'meaning',  story: '青瓦小院的门轴响了一声。山河之始的墨迹淡得几乎看不清，先认准头几个字，给这方世界落第一笔。', catHint: '爪子已沾好墨，别第一关就让本喵替你重写。' },
    { id: 2,  zone: '第一境 · 墨院启程', name: '溪边木桥', x: 28.0, y: 81.5, words: 6,  mode: 'mixed',    story: '跨过院外小溪，水声细得像翻书。把刚记下的词踩稳，木桥才不晃。', catHint: '桥板有点窄，认错了可别赖本喵挡路。' },
    { id: 3,  zone: '第二境 · 晴耕水乡', name: '层层稻田', x: 35.5, y: 67.5, words: 6,  mode: 'meaning',  story: '田埂一层接一层，像写满批注的旧笔记。把词义理顺，田里的水光就亮起来。', catHint: '一亩一亩来，急什么，又没人追着你交卷。' },
    { id: 4,  zone: '第二境 · 晴耕水乡', name: '水榭码头', x: 16.5, y: 49.0, words: 7,  mode: 'spelling', story: '临水木栈空着一只小船。拼对几个词，把停在岸边的雾拨开。', catHint: '这次要自己默写哦，眼睛别往角落里瞟。' },
    { id: 5,  zone: '第二境 · 晴耕水乡', name: '卧波石桥', x: 29.0, y: 45.0, words: 7,  mode: 'mixed',    story: '石拱桥横过苍茫水面，桥栏上的纹路在墨里渐渐浮出来。', catHint: '站高了风景是不错，就是风大，别把刚背的词吹散了。' },
    { id: 6,  zone: '第三境 · 竹影问径', name: '桥东石坪', x: 42.5, y: 56.5, words: 7,  mode: 'meaning',  story: '过桥便是山脚岔路。回头看一眼走过的田与水，原来已经补出了这么多墨。', catHint: '前半段算你热身，后面要爬坡了。' },
    { id: 7,  zone: '第三境 · 竹影问径', name: '翠竹风径', x: 52.5, y: 51.0, words: 8,  mode: 'mixed',    story: '竹林沙沙作响，风把记混的词挑出来，留在石阶旁等你重认一遍。', catHint: '过半啦，尾巴给你摇两下——别误会，是甩多余的墨。' },
    { id: 8,  zone: '第三境 · 竹影问径', name: '曲折田湾', x: 64.5, y: 65.5, words: 8,  mode: 'spelling', story: '山路绕着最后一片梯田拐了个大弯，慢一点不要紧，错过的词再写稳就行。', catHint: '绕远路不丢人，原地打转才好笑。' },
    { id: 9,  zone: '第四境 · 险崖古关', name: '绝壁石阶', x: 74.0, y: 60.5, words: 8,  mode: 'mixed',    story: '石阶贴着峭壁盘旋而上。每默对一个词，脚下就多出一级清晰的石磴。', catHint: '腿软了吗？本喵四只爪子稳得很。' },
    { id: 10, zone: '第四境 · 险崖古关', name: '苍岩关隘', x: 84.5, y: 51.5, words: 8,  mode: 'spelling', story: '两崖夹着一道古石门，门额刻着旧句：凡入此关者，须辨来时所记之言。', catHint: '守门石头不咬人，只考拼写。写对了它自己让路。' },
    { id: 11, zone: '第五境 · 松风半山', name: '盘山折道', x: 60.0, y: 51.0, words: 9,  mode: 'mixed',    story: '穿过山门回望，低地与河湾都缩成了画角。山风渐清，字句愈明。', catHint: '有点样子了嘛，今天脑子确实带出门了。' },
    { id: 12, zone: '第五境 · 松风半山', name: '半山问亭', x: 65.5, y: 41.5, words: 9,  mode: 'mixed',    story: '凉亭立在松影之间。歇口气，把前几程滑过指尖的词一并理清。', catHint: '坐下来喝口茶？行，答完这几词本喵陪你晒太阳。' },
    { id: 13, zone: '第六境 · 云巅收笔', name: '苍松云道', x: 74.5, y: 33.5, words: 10, mode: 'spelling', story: '古松之后便是云海与凌空石桥。这方山河只剩最后两处留白待你落笔。', catHint: '快登顶了，这时候手抖我可是会笑一整程的。' },
    { id: 14, zone: '第六境 · 云巅收笔', name: '云巅双亭', x: 85.5, y: 12.5, words: 10, mode: 'mixed',    final: true, story: '云海翻涌在双亭之下。把最后的词写完，整座《山河补墨》世界便在你笔下彻底苏醒。', catHint: '最后一关啦，写漂亮点，本喵好替你盖章收笔。' },
  ]);

  // Smooth S-curve control points along the actual painted ink trail (0-1000 x 0-562.5 viewBox for 16:9)
  const ROUTE_VIEWBOX = Object.freeze({ width: 1000, height: 562.5 });
  const STAGE_BENDS = Object.freeze([
    [[21, 86]],
    [[30, 74]],
    [[25, 58]],
    [[22, 46]],
    [[37, 50]],
    [[47, 55]],
    [[60, 62]],
    [[71, 66]],
    [[80, 56]],
    [[71, 49]],
    [[62, 46]],
    [[71, 39]],
    [[80, 23]],
  ]);

  // Draw probability & soft pity rules (Scheme 2 — 稀有耐刷版)
  const DRAW_RULES = Object.freeze({
    wordsPerDraw: 10,
    dailyCap: 500,
    weights: Object.freeze({ N: 60, R: 26, SR: 11, UR: 3 }),
    pitySrAt: 10,
    pityUrAt: 35,
    layerThresholds: Object.freeze([1, 2, 3, 5]),
  });

  // 33 ready World 1 cards (2 UR, 7 SR, 8 R, 16 N)
  const CARDS = Object.freeze([
    // === UR (2) ===
    {
      slug: 'w1-ur-meili',
      title: '梅里雪山 · 日照金山',
      rarity: 'UR',
      category: '山川',
      narrative_role: '地标',
      image: '/cards/world1/w1-ur-meili.webp',
      flavor: '整夜云雾散尽的刹那，第一缕金光先落在最高的雪脊上。',
      senses: '听见高海拔干冷的风声，看见雪峰一寸寸染上金红。',
      detail_layers: [
        '当地人说，看见金山要靠缘分，其实更靠天亮前仍愿意等在风里。',
        '金光只停留十几分钟，随后雪山恢复素白，像把秘密重新折进纸背。',
        '小墨猫蹲在画角仰头看：连我尾巴尖上沾的墨，在这束光里都像镀了金。',
      ],
      series: 'peak-crown',
    },
    {
      slug: 'w1-ur-snow-cat',
      title: '雪夜踏月白猫',
      rarity: 'UR',
      category: '生灵',
      narrative_role: '回响',
      image: '/cards/world1/w1-ur-snow-cat.webp',
      flavor: '它踏过屋脊上的新雪，却连一片月光也没有踩碎。',
      senses: '雪落无声，琉璃瓦边有极轻的一串梅花脚印。',
      detail_layers: [
        '有人说它是旧卷里唯一不曾褪色的守卷灵，只在夜深人静时走动。',
        '它低头看了一眼廊下未合上的词册，仿佛记得你刚写下的那个词。',
        '小墨猫炸毛澄清：那不是我亲戚，但我承认它确实比我白一点。',
      ],
      series: 'cat-chronicle',
    },

    // === SR (7) ===
    {
      slug: 'w1-sr-taishan',
      title: '东岳泰山 · 雄',
      rarity: 'SR',
      category: '山川',
      narrative_role: '地标',
      image: '/cards/world1/w1-sr-taishan.webp',
      flavor: '石阶从云里垂下来，像一部写给攀登者的长阶。',
      senses: '松风裹着冷露，山巅的云气带着石头的微凉。',
      detail_layers: [
        '每登上一百级，身后的喧嚣就轻掉一分。',
        '山崖上刻满前人的字，时间磨平了笔锋，却没磨掉那股气象。',
        '五岳之首的印记：凡肯一步步走的人，总能看见云海之上的天。',
      ],
      series: 'wuyue',
    },
    {
      slug: 'w1-sr-huashan',
      title: '西岳华山 · 险',
      rarity: 'SR',
      category: '山川',
      narrative_role: '地标',
      image: '/cards/world1/w1-sr-huashan.webp',
      flavor: '绝壁如刀削出一条窄脊，风从左右同时掠过耳畔。',
      senses: '铁链轻响，脚下是翻涌不息的青白流云。',
      detail_layers: [
        '路越窄的地方，越容不得分心，背难词也是这个道理。',
        '崖松在石缝里斜斜长出，半寸泥土也够撑起百年苍翠。',
        '五岳奇险之印：回头看时才发现，最陡的那段已经踩在脚下了。',
      ],
      series: 'wuyue',
    },
    {
      slug: 'w1-sr-zhangjiajie',
      title: '张家界 · 柱峰成林',
      rarity: 'SR',
      category: '山川',
      narrative_role: '异常',
      image: '/cards/world1/w1-sr-zhangjiajie.webp',
      flavor: '千百根石柱刺破云带，像大地把群山写成了竖排诗行。',
      senses: '云雾湿润，谷底回荡着远处清脆的鸟啼。',
      detail_layers: [
        '半空横着一道浅青云带，把峰顶托得像漂浮在纸上的岛屿。',
        '每一根石柱顶上都倔强地生着两三株苍松，互不打扰，却彼此成林。',
        '原来孤立的词汇连成体系后，也能站成一片壮阔的峰林。',
      ],
    },
    {
      slug: 'w1-sr-lijiang',
      title: '桂林漓江 · 孤峰倒影',
      rarity: 'SR',
      category: '水泽',
      narrative_role: '地标',
      image: '/cards/world1/w1-sr-lijiang.webp',
      flavor: '山立在雾里，水把山的另一半轻轻接住了。',
      senses: '竹篙点水轻响，江面泛起一圈淡淡青绿涟漪。',
      detail_layers: [
        '江水太静的时候，分不清是船在画里走，还是画跟着船漂。',
        '远山层层淡去，近岸石峰苍润，正好合了生宣三层积墨的章法。',
        '小墨猫盯着水面看了半天：水里那条鱼游得太慢，差点让我跳下去。',
      ],
    },
    {
      slug: 'w1-sr-hutiaoxia',
      title: '虎跳峡 · 两壁夹一线',
      rarity: 'SR',
      category: '水泽',
      narrative_role: '见证',
      image: '/cards/world1/w1-sr-hutiaoxia.webp',
      flavor: '两面绝壁把江水收束成一线，浪声在谷底轰然回荡。',
      senses: '水汽扑面而来，石壁微震，江心白浪如雪。',
      detail_layers: [
        '越是被夹在窄处的水流，越有劈开岩石的气力。',
        '抬头只见一线天光，却照亮了整条奔涌向前的峡谷。',
        '记忆卡壳时也像过峡：冲过去那一下，后面豁然开朗。',
      ],
    },
    {
      slug: 'w1-sr-sayram',
      title: '赛里木湖 · 初雪松岸',
      rarity: 'SR',
      category: '水泽',
      narrative_role: '回响',
      image: '/cards/world1/w1-sr-sayram.webp',
      flavor: '初雪落在青松枝头，湖水却还留着一整季清冽的蓝。',
      senses: '空气清脆得像薄冰，湖岸边传来细碎拍岸声。',
      detail_layers: [
        '冷与静交织在一起，连呼吸都变得格外清晰。',
        '雪峰倒映在冰蓝湖心里，像是把未写完的远方妥帖收好。',
        '这一页特别适合夜里翻看，能把躁动的心一下子摁静。',
      ],
    },
    {
      slug: 'w1-sr-deer',
      title: '晨雾回眸的梅花鹿',
      rarity: 'SR',
      category: '生灵',
      narrative_role: '见证',
      image: '/cards/world1/w1-sr-deer.webp',
      flavor: '林间雾气还未散，它在苔石畔停步回头看了你一眼。',
      senses: '草叶沾着晨露，林子里只有轻软的蹄声。',
      detail_layers: [
        '鹿角如枯枝轻展，目光清亮，像在确认来者是否带着善意。',
        '它没有立刻跑远，等你记住这一刻，才慢慢没入青林深处。',
        '小墨猫酸溜溜地评价：眼神倒是挺清澈，可惜不会帮人抓错词。',
      ],
    },

    // === R (8) ===
    {
      slug: 'w1-r-songshan',
      title: '中岳嵩山 · 奥',
      rarity: 'R',
      category: '山川',
      narrative_role: '地标',
      image: '/cards/world1/w1-r-songshan.webp',
      flavor: '岩层像合拢的古籍，一页一页把岁月压进山骨里。',
      detail_layers: [
        '不以险峭抢眼，却越往深处走越觉气象厚重。',
        '林间偶有一声遥远钟鸣，把午后的暖宣染得格外安稳。',
        '五岳居中之印：沉得住气的积累，最经得起时间翻阅。',
      ],
      series: 'wuyue',
    },
    {
      slug: 'w1-r-hengshan-s',
      title: '南岳衡山 · 秀',
      rarity: 'R',
      category: '山川',
      narrative_role: '地标',
      image: '/cards/world1/w1-r-hengshan-s.webp',
      flavor: '山势温润含烟，烟岚总在半山腰留一截柔和的空白。',
      detail_layers: [
        '漫山草木把棱角收得极柔，像一支蘸饱淡墨的羊毫。',
        '雨后山色格外通透，远峰淡到几乎融进纸里。',
        '五岳灵秀之印：不必咬牙硬撑，顺着节奏走也能登高。',
      ],
      series: 'wuyue',
    },
    {
      slug: 'w1-r-wutaishan',
      title: '五台山 · 平顶白塔',
      rarity: 'R',
      category: '山川',
      narrative_role: '地标',
      image: '/cards/world1/w1-r-wutaishan.webp',
      flavor: '群峰围出一方平缓山台，素白塔影静静立在云下。',
      detail_layers: [
        '山风掠过草甸，连时间在这里都走得慢了半拍。',
        '白塔不争颜色，只借一点淡赭山影衬出清净轮廓。',
        '抬头望见白塔时，心里的杂念也跟着落回地面。',
      ],
    },
    {
      slug: 'w1-r-yuanyang',
      title: '元阳梯田 · 层层水镜',
      rarity: 'R',
      category: '行旅',
      image: '/cards/world1/w1-r-yuanyang.webp',
      flavor: '千百块水田顺着山势铺开，把天光折成一层层明镜。',
      detail_layers: [
        '每一道田埂都贴着山的脾气弯曲，没有一条多余的直线。',
        '朝霞掠过水面时，连最细小的田格都有了自己的光。',
        '每天学十个词，日子久了，也会连成这样一片水镜。',
      ],
    },
    {
      slug: 'w1-r-xihu',
      title: '西湖 · 长堤垂柳',
      rarity: 'R',
      category: '水泽',
      image: '/cards/world1/w1-r-xihu.webp',
      flavor: '细柳垂到水面，把春风的形状轻轻画了出来。',
      detail_layers: [
        '长堤弯弯伸向淡雾深处，桥影在水里微微晃动。',
        '无需浓墨重彩，几笔淡花青便留住了一整个江南清晨。',
        '走累了就到堤边歇歇，记忆和湖水一样需要慢慢澄澈。',
      ],
    },
    {
      slug: 'w1-r-yueyaquan',
      title: '鸣沙山 · 月牙泉',
      rarity: 'R',
      category: '水泽',
      narrative_role: '异常',
      image: '/cards/world1/w1-r-yueyaquan.webp',
      flavor: '漫天黄沙围拢着一弯清泉，风吹千年却不曾将它掩埋。',
      detail_layers: [
        '沙脊起伏如浪，泉水却始终安安静静弯成一钩新月。',
        '越是在容易遗忘的荒原里，守住那一小片清醒越显珍贵。',
        '小墨猫抖抖耳朵：沙子别进我毛里，水倒是可以借来研墨。',
      ],
    },
    {
      slug: 'w1-r-ginkgo',
      title: '秋日银杏小径',
      rarity: 'R',
      category: '行旅',
      image: '/cards/world1/w1-r-ginkgo.webp',
      flavor: '落叶把石板路铺成温软的浅金，脚步踩上去窸窣作响。',
      detail_layers: [
        '秋风一过，扇形小叶慢悠悠打着旋儿落到肩头。',
        '有些词不必死背，像拾起一片银杏叶夹进书里便自然记得。',
        '暖宣纸上这抹淡赭秋色，是卷里最温和的一段路。',
      ],
    },
    {
      slug: 'w1-r-tabby-cat',
      title: '檐下躲雨的狸花猫',
      rarity: 'R',
      category: '生灵',
      narrative_role: '见证',
      image: '/cards/world1/w1-r-tabby-cat.webp',
      flavor: '细雨斜织在檐外，它缩在干爽青石上专心听雨。',
      detail_layers: [
        '尾巴严严实实圈住前爪，一滴雨水也休想沾到毛尖。',
        '雨停之前哪儿也不去，正好把手里这页词再翻一遍。',
        '小墨猫点评：懂享受的同行，就是花色没有纯墨耐看。',
      ],
      series: 'cat-chronicle',
    },

    // === N (16) ===
    {
      slug: 'w1-n-hengshan-n',
      title: '北岳恒山 · 奇',
      rarity: 'N',
      category: '山川',
      narrative_role: '地标',
      image: '/cards/world1/w1-n-hengshan-n.webp',
      flavor: '悬崖半壁藏着几笔飞檐，苍劲得只用纯墨便已足够。',
      detail_layers: [
        '北风硬朗，山壁笔直，几道干笔皴擦就立出了骨气。',
        '没有一滴彩色，反而让人一眼记住峭壁间的奇险格局。',
        '五岳北镇之印：越朴素的坚持，越能顶住长风。',
      ],
      series: 'wuyue',
    },
    {
      slug: 'w1-n-huangshan',
      title: '黄山 · 松石云海',
      rarity: 'N',
      category: '山川',
      image: '/cards/world1/w1-n-huangshan.webp',
      flavor: '奇松斜探出云海，三两笔焦墨便写尽风骨。',
      detail_layers: [
        '大片留白即是翻涌云海，少画一笔反而更见辽阔。',
        '云散时见石，云聚时见松，怎么看都是一幅好景。',
        '留白不是偷懒，是给下一次记起留出呼吸的余地。',
      ],
    },
    {
      slug: 'w1-n-qinghai',
      title: '青海湖 · 一线湖天',
      rarity: 'N',
      category: '水泽',
      image: '/cards/world1/w1-n-qinghai.webp',
      flavor: '天地之间只隔着一条极淡的水平线，心也跟着敞开。',
      detail_layers: [
        '水天同色，风吹过纸面，连远山都只剩一缕轻烟。',
        '越简单的画面，越能照见此刻安静学习的心境。',
        '把繁杂先放一边，今天只需记住眼前这十个词。',
      ],
    },
    {
      slug: 'w1-n-altay',
      title: '阿勒泰 · 白桦晨雾',
      rarity: 'N',
      category: '山川',
      image: '/cards/world1/w1-n-altay.webp',
      flavor: '林间雾气把树影晕成轻灰，静得能听见晨露坠落。',
      detail_layers: [
        '白桦树干以留白写成，反倒比重墨更显清亮挺拔。',
        '穿过这片晨雾，新的一天便正式开了头。',
        '每次早起背完一轮词，心里大概就是这般清爽。',
      ],
    },
    {
      slug: 'w1-n-paddy',
      title: '乡间稻埂',
      rarity: 'N',
      category: '行旅',
      image: '/cards/world1/w1-n-paddy.webp',
      flavor: '一条细窄土埂弯进远雾，把平凡日子连成远方。',
      detail_layers: [
        '稻穗垂头，泥土微湿，最平常的风景最让人踏实。',
        '高楼与险峰之外，大多数路都是这样平平淡淡走完的。',
        '日复一日踩实田埂，秋天自然会有满仓收获。',
      ],
    },
    {
      slug: 'w1-n-cloud-peaks',
      title: '云山叠嶂',
      rarity: 'N',
      category: '山川',
      image: '/cards/world1/w1-n-cloud-peaks.webp',
      flavor: '一重山外又一重山，墨色由浓渐淡，直至融进素宣。',
      detail_layers: [
        '近处的山清晰，远处的山模糊，像刚复习与待复习的词。',
        '多回看几眼，远山的轮廓就会慢慢浮到眼前。',
        '山河从来不是一笔绘成，而是淡墨一层层积出来的。',
      ],
    },
    {
      slug: 'w1-n-lone-peak',
      title: '孤峰云雾',
      rarity: 'N',
      category: '山川',
      image: '/cards/world1/w1-n-lone-peak.webp',
      flavor: '一峰独出烟岚之上，其余七分纸面尽交予流云。',
      detail_layers: [
        '哪怕只有一座山影，站稳了也能撑起整张宣纸的气势。',
        '独自学习时偶尔安静得过分，但安静本身就是力量。',
        '云散以后，群山其实都在不远处等着你。',
      ],
    },
    {
      slug: 'w1-n-fish',
      title: '三尾游鱼',
      rarity: 'N',
      category: '生灵',
      image: '/cards/world1/w1-n-fish.webp',
      flavor: '纸上未画一滴水，三尾游鱼摆尾之间却自有清波。',
      detail_layers: [
        '墨色轻重一转，鱼身便有了游动的方向与力道。',
        '不画水而见水，正如熟记于心后不必刻意翻译便懂其意。',
        '小墨猫盯着这张卡咽了口口水：放卡册里收好，我保证不伸爪。',
      ],
    },
    {
      slug: 'w1-n-sleeping-cat',
      title: '蜷卧小猫',
      rarity: 'N',
      category: '生灵',
      image: '/cards/world1/w1-n-sleeping-cat.webp',
      flavor: '它把自己团成一团温软淡墨，把整张宣纸睡成了午后。',
      detail_layers: [
        '绒毛边缘不勾硬线，只凭水墨自然洇开便觉柔软。',
        '学完一轮就该像它一样，心安理得地歇上一小会儿。',
        '小墨猫小声承认：困的时候，本喵确实也团成这样。',
      ],
      series: 'cat-chronicle',
    },
    {
      slug: 'w1-n-dog',
      title: '侧身小狗',
      rarity: 'N',
      category: '生灵',
      image: '/cards/world1/w1-n-dog.webp',
      flavor: '它静静坐在素宣一角，听见脚步便竖起半只耳朵。',
      detail_layers: [
        '眼神憨厚，尾巴微垂，像在巷口耐心等熟人回家。',
        '不管今天状态好不好，翻开书页时它总在原地等你。',
        '最稳妥的陪伴，从来不声张，只是准时出现。',
      ],
    },
    {
      slug: 'w1-n-sparrow',
      title: '窗台麻雀',
      rarity: 'N',
      category: '生灵',
      image: '/cards/world1/w1-n-sparrow.webp',
      flavor: '木窗一角落了只圆滚滚的小麻雀，歪头打量案头词册。',
      detail_layers: [
        '它不怕人，只在窗沿蹦跳两下，听你小声读完一个词。',
        '最寻常的清晨访客，却总能把书桌衬得鲜活起来。',
        '小墨猫晃晃尾巴：看在它帮你监工的份上，今天不追它。',
      ],
    },
    {
      slug: 'w1-n-swallow',
      title: '掠柳春燕',
      rarity: 'N',
      category: '生灵',
      image: '/cards/world1/w1-n-swallow.jpg',
      flavor: '剪尾轻轻擦过柳丝，把一整个春天的风势带进卷里。',
      detail_layers: [
        '两笔浓墨写翅，一笔轻撇成尾，轻盈得仿佛随时飞出画框。',
        '认词练熟了，反应速度也能像春燕掠水一样干脆利落。',
        '候鸟年年按时归来，好习惯也会在春天替你结果。',
      ],
    },
    {
      slug: 'w1-n-frog',
      title: '荷叶青蛙',
      rarity: 'N',
      category: '生灵',
      image: '/cards/world1/w1-n-frog.jpg',
      flavor: '它蹲在淡墨荷叶边仰头张望，身旁只荡开一圈细涟漪。',
      detail_layers: [
        '圆眼睛里写满认真，仿佛下一秒就要扑向空中的小虫。',
        '沉住气蓄力，跳出去那一下才又准又稳。',
        '齐白石先生若见了这只圆滚小蛙，大概也会笑着点点头。',
      ],
    },
    {
      slug: 'w1-n-snail',
      title: '雨后蜗牛',
      rarity: 'N',
      category: '生灵',
      image: '/cards/world1/w1-n-snail.webp',
      flavor: '细叶垂着将落未落的水珠，它背着小壳慢吞吞往前爬。',
      detail_layers: [
        '速度慢到几乎看不出移动，可回头看时已爬过整片草叶。',
        '哪怕每天只背十个词，不停下来就一定会抵达叶尖。',
        '小墨猫难得正经一句：慢不是错，半路躺平才是。',
      ],
    },
    {
      slug: 'w1-n-duckling',
      title: '戏水小鸭',
      rarity: 'N',
      category: '生灵',
      image: '/cards/world1/w1-n-duckling.webp',
      flavor: '一团毛茸茸的淡墨浮在留白之上，自顾自低头理羽。',
      detail_layers: [
        '水面看着风平浪静，其实水底的小蹼正一刻不停地划着。',
        '那些看起来毫不费力的流畅，背后全是暗暗打磨的功夫。',
        '软乎乎的墨团子，最适合拿来治愈背错词的小郁闷。',
      ],
    },
    {
      slug: 'w1-n-squirrel',
      title: '松枝小松鼠',
      rarity: 'N',
      category: '生灵',
      image: '/cards/world1/w1-n-squirrel.webp',
      flavor: '它蹲在焦墨松枝上抱紧松果，蓬松大尾巴高高翘起。',
      detail_layers: [
        '干笔飞白扫出毛茸茸的尾尖，机灵劲儿几乎要跳出纸面。',
        '把好词像松果一样一颗颗存进脑海，到了用时绝不慌张。',
        '小墨猫哼了一声：尾巴蓬得挺好看，但论气质还是我略胜一筹。',
      ],
    },
  ]);

  // Witty/teasing companion comments (NO S/A/B/C scores!)
  const CAT_COMMENTS = Object.freeze({
    perfect: Object.freeze([
      '行吧，这次挑不出毛病。尾巴尖差点没墨给你画叉了。',
      '全对？昨晚是不是背着本喵偷偷翻小抄了？',
      '可以啊，今天脑子确实带出门了。准你摸一下耳朵。',
      '没得挑，挑不动。这笔墨补得比本喵爪印还利索。',
    ]),
    minor: Object.freeze([
      '还行，就是爪子有点抖。那几个词下次别再手滑了。',
      '差不多得了别翘尾巴，差一点就给本喵省纸了。',
      '就差那么一两下，差得还挺明显——不过过关还是算你过。',
      '手滑了两下，手不是你自己的吧？行，墨还是替你补上了。',
    ]),
    rough: Object.freeze([
      '你是来补墨的还是来泼墨的？这几个词认识你，你不认识它们。',
      '先把错的那几个瞄两眼再来找我——不过坚持写完，本喵还是给你盖章。',
      '纸都快被你涂黑了，但好歹没临阵逃跑，勉强算你勇闯山门。',
      '这个熟练度，明天还得跟那几个词叙叙旧。走吧，下一关本喵盯着你。',
    ]),
  });

  // Steam-style cumulative achievements (3-tier: global + world1 + dynamic book×world)
  const ACHIEVEMENTS = Object.freeze([
    // 通用学习型
    { id: 'learn_first_word',   scope: 'global', category: '学习', name: '初落墨痕',     desc: '累计答对 1 次词条，提笔入卷。',         hidden: false, estRate: 92,  target: 1 },
    { id: 'learn_10_words',     scope: 'global', category: '学习', name: '连绵十词',     desc: '累计答对 10 次词条，攒出第一回抽卡机会。', hidden: false, estRate: 78,  target: 10 },
    { id: 'learn_100_words',    scope: 'global', category: '学习', name: '百词成卷',     desc: '累计答对 100 次词条，墨色渐厚。',       hidden: false, estRate: 44,  target: 100 },
    { id: 'learn_500_words',    scope: 'global', category: '学习', name: '笔耕不辍',     desc: '累计答对 500 次词条，山河已有筋骨。',   hidden: false, estRate: 18,  target: 500 },
    { id: 'stage_flawless',     scope: 'global', category: '学习', name: '滴墨不漏',     desc: '在任意世界的一关中零失误全对通关。',    hidden: false, estRate: 36,  target: 1 },
    { id: 'stage_perseverance', scope: 'global', category: '学习', name: '手滑也要补完', desc: '在有失误的情况下坚持回炉并通关一关（与滴墨不漏累加不冲突）。', hidden: false, estRate: 58, target: 1 },
    // 第一世界《山河补墨》收集型
    { id: 'card_first_draw',    scope: 'world1', category: '收集', name: '初遇山河',     desc: '在第一世界《山河补墨》完成首次抽卡。',   hidden: false, estRate: 74,  target: 1 },
    { id: 'card_first_r',       scope: 'world1', category: '收集', name: '浅绛入画',     desc: '在《山河补墨》抽到首张 R 级卡牌。',     hidden: false, estRate: 62,  target: 1 },
    { id: 'card_first_sr',      scope: 'world1', category: '收集', name: '青绿藏珍',     desc: '在《山河补墨》抽到首张 SR 级卡牌。',    hidden: false, estRate: 34,  target: 1 },
    { id: 'card_first_ur',      scope: 'world1', category: '收集', name: '泥金传世',     desc: '在《山河补墨》抽到首张 UR 级卡牌。',    hidden: false, estRate: 12,  target: 1 },
    { id: 'card_deep_layer',    scope: 'world1', category: '收集', name: '重读见深',     desc: '任意卡牌重复抽到 ≥ 2 次，解锁更深一层文字。', hidden: false, estRate: 48, target: 1 },
    { id: 'card_wuyue_set',     scope: 'world1', category: '收集', name: '五岳尽收',     desc: '集齐东岳泰山、西岳华山、南岳衡山、北岳恒山、中岳嵩山 5 张卡。', hidden: false, estRate: 8, target: 5 },
    { id: 'card_world1_all',    scope: 'world1', category: '收集', name: '山河大成',     desc: '集齐第一世界《山河补墨》全部 33 张卡牌。', hidden: false, estRate: 2.5, target: 33 },
    // 第一世界《山河补墨》探索型
    { id: 'world1_stage_1',     scope: 'world1', category: '世界', name: '踏入山河',     desc: '通过第一世界《山河补墨》第 1 关「墨院山门」。', hidden: false, estRate: 66,  target: 1 },
    { id: 'world1_stage_7',     scope: 'world1', category: '世界', name: '半程丹青',     desc: '在《山河补墨》累计通过 7 个关卡。',     hidden: false, estRate: 28,  target: 7 },
    { id: 'world1_stage_14',    scope: 'world1', category: '世界', name: '山河补完',     desc: '在《山河补墨》走完至少 14 关，抵达云巅双亭。', hidden: false, estRate: 9, target: 14 },
    // 隐藏型
    { id: 'hidden_cat_treats',  scope: 'world1', category: '隐藏', name: '猫主子的认可', desc: '单日在《山河补墨》抽卡达到 3 次。',     hidden: true,  estRate: 14,  target: 3 },
    { id: 'hidden_midnight',    scope: 'global', category: '隐藏', name: '深夜研墨',     desc: '在凌晨 0:00–4:59 期间完成一次闯关或抽卡。', hidden: true, estRate: 4.2, target: 1 },
    // 欠欠负向成就（摸鱼反面榜）
    { id: 'neg_idle_3d',           scope: 'negative', category: '负向', negative: true, roastTag: '轻度摸鱼', name: '三天打鱼',       desc: '距上次背单词已经躺平满 3 天，生词本正在角落里默默积灰。',           hidden: false, estRate: 64, target: 3 },
    { id: 'neg_idle_7d',           scope: 'negative', category: '负向', negative: true, roastTag: '查无此人', name: '词海失联',       desc: '整整 7 天没碰过单词！词典都要长蘑菇了，小墨猫已发寻人启事。',       hidden: false, estRate: 39, target: 7 },
    { id: 'neg_unfinished_task',   scope: 'negative', category: '负向', negative: true, roastTag: '拖延选手', name: '半途而废大师',   desc: '今日背词任务还悬在半空没清完——今天先欠着，明天利息翻倍哦～',        hidden: false, estRate: 72, target: 1 },
    { id: 'neg_plan_overdue_1d',   scope: 'negative', category: '负向', negative: true, roastTag: '鸽王初阶', name: '明天一定背',     desc: '学习计划已逾期 1 天以上，恭喜荣获「拖延症荣誉校友」称号。',           hidden: false, estRate: 53, target: 1 },
    { id: 'neg_plan_overdue_7d',   scope: 'negative', category: '负向', negative: true, roastTag: '资深鸽王', name: '逾期考古学家',   desc: '计划逾期满 7 天，当初定下的目标日期已经成功晋升为历史文物。',         hidden: false, estRate: 28, target: 7 },
    { id: 'neg_mistake_collector', scope: 'negative', category: '负向', negative: true, roastTag: '避正就错', name: '错题收藏家',     desc: '累计答错 10 次以上——精准避开所有正确答案，也算一种稀有天赋。',       hidden: false, estRate: 61, target: 10 },
    { id: 'neg_teflon_brain',      scope: 'negative', category: '负向', negative: true, roastTag: '防粘涂层', name: '脑子自带防粘锅', desc: '作答 10 题以上但正确率不足 65%，单词进脑子滑得比煎蛋还快。',         hidden: false, estRate: 33, target: 1 },
    { id: 'neg_hoard_draws',       scope: 'negative', category: '负向', negative: true, roastTag: '憋卡忍者', name: '有抽不抽忍者',   desc: '手里攒了 3 次以上免费抽卡却忍着不去点，欧气放久了可是会过期的！',    hidden: false, estRate: 41, target: 3 },
  ]);

  const WUYUE_SLUGS = Object.freeze([
    'w1-sr-taishan',
    'w1-sr-huashan',
    'w1-r-hengshan-s',
    'w1-n-hengshan-n',
    'w1-r-songshan',
  ]);

  const BOOK_EASTER_EGGS = Object.freeze({
    '六级核心词汇': {
      note: '六级词书轻装行卷：按体量自动匹配专属关数，步子紧凑，最适合一口气翻过半座山。',
      catLine: '六级词带在身上了？正好拿去跟山门石头唠唠。',
      clearTitle: '六级登峰 · 云巅双亭',
      startTitle: '六级启墨 · 初入山河',
    },
    '四级核心词汇': {
      note: '四级词书初探山河：先把日常高频词铺平，前路走得最稳。',
      catLine: '四级打底最扎实，本喵看好你一路不翻车。',
      clearTitle: '四级初成 · 山河落墨',
      startTitle: '四级开卷 · 墨院启程',
    },
    '英语专四专八词汇': {
      note: '专四专八重卷远行：词海浩瀚，大部头自动扩展为上/下双篇（28 关），分篇细细补墨。',
      catLine: '哟，背着大部头上山呢？给你开了双篇 28 关，慢慢啃别掉链子！',
      clearTitle: '专八墨宗 · 万词入画',
      startTitle: '专八重墨 · 登途山门',
    },
    '考研核心词汇': {
      note: '考研词书深耕长卷：自动展开双篇 28 关，后半程加重默写比重，长难词藏在半山松风里。',
      catLine: '考研人眼里有光，爪下也别手软。',
      clearTitle: '研路长卷 · 破云见山',
      startTitle: '研途初墨 · 踏青而上',
    },
    '高考核心词汇': {
      note: '高考词书轻快启程：明快利落，最合春燕掠柳的节拍。',
      catLine: '青春正好，刷刷两笔把山河画满。',
      clearTitle: '青云折桂 · 掠柳成卷',
      startTitle: '青云初试 · 山门落墨',
    },
  });

  // Landmark presets when adapting a book's word count to World 1's 14 painted landmarks
  const LANDMARK_PRESETS = Object.freeze({
    6:  [1, 2, 5, 7, 12, 14],
    10: [1, 2, 3, 5, 6, 7, 9, 10, 12, 14],
    14: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14],
  });

  function rarityTierFromRate(rate) {
    if (rate > 50) return { key: 'common', label: 'Common · 常见' };
    if (rate > 20) return { key: 'uncommon', label: 'Uncommon · 少见' };
    if (rate > 5) return { key: 'rare', label: 'Rare · 稀有' };
    if (rate > 1) return { key: 'very_rare', label: 'Very Rare · 极罕' };
    return { key: 'ultra_rare', label: 'Ultra Rare · 传奇' };
  }

  function bookStagePlan(wordCount, bookName = '') {
    const total = Math.max(0, Number(wordCount) || 0);
    let tierKey, tierLabel, stages, chapterCount, quizWordsHint, modeBias;
    if (total <= 150) {
      tierKey = 'short';
      tierLabel = '轻羽短程 · 6 关';
      stages = 6;
      chapterCount = 1;
      quizWordsHint = '6~8 词/轮';
      modeBias = '精炼速通';
    } else if (total <= 1200) {
      tierKey = 'medium';
      tierLabel = '清雅中程 · 10 关';
      stages = 10;
      chapterCount = 1;
      quizWordsHint = '6~9 词/轮';
      modeBias = '辨义与默写均衡';
    } else if (total <= 4500) {
      tierKey = 'standard';
      tierLabel = '标准全境 · 14 关';
      stages = 14;
      chapterCount = 1;
      quizWordsHint = '6~10 词/轮';
      modeBias = '全境渐进默写';
    } else {
      tierKey = 'epic';
      tierLabel = '浩瀚双篇 · 28 关';
      stages = 28;
      chapterCount = 2;
      quizWordsHint = '8~12 词/轮';
      modeBias = '上篇初墨 + 下篇深墨强化默写';
    }
    const wordsPerStage = Math.max(6, Math.ceil(total / stages));
    const roundsPerStage = Math.max(1, Math.ceil(wordsPerStage / 10));
    return {
      bookName,
      totalWords: total,
      tierKey,
      tierLabel,
      stages,
      chapterCount,
      quizWordsHint,
      modeBias,
      wordsPerStage,
      roundsPerStage,
    };
  }

  // Build adapted stage list (6 / 10 / 14 / 28) anchored onto World 1's 14 real map landmarks
  function buildAdaptedStagesForBook(book = null) {
    const totalWords = book ? Number(book.totalWords ?? book.total_words ?? 0) : 2000;
    const bookName = book?.name || '';
    const plan = bookStagePlan(totalWords, bookName);
    const byLandmark = new Map(STAGES.map(s => [s.id, s]));

    if (plan.chapterCount === 1) {
      const ids = LANDMARK_PRESETS[plan.stages] || LANDMARK_PRESETS[14];
      return ids.map((lmId, idx) => {
        const base = byLandmark.get(lmId);
        const stageId = idx + 1;
        return {
          ...base,
          id: stageId,
          landmarkId: lmId,
          chapter: 1,
          chapterTitle: '全境补墨',
          final: stageId === ids.length,
        };
      });
    }

    // 28 stages: Chapter 1 (1..14 初墨入山) + Chapter 2 (15..28 深墨凌云)
    const result = [];
    for (let ch = 1; ch <= 2; ch++) {
      for (let i = 0; i < STAGES.length; i++) {
        const base = STAGES[i];
        const stageId = (ch - 1) * 14 + (i + 1);
        const isSecond = ch === 2;
        result.push({
          ...base,
          id: stageId,
          landmarkId: base.id,
          chapter: ch,
          chapterTitle: isSecond ? '下篇 · 深墨凌云' : '上篇 · 初墨入山',
          zone: isSecond ? `下篇 · ${base.zone}` : `上篇 · ${base.zone}`,
          name: isSecond ? `${base.name}·深墨` : base.name,
          words: isSecond ? Math.min(12, base.words + 2) : base.words,
          mode: isSecond ? (base.mode === 'meaning' ? 'mixed' : 'spelling') : base.mode,
          story: isSecond
            ? `携大部头二巡「${base.name}」。初墨已干，这一程专攻高频深词与默写，把山河筋骨再描厚一分。`
            : base.story,
          catHint: isSecond
            ? `下篇深墨可比上篇难啃多了，别以为走过一遍「${base.name}」就能偷懒！`
            : base.catHint,
          final: stageId === 28,
        });
      }
    }
    return result;
  }

  // Generate smooth SVG route segments connecting any adapted subset of landmarks
  function routeLegsForStages(adaptedStages) {
    const list = Array.isArray(adaptedStages) && adaptedStages.length ? adaptedStages : STAGES;
    const toPt = p => `${+(p[0] * 10).toFixed(1)} ${+(p[1] * (ROUTE_VIEWBOX.height / 100)).toFixed(1)}`;
    const legs = [];
    for (let i = 0; i < list.length - 1; i++) {
      const from = list[i];
      const to = list[i + 1];
      const lmFrom = from.landmarkId || from.id;
      const lmTo = to.landmarkId || to.id;
      // Collect intermediate painted waypoints & bends between lmFrom and lmTo for silky curve alignment
      const pts = [[from.x, from.y]];
      if (lmTo > lmFrom && lmFrom >= 1 && lmTo <= STAGES.length) {
        for (let k = lmFrom; k < lmTo; k++) {
          const bends = STAGE_BENDS[k - 1] || [];
          for (const b of bends) pts.push(b);
          if (k + 1 < lmTo) {
            const mid = STAGES[k];
            if (mid) pts.push([mid.x, mid.y]);
          }
        }
      }
      pts.push([to.x, to.y]);
      let d = 'M' + toPt(pts[0]);
      for (let k = 1; k < pts.length - 1; k++) {
        const a = pts[k], b = pts[k + 1];
        d += ` Q${toPt(a)} ${toPt([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2])}`;
      }
      legs.push(d + ' L' + toPt(pts[pts.length - 1]));
    }
    return legs;
  }

  function routeLegPaths() {
    return routeLegsForStages(STAGES);
  }

  // Dynamic Book × World achievements (tailored to each book's adapted stage count & identity)
  function bookWorldAchievements(book, worldId = WORLD_ID) {
    if (!book || !book.id) return [];
    const totalWords = Number(book.totalWords ?? book.total_words ?? 0);
    const plan = bookStagePlan(totalWords, book.name);
    const egg = BOOK_EASTER_EGGS[book.name] || {};
    const shortName = String(book.name || `词书 ${book.id}`).slice(0, 16);
    const halfTarget = Math.max(2, Math.ceil(plan.stages / 2));

    return [
      {
        id: `bw_${worldId}_b${book.id}_start`,
        scope: 'book_world',
        worldId,
        bookId: book.id,
        bookName: book.name,
        category: '词书联动',
        name: egg.startTitle || `携卷入世 · 《${shortName}》`,
        desc: `携《${book.name}》在第一世界《山河补墨》通过第 1 关（本书共适配 ${plan.stages} 关）。`,
        hidden: false,
        estRate: 56,
        target: 1,
        kind: 'start',
      },
      {
        id: `bw_${worldId}_b${book.id}_clear`,
        scope: 'book_world',
        worldId,
        bookId: book.id,
        bookName: book.name,
        category: '词书联动',
        name: egg.clearTitle || `私藏补完 · 《${shortName}》`,
        desc: `携《${book.name}》在第一世界《山河补墨》走完全部 ${plan.stages} 关（${plan.tierLabel}）。`,
        hidden: false,
        estRate: plan.stages >= 28 ? 3.5 : plan.stages >= 14 ? 8.5 : 19,
        target: plan.stages,
        kind: 'clear',
      },
      ...(plan.stages >= 10 ? [{
        id: `bw_${worldId}_b${book.id}_half`,
        scope: 'book_world',
        worldId,
        bookId: book.id,
        bookName: book.name,
        category: '词书联动',
        name: `过半山河 · 《${shortName}》`,
        desc: `携《${book.name}》在《山河补墨》通过 ${halfTarget} / ${plan.stages} 关。`,
        hidden: false,
        estRate: 24,
        target: halfTarget,
        kind: 'half',
      }] : []),
    ];
  }

  function pickCatComment(answered, wrongCount, seedIndex = null) {
    const total = Math.max(1, Number(answered) || 1);
    const wrong = Math.max(0, Number(wrongCount) || 0);
    const tier = wrong === 0 ? 'perfect' : (wrong / total <= 0.25 ? 'minor' : 'rough');
    const list = CAT_COMMENTS[tier];
    const idx = Number.isInteger(seedIndex)
      ? Math.abs(seedIndex) % list.length
      : Math.floor(Math.random() * list.length);
    return { tier, text: list[idx] };
  }

  function unlockedLayersCount(ownedCount) {
    const n = Number(ownedCount) || 0;
    if (n <= 0) return 0;
    let unlocked = 0;
    if (n >= 2) unlocked = 1;
    if (n >= 3) unlocked = 2;
    if (n >= 5) unlocked = 3;
    return unlocked;
  }

  return {
    WORLD_ID,
    WORLD,
    WORLDS,
    STAGES,
    ROUTE_VIEWBOX,
    STAGE_BENDS,
    DRAW_RULES,
    CARDS,
    CAT_COMMENTS,
    ACHIEVEMENTS,
    WUYUE_SLUGS,
    BOOK_EASTER_EGGS,
    rarityTierFromRate,
    bookStagePlan,
    buildAdaptedStagesForBook,
    routeLegsForStages,
    bookWorldAchievements,
    pickCatComment,
    unlockedLayersCount,
    routeLegPaths,
  };
});
