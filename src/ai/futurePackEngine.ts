import type { HallConfig, HallId } from '../data/halls';
import type { FortuneSlip } from '../data/fortunes';
import {
  invokeConfiguredLLM,
  isLiveAIConfigured,
  type AISettings,
} from './oracleEngine';

export interface FuturePackKeyword {
  word: string;
  insight: string;
}

export interface FuturePackKeyProduct {
  name: string;
  type: string;
  usage: string;
}

export interface FuturePackEssentialGood {
  name: string;
  category: string;
  whyNeeded: string;
  searchQuery: string;
}

export interface FutureMilestone {
  stage: string;
  scene: string;
}

export type PackAccentTheme = 'gold' | 'jade' | 'crimson' | 'azure' | 'violet';

export interface CelebrityFuturePack {
  id: string;
  celebrityName: string;
  celebrityCategory: string; // 古人先贤 | 传奇企业家 | 璀璨明星 | 宗师巨匠
  celebrityEraAndRole: string;
  avatarBadge: string;
  accentTheme: PackAccentTheme;
  matchReason: string;
  packName: string;
  packTagline: string;
  futureHeadline: string;
  futureVision: string;
  milestones: FutureMilestone[];
  celebrityQuote: string;
  keywords: FuturePackKeyword[];
  keyProducts: FuturePackKeyProduct[];
  essentialGoods: FuturePackEssentialGood[];
}

export interface DeityFutureManifestation {
  id: string;
  hallId: HallId;
  hallName: string;
  deityName: string;
  wishText: string;
  deityBlessing: string;
  usedMode: 'ai' | 'offline';
  fallbackReason?: string;
  selectedPackId?: string;
  createdAt: number;
  packs: CelebrityFuturePack[];
}

export interface GenerateFuturePackInput {
  hall: HallConfig;
  wishText: string;
  hasIncense: boolean;
  isKneeling: boolean;
  currentFortune: FortuneSlip | null;
}

const ACCENT_CYCLE: PackAccentTheme[] = ['gold', 'jade', 'crimson', 'azure', 'violet'];

function buildFuturePackSystemPrompt(input: GenerateFuturePackInput): string {
  const { hall, hasIncense, isKneeling, currentFortune } = input;
  const ritualDesc = [
    hasIncense ? '已敬奉三炷清香' : '合十默祷',
    isKneeling ? '虔诚跪拜于蒲团' : '立于殿前瞻仰',
  ].join('、');

  const fortuneDesc = currentFortune
    ? `刚求得灵签【${currentFortune.numberLabel}·${currentFortune.grade}《${currentFortune.title}》：“${currentFortune.poem.join('，')}”】`
    : '直接许下心愿';

  return `${hall.aiPersona}

你现在坐镇【${hall.name}】（主供奉：${hall.deityTitle}，主司：${hall.domain}）。
香客状态：${ritualDesc}，${fortuneDesc}。

香客向你叩首许下了一个心愿。请你以本殿神佛的身份，给香客制造一场“神明回应心愿、暗中赐下三只神秘跨时空锦匣”的意外惊喜：
1. 先用本殿神佛极具温度与威仪的第一人称写一段法音垂赐语（deityBlessing，75~130字）：仿佛香客刚抬起头，发现你在案前为他落下了三只神秘锦匣，告诉他莫要惊奇，这是你观遍人间命途、特地借来三位有缘奇人的压箱底法宝送予他，请他亲手拆封看看哪一重未来最合心意（严禁出现“AI”“系统推演”“生成礼包”等出戏词汇）。
2. 根据香客的具体愿望，暗中甄选 **3位风格迥异但高度契合该愿望的真实名人**，跨界涵盖不同维度（如：1位【古人先贤】、1位【传奇企业家/商业科技领袖】、1位【璀璨明星/艺术家/体坛或文化巨匠】），封入三只锦匣中。
3. 为每只锦匣写一句未拆封前的神秘封条暗语（packTagline，不直接剧透人名，让人充满好奇想拆开），以及拆开后映现的“具体未来图景”（futureHeadline + 第二人称沉浸式画面 futureVision + 30天/90天/1年后三阶段里程碑 milestones）。
4. 每个礼包中必须装满抵达该未来真正需要的三样法宝：
   - keywords：3个核心关键词（word + 一句话行动心法 insight）
   - keyProducts：2~3个关键方法论/数字工具/代表作品/核心系统（name + type + usage）
   - essentialGoods：3件具体的“重要商品/现实实物好物”（name + category + whyNeeded说明为何通往该未来需要这件商品 + searchQuery电商搜索词）

请严格只输出合法的 JSON 对象（不要包含任何 Markdown 代码块标记或多余解释文字），JSON 结构如下：
{
  "deityBlessing": "神佛法音开示与赐礼导言",
  "packs": [
    {
      "celebrityName": "名人姓名",
      "celebrityCategory": "古人先贤 | 传奇企业家 | 璀璨明星",
      "celebrityEraAndRole": "朝代或身份头衔（如：春秋商圣·陶朱公 / 小米科技创始人 / 全球流行音乐天后）",
      "avatarBadge": "两字印章（如：商圣 / 极客 / 巨星）",
      "matchReason": "本座为何为你匹配此人之道（35~60字）",
      "packName": "「四字气韵 · 礼包名称」（如：「顺势飞轮 · 破局丰盛礼包」）",
      "packTagline": "一句话概括这条未来路径的精髓",
      "futureHeadline": "一年后的未来定格标题（极具画面感与获得感）",
      "futureVision": "用第二人称‘你’描绘抵达该未来后的具体生活、事业或身心场景（90~140字，真实可感）",
      "milestones": [
        { "stage": "30天 · 起势", "scene": "第一个月发生的具体改变" },
        { "stage": "90天 · 破局", "scene": "第三个月形成的关键突破" },
        { "stage": "1年后 · 抵达未来", "scene": "一年后愿望成真的状态" }
      ],
      "celebrityQuote": "贴合该名人的经典名言或精神信条",
      "keywords": [
        { "word": "核心关键词1", "insight": "如何落地的精炼解释" },
        { "word": "核心关键词2", "insight": "如何落地的精炼解释" },
        { "word": "核心关键词3", "insight": "如何落地的精炼解释" }
      ],
      "keyProducts": [
        { "name": "关键工具/书籍/系统方法1", "type": "Key Product · 类别", "usage": "用来解决什么核心问题" },
        { "name": "关键工具/书籍/系统方法2", "type": "Key Product · 类别", "usage": "用来解决什么核心问题" }
      ],
      "essentialGoods": [
        { "name": "重要实物商品1", "category": "重要商品 · 品类", "whyNeeded": "为什么抵达这个未来离不开这件商品", "searchQuery": "商品搜索词" },
        { "name": "重要实物商品2", "category": "重要商品 · 品类", "whyNeeded": "为什么抵达这个未来离不开这件商品", "searchQuery": "商品搜索词" },
        { "name": "重要实物商品3", "category": "重要商品 · 品类", "whyNeeded": "为什么抵达这个未来离不开这件商品", "searchQuery": "商品搜索词" }
      ]
    }
  ]
}`;
}

function extractAndParseJSON(raw: string): Record<string, unknown> | null {
  let cleaned = raw.trim();
  cleaned = cleaned.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/i, '').trim();

  const firstBrace = cleaned.indexOf('{');
  const lastBrace = cleaned.lastIndexOf('}');
  if (firstBrace === -1 || lastBrace <= firstBrace) return null;
  cleaned = cleaned.slice(firstBrace, lastBrace + 1);

  try {
    return JSON.parse(cleaned) as Record<string, unknown>;
  } catch {
    // Attempt lightweight repair for trailing commas
    const repaired = cleaned
      .replace(/,\s*([}\]])/g, '$1')
      .replace(/[\u0000-\u0019]+/g, ' ');
    try {
      return JSON.parse(repaired) as Record<string, unknown>;
    } catch {
      return null;
    }
  }
}

function normalizePack(raw: unknown, idx: number, fallbackPack: CelebrityFuturePack): CelebrityFuturePack {
  if (!raw || typeof raw !== 'object') return fallbackPack;
  const r = raw as Record<string, unknown>;

  const str = (val: unknown, fb: string) =>
    typeof val === 'string' && val.trim().length > 0 ? val.trim() : fb;

  const keywords: FuturePackKeyword[] = Array.isArray(r.keywords)
    ? r.keywords
        .map((k, kIdx) => {
          if (typeof k === 'string') {
            return { word: k, insight: '以此心法锚定每日微行动，积小胜为大胜。' };
          }
          if (k && typeof k === 'object') {
            const ko = k as Record<string, unknown>;
            return {
              word: str(ko.word ?? ko.keyword ?? ko.name, fallbackPack.keywords[kIdx % fallbackPack.keywords.length].word),
              insight: str(ko.insight ?? ko.desc ?? ko.meaning, '化繁为简，专注真正产生复利的关键动作。'),
            };
          }
          return null;
        })
        .filter((x): x is FuturePackKeyword => Boolean(x))
        .slice(0, 4)
    : fallbackPack.keywords;

  const keyProducts: FuturePackKeyProduct[] = Array.isArray(r.keyProducts)
    ? r.keyProducts
        .map((p, pIdx) => {
          if (typeof p === 'string') {
            return { name: p, type: 'Key Product · 关键载体', usage: '搭建个人进阶工作流与认知护城河' };
          }
          if (p && typeof p === 'object') {
            const po = p as Record<string, unknown>;
            return {
              name: str(po.name ?? po.title, fallbackPack.keyProducts[pIdx % fallbackPack.keyProducts.length].name),
              type: str(po.type ?? po.category, 'Key Product · 核心载体'),
              usage: str(po.usage ?? po.description ?? po.reason, '作为日常复盘与能力放大的核心支点'),
            };
          }
          return null;
        })
        .filter((x): x is FuturePackKeyProduct => Boolean(x))
        .slice(0, 3)
    : fallbackPack.keyProducts;

  const essentialGoods: FuturePackEssentialGood[] = Array.isArray(r.essentialGoods)
    ? r.essentialGoods
        .map((g, gIdx) => {
          if (typeof g === 'string') {
            return {
              name: g,
              category: '重要商品 · 破局信物',
              whyNeeded: '将抽象愿望转化为每天触手可及的真实行动环境',
              searchQuery: g,
            };
          }
          if (g && typeof g === 'object') {
            const go = g as Record<string, unknown>;
            const name = str(
              go.name ?? go.product ?? go.title,
              fallbackPack.essentialGoods[gIdx % fallbackPack.essentialGoods.length].name,
            );
            return {
              name,
              category: str(go.category ?? go.type, '重要商品 · 必备好物'),
              whyNeeded: str(go.whyNeeded ?? go.reason ?? go.usage, '打造支撑该未来生活方式的高能量场域'),
              searchQuery: str(go.searchQuery ?? go.keyword, name),
            };
          }
          return null;
        })
        .filter((x): x is FuturePackEssentialGood => Boolean(x))
        .slice(0, 4)
    : fallbackPack.essentialGoods;

  const milestones: FutureMilestone[] = Array.isArray(r.milestones) && r.milestones.length >= 2
    ? r.milestones
        .map((m, mIdx) => {
          if (m && typeof m === 'object') {
            const mo = m as Record<string, unknown>;
            return {
              stage: str(mo.stage, fallbackPack.milestones[mIdx % 3].stage),
              scene: str(mo.scene ?? mo.outcome ?? mo.desc, fallbackPack.milestones[mIdx % 3].scene),
            };
          }
          return null;
        })
        .filter((x): x is FutureMilestone => Boolean(x))
        .slice(0, 3)
    : fallbackPack.milestones;

  const rawName = str(r.celebrityName, fallbackPack.celebrityName);
  const badgeFallback = rawName.replace(/[^\u4e00-\u9fa5]/g, '').slice(0, 2) || fallbackPack.avatarBadge;

  return {
    id: `pack_${Date.now()}_${idx}_${Math.random().toString(36).slice(2, 6)}`,
    celebrityName: rawName,
    celebrityCategory: str(r.celebrityCategory, fallbackPack.celebrityCategory),
    celebrityEraAndRole: str(r.celebrityEraAndRole, fallbackPack.celebrityEraAndRole),
    avatarBadge: str(r.avatarBadge, badgeFallback).slice(0, 2),
    accentTheme: ACCENT_CYCLE[idx % ACCENT_CYCLE.length],
    matchReason: str(r.matchReason, fallbackPack.matchReason),
    packName: str(r.packName, fallbackPack.packName),
    packTagline: str(r.packTagline, fallbackPack.packTagline),
    futureHeadline: str(r.futureHeadline, fallbackPack.futureHeadline),
    futureVision: str(r.futureVision, fallbackPack.futureVision),
    milestones: milestones.length > 0 ? milestones : fallbackPack.milestones,
    celebrityQuote: str(r.celebrityQuote, fallbackPack.celebrityQuote),
    keywords: keywords.length > 0 ? keywords : fallbackPack.keywords,
    keyProducts: keyProducts.length > 0 ? keyProducts : fallbackPack.keyProducts,
    essentialGoods: essentialGoods.length > 0 ? essentialGoods : fallbackPack.essentialGoods,
  };
}

/**
 * Rich curated Celebrity Future Gift Pack generator tailored by Hall Deity & Wish Intent.
 * Serves both as ultra-fast offline engine and resilient schema fallback.
 */
export function buildCuratedFutureManifestation(
  input: GenerateFuturePackInput,
  fallbackReason?: string,
): DeityFutureManifestation {
  const { hall, wishText } = input;
  const cleanWish = wishText.trim() || hall.sampleWishes[0];
  const shortWish = cleanWish.length > 26 ? `${cleanWish.slice(0, 26)}…` : cleanWish;

  const isWealth =
    hall.id === 'caishen' || /财|钱|赚|创业|副业|生意|升职|加薪|富|商|订单|客户|变现|负债/.test(cleanWish);
  const isWisdom =
    hall.id === 'wenshu' || /考|学|研|公|论文|上岸|读书|面试|代码|AI|灵感|选择|迷茫|技能/.test(cleanWish);
  const isHealth =
    hall.id === 'yaoshi' || /健康|病|睡|失眠|累|身体|父母|长辈|减肥|运动|精力|平安|康复/.test(cleanWish);
  const isLove =
    hall.id === 'guanyin' || /爱|姻缘|脱单|结婚|感情|复合|温柔|委屈|家庭|朋友|幸福|人际/.test(cleanWish);

  let deityBlessing = '';
  let packs: Omit<CelebrityFuturePack, 'id'>[] = [];

  if (isWealth) {
    deityBlessing = `你方才三拜起身，忽见殿上金光微动，${hall.deityName}含笑垂目：“善信莫惊！你心中所求「${shortWish}」，本真君已尽数听见。求财之途千人千面，本座特意从古今人间借来三位奇人的命途信物，封入案前这三只流光锦匣赐予你——快拆开看看，哪一重锦绣未来是你最想奔赴的？”`;
    packs = [
      {
        celebrityName: '范蠡（陶朱公）',
        celebrityCategory: '古人先贤',
        celebrityEraAndRole: '春秋末期政治家 · 中华商圣陶朱公',
        avatarBadge: '商圣',
        accentTheme: 'gold',
        matchReason: '范蠡十九年三致千金而三散家财，深谙周期律与现金流安全垫，最宜助你稳扎稳打实现财富跃迁。',
        packName: '「三聚三散 · 顺势轻舟礼包」',
        packTagline: '看懂旱涝周期、低风险试错、闷声积累高确定性现金流',
        futureHeadline: '一年后的秋日：你拥有了旱涝保收的现金流护城河与从容底气',
        futureVision: `面对「${shortWish}」，一年后的你不再被短期风口与账单牵着走。你在细分赛道建立起稳定的复购客源与储备金账户，淡季蓄货打磨内功，旺季顺势放量收割，账户余额稳步攀升的同时，周末依然能泡一壶热茶闲看云卷云舒。`,
        milestones: [
          { stage: '30天 · 盘库定锚', scene: '砍掉无效消耗，梳理出1项可立即变现的核心手艺或低成本货源闭环' },
          { stage: '90天 · 首金回流', scene: '跑通稳定获客与交付漏斗，建立3~6个月安全现金储备池' },
          { stage: '1年后 · 富而自在', scene: '副业/主业形成复利飞轮，财务安全感充盈，进退皆有余地' },
        ],
        celebrityQuote: '旱则资舟，水则资车，物之理也；贵出如粪土，贱取如珠玉。',
        keywords: [
          { word: '逆周期布局', insight: '别人狂热时守住本金，别人忽视的刚需痛点里藏着真金白银' },
          { word: '最小现金流闭环', insight: '先赚到第一笔1000元正反馈，再谈规模放大' },
          { word: '分润聚人', insight: '财散则人聚，懂得给合作伙伴让利，路才会越走越宽' },
        ],
        keyProducts: [
          { name: '个人现金流与资产负债双表看板', type: 'Key Product · 财务罗盘', usage: '每周15分钟审视收支ROI，杜绝盲目投入' },
          { name: '《史记·货殖列传》商业周期笔记', type: 'Key Product · 商道母本', usage: '参透人性供需与定价心理的千年底层逻辑' },
        ],
        essentialGoods: [
          {
            name: '胡桃木桌面记账计算器与黄铜镇纸账本',
            category: '重要商品 · 守财案头物',
            whyNeeded: '让每一笔成本、毛利与回款落纸有声，培养对数字极度敏锐的商感',
            searchQuery: '胡桃木机械计算器 商业账本套装',
          },
          {
            name: '便携功夫旅行茶具礼盒（一壶四杯）',
            category: '重要商品 · 贵人结缘器',
            whyNeeded: '谈合作、聊资源时一方茶席最能卸下防备，在从容对谈中促成高客单签单',
            searchQuery: '高档便携旅行功夫茶具 商务伴手礼',
          },
          {
            name: '双屏便携显示器（15.6寸轻薄扩展屏）',
            category: '重要商品 · 效率倍增器',
            whyNeeded: '一屏看行情数据与客户沟通，一屏做执行交付，把单位时间产出拉满',
            searchQuery: '15.6寸便携显示器 Type-C一线通 办公副屏',
          },
        ],
      },
      {
        celebrityName: '雷军',
        celebrityCategory: '传奇企业家',
        celebrityEraAndRole: '小米集团创始人 · 顺势飞轮与爆品方法论宗师',
        avatarBadge: '飞轮',
        accentTheme: 'crimson',
        matchReason: '将极致口碑、互联网效率与勤奋复盘融于一体，最适合想靠硬核产品力或超级执行力破局的你。',
        packName: '「顺势而为 · 极致爆品礼包」',
        packTagline: '找准风口赛道，用超预期交付引爆口碑增长飞轮',
        futureHeadline: '一年后的你：凭一款拿得出手的代表作在行业里打出响亮名号',
        futureVision: `围绕「${shortWish}」，一年后的你不再单打独斗找客户，而是客户顺着口碑主动找上门。你聚焦单点痛点打磨出的主打服务/产品成了圈子里的标杆，效率工具与AI工作流替你扛下八成琐事，收入与个人声望同步跃升。`,
        milestones: [
          { stage: '30天 · 痛点拆解', scene: '深度调研20个真实用户痛点，推出1.0最小可行爆品原型' },
          { stage: '90天 · 口碑裂变', scene: '靠超出预期的细节体验攒下首批100位铁杆种子用户' },
          { stage: '1年后 · 飞轮自转', scene: '品牌势能与复购率齐飞，实现体面且可持续的财富跃升' },
        ],
        celebrityQuote: '站在台风口，猪都能飞起来；但真正的风口，是把自己变成最懂用户的那个人。',
        keywords: [
          { word: '专注极致口碑', insight: '少做十件平庸事，把一件核心产品做到超出用户预期20%' },
          { word: 'AI杠杆提效', insight: '用自动化工作流一人活成一支精锐小团队' },
          { word: '高频小步快跑', insight: '每周迭代一次反馈，在实战中修正方向而非空想完美' },
        ],
        keyProducts: [
          { name: 'MVP爆品需求验证与用户反馈飞轮库', type: 'Key Product · 增长引擎', usage: '用真实转化率筛选最赚钱的细分切口' },
          { name: 'AI全自动内容生产与SOP交付工作流', type: 'Key Product · 数字员工', usage: '将营销获客、客服与复盘效率提升5倍' },
        ],
        essentialGoods: [
          {
            name: '人体工学电动升降桌',
            category: '重要商品 · 战斗主场',
            whyNeeded: '站坐交替保持全天高专注度，支撑高强度冲刺项目却不伤腰颈',
            searchQuery: '双电机实木电动升降桌 居家创业办公',
          },
          {
            name: '磁吸AI录音卡片机（支持实时转写总结）',
            category: '重要商品 · 灵感捕手',
            whyNeeded: '每一次客户访谈、头脑风暴秒变结构化纪要与待办，不错过任何商机细节',
            searchQuery: 'AI智能磁吸录音卡 会议转写总结',
          },
          {
            name: '无线一拖二专业降噪领夹麦克风',
            category: '重要商品 · 获客放大器',
            whyNeeded: '像雷总做短视频科普一样，亲自出镜讲透产品价值，建立最强信任转化',
            searchQuery: '无线降噪领夹麦克风 短视频直播收音',
          },
        ],
      },
      {
        celebrityName: '泰勒·斯威夫特 (Taylor Swift)',
        celebrityCategory: '璀璨明星',
        celebrityEraAndRole: '全球超级流行天后 · 叙事美学与超级个人IP缔造者',
        avatarBadge: '星耀',
        accentTheme: 'violet',
        matchReason: '她把个人经历、真诚表达与宠粉仪式感化作百亿级商业版图，启示你以“热爱+故事力”实现高溢价变现。',
        packName: '「时代叙事 · 超级个人IP礼包」',
        packTagline: '把你的独特经历炼成作品，吸引同频人群为你买单',
        futureHeadline: '一年后的你：活成了自带光芒与忠实拥趸的独立创作者品牌',
        futureVision: `回望当初许下的「${shortWish}」，一年后的你没有困在枯燥内卷里，而是把真实成长故事、审美与专业见解持续创作成内容与作品。成千上万同频读者/粉丝因为信任你的人格魅力而抢购你的产品与合作名额，热爱与高收入终于合二为一。`,
        milestones: [
          { stage: '30天 · 确立人设母题', scene: '发布前12篇高共鸣真实故事/干货作品，跑通个人视觉与表达风格' },
          { stage: '90天 · 私域高粘社群', scene: '收获第一批愿意深度互动与付费支持的核心拥趸' },
          { stage: '1年后 · 个人品牌商业化', scene: '拥有自主定价权的数字产品、联名合作或高客单咨询体系' },
        ],
        celebrityQuote: '永远不要为自己的野心与认真感到抱歉，把每一次经历都写成属于你的主打歌。',
        keywords: [
          { word: '故事化表达', insight: '干货决定下限，真实的情感共鸣与故事细节决定传播上限' },
          { word: '作品资产化', insight: '每一次输出都在为你积累24小时不打烊的个人数字资产' },
          { word: '超预期宠粉仪式感', insight: '用走心细节经营高信任关系，让粉丝成为你的自来水传播者' },
        ],
        keyProducts: [
          { name: '多平台爆款叙事选题库与视觉SOP模板', type: 'Key Product · 内容母机', usage: '告别断更焦虑，稳定产出有辨识度的代表作' },
          { name: '私域高客单知识产品/会员社群架构', type: 'Key Product · 变现闭环', usage: '即使只有1000个铁杆粉丝也能实现丰厚年入' },
        ],
        essentialGoods: [
          {
            name: '口袋云台相机（4K美颜防抖Vlog神机）',
            category: '重要商品 · 镜头表现力',
            whyNeeded: '开机即拍毫不费力，随时记录高质感生活与工作幕后，拉近受众距离',
            searchQuery: '手持口袋云台相机 4K防抖Vlog相机',
          },
          {
            name: '桌面双色温柔光环形补光灯',
            category: '重要商品 · 氛围造梦器',
            whyNeeded: '好光线就是最高级的视觉名片，让每一次直播或出镜都神采奕奕',
            searchQuery: '桌面全光谱柔光补光灯 直播拍摄氛围灯',
          },
          {
            name: '复古精装灵感手账本与丝滑钢笔礼盒',
            category: '重要商品 · 创作源泉',
            whyNeeded: '像写歌词一样随手捕捉生活金句与情绪火花，沉淀独一无二的原创灵魂',
            searchQuery: '精装灵感手账本 礼盒钢笔套装',
          },
        ],
      },
    ];
  } else if (isWisdom) {
    deityBlessing = `香烟绕过青莲宝座，忽有三道灵光落于你膝前。${hall.deityName}温言点拨：“善信抬首——你所祈「${shortWish}」，一片赤诚已达天听。破迷开悟从不止一条窄路，吾特地为你寻来古今三位智者的私藏锦匣作为回礼。亲手揭开符封吧，看看匣中映出的未来哪一幅最令你心动。”`;
    packs = [
      {
        celebrityName: '苏轼（苏东坡）',
        celebrityCategory: '古人先贤',
        celebrityEraAndRole: '北宋文坛领袖 · “八面受敌”精读法创立者',
        avatarBadge: '东坡',
        accentTheme: 'jade',
        matchReason: '东坡先生独创“八面受敌读书法”，兼备极致专注与旷达抗压心态，最宜助你在大考与难关前超常发挥。',
        packName: '「定风波 · 八面破题上岸礼包」',
        packTagline: '每次只攻一个切面，以松弛定力赢下关键一战',
        futureHeadline: '一年后的你：金榜折桂/项目通关，眉宇间尽是从容笃定的书卷气',
        futureVision: `再看今日所求「${shortWish}」，未来的你早已跨越那道曾令你彻夜辗转的门槛。查分或揭晓结果那天，你看着屏幕上的理想结果欣然一笑——因为你学会了东坡“每次只取一端”的深潜心法，知识体系融会贯通，面对任何大场面都能稳如泰山、下笔有神。`,
        milestones: [
          { stage: '30天 · 斩断杂乱', scene: '摒弃贪多嚼不烂的资料堆，建立核心考点/课题“八面攻坚表”' },
          { stage: '90天 · 融会贯通', scene: '薄弱模块逐个击破，模考或阶段产出稳定跻身前列' },
          { stage: '1年后 · 乘风上岸', scene: '如愿拿到心仪录取/Offer或突破成果，开启人生更高平台' },
        ],
        celebrityQuote: '莫听穿林打叶声，何妨吟啸且徐行；竹杖芒鞋轻胜马，谁怕？一蓑烟雨任平生。',
        keywords: [
          { word: '八面受敌读书法', insight: '一本书、一套题每遍只带着一个明确问题去啃，绝不漫无目的泛读' },
          { word: '临场松弛感', insight: '把焦虑留给准备清单，上了考场/战场只管行云流水发挥' },
          { word: '手抄精粹', insight: '好记性不如烂笔头，亲手梳理核心脉络胜过走马观花十遍' },
        ],
        keyProducts: [
          { name: '东坡专题击破错题/难点追踪矩阵', type: 'Key Product · 提分利器', usage: '精准定位最后20%拉分盲区，拒绝低水平重复勤奋' },
          { name: '《苏东坡传》与古法静心白噪音歌单', type: 'Key Product · 定力心锚', usage: '心态崩盘或内耗时读两页，瞬间找回豁达胸襟' },
        ],
        essentialGoods: [
          {
            name: '国AA级全光谱护眼阅读台灯',
            category: '重要商品 · 书案明灯',
            whyNeeded: '模拟清晨自然日光，深夜苦读或写方案双眼不酸胀，守护持久专注力',
            searchQuery: '全光谱国AA级护眼台灯 考研学习书桌灯',
          },
          {
            name: '墨水屏静音可视化番茄计时器',
            category: '重要商品 · 心流守卫',
            whyNeeded: '把手机锁在视线外，用45分钟深度冲刺+10分钟远眺节奏锁死高效状态',
            searchQuery: '静音可视化番茄钟计时器 考研自律时间管理',
          },
          {
            name: '天然老山檀香线香与青瓷卧香炉',
            category: '重要商品 · 凝神清供',
            whyNeeded: '书案焚香一炷，嗅觉锚定“入定时刻”，杂念在清雅檀韵中自然平息',
            searchQuery: '天然老山檀香线香 青瓷卧香炉 书房静心',
          },
        ],
      },
      {
        celebrityName: '理查德·费曼 (Richard Feynman)',
        celebrityCategory: '宗师巨匠',
        celebrityEraAndRole: '诺贝尔物理学奖得主 · 费曼学习法之父',
        avatarBadge: '洞见',
        accentTheme: 'azure',
        matchReason: '费曼以顽童般的好奇心与“以教促学”拆解世间最深奥难题，助你彻底打通底层逻辑、引爆创造性灵感。',
        packName: '「第一性洞见 · 费曼开悟礼包」',
        packTagline: '能用大白话讲清楚才算真懂，用输出倒逼十倍速精通',
        futureHeadline: '一年后的你：成为团队与同侪眼中一眼看穿本质的破局智囊',
        futureVision: `围绕「${shortWish}」，未来的你不再死记硬背或困在瓶颈里打转。任何复杂新领域、论文课题或AI新技术到你手里，三天就能拆出底层骨架并输出清晰流畅的讲解方案。导师、面试官或高层在与你交谈五分钟后便刮目相看。`,
        milestones: [
          { stage: '30天 · 白板重构', scene: '用费曼四步法重写核心知识图谱，揪出所有一知半解的卡点' },
          { stage: '90天 · 输出成名', scene: '完成高质量论文初稿、深度技术博客或高分面试通关演练' },
          { stage: '1年后 · 认知自由', scene: '拥有快速跨界精通任何新领域的超能力，手握硬核成果与高含金量机会' },
        ],
        celebrityQuote: '如果你不能向一个十二岁的孩子把这件事解释清楚，说明你自己还没有真正搞懂它。',
        keywords: [
          { word: '以教促学输出', insight: '每学完一个模块，立刻关上书对着白板或镜头复述一遍' },
          { word: '十二个常驻好问题', insight: '像费曼一样在脑海常备核心问题清单，遇到新灵感随时碰撞连接' },
          { word: '去术语化思考', insight: '剥掉华丽黑话，直抵事物运转的最简单物理与人性机制' },
        ],
        keyProducts: [
          { name: 'Obsidian / Notion 双链卡片笔记库', type: 'Key Product · 第二大脑', usage: '让零散灵感跨学科自动碰撞，长出原创论文与绝妙方案' },
          { name: '《别闹了，费曼先生》思维实验手册', type: 'Key Product · 好奇心引擎', usage: '重燃对探索未知的纯粹乐趣，把苦学变成闯关游戏' },
        ],
        essentialGoods: [
          {
            name: '头戴式旗舰主动降噪耳机',
            category: '重要商品 · 结界神器',
            whyNeeded: '戴上瞬间屏蔽宿舍、地铁与办公室喧嚣，一秒进入无人打扰的深度思考舱',
            searchQuery: '头戴式主动降噪蓝牙耳机 深度专注学习办公',
          },
          {
            name: '桌面磁吸玻璃白板与顺滑速干白板笔',
            category: '重要商品 · 费曼推演板',
            whyNeeded: '卡壳时站起来在白板上画框图、讲给自己听，思维盲点立刻无所遁形',
            searchQuery: '桌面立式磁吸玻璃白板 思维导图推演板',
          },
          {
            name: '折叠人体工学阅读书立架（铝合金可调高）',
            category: '重要商品 · 护颈利器',
            whyNeeded: '平视读文献、啃厚书不低头，解放双手边看边敲笔记，效率倍增',
            searchQuery: '铝合金可升降阅读书架 考研看书支架护颈',
          },
        ],
      },
      {
        celebrityName: '艾玛·沃特森 / 谷爱凌式斜杠学霸偶像',
        celebrityCategory: '璀璨明星',
        celebrityEraAndRole: '常春藤名校高材生 · 聚光灯下的极致时间管理大师',
        avatarBadge: '全能',
        accentTheme: 'gold',
        matchReason: '在高压行程中兼顾顶级学业、表达自信与闪耀状态，启示你用黄金精力分配赢得漂亮人生。',
        packName: '「高能量场 · 闪耀上岸礼包」',
        packTagline: '以充足睡眠与时间区块化管理，优雅赢下学业与舞台',
        futureHeadline: '一年后的你：不仅漂亮赢下目标，更活出了自信舒展的精英气场',
        futureVision: `一年后回看「${shortWish}」，你没有把自己熬成憔悴紧绷的模样，而是靠精准的时间块管理与深度睡眠恢复，白天高密度冲刺核心任务，傍晚运动舒展，站在答辩席、面试场或人生新舞台上自信发光、言之有物。`,
        milestones: [
          { stage: '30天 · 精力校准', scene: '建立早起90分钟黄金脑力冲刺块与晚间断网好眠习惯' },
          { stage: '90天 · 自信跃升', scene: '表达力、专业储备与外在精气神全面蜕变，关键考核脱颖而出' },
          { stage: '1年后 · 闪耀新章', scene: '迈入理想学府/岗位，拥有掌控多重身份的从容自信' },
        ],
        celebrityQuote: '真正的自律不是虐待自己，而是清楚知道每一小时自己为什么而投入，并享受全力以赴的时刻。',
        keywords: [
          { word: '时间区块化 (Time-Blocking)', insight: '把一天切成互不干扰的专注模块，做一件事时100%在场' },
          { word: '90分钟睡眠恢复律', insight: '大脑记忆巩固发生在深睡期，睡饱8小时就是最强外挂' },
          { word: '临场主权感', insight: '提前彩排关键场合的开场三分钟，把紧张转化为兴奋感' },
        ],
        keyProducts: [
          { name: '周度精力热力图与Time-Block日程表', type: 'Key Product · 节奏大师', usage: '把最难的硬骨头精准安排在每天脑力巅峰时段' },
          { name: 'TED级三分钟结构化表达与面试题库', type: 'Key Product · 气场放大器', usage: '在面试、汇报与竞选中一开口就赢得全场高分印象' },
        ],
        essentialGoods: [
          {
            name: 'A5每日时间轴规划日程本（含半小时刻度）',
            category: '重要商品 · 秩序中枢',
            whyNeeded: '清晨花3分钟手写全天时间块，彻底终结拖延与刷手机内耗',
            searchQuery: '每日时间轴日程本 Timeblock效率手账本',
          },
          {
            name: '智能睡眠与心率变异性(HRV)监测手环',
            category: '重要商品 · 精力仪表盘',
            whyNeeded: '科学量化深睡质量与身体恢复度，永远保持满电大脑上阵',
            searchQuery: '智能运动睡眠监测手环 血氧心率轻便手环',
          },
          {
            name: '保温便携提神咖啡/花草萃茶随行杯',
            category: '重要商品 · 续航伴侣',
            whyNeeded: '上午一杯热美式唤醒脑力，下午一壶无咖啡因花草茶温润安神',
            searchQuery: '高颜值不锈钢咖啡随行保温杯 茶水分离杯',
          },
        ],
      },
    ];
  } else if (isHealth) {
    deityBlessing = `殿中琉璃宝光忽然温柔流淌，三只温润锦匣悄然浮现在蒲团之前。${hall.deityName}慈声垂示：“善信所念「${shortWish}」，至诚可感。身心调养贵在得法，吾为你从岁月长河中请来三位生命行者的随身锦囊赐下——拆开这份心意，收下属于你的安康未来。”`;
    packs = [
      {
        celebrityName: '孙思邈',
        celebrityCategory: '古人先贤',
        celebrityEraAndRole: '唐代药王 · 百岁高寿《千金方》医道大家',
        avatarBadge: '药王',
        accentTheme: 'azure',
        matchReason: '药王享年百余岁，主张“治未病、食饮有节、起居有常”，最宜为你与家人筑牢长久安康根基。',
        packName: '「千金颐养 · 四时元气礼包」',
        packTagline: '顺应节气作息、温养脾胃气血，让身心自带修复力',
        futureHeadline: '一年后的你与家人：睡眠深沉香甜，面色红润温煦，体检指标令人安心',
        futureVision: `回望曾令你挂怀的「${shortWish}」，一年后的日子变得规律而温润。晚间十一点前全家人自然生出睡意，清晨醒来头脑清亮不再昏沉；脾胃舒泰、手脚温暖，换季时少病少痛，家里常飘着温润汤饮与安心笑语。`,
        milestones: [
          { stage: '30天 · 归正作息', scene: '告别熬夜透支，晚间温水泡脚引火归元，入睡速度明显加快' },
          { stage: '90天 · 气血充盈', scene: '慢性疲惫感消退，晨起精神饱满，情绪不再易怒焦躁' },
          { stage: '1年后 · 福寿安康', scene: '养成受益终身的温和养生习惯，身心通透轻安、阖家康泰' },
        ],
        celebrityQuote: '善养性者，则治未病之病；体欲常劳，食欲常少，劳勿过极，少勿至饥。',
        keywords: [
          { word: '子午觉养阴', insight: '晚23点前入睡养肝胆，午间闭目小憩20分钟养心神' },
          { word: '七分饱护脾胃', insight: '晚餐清淡早食，给身体留出夜间自我修复的纯净空间' },
          { word: '微汗缓行', insight: '饭后百步走与八段锦拉伸，通经活络而不耗伤阳气' },
        ],
        keyProducts: [
          { name: '二十四节气食养茶饮与八段锦每日12分钟跟练', type: 'Key Product · 治未病日常', usage: '用最低门槛的古法微习惯持续滋养五脏六腑' },
          { name: '家庭年度健康档案与定期复查提醒表', type: 'Key Product · 科学守护', usage: '传统调养配合现代医学精准监测，让牵挂变成踏实安心' },
        ],
        essentialGoods: [
          {
            name: '恒温折叠深桶足浴盆（带滚轮按摩）',
            category: '重要商品 · 助眠引气器',
            whyNeeded: '睡前40℃温水泡脚15分钟，全身寒湿散去，一夜好眠到天亮',
            searchQuery: '全自动恒温深桶折叠泡脚桶 家用长辈助眠礼盒',
          },
          {
            name: '分区护颈记忆棉慢回弹助眠枕',
            category: '重要商品 · 深度睡眠舱',
            whyNeeded: '稳稳承托颈椎自然曲度，减少夜间翻身与肩颈僵痛，醒来神清气爽',
            searchQuery: '人体工学分区护颈记忆棉助眠枕 护颈椎枕头',
          },
          {
            name: '全玻璃微电脑养生壶（恒温炖煮）',
            category: '重要商品 · 四时温润饮',
            whyNeeded: '一键慢煮陈皮红枣水、银耳羹或五指毛桃汤，把喝水养生变成日常享受',
            searchQuery: '高硼硅玻璃恒温养生壶 办公室家用煮茶炖盅',
          },
        ],
      },
      {
        celebrityName: '村上春树',
        celebrityCategory: '宗师巨匠',
        celebrityEraAndRole: '享誉世界的长篇小说家 · 四十年每日晨跑与早睡践行者',
        avatarBadge: '律动',
        accentTheme: 'jade',
        matchReason: '他用四十余年如一日的慢跑与九点就寝对抗精神高压，证明强健体魄是一切平和与创造力的底座。',
        packName: '「长跑者心流 · 清朗身心礼包」',
        packTagline: '以规律有氧律动排空精神内耗，找回身体的绝对掌控感',
        futureHeadline: '一年后的你：身姿挺拔轻盈，内心像清晨湖面一样平静有力',
        futureVision: `关于「${shortWish}」，一年后的你用双脚跑散了所有郁结与疲态。每周三次迎着微风慢跑或快走，多巴胺与内啡肽自然分泌，失眠与胸闷早已远去；你的体能比五年前还要充沛，无论工作生活多忙，总有一块谁也夺不走的清朗自在。`,
        milestones: [
          { stage: '30天 · 唤醒身体', scene: '从每次20分钟无压力慢跑/快走开始，重新听见自己的呼吸节奏' },
          { stage: '90天 · 耐力重塑', scene: '心肺功能显著提升，下午不再犯困，焦虑情绪有了健康出口' },
          { stage: '1年后 · 轻盈新生', scene: '体脂、体态与睡眠全面焕新，拥有长期主义者的强悍生命力' },
        ],
        celebrityQuote: '肉体是每个人的神殿，不管里面供奉的是什么，都应该好好保持它的强韧、美丽和清洁。',
        keywords: [
          { word: '不间断微运动', insight: '哪怕今天只出门快走15分钟，也绝不让运动链条彻底中断' },
          { word: '动态冥想', insight: '在跑步或散步时不带评判地放空大脑，让压力随汗水蒸发' },
          { word: '日落降噪', insight: '晚上九点后调暗灯光远离刷屏刺激，顺应褪黑素自然节律' },
        ],
        keyProducts: [
          { name: '《当我谈跑步时我谈些什么》+ 180BPM轻慢跑歌单', type: 'Key Product · 精神共鸣', usage: '在不想动弹的日子里给你穿上跑鞋出门的温柔推力' },
          { name: '心率二区（Zone 2）轻松有氧训练法', type: 'Key Product · 科学燃脂强心', usage: '不喘不累边跑边能说话的黄金心率，最养线粒体与心脏活力' },
        ],
        essentialGoods: [
          {
            name: '高缓震透气厚底慢跑鞋',
            category: '重要商品 · 护膝战靴',
            whyNeeded: '踩屎感软弹护膝护踝，让每一次迈步都轻快无负担，爱上出门运动',
            searchQuery: '专业缓震厚底透气慢跑鞋 护膝日常运动鞋',
          },
          {
            name: '开放式骨传导/气传导运动蓝牙耳机',
            category: '重要商品 · 户外安全伴侣',
            whyNeeded: '不入耳清爽无压，边听播客音乐边感知周围环境音，户外晨跑夜跑更安全',
            searchQuery: '骨传导开放式运动蓝牙耳机 跑步防水不入耳',
          },
          {
            name: '双层桑蚕丝遮光助眠眼罩',
            category: '重要商品 · 深睡结界',
            whyNeeded: '温柔贴合眼周隔绝微光，触发大脑深睡信号，提升夜间生长激素修复力',
            searchQuery: '100%桑蚕丝真丝遮光睡眠眼罩 透气助眠',
          },
        ],
      },
      {
        celebrityName: '郑钦文',
        celebrityCategory: '璀璨明星',
        celebrityEraAndRole: '奥运网球女单冠军 · 极高能量场与恢复科学代表',
        avatarBadge: '元气',
        accentTheme: 'gold',
        matchReason: '顶级运动员既懂全力拼搏，更懂顶级营养补给、筋膜放松与心理韧性重建，助你活出蓬勃生命张力。',
        packName: '「冠军能量场 · 满电焕活礼包」',
        packTagline: '像顶级运动员一样管理营养、恢复与心力，活得生机勃勃',
        futureHeadline: '一年后的你：眼神清亮有光，浑身洋溢着打不倒的阳光生命力',
        futureVision: `面对「${shortWish}」，一年后的你彻底告别了“脆皮”与亚健康低电量状态。你学会了精准补充优质蛋白与微量元素，工作间隙主动拉伸松解肌肉，周末在阳光下挥拍流汗，整个人如小太阳般充满感染力与旺盛生命力。`,
        milestones: [
          { stage: '30天 · 营养与饮水升级', scene: '戒除高糖促炎夜宵，每天饮够2000ml温水与优质蛋白早餐' },
          { stage: '90天 · 体态松解挺拔', scene: '肩颈酸痛与久坐僵硬消散，核心力量增强，精气神焕然一新' },
          { stage: '1年后 · 满电体魄', scene: '免疫力、抗压韧性与体能处于近年最佳水平，尽情享受生活' },
        ],
        celebrityQuote: '山海皆可平，前提是你得先照顾好这副能带你翻山越岭的身体。',
        keywords: [
          { word: '抗炎干净饮食', insight: '多吃深色蔬果、深海鱼与优质蛋白，少吃精制糖减少身体慢性发炎' },
          { word: '主动恢复日', insight: '把休息当作正式日程写进日历，肌肉和神经在放松时才真正变强' },
          { word: '晨光唤醒法', insight: '醒来30分钟内接触户外自然阳光5分钟，校准全天皮质醇与好心情' },
        ],
        keyProducts: [
          { name: '打工人抗炎元气三餐搭配卡 + 久坐5分钟筋膜释放操', type: 'Key Product · 能量配方', usage: '不用挨饿吃草，吃得满足又能稳住血糖全天不犯困' },
          { name: '4-7-8副交感神经快速平复呼吸法', type: 'Key Product · 压力泄压阀', usage: '紧张疲惫或睡前做4组呼吸，3分钟把心率降回平静状态' },
        ],
        essentialGoods: [
          {
            name: '迷你便携静音筋膜枪',
            category: '重要商品 · 酸痛克星',
            whyNeeded: '久坐或运动后3分钟推开斜方肌与小腿结节，全身瞬间松快轻盈',
            searchQuery: '迷你便携静音筋膜枪 肩颈肌肉放松按摩器',
          },
          {
            name: '大容量刻度吨吨保温水杯（1000ml）',
            category: '重要商品 · 代谢引擎',
            whyNeeded: '放在桌边提醒按时补水，水润充足才能让代谢、皮肤与大脑高效运转',
            searchQuery: '1000ml大容量吸管保温杯 办公室健身饮水杯',
          },
          {
            name: '加厚防滑天然软木/TPE瑜伽拉伸垫',
            category: '重要商品 · 居家恢复场',
            whyNeeded: '铺在卧室床边，睡前10分钟拉伸脊柱与髋部，把一天的紧绷彻底卸下',
            searchQuery: '加厚防滑瑜伽垫 家用拉伸冥想垫',
          },
        ],
      },
    ];
  } else if (isLove) {
    deityBlessing = `净瓶中杨柳轻拂，三缕柔光化作描金锦匣落在你掌前。${hall.deityName}垂眸微笑：“你埋在心底的「${shortWish}」，字字吾皆听清。人间情缘与圆满各有花期，吾特意备下三份意想不到的有缘人锦匣赠你——揭开封条看看，哪一段温暖未来正等着你走过去？”`;
    packs = [
      {
        celebrityName: '刘亦菲',
        celebrityCategory: '璀璨明星',
        celebrityEraAndRole: '国民级实力演员 · “爱自己、不内耗、内核超稳”典范',
        avatarBadge: '舒展',
        accentTheme: 'violet',
        matchReason: '她从不迎合外界焦虑，专注丰盈自身后反而拥有最顶级的吸引力与善缘，最适合渴望良缘或走出情绪委屈的你。',
        packName: '「玫瑰自开 · 高吸引良缘礼包」',
        packTagline: '先把自己养得明媚舒展，高能量同频之人自然被你深深吸引',
        futureHeadline: '一年后的你：内核稳定、光芒温柔，身边围绕着真正珍惜并懂你的人',
        futureVision: `回看当初许下的「${shortWish}」，一年后的你早已不再讨好、猜忌或委屈求全。你把生活过得有鲜花、有书香、有热爱，整个人松弛而自信；而那份双向奔赴、让你安心做自己的温暖感情与和睦关系，正稳稳陪伴在你身旁。`,
        milestones: [
          { stage: '30天 · 停止情绪反刍', scene: '收回投射在他人身上的过度期待，重建取悦自己的日常仪式感' },
          { stage: '90天 · 磁场焕新', scene: '状态肉眼可见地明媚舒展，拓展高质量社交圈，遇见聊得来的善缘' },
          { stage: '1年后 · 良缘圆满', scene: '在平等尊重、双向滋养的亲密关系或家庭氛围中幸福安住' },
        ],
        celebrityQuote: '比起做别人眼里的完美答案，我更愿意先成为让自己舒服、忠于内心的那个人。',
        keywords: [
          { word: '课题分离', insight: '别人的情绪是别人的课题，你的快乐与价值从不需要他人审批' },
          { word: '高配得感', insight: '笃信自己值得坦荡、真诚、不费力的爱与尊重' },
          { word: '生活美育', insight: '把房间、穿搭与空闲时光打理得赏心悦目，好心情招引好运气' },
        ],
        keyProducts: [
          { name: '《被讨厌的勇气》+ 亲密关系边界感自测指南', type: 'Key Product · 内核修炼', usage: '温柔而坚定地表达真实需求，告别内耗型关系' },
          { name: '每日三件小确幸感恩与自我肯定手记', type: 'Key Product · 磁场充能', usage: '重塑大脑正向注意力，培养一眼就能感受到的温柔气场' },
        ],
        essentialGoods: [
          {
            name: '木质花香调无火藤条香薰礼盒',
            category: '重要商品 · 治愈气味场',
            whyNeeded: '推开家门即是温柔舒缓的香气，让独处与相聚都充满被宠爱的幸福感',
            searchQuery: '高级木质玫瑰无火香薰 卧室治愈系伴手礼',
          },
          {
            name: '天然粉晶/白水晶手串（精致极简设计）',
            category: '重要商品 · 善缘随身信物',
            whyNeeded: '抬手间提醒自己保持柔和舒展的心态，招引真诚温和的人际与桃花善缘',
            searchQuery: '天然粉晶白水晶手链 极简气质招善缘饰品',
          },
          {
            name: '无线便携拍立得相机与相纸套装',
            category: '重要商品 · 美好定格器',
            whyNeeded: '主动约朋友出门踏青、探店、聚会，把每一个真实欢笑的瞬间留成纪念墙',
            searchQuery: '拍立得相机礼盒套装 记录生活聚会神器',
          },
        ],
      },
      {
        celebrityName: '杨绛',
        celebrityCategory: '宗师巨匠',
        celebrityEraAndRole: '著名文学家、翻译家 · 《我们仨》温润通透的百岁智者',
        avatarBadge: '温润',
        accentTheme: 'gold',
        matchReason: '杨绛先生一生历经风雨却把小家经营成最温暖的避风港，助你修得家庭和顺、伴侣相知相守的长久福气。',
        packName: '「我们仨 · 岁月静好和合礼包」',
        packTagline: '以温柔幽默化解摩擦，在烟火三餐里修得长情相伴',
        futureHeadline: '一年后的你：灯火可亲，家人伴侣心意相通，日子过得踏实又温暖',
        futureVision: `围绕「${shortWish}」，一年后的你学会了“大事讲原则、小事讲幽默”的相处智慧。往日的误解与紧绷早已化作餐桌上的热汤与并肩散步时的晚风，所爱之人平安顺遂，彼此既亲密扶持又留有舒适呼吸感。`,
        milestones: [
          { stage: '30天 · 非暴力倾听', scene: '少一句指责反问，多一句“我懂你的不容易”，关系温度迅速回升' },
          { stage: '90天 · 共同温暖记忆', scene: '建立每周一次共进晚餐或短途散心传统，情感纽带愈发深厚' },
          { stage: '1年后 · 岁岁长欢', scene: '家和万事兴，心底最柔软的牵挂皆化作稳稳的日常幸福' },
        ],
        celebrityQuote: '世间好物不坚牢，彩云易散琉璃脆；唯有用心经营的温情与理解，能抵岁月漫长。',
        keywords: [
          { word: '非暴力温暖沟通', insight: '先处理情绪再处理事情，把“你怎么总是”换成“我希望我们可以”' },
          { word: '烟火仪式感', insight: '幸福不在远方，而在一顿认真对待的晚餐与睡前的十分钟闲聊' },
          { word: '知足常乐', insight: '看见身边人已经付出的爱，珍惜当下即是最大的福报' },
        ],
        keyProducts: [
          { name: '《我们仨》共读与《非暴力沟通》实践卡', type: 'Key Product · 情感桥梁', usage: '在温柔文字中读懂爱与包容，解开长久积攒的心结' },
          { name: '亲密关系/家庭心愿共创日历', type: 'Key Product · 升温神器', usage: '每月一起完成一件小愿望，让平淡日子常有新鲜期待' },
        ],
        essentialGoods: [
          {
            name: '高颜值陶瓷双耳烘焙炖锅（珐琅/耐热煲）',
            category: '重要商品 · 暖胃烟火器',
            whyNeeded: '周末慢炖一锅热气腾腾的好汤与爱人家人分享，人间烟火最抚凡人心',
            searchQuery: '高颜值双耳陶瓷炖锅 家用煲汤珐琅锅礼盒',
          },
          {
            name: '双人深度对话卡牌桌游（关系升温话题卡）',
            category: '重要商品 · 走心破冰匣',
            whyNeeded: '放下各自刷着的手机，在60个真诚问题里重新认识彼此的灵魂与期盼',
            searchQuery: '情侣家人深度沟通话题卡牌 走心桌游礼物',
          },
          {
            name: '暖光触摸调光实木小夜灯',
            category: '重要商品 · 温柔守夜灯',
            whyNeeded: '为晚归或夜起留一盏柔和暖光，让家的每个夜晚都充满安全感',
            searchQuery: '胡桃木暖光充电触摸小夜灯 卧室温馨礼物',
          },
        ],
      },
      {
        celebrityName: '李清照',
        celebrityCategory: '古人先贤',
        celebrityEraAndRole: '千古第一才女 · 敢爱敢恨、精神极其富足的绝代词人',
        avatarBadge: '清照',
        accentTheme: 'crimson',
        matchReason: '易安居士既有“赌书泼茶”的浪漫风雅，亦有独立傲骨，点拨你在情缘与心愿中活出高贵洒脱的自我。',
        packName: '「赌书泼茶 · 知音相逢礼包」',
        packTagline: '以丰盈才情与清醒底线，邂逅真正懂你灵魂的知音良人',
        futureHeadline: '一年后的你：既有棋逢对手的知己情深，更有随时洒脱转身的精神底气',
        futureVision: `再看今日心愿「${shortWish}」，未来的你因为持续滋养审美、兴趣与独立事业，活得愈发灵动迷人。你与生命中重要的人因共同志趣而惺惺相惜，聊得来风花雪月，也扛得住柴米油盐，每一天都过得鲜活滚烫。`,
        milestones: [
          { stage: '30天 · 深耕雅兴', scene: '重拾一项让你眼睛发亮的爱好（阅读、花艺、音乐或旅行），整个人灵气重现' },
          { stage: '90天 · 同频相吸', scene: '在兴趣社群或生活新场景中结识三观契合、审美同频的良友/良缘' },
          { stage: '1年后 · 情深意笃', scene: '活成自己最喜欢的模样，所求情缘与心愿在自然而然中开花结果' },
        ],
        celebrityQuote: '何须浅碧深红色，自是花中第一流。',
        keywords: [
          { word: '灵魂同频优先', insight: '去你真正热爱的场域遇见人，志趣相投才是最长久的保鲜剂' },
          { word: '清醒底线感', insight: '深情而不盲从，明确自己的原则反而让人倍加敬重珍惜' },
          { word: '风雅日常化', insight: '一束鲜花、一杯清茗，把寻常日子过成诗' },
        ],
        keyProducts: [
          { name: '《漱玉词》美学品读 + 城市周末文化探索清单', type: 'Key Product · 审美滋养', usage: '走出封闭两点一线，在看展、读书会与户外活动中打开新缘分' },
          { name: '个人情绪晴雨表与自我关怀清单', type: 'Key Product · 疗愈锦囊', usage: '委屈低落时第一时间接住自己，迅速恢复清朗元气' },
        ],
        essentialGoods: [
          {
            name: '宋代汝窑风开片冰裂纹单人品茗杯具',
            category: '重要商品 · 风雅器物',
            whyNeeded: '闲暇时烹茶赏器，养出沉静温婉的气韵，让心浮气躁一扫而空',
            searchQuery: '汝窑天青色开片主人杯 中式茶具礼盒',
          },
          {
            name: '简约手工吹制玻璃鲜花花瓶',
            category: '重要商品 · 生机花器',
            whyNeeded: '每周买一束应季鲜花插在桌头，看见花开便觉人间值得、好运常伴',
            searchQuery: '北欧极简透明玻璃花瓶 客厅书桌插花器皿',
          },
          {
            name: '小众沙龙级随身滚珠香水礼盒',
            category: '重要商品 · 记忆名片',
            whyNeeded: '清冽干净的专属气息能瞬间提振自信，成为令人难忘的第一印象',
            searchQuery: '小众淡香随身留香香水礼盒 清新茶香木质香',
          },
        ],
      },
    ];
  } else {
    // Default / Daxiong Hall: Overall Life Direction, Breaking Confusion, Peace & Fulfilling Destiny
    deityBlessing = `三拜方毕，宝殿檐下风铃轻响，三只流光锦匣自莲台飘然而落。${hall.deityName}慈目垂视：“善哉！你一念虔诚所求「${shortWish}」，十方皆有回响。吾观你尘缘具足，特借古今三位先行者的通关锦囊赐你作礼——拆开一观，你将亲眼看见自己抵达澄明未来的模样。”`;
    packs = [
      {
        celebrityName: '王阳明',
        celebrityCategory: '古人先贤',
        celebrityEraAndRole: '明代心学集大成者 · 立德立功立言“真三不朽”圣人',
        avatarBadge: '心学',
        accentTheme: 'gold',
        matchReason: '阳明先生龙场悟道，于绝境中开辟“此心光明、知行合一”大境界，最能破除你的焦虑迷茫，直抵内外通达。',
        packName: '「此心光明 · 知行合一破局礼包」',
        packTagline: '在事上磨炼心性，一念看清主线便果断落子，万般内耗迎刃而解',
        futureHeadline: '一年后的你：内心如磐石般笃定澄明，手头事业与家宅皆步入顺境',
        futureVision: `再看今日所祈「${shortWish}」，一年后的你早已跳出了“想太多、做太少”的泥沼。遇到风浪与是非，你不再整夜反刍焦虑，而是当场定下下一步行动、做完即放下；正因心力高度凝聚，曾卡住你的难关逐一松动瓦解，身边贵人与顺缘不请自来。`,
        milestones: [
          { stage: '30天 · 事上磨练', scene: '斩断80%无意义精神内耗，把困扰拆成今天就能落地的3件小事' },
          { stage: '90天 · 破山中贼', scene: '行事果决稳健，核心目标取得实质进展，内心重归安宁自信' },
          { stage: '1年后 · 万事顺遂', scene: '知行合一成为本能，事业顺达、家宅平安，活出通透大格局' },
        ],
        celebrityQuote: '你未看此花时，此花与汝心同归于寂；知是行的主意，行是知的功夫，知行合一。',
        keywords: [
          { word: '知行合一', insight: '想到好主意的5分钟内必须迈出最小第一步，行动是治愈焦虑唯一的药' },
          { word: '事上磨练', insight: '不逃避麻烦事，每一次棘手挑战都是升级心智与福报的垫脚石' },
          { word: '不动心定力', insight: '毁誉得失不过浮云，守住良知与长期目标便立于不败之地' },
        ],
        keyProducts: [
          { name: '《传习录》精读札记 + 每日“三件要事”行动卡', type: 'Key Product · 破迷心法', usage: '每天清晨只锁定最重要的3件事，做完即是圆满一天' },
          { name: '晚间10分钟“吾日三省”复盘清单', type: 'Key Product · 心力提纯', usage: '睡前清空大脑缓存，放下已发生之事，轻装迎接明日' },
        ],
        essentialGoods: [
          {
            name: '手工紫光檀/小叶紫檀108颗佛珠手串',
            category: '重要商品 · 定心法器',
            whyNeeded: '心浮气躁或临大事决策前轻捻数珠深呼吸，瞬间收摄散乱心神',
            searchQuery: '小叶紫檀108颗佛珠手串 文玩静心禅意礼盒',
          },
          {
            name: '硬皮巴川纸五年日记本（每日几行见证蜕变）',
            category: '重要商品 · 岁月见证册',
            whyNeeded: '每天三分钟写下善念与行动进展，看见自己一步步把愿望活成现实',
            searchQuery: '五年日记本精装巴川纸 人生记录手账本',
          },
          {
            name: '中式禅意黄铜镇纸与狼毫抄经小楷笔套装',
            category: '重要商品 · 静气案头宝',
            whyNeeded: '烦乱时静坐抄写十行心经或目标箴言，笔尖落处杂念全消',
            searchQuery: '心经抄经本毛笔套装 黄铜镇纸书房静心礼盒',
          },
        ],
      },
      {
        celebrityName: '史蒂夫·乔布斯 (Steve Jobs)',
        celebrityCategory: '传奇企业家',
        celebrityEraAndRole: '苹果公司联合创始人 · 禅宗极简主义与改变世界的产品哲学家',
        avatarBadge: '极简',
        accentTheme: 'azure',
        matchReason: '乔布斯一生受禅宗启发，擅长砍掉90%噪音只把一件事做到极致惊艳，助你在复杂局面中实现华丽逆袭。',
        packName: '「禅意极简 · 聚焦逆袭礼包」',
        packTagline: '勇敢对99件次要之事说不，把全部能量聚焦在改变命运的那一件事上',
        futureHeadline: '一年后的你：生活与工作干净利落，凭代表性突破开启全新人生赛道',
        futureVision: `围绕「${shortWish}」，一年后的你彻底清理了消耗你的无效社交、冗杂杂务与犹豫不决。你的桌面、日程与目标极度清爽，你倾注心血打磨的核心事业/人生计划结出了令人惊艳的果实，回望来路，每一个过去的脚印都完美串联成今日的成功。`,
        milestones: [
          { stage: '30天 · 断舍离降噪', scene: '清理物理环境与无效负担，明确未来一年唯一最重要的北极星目标' },
          { stage: '90天 · 深度创造', scene: '每天留出3小时无打扰创造时段，关键成果初现锋芒' },
          { stage: '1年后 · 连点成线', scene: '核心心愿漂亮落地，拥有极高辨识度的人生作品与自由度' },
        ],
        celebrityQuote: '专注意味着对你必须拒绝的另外一百个好点子说“不”；追随内心与直觉，它们早已知道你想成为谁。',
        keywords: [
          { word: '极简减法 (Simplicity)', insight: '当人生卡住时不是加更多任务，而是果断砍掉不重要的80%' },
          { word: '信噪比思维', insight: '每天起床先抓真正的“信号”，绝不把黄金精力浪费在“噪音”上' },
          { word: '连点成线 (Connecting Dots)', insight: '相信当下的每一步深耕，未来回头看都会串成命运的奖赏' },
        ],
        keyProducts: [
          { name: '《史蒂夫·乔布斯传》+ 80/20极简目标过滤表', type: 'Key Product · 聚焦手术刀', usage: '一眼识别真正能撬动人生跃迁的20%关键杠杆' },
          { name: '零干扰极简数字桌面与深度工作SOP', type: 'Key Product · 创造力容器', usage: '让电脑与手机从娱乐黑洞变回纯粹锋利的创造工具' },
        ],
        essentialGoods: [
          {
            name: '极简铝合金立式笔记本支架与无线机械键盘',
            category: '重要商品 · 极简创造台',
            whyNeeded: '打造干净利落的桌面美学与敲击手感，一坐下来就充满创造欲',
            searchQuery: '铝合金笔记本立式支架 极简无线矮轴机械键盘',
          },
          {
            name: '主动降噪真无线入耳式耳机',
            category: '重要商品 · 随身静修室',
            whyNeeded: '散步思考或通勤途中隔绝嘈杂，随时捕捉直觉与关键决策灵感',
            searchQuery: '旗舰主动降噪蓝牙耳机 通勤专注无线耳机',
          },
          {
            name: '便携意式胶囊/手冲精品咖啡器具套装',
            category: '重要商品 · 晨间启动器',
            whyNeeded: '用一杯醇香黑咖啡开启清晨黄金创造时刻，唤醒敏锐直觉',
            searchQuery: '精品手冲咖啡壶套装 家用极简咖啡器具礼盒',
          },
        ],
      },
      {
        celebrityName: '宫崎骏',
        celebrityCategory: '宗师巨匠',
        celebrityEraAndRole: '世界动画电影大师 · 温柔治愈系长期主义匠人',
        avatarBadge: '匠心',
        accentTheme: 'jade',
        matchReason: '宫崎骏以数十年如一日的温暖手绘与不疾不徐的匠心治愈亿万人，指引你在热爱与耐心中收获稳稳的幸福。',
        packName: '「温柔匠心 · 春暖花开顺遂礼包」',
        packTagline: '不慌不忙日拱一卒，守护心底纯真善意，岁月自会厚待笃行之人',
        futureHeadline: '一年后的你：远离浮躁是非，在踏实耕耘中迎来了春暖花开的顺遂人生',
        futureVision: `关于你许下的「${shortWish}」，一年后的你没有被世俗的催促打乱阵脚。你每天按时坐在整洁桌前推进一点点，下班后好好做饭、散步看云；不知不觉间，你积累的实力与口碑已为你推开理想之门，家人安康喜乐，心中满是踏实与慈悲。`,
        milestones: [
          { stage: '30天 · 重建生活秩序', scene: '找回规律三餐与每日固定2小时深耕节奏，焦躁感悄然消融' },
          { stage: '90天 · 厚积渐显', scene: '作品、本领或福报如春笋破土，周围善缘与正向反馈越来越多' },
          { stage: '1年后 · 所愿皆成', scene: '平安顺遂，在温暖有爱的节奏里稳稳抵达心之所向' },
        ],
        celebrityQuote: '起风了，唯有努力生存；重要的事情往往都很简单，只要每天认真把眼前这一笔涂好。',
        keywords: [
          { word: '日拱一卒匠心', insight: '不求一日暴富或速成，每天稳稳前进1%，一年后便是惊人蜕变' },
          { word: '守护生活实感', insight: '认真做一顿饭、种一盆绿植，接地气的生活最能滋养好运气' },
          { word: '远离是非磁场', insight: '对消耗你的人事物温和退避，把时间留给善良美好的人' },
        ],
        keyProducts: [
          { name: '每日微习惯打卡画格表（365格蓄力图）', type: 'Key Product · 复利可视化', usage: '看着涂满的格子一天天连成片，获得踏实而强大的掌控感' },
          { name: '久石让治愈交响乐集 + 周末自然散步指南', type: 'Key Product · 心灵甘露', usage: '随时为疲惫心灵充能，保持清澈温暖的感知力' },
        ],
        essentialGoods: [
          {
            name: '桌面微景观苔藓绿植生态瓶（附暖光灯盖）',
            category: '重要商品 · 治愈绿洲',
            whyNeeded: '工作学习疲惫时抬眼望见一抹生机盎然的翠绿，心境瞬间柔和安宁',
            searchQuery: '桌面苔藓微景观生态瓶 带灯治愈系绿植摆件',
          },
          {
            name: '日本进口顺滑速干彩色手账笔与方格笔记本',
            category: '重要商品 · 匠心记录本',
            whyNeeded: '把愿望拆成一页页手绘清单与日常随笔，一笔一划皆是修行',
            searchQuery: '方格手账笔记本套装 顺滑速干中性笔礼盒',
          },
          {
            name: '纯棉华夫格四季亲肤居家盖毯',
            category: '重要商品 · 温暖包裹感',
            whyNeeded: '午休阅读或夜晚静坐时披在肩头，给身心一份踏实柔和的守护',
            searchQuery: '纯棉华夫格沙发盖毯 居家午睡亲肤休闲毯',
          },
        ],
      },
    ];
  }

  const now = Date.now();
  return {
    id: `manif_${now}_${Math.random().toString(36).slice(2, 7)}`,
    hallId: hall.id,
    hallName: hall.name,
    deityName: hall.deityName,
    wishText: cleanWish,
    deityBlessing,
    usedMode: 'offline',
    fallbackReason,
    createdAt: now,
    packs: packs.map((p, idx) => ({
      ...p,
      id: `pack_${now}_${idx}_${Math.random().toString(36).slice(2, 6)}`,
    })),
  };
}

export async function generateDeityFuturePacks(
  settings: AISettings,
  input: GenerateFuturePackInput,
): Promise<DeityFutureManifestation> {
  const curatedFallback = buildCuratedFutureManifestation(input);

  if (!isLiveAIConfigured(settings)) {
    await new Promise((r) => setTimeout(r, 550));
    return curatedFallback;
  }

  const systemPrompt = buildFuturePackSystemPrompt(input);
  const userPrompt = `香客在【${input.hall.name}】向【${input.hall.deityName}】虔诚许愿：“${input.wishText.trim()}”。请依据该愿望生成神佛开示与3位不同类型名人（古人、企业家、明星/巨匠）的未来命运礼包 JSON。`;

  try {
    const rawText = await invokeConfiguredLLM(settings, systemPrompt, [], userPrompt, {
      jsonMode: true,
      maxTokens: 2200,
      temperature: 0.82,
      timeoutMs: 25000,
    });

    const parsed = extractAndParseJSON(rawText);
    if (!parsed || !Array.isArray(parsed.packs) || parsed.packs.length === 0) {
      throw new Error('返回礼包格式不完整');
    }

    const normalizedPacks = parsed.packs
      .slice(0, 4)
      .map((item, idx) => normalizePack(item, idx, curatedFallback.packs[idx % curatedFallback.packs.length]));

    while (normalizedPacks.length < 3) {
      const idx = normalizedPacks.length;
      normalizedPacks.push(curatedFallback.packs[idx % curatedFallback.packs.length]);
    }

    const deityBlessing =
      typeof parsed.deityBlessing === 'string' && parsed.deityBlessing.trim().length > 10
        ? parsed.deityBlessing.trim()
        : curatedFallback.deityBlessing;

    return {
      ...curatedFallback,
      deityBlessing,
      usedMode: 'ai',
      fallbackReason: undefined,
      packs: normalizedPacks,
    };
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    return {
      ...curatedFallback,
      usedMode: 'offline',
      fallbackReason: msg,
    };
  }
}
