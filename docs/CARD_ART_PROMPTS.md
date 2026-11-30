# 水墨卡牌插画 · 提示词集

> 用途：为卡牌系统生成水墨画风插画。
> 画幅对齐现有 62 张卡牌：**1060 × 1484（竖幅，比例 5:7）**。

整理时间：2026-11-30

---

## 一、通用风格基座（每条都要带）

所有卡图共用同一段基座，保证一套图放在一起像同一个世界。

### 中文基座

```
中国传统水墨画，纸本，生宣纹理，墨分五色（焦、浓、重、淡、清），
大量留白，构图疏简，笔意拙朴带金石气，墨色自然洇散，
柔和自然光，画面四边淡出融入纸色，
无题字、无落款、无印章、无边框，
竖幅 5:7，卡片插画，安静克制的东方气韵。
```

### 负向提示

```
摄影写实，油画厚涂，CG 渲染，3D，霓虹色，高饱和鲜艳色，
文字，书法，水印，签名，印章，画框，网格线，
人物正面特写，构图过满，杂乱背景
```

### 英文基座（Midjourney / SD 用）

```
traditional Chinese ink wash painting, xuan rice paper texture,
five tonal gradations of ink, generous negative space,
sparse composition, naive brushwork with seal-carving vigor,
ink bleeding naturally, soft natural light,
edges fading into warm paper tone,
no calligraphy, no seal, no watermark, no border,
vertical card illustration --ar 5:7 --style raw
```

---

## 二、五个题材

### 1. 虾 · 齐白石

**参考笔意**：大写意，淡墨层层晕染，虾身半透明，细劲中锋写须爪。

```
三两只河虾游于空白纸面，虾身以淡墨层层晕染，呈半透明质感，
虾头用浓墨点出，虾须与步足以细劲中锋写出、微微弯曲，
不画水，只凭虾的倾斜姿态暗示水流，
右下角一枝水草以焦墨扫出，其余全部留白。
```

**英文补充**：`two or three river shrimp floating in empty space, translucent pale-ink bodies, dense ink heads, fine wiry whiskers, no water drawn, one stroke of dark grass at lower right`

---

### 2. 远山 · 李可染 / 石涛

**参考笔意**：积墨层层叠加，逆光，留白为云，墨色由浓推淡。

```
雨后群峰的远景，山体以积墨层层叠加，墨色由浓到淡向后推远，
山顶留白为云，山脚淡墨化入雾中，
一道极简的山径自画面下方蜿蜒而上，
全画只用两三种墨色，无人物，远山如剪影。
```

**英文补充**：`distant mountain ridges after rain, layered accumulated ink, tonal depth from dense to pale, white paper left as cloud at the peaks, a single faint path winding up, no figures`

---

### 3. 雏鸡 · 齐白石

**参考笔意**：极淡墨晕出绒毛，不勾轮廓，浓墨点眼喙。

```
四五只刚孵化的雏鸡在空白纸面上啄食，
绒毛用极淡的墨晕染出蓬松感、不勾轮廓线，
眼睛与喙以浓墨点写，爪子以细笔轻勾，
姿态各异：一只抬头、两只低头、一只张开短翅，
地面只以三两笔淡墨示意。
```

**英文补充**：`four or five newly hatched chicks pecking on blank paper, fluffy down rendered in palest ink wash without outlines, eyes and beaks dotted in dense ink, varied poses, ground suggested by three faint strokes`

---

### 4. 残荷 · 徐渭 / 八大山人

**参考笔意**：泼墨横扫，破笔飞白，焦墨中锋勾叶脉。

```
秋日残荷，两片枯叶以大笔泼墨横扫，边缘破笔见飞白，
叶脉以焦墨中锋勾勒，叶心枯黄处留白，
一支莲蓬低垂，柄上细刺以干笔点出，
不画水面，只在下缘一抹极淡的水痕。
```

**英文补充**：`autumn withered lotus, two spent leaves swept in a single broad ink wash with dry-brush feathered edges, veins drawn in dense ink, one drooping seed pod, faint water stain along the bottom edge only`

---

### 5. 案头清供 · 吴昌硕

**参考笔意**：金石气，湿笔写轮廓，枯笔写枝，背景全空。

```
案头清供：一把粗陶茶壶、一册线装书、一枝斜插的枯梅，
茶壶以浓墨湿笔写出轮廓，壶身留白为高光，
书本用两三道直线淡墨勾出，枯梅以焦墨渴笔写枝，
背景全空，只余纸色。
```

**英文补充**：`scholar's desk still life: a rough clay teapot, one thread-bound book, a slanted branch of withered plum, teapot outlined in wet dense ink with paper left as highlight, book suggested by two faint straight strokes, branch in dry burnt ink, empty background`

---

## 三、使用建议

### 画幅与裁切

- 目标尺寸：**1060 × 1484**
- 生成时按 5:7 出图，避免后期拉伸
- 主体偏下或偏一侧，**上方留白**，方便卡面标题压字

### 一套图的一致性

- 基座段落**一字不改**，只换题材段
- 同一批图用同一个 seed（若模型支持）
- 墨色只用黑、灰、极淡赭石，不加彩色

### 导出

- 存为 **WebP**（现有卡牌格式），质量 80 左右
- 单张控制在 **200-350 KB**（现有平均 308 KB）
- 文件名用 `palette` 风格的小写英文，如 `shrimp.webp`、`mistridge.webp`

### 与卡牌字段的对应

| 题材 | `category` | 建议 `rarity` |
|---|---|---|
| 虾 | 生物 | N |
| 远山 | 风景 | R |
| 雏鸡 | 生物 | N |
| 残荷 | 风景 | R |
| 案头清供 | 器物 | SR |
