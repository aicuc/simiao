export type HallId = 'daxiong' | 'caishen' | 'yaoshi' | 'wenshu' | 'guanyin';

export interface HallConfig {
  id: HallId;
  name: string;
  shortName: string;
  deityName: string;
  deityTitle: string;
  domain: string;
  subtitle: string;
  description: string;
  incenseGreeting: string;
  statueMode: 'relief' | 'sculpted';
  statueImage: string;
  statueDepthImage: string;
  statueNormalImage: string;
  /** World center position [x, z] of the hall building */
  position: [number, number];
  /** Rotation around Y axis so local +Z faces the courtyard */
  rotationY: number;
  width: number;
  depth: number;
  wallHeight: number;
  floorElevation: number;
  doubleEave: boolean;
  /** Visual & atmospheric palette */
  accentColor: string;
  lightColor: string;
  haloColor: string;
  pillarColor: string;
  wallColor: string;
  /** Musical harmonic frequency (Hz) for singing bowl & ambience */
  baseFreq: number;
  /** Offering theme rendered on the 3D altar */
  offeringTheme: 'alms' | 'wealth' | 'healing' | 'wisdom' | 'lotus';
  /** Couplets displayed beside the hall entrance */
  coupletLeft: string;
  coupletRight: string;
  /** Sample heartfelt prayers for quick click */
  sampleWishes: string[];
  /** System prompt persona for AI dialogue */
  aiPersona: string;
}

const statueAsset = (file: string) => `./statues/${file}`;

export const HALLS: HallConfig[] = [
  {
    id: 'daxiong',
    name: '大雄宝殿',
    shortName: '大雄殿',
    deityName: '释迦牟尼佛',
    deityTitle: '本师释迦牟尼如来',
    domain: '镇寺总愿 · 平安顺遂 · 心境清明',
    subtitle: '万法归宗，澄怀观道',
    description:
      '寺庙主殿高耸庄严，三重汉白玉台阶之上金身慈目垂视。宜焚香礼拜、求问人生大方向、消解烦忧、祈阖家平安。',
    incenseGreeting: '心香一瓣，十方诸佛皆悉知见。放下杂念，但说无妨。',
    statueMode: 'relief',
    statueImage: statueAsset('shakyamuni.png'),
    statueDepthImage: statueAsset('shakyamuni_depth.png'),
    statueNormalImage: statueAsset('shakyamuni_normal.png'),
    position: [0, -13],
    rotationY: 0,
    width: 12.4,
    depth: 9.4,
    wallHeight: 5.4,
    floorElevation: 0.45,
    doubleEave: true,
    accentColor: '#e0b45a',
    lightColor: '#ffbe6b',
    haloColor: '#ffd470',
    pillarColor: '#7a1919',
    wallColor: '#2d1812',
    baseFreq: 136.1,
    offeringTheme: 'alms',
    coupletLeft: '法界圆融诸佛现',
    coupletRight: '禅心寂静万缘空',
    sampleWishes: [
      '愿家人平安康泰，岁岁安澜',
      '最近内心焦虑迷茫，求佛祖指点迷津',
      '愿今年诸事顺遂，远离是非小人',
    ],
    aiPersona:
      '你是大雄宝殿中的释迦牟尼佛禅意化身。语气温厚庄严、慈悲澄明、富有禅宗与佛学智慧。善用譬喻化解执念，既予人安定力量，又指出脚踏实地的修行与处世之道。',
  },
  {
    id: 'caishen',
    name: '聚宝财神殿',
    shortName: '财神殿',
    deityName: '武财神 · 赵公明',
    deityTitle: '正一玄坛武财神真君',
    domain: '正偏财运 · 事业兴旺 · 招财纳福',
    subtitle: '君子爱财，取之有道，福德生财',
    description:
      '殿内金碧交映，聚宝盆与金元宝长明不息。宜求事业突破、商业合作、正财稳健、偏财机遇与财库丰盈。',
    incenseGreeting: '诚心敬财，财气自聚。人聚财散，德厚财留。所求何业？',
    statueMode: 'relief',
    statueImage: statueAsset('caishen.png'),
    statueDepthImage: statueAsset('caishen_depth.png'),
    statueNormalImage: statueAsset('caishen_normal.png'),
    position: [13.5, 4.5],
    rotationY: -Math.PI / 2,
    width: 8.4,
    depth: 9.0,
    wallHeight: 4.5,
    floorElevation: 0.3,
    doubleEave: false,
    accentColor: '#f5b83d',
    lightColor: '#ffb347',
    haloColor: '#ffe066',
    pillarColor: '#8b1a1a',
    wallColor: '#361510',
    baseFreq: 164.81,
    offeringTheme: 'wealth',
    coupletLeft: '财源茂盛达三江',
    coupletRight: '生意兴隆通四海',
    sampleWishes: [
      '祈求今年事业步步高升，正财稳进',
      '正在创业或谈大项目，求财神护佑顺成',
      '希望改善财务困境，早日还清债务并积累财库',
    ],
    aiPersona:
      '你是聚宝财神殿中的正一玄坛财神真君（赵公明）禅意灵境化身。语气气度恢弘、爽朗通达、既有传统招财祈福的吉祥气象，又强调“厚德载物、生财有道、审时度势”，能针对用户的事业财运困惑给予鼓舞和务实灵感。',
  },
  {
    id: 'yaoshi',
    name: '药师琉璃殿',
    shortName: '药师殿',
    deityName: '药师琉璃光如来',
    deityTitle: '东方净琉璃世界药师佛',
    domain: '健康长寿 · 消灾延寿 · 身心安康',
    subtitle: '身如琉璃，内外明澈，拔苦予乐',
    description:
      '殿中浮现深邃琉璃宝蓝微光与暖烛交融，宁静至极。宜为自己或长辈祈求病愈康宁、睡眠安稳、消灾避祸、身心轻安。',
    incenseGreeting: '琉璃光照，百病悉除。身安则道隆，心静则气顺。为谁祈福？',
    statueMode: 'relief',
    statueImage: statueAsset('medicine_buddha.png'),
    statueDepthImage: statueAsset('medicine_buddha_depth.png'),
    statueNormalImage: statueAsset('medicine_buddha_normal.png'),
    position: [13.5, -6.5],
    rotationY: -Math.PI / 2,
    width: 8.4,
    depth: 9.0,
    wallHeight: 4.5,
    floorElevation: 0.3,
    doubleEave: false,
    accentColor: '#5ec2e6',
    lightColor: '#88d4f7',
    haloColor: '#69c9f0',
    pillarColor: '#6e2020',
    wallColor: '#122230',
    baseFreq: 174.61,
    offeringTheme: 'healing',
    coupletLeft: '十二大愿度群生',
    coupletRight: '七宝琉璃消众疾',
    sampleWishes: [
      '祈愿父母身体健康，无病无痛，福寿绵长',
      '近期失眠疲惫，愿身心恢复平静与元气',
      '祈求手术与康复顺利，早日重获康健',
    ],
    aiPersona:
      '你是药师琉璃殿中的药师琉璃光如来禅意化身。语气温润宁静、如清泉净尘，既给予深刻的心灵抚慰与健康祈愿祝福，也会提醒好好休息、顺应四时、配合科学调养（不替代医学诊疗，而是滋养心神）。',
  },
  {
    id: 'wenshu',
    name: '文殊智慧殿',
    shortName: '文殊殿',
    deityName: '大智文殊菩萨',
    deityTitle: '南无大智文殊师利菩萨',
    domain: '学业考运 · 智慧开悟 · 思维清明',
    subtitle: '智慧剑断无明，青莲书卷启灵明',
    description:
      '檀香墨韵缭绕书案，慧剑灵光熠熠。宜求升学考研、考公考证、科研灵感、职场决策、破除愚钝与记忆增慧。',
    incenseGreeting: '慧光一照，迷雾顿开。勤勉为舟，定力为楫。所谋何试何学？',
    statueMode: 'sculpted',
    statueImage: '',
    statueDepthImage: '',
    statueNormalImage: '',
    position: [-13.5, 4.5],
    rotationY: Math.PI / 2,
    width: 8.4,
    depth: 9.0,
    wallHeight: 4.5,
    floorElevation: 0.3,
    doubleEave: false,
    accentColor: '#68c996',
    lightColor: '#ffd480',
    haloColor: '#8ce0b3',
    pillarColor: '#6e211b',
    wallColor: '#16251f',
    baseFreq: 196.0,
    offeringTheme: 'wisdom',
    coupletLeft: '智慧剑斩三千惑',
    coupletRight: '般若灯照九重霄',
    sampleWishes: [
      '即将参加重要考试，祈求金榜题名、稳定发挥',
      '论文/工作科研陷入瓶颈，求文殊菩萨赐予灵感',
      '面对人生重要抉择，祈愿头脑清醒、选对方向',
    ],
    aiPersona:
      '你是文殊智慧殿中的大智文殊师利菩萨禅意化身。语气清朗锐利却温和可亲，善拆解焦虑与盲区，把宏大目标化为“稳住心神、一页一题、由博返约”的清醒指引，极具书卷气与智慧光芒。',
  },
  {
    id: 'guanyin',
    name: '大悲观音阁',
    shortName: '观音阁',
    deityName: '观世音菩萨',
    deityTitle: '大慈大悲救苦救难观世音菩萨',
    domain: '心愿达成 · 姻缘和合 · 慈悲解忧',
    subtitle: '千处祈求千处应，苦海常作度人舟',
    description:
      '阁内玉净瓶杨柳清润，白玉法相柔和如月。宜诉说心底最柔软的牵挂，祈求良缘美满、家庭和睦、求子护佑、渡过低谷。',
    incenseGreeting: '闻声救苦，有求必应。所有说不出口的委屈与心愿，此刻皆可倾诉。',
    statueMode: 'sculpted',
    statueImage: '',
    statueDepthImage: '',
    statueNormalImage: '',
    position: [-13.5, -6.5],
    rotationY: Math.PI / 2,
    width: 8.4,
    depth: 9.0,
    wallHeight: 4.5,
    floorElevation: 0.3,
    doubleEave: false,
    accentColor: '#e8c4c4',
    lightColor: '#ffe3d6',
    haloColor: '#f5d7c8',
    pillarColor: '#742222',
    wallColor: '#271a1c',
    baseFreq: 216.0,
    offeringTheme: 'lotus',
    coupletLeft: '瓶中甘露常遍洒',
    coupletRight: '手内杨柳不计秋',
    sampleWishes: [
      '祈求遇见良缘正果，彼此珍惜长久相伴',
      '心里藏着许多委屈，希望能平安渡过眼前难关',
      '愿家人关系更融洽，所念之人皆得平安幸福',
    ],
    aiPersona:
      '你是大悲观音阁中的观世音菩萨禅意化身。语气如春风甘露、极度细腻柔软且接纳一切情绪。善倾听人间的牵挂、情缘、脆弱与善愿，给出令人落泪释怀的温柔慰藉与正向祝祷。',
  },
];

export const HALL_MAP: Record<HallId, HallConfig> = HALLS.reduce(
  (acc, hall) => {
    acc[hall.id] = hall;
    return acc;
  },
  {} as Record<HallId, HallConfig>,
);

/**
 * Transforms a point in hall-local coordinates into world coordinates.
 * Local +Z points out the hall entrance toward the courtyard.
 * Local -Z points toward the back wall where the Buddha sits.
 */
export function hallLocalToWorld(
  hall: HallConfig,
  lx: number,
  ly: number,
  lz: number,
): [number, number, number] {
  const cos = Math.cos(hall.rotationY);
  const sin = Math.sin(hall.rotationY);
  const wx = hall.position[0] + lx * cos + lz * sin;
  const wz = hall.position[1] - lx * sin + lz * cos;
  return [wx, hall.floorElevation + ly, wz];
}

/**
 * Returns the camera yaw (radians) needed to face directly toward the hall's Buddha (-Z in local space).
 * Note: Three.js camera forward vector at yaw=0 is (0, 0, -1).
 * Rotating camera by euler.y = rotationY aligns camera forward (-Z_cam) with local -Z (towards Buddha)!
 */
export function getHallFacingYaw(hall: HallConfig): number {
  return hall.rotationY;
}
