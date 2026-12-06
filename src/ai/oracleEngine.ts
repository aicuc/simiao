import type { HallConfig } from '../data/halls';
import type { FortuneSlip } from '../data/fortunes';

export type AIProviderType = 'cloud_free' | 'deepseek' | 'openai' | 'gemini' | 'custom' | 'offline';

export interface AISettings {
  provider: AIProviderType;
  apiKey: string;
  baseUrl: string;
  model: string;
  /** Set true once user manually saves AI settings so default migrations preserve user choice */
  userConfigured?: boolean;
}

export interface OracleMessage {
  role: 'user' | 'assistant';
  content: string;
  timestamp: number;
  manifestationId?: string;
}

export interface OracleContext {
  hall: HallConfig;
  hasIncense: boolean;
  isKneeling: boolean;
  meritCount: number;
  currentFortune: FortuneSlip | null;
  history: OracleMessage[];
}

export const DEFAULT_AI_SETTINGS: AISettings = {
  provider: 'cloud_free',
  apiKey: '',
  baseUrl: 'https://text.pollinations.ai/openai',
  model: 'openai',
};

export const AI_PROVIDER_PRESETS: Record<
  Exclude<AIProviderType, 'offline' | 'cloud_free'>,
  { label: string; baseUrl: string; defaultModel: string; placeholder: string }
> = {
  deepseek: {
    label: 'DeepSeek (自定义 Key)',
    baseUrl: 'https://api.deepseek.com/v1',
    defaultModel: 'deepseek-chat',
    placeholder: 'sk-...',
  },
  openai: {
    label: 'OpenAI',
    baseUrl: 'https://api.openai.com/v1',
    defaultModel: 'gpt-4o-mini',
    placeholder: 'sk-...',
  },
  gemini: {
    label: 'Google Gemini',
    baseUrl: 'https://generativelanguage.googleapis.com/v1beta',
    defaultModel: 'gemini-2.5-flash',
    placeholder: 'AIza...',
  },
  custom: {
    label: '自定义 OpenAI 兼容接口',
    baseUrl: 'https://api.openai.com/v1',
    defaultModel: 'gpt-4o-mini',
    placeholder: 'sk-...',
  },
};

export function isLiveAIConfigured(settings: AISettings): boolean {
  if (settings.provider === 'offline') return false;
  if (settings.provider === 'cloud_free') return true;
  return settings.apiKey.trim().length > 6;
}

export function getAIModeBadgeText(settings: AISettings): string {
  if (settings.provider === 'cloud_free') return '云端 AI 灵境（实时）';
  if (settings.provider === 'offline') return '本地禅意引擎';
  if (settings.apiKey.trim().length > 6) return `${settings.provider.toUpperCase()} 灵境`;
  return '本地禅意引擎';
}

function buildSystemPrompt(ctx: OracleContext): string {
  const ritualStatus = [
    ctx.hasIncense ? '香客已在殿前敬奉三炷清香，青烟袅袅' : '香客尚未点香，直接合十敬礼',
    ctx.isKneeling ? '正虔诚跪于蒲团之上仰望礼拜' : '正立于佛龛之前垂首礼敬',
    `已累积功德 ${ctx.meritCount} 次`,
  ].join('；');

  const fortuneInfo = ctx.currentFortune
    ? `香客方才在殿前摇签筒求得【${ctx.currentFortune.numberLabel} · ${ctx.currentFortune.grade} · 《${ctx.currentFortune.title}》】，签诗曰：“${ctx.currentFortune.poem.join('，')}”。签意参考：${ctx.currentFortune.meaning}`
    : '香客尚未抽签，直接向神佛倾诉祈愿。';

  return `${ctx.hall.aiPersona}

当前殿堂：【${ctx.hall.name}】（主供奉：${ctx.hall.deityTitle}，主司：${ctx.hall.domain}）。
香客当下仪轨状态：${ritualStatus}。
灵签背景：${fortuneInfo}

回复要求：
1. 以所供奉神佛/菩萨的第一人称禅意法音回应（例如“善信”、“贫道/吾观汝心…”或温和佛语“善哉”），自然贴合本殿神佛的性格气质。
2. 若香客刚抽得灵签，请结合签诗意象与香客的具体心愿来细致解签点拨，不要生硬背诵。
3. 既要有寺院古刹的神圣仪式感与慈悲抚慰，也要给出1-2句接地气、能安定当下情绪或指明下一步行动的通透建议，也可顺带点拨古今贤达之智慧。
4. 篇幅控制在 140～280 字之间，分2-3小段排版清晰，结尾可附一句简短吉祥祝祷词（如“愿君心安，诸事顺遂”）。严禁输出 Markdown 标题或僵硬列表。`;
}

export interface CallLLMOptions {
  jsonMode?: boolean;
  maxTokens?: number;
  temperature?: number;
  timeoutMs?: number;
}

async function fetchWithTimeout(
  url: string,
  init: RequestInit,
  timeoutMs: number,
): Promise<Response> {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...init, signal: controller.signal });
  } finally {
    window.clearTimeout(timer);
  }
}

async function callCloudFree(
  systemPrompt: string,
  history: OracleMessage[],
  userText: string,
  options?: CallLLMOptions,
): Promise<string> {
  const messages = [
    { role: 'system', content: systemPrompt },
    ...history.slice(-4).map((m) => ({ role: m.role, content: m.content })),
    { role: 'user', content: userText },
  ];

  const bodyPayload: Record<string, unknown> = {
    model: 'openai',
    messages,
    temperature: options?.temperature ?? 0.78,
  };
  if (options?.jsonMode) {
    bodyPayload.response_format = { type: 'json_object' };
  }

  const resp = await fetchWithTimeout(
    'https://text.pollinations.ai/openai',
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(bodyPayload),
    },
    options?.timeoutMs ?? 24000,
  );

  if (!resp.ok) {
    const errText = await resp.text().catch(() => resp.statusText);
    throw new Error(`云端灵境繁忙 (${resp.status}): ${errText.slice(0, 120)}`);
  }

  const data = await resp.json();
  const reply = data?.choices?.[0]?.message?.content;
  if (!reply || typeof reply !== 'string') {
    throw new Error('云端模型未返回有效文本');
  }
  return reply.trim();
}

async function callOpenAICompatible(
  settings: AISettings,
  systemPrompt: string,
  history: OracleMessage[],
  userText: string,
  options?: CallLLMOptions,
): Promise<string> {
  const cleanBase = settings.baseUrl.replace(/\/+$/, '');
  const endpoint = cleanBase.endsWith('/chat/completions')
    ? cleanBase
    : `${cleanBase}/chat/completions`;

  const messages = [
    { role: 'system', content: systemPrompt },
    ...history.slice(-6).map((m) => ({ role: m.role, content: m.content })),
    { role: 'user', content: userText },
  ];

  const bodyPayload: Record<string, unknown> = {
    model: settings.model.trim() || 'deepseek-chat',
    messages,
    temperature: options?.temperature ?? 0.78,
    max_tokens: options?.maxTokens ?? 900,
  };
  if (options?.jsonMode) {
    bodyPayload.response_format = { type: 'json_object' };
  }

  const resp = await fetchWithTimeout(
    endpoint,
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${settings.apiKey.trim()}`,
      },
      body: JSON.stringify(bodyPayload),
    },
    options?.timeoutMs ?? 28000,
  );

  if (!resp.ok) {
    const errText = await resp.text().catch(() => resp.statusText);
    throw new Error(`API 请求失败 (${resp.status}): ${errText.slice(0, 180)}`);
  }

  const data = await resp.json();
  const reply = data?.choices?.[0]?.message?.content;
  if (!reply || typeof reply !== 'string') {
    throw new Error('模型未返回有效文本内容');
  }
  return reply.trim();
}

async function callGemini(
  settings: AISettings,
  systemPrompt: string,
  history: OracleMessage[],
  userText: string,
  options?: CallLLMOptions,
): Promise<string> {
  const cleanBase = settings.baseUrl.replace(/\/+$/, '');
  const model = settings.model.trim() || 'gemini-2.5-flash';
  const endpoint = `${cleanBase}/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(settings.apiKey.trim())}`;

  const contents = [
    ...history.slice(-6).map((m) => ({
      role: m.role === 'user' ? 'user' : 'model',
      parts: [{ text: m.content }],
    })),
    { role: 'user', parts: [{ text: userText }] },
  ];

  const generationConfig: Record<string, unknown> = {
    temperature: options?.temperature ?? 0.78,
    maxOutputTokens: options?.maxTokens ?? 1200,
  };
  if (options?.jsonMode) {
    generationConfig.responseMimeType = 'application/json';
  }

  const resp = await fetchWithTimeout(
    endpoint,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: systemPrompt }] },
        contents,
        generationConfig,
      }),
    },
    options?.timeoutMs ?? 28000,
  );

  if (!resp.ok) {
    const errText = await resp.text().catch(() => resp.statusText);
    throw new Error(`Gemini 请求失败 (${resp.status}): ${errText.slice(0, 180)}`);
  }

  const data = await resp.json();
  const reply = data?.candidates?.[0]?.content?.parts?.map((p: { text?: string }) => p.text ?? '').join('');
  if (!reply) {
    throw new Error('Gemini 未返回有效内容');
  }
  return reply.trim();
}

export async function invokeConfiguredLLM(
  settings: AISettings,
  systemPrompt: string,
  history: OracleMessage[],
  userText: string,
  options?: CallLLMOptions,
): Promise<string> {
  if (settings.provider === 'cloud_free') {
    return callCloudFree(systemPrompt, history, userText, options);
  }
  if (settings.provider === 'gemini') {
    return callGemini(settings, systemPrompt, history, userText, options);
  }
  return callOpenAICompatible(settings, systemPrompt, history, userText, options);
}

/**
 * Rich context-aware offline Zen & Blessing responder when offline mode is chosen or network fails.
 */
function generateOfflineZenResponse(ctx: OracleContext, userText: string): string {
  const text = userText.trim();
  const { hall, currentFortune, hasIncense, isKneeling } = ctx;

  const ritualLead = isKneeling && hasIncense
    ? '清香三炷已通云霄，见你虔诚跪于蒲团之上，这番心念吾已听清。'
    : hasIncense
      ? '炉中清香正袅，心诚则感应自至，且听一席静言。'
      : '既入此殿，便是缘分相逢。心中所念，不妨放下焦灼，慢慢道来。';

  const hasAnxiety = /焦虑|烦|累|难受|崩溃|绝望|怕|迷茫|压|失眠|痛|苦/.test(text);
  const hasCareerWealth = /财|钱|赚|工作|事业|创业|升职|加薪|项目|债务|生意|跳槽|副业/.test(text);
  const hasStudy = /考|学|研|公|论文|毕业|上岸|成绩|灵感|面试/.test(text);
  const hasHealth = /病|健康|康复|父母|长辈|手术|平安|身体|睡眠/.test(text);
  const hasLove = /姻缘|感情|爱|结婚|分手|复合|桃花|家庭|和合/.test(text);

  let coreWisdom = '';

  if (hall.id === 'caishen' || hasCareerWealth) {
    coreWisdom = hasAnxiety
      ? '财路如江河，偶有礁石回旋，不代表源头枯竭。眼前若资金或局势紧绷，先稳住现金与口碑，切忌病急乱投高险之局。把一桩小事做到让人信赖，财气自然回流。'
      : '求财贵在“顺势、守信、积厚”。正财如根深，偏财如花开；此刻宜盘点手头最拿手的本事，主动与有实干之气的伙伴结缘，戒骄戒躁，自有进账与贵人相扶。';
  } else if (hall.id === 'yaoshi' || hasHealth) {
    coreWisdom =
      '身心原本一体，忧思最耗元气。无论为己祈安还是代长辈祝寿，先求一份心神安顿——按时起居、温茶缓步、遵医调理，心宽一分则气血顺一分。药师琉璃光照处，灾障渐消，安康自生。';
  } else if (hall.id === 'wenshu' || hasStudy) {
    coreWisdom = hasAnxiety
      ? '临阵心慌，往往因把未来的整座高山背在今日肩上。以慧剑斩断杂念：合上手机，今日只攻克眼前那一章、那十道题。静水深流，临场自会笔下生风。'
      : '学海行舟，贵在日拱一卒、由博返约。把薄弱处拆成每日可完成的小功课，既要苦读，也莫忘留白睡眠让灵台清明。待功力圆融时，金榜题名水到渠成。';
  } else if (hall.id === 'guanyin' || hasLove) {
    coreWisdom = hasAnxiety
      ? '委屈与牵挂在心里压得久了，先抱抱那个尽力撑到现在的自己。有些缘分讲究火候，莫在急切里委屈了本心；你先舒展如兰，善缘与温柔便会循香而来。'
      : '慈悲待人，亦莫忘慈悲待己。无论是期盼良缘正果，还是愿家中和顺，多一份真诚倾听与柔和言语，少一分猜度试探，所念之人与事皆在春风化雨中渐渐圆融。';
  } else {
    coreWisdom = hasAnxiety
      ? '凡尘琐事如风过竹林，风来竹响，风去竹静，莫让别人的匆忙与过往的遗憾困住当下的心。退半步看全局，许多你以为过不去的坎，半年后再望不过一粒微尘。'
      : '万法唯心，当下安稳即是福田。不必向外求取惊天动地的征兆，照顾好一餐一饭、做好眼前手头之事，善念常存，路便会一步一步自己亮起来。';
  }

  const fortuneNote = currentFortune
    ? `\n\n再观你方才所得【${currentFortune.numberLabel} · ${currentFortune.grade}《${currentFortune.title}》】：“${currentFortune.poem[0]}，${currentFortune.poem[1]}。” ${currentFortune.meaning}${currentFortune.advice}`
    : '';

  const blessingClosing = {
    daxiong: '愿你心灯长明，所行皆坦途，岁岁平安。',
    caishen: '愿你财源通达四海，福德日增，事业兴隆。',
    yaoshi: '愿琉璃净光常护左右，身心轻安，福寿绵长。',
    wenshu: '愿慧光常照灵台，笔锋所至，所试皆捷。',
    guanyin: '愿杨柳甘露润泽心田，所念皆安，万事胜意。',
  }[hall.id];

  return `${ritualLead}\n\n${coreWisdom}${fortuneNote}\n\n${blessingClosing}`;
}

export async function askDeityOracle(
  settings: AISettings,
  ctx: OracleContext,
  userText: string,
): Promise<{ reply: string; usedMode: 'ai' | 'offline'; fallbackReason?: string }> {
  if (!isLiveAIConfigured(settings)) {
    await new Promise((r) => setTimeout(r, 420));
    return {
      reply: generateOfflineZenResponse(ctx, userText),
      usedMode: 'offline',
    };
  }

  const systemPrompt = buildSystemPrompt(ctx);

  try {
    const reply = await invokeConfiguredLLM(settings, systemPrompt, ctx.history, userText, {
      maxTokens: 750,
      timeoutMs: 22000,
    });
    return { reply, usedMode: 'ai' };
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    return {
      reply: generateOfflineZenResponse(ctx, userText),
      usedMode: 'offline',
      fallbackReason: msg,
    };
  }
}
