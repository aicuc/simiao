import type { HallId } from './halls';

export type FortuneGrade = '上上签' | '上签' | '中平签' | '下签转吉';

export interface FortuneSlip {
  id: string;
  numberLabel: string;
  grade: FortuneGrade;
  title: string;
  poem: [string, string, string, string];
  meaning: string;
  advice: string;
  hallFocus: HallId | 'all';
}

export const FORTUNE_SLIPS: FortuneSlip[] = [
  // 大雄宝殿 / 通用
  {
    id: 'dx-1',
    numberLabel: '第一签',
    grade: '上上签',
    title: '青莲出尘',
    poem: ['云散长空明月现', '莲开静水暗香来', '莫愁前路多风雨', '自有清风拂尘埃'],
    meaning: '阴霾散尽，光明自现。过去所受的委屈与奔波，正在化作接下来的厚积薄发。',
    advice: '保持初心与定力，近期适合推进积压已久的重要决定，贵人在不远处相迎。',
    hallFocus: 'daxiong',
  },
  {
    id: 'dx-2',
    numberLabel: '第七签',
    grade: '上签',
    title: '古刹闻钟',
    poem: ['晨钟暮鼓醒迷津', '行善积福自安身', '静守云开见日出', '一门清吉满庭春'],
    meaning: '心静则明，顺势而为。一切都在悄然好转之中，不必急于一时争抢。',
    advice: '多行小善、稳固作息，与家人柔和沟通，近期可得安心平稳之喜。',
    hallFocus: 'daxiong',
  },
  {
    id: 'dx-3',
    numberLabel: '第十八签',
    grade: '中平签',
    title: '修竹耐寒',
    poem: ['翠竹虽瘦骨自坚', '风霜雨雪亦安然', '莫因小挫生退意', '蓄力待时胜前贤'],
    meaning: '眼下虽略有阻滞，却是打牢根基、磨练心性的关键时期，切忌浮躁改道。',
    advice: '守好手头之事，少议他人是非，耐心熬过一段平淡期，自有转机。',
    hallFocus: 'daxiong',
  },
  {
    id: 'dx-4',
    numberLabel: '第三十二签',
    grade: '下签转吉',
    title: '枯木逢春',
    poem: ['莫道寒冬枝叶零', '地底潜流已初醒', '舍去旧累轻装去', '待到春风万里青'],
    meaning: '旧局将尽、新机待萌。若某些执念或消耗让你疲惫，正是顺势放手、及时止损之象。',
    advice: '整理生活与人际断舍离，勿冒险投机，退一步便是海阔天空的转吉起点。',
    hallFocus: 'daxiong',
  },

  // 财神殿
  {
    id: 'cs-1',
    numberLabel: '第八签',
    grade: '上上签',
    title: '金鳞化龙',
    poem: ['春雷一声震九霄', '金鳞跃水浪花高', '财源恰似江河涌', '德厚福深自逍遥'],
    meaning: '财运大旺，正财稳固且有意外良机敲门，长期投入的项目或技能开始兑现回报。',
    advice: '大胆而审慎地把握眼前的合作机会，记得分利与感恩，财气方能长聚不散。',
    hallFocus: 'caishen',
  },
  {
    id: 'cs-2',
    numberLabel: '第十六签',
    grade: '上签',
    title: '聚宝归源',
    poem: ['东西南北皆通途', '积沙成塔入宝库', '但凭勤谨生奇效', '日进斗金喜气足'],
    meaning: '事业脉络逐渐打通，小财不断、积少成多，正财尤胜偏财。',
    advice: '专注核心主业与现金流管理，远离虚浮高风险诱惑，脚踏实地必见丰收。',
    hallFocus: 'caishen',
  },
  {
    id: 'cs-3',
    numberLabel: '第二十五签',
    grade: '中平签',
    title: '耕耘待秋',
    poem: ['春耕夏耘汗未干', '秋收尚须耐微寒', '财帛稳守防轻信', '细水长流保平安'],
    meaning: '财运平稳有余而暴发不足，切忌听信他人画饼、盲目借贷或冲动投资。',
    advice: '开源之外重节流，盘点自身资源与可复用技能，稳步积累即是赢家。',
    hallFocus: 'caishen',
  },
  {
    id: 'cs-4',
    numberLabel: '第四十一签',
    grade: '下签转吉',
    title: '守库避风',
    poem: ['风起波涛暂泊舟', '莫贪远饵入急流', '收帆敛翼蓄元气', '风定海平再逐利'],
    meaning: '近期忌大额冒险或合伙盲从，守住现有积蓄即是最大的生财之道。',
    advice: '暂缓高风险决定，核查合同细节，多沉淀专业能力，静候下一波顺风期。',
    hallFocus: 'caishen',
  },

  // 药师殿
  {
    id: 'ys-1',
    numberLabel: '第十二签',
    grade: '上上签',
    title: '琉璃净光',
    poem: ['东方琉璃照夜明', '沉疴渐去体轻盈', '夜来好梦无惊扰', '福寿康宁百病平'],
    meaning: '吉祥安泰之兆！无论是自身调养还是为亲友祈康，皆有向愈安稳的吉祥气场。',
    advice: '保持轻松愉悦的心境，规律睡眠饮食，遵从医嘱调理，身安则万事顺遂。',
    hallFocus: 'yaoshi',
  },
  {
    id: 'ys-2',
    numberLabel: '第二十一签',
    grade: '上签',
    title: '甘霖润肺',
    poem: ['一盏长明照病床', '青囊良方伴安康', '莫忧小恙伤心神', '笑口常开寿自长'],
    meaning: '微恙不足挂齿，情绪的舒缓正是身体恢复的第一味良药。',
    advice: '少熬夜、少思虑过度，多晒太阳与温和散步，家宅之中和气生祥。',
    hallFocus: 'yaoshi',
  },
  {
    id: 'ys-3',
    numberLabel: '第三十六签',
    grade: '中平签',
    title: '静养回元',
    poem: ['连日奔波气血微', '山泉一掬洗尘累', '今朝若肯歇片刻', '胜却千金补药归'],
    meaning: '身体已在提醒你放慢节奏，不必硬撑每一件事。',
    advice: '推掉不必要的消耗与应酬，按时体检，把照顾好自己当作首要修行。',
    hallFocus: 'yaoshi',
  },

  // 文殊殿
  {
    id: 'ws-1',
    numberLabel: '第三签',
    grade: '上上签',
    title: '慧剑破云',
    poem: ['十年寒窗一朝明', '文殊慧剑断疑云', '下笔如有神灵助', '金榜题名万里晴'],
    meaning: '文思泉涌，考运极佳！此前困扰你的难点将豁然开朗，考场/答辩极易发挥超常。',
    advice: '按计划复盘核心真题，考前保持充足睡眠与平常心，定能不负多年耕耘。',
    hallFocus: 'wenshu',
  },
  {
    id: 'ws-2',
    numberLabel: '第十四签',
    grade: '上签',
    title: '青莲开悟',
    poem: ['书山有路静心登', '一灯如豆照三更', '莫问他山风景好', '深耕自得满怀金'],
    meaning: '灵感与理解力正在稳步提升，适合攻克难啃的书籍、技术或研究课题。',
    advice: '屏蔽外界噪音，每天专注攻克一个具体小专题，效率将倍增。',
    hallFocus: 'wenshu',
  },
  {
    id: 'ws-3',
    numberLabel: '第二十九签',
    grade: '中平签',
    title: '磨砚成墨',
    poem: ['急墨难成字字真', '慢磨方见松烟香', '疑难处里勤求问', '步步踏实免慌张'],
    meaning: '目前略感吃力实属正常，并非天赋不足，而是方法与节奏尚可微调。',
    advice: '梳理错题与盲区，虚心向师友请教，戒掉熬夜低效刷题，转稳则通。',
    hallFocus: 'wenshu',
  },

  // 观音阁
  {
    id: 'gy-1',
    numberLabel: '第六签',
    grade: '上上签',
    title: '杨柳春风',
    poem: ['柳丝拂水泛清波', '甘露洒处喜事多', '两心相印情意长', '花好月圆唱欢歌'],
    meaning: '慈悲加持，心愿可期！情感和合、人际舒心，久盼之事将迎来温和美好的回应。',
    advice: '以真诚与温柔相待，主动传递善意与关心，美好的缘分正悄然靠近。',
    hallFocus: 'guanyin',
  },
  {
    id: 'gy-2',
    numberLabel: '第十九签',
    grade: '上签',
    title: '月印千江',
    poem: ['千江有水千江月', '万里无云万里天', '心诚自感慈悲意', '久旱逢霖润良田'],
    meaning: '你深埋心底的祈愿已被倾听。看似迟迟未动之事，其实已在暗中铺排转圜。',
    advice: '不必反复内耗怀疑，先让自己活得舒展自在，好消息常在不经意间抵达。',
    hallFocus: 'guanyin',
  },
  {
    id: 'gy-3',
    numberLabel: '第二十七签',
    grade: '中平签',
    title: '慈心解结',
    poem: ['心结原是手中丝', '急扯偏生百般迟', '退后一步柔声语', '春冰消融自有时'],
    meaning: '人际或感情上的隔阂需要柔和化解，硬碰硬只会增添彼此疲惫。',
    advice: '先照顾好自己的情绪边界，给彼此留一点呼吸空间，真相与善意会慢慢显现。',
    hallFocus: 'guanyin',
  },
];

export function drawFortuneForHall(hallId: HallId): FortuneSlip {
  const pool = FORTUNE_SLIPS.filter((s) => s.hallFocus === hallId || s.hallFocus === 'all');
  const candidates = pool.length > 0 ? pool : FORTUNE_SLIPS;
  const idx = Math.floor(Math.random() * candidates.length);
  return candidates[idx];
}
