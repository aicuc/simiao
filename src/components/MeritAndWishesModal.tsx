import React, { useEffect, useState } from 'react';
import { X, Sparkles, ScrollText, Heart, Check, Gift, Star } from 'lucide-react';
import { AI_PROVIDER_PRESETS, type AISettings, type AIProviderType } from '../ai/oracleEngine';
import type { DeityFutureManifestation } from '../ai/futurePackEngine';
import type { DrawnFortuneRecord, WishPlaque } from '../state/templeStore';

interface MeritAndWishesModalProps {
  openTab: 'wishes' | 'fortunes' | 'ai' | null;
  meritCount: number;
  lanternCount?: number;
  wishes: WishPlaque[];
  fortunes: DrawnFortuneRecord[];
  aiSettings: AISettings;
  onChangeTab: (tab: 'wishes' | 'fortunes' | 'ai' | null) => void;
  onSaveAISettings: (settings: AISettings) => void;
  onOpenManifestation: (manifestation: DeityFutureManifestation) => void;
}

export const MeritAndWishesModal: React.FC<MeritAndWishesModalProps> = ({
  openTab,
  meritCount,
  lanternCount = 0,
  wishes,
  fortunes,
  aiSettings,
  onChangeTab,
  onSaveAISettings,
  onOpenManifestation,
}) => {
  const [draft, setDraft] = useState<AISettings>(aiSettings);
  const [savedToast, setSavedToast] = useState(false);

  useEffect(() => {
    setDraft(aiSettings);
  }, [aiSettings, openTab]);

  if (!openTab) return null;

  const handleProviderSelect = (provider: AIProviderType) => {
    if (provider === 'offline') {
      setDraft({ ...draft, provider: 'offline' });
    } else if (provider === 'cloud_free') {
      setDraft({
        ...draft,
        provider: 'cloud_free',
        baseUrl: 'https://text.pollinations.ai/openai',
        model: 'openai',
      });
    } else {
      const preset = AI_PROVIDER_PRESETS[provider];
      setDraft({
        ...draft,
        provider,
        baseUrl: preset.baseUrl,
        model: preset.defaultModel,
      });
    }
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    onSaveAISettings(draft);
    setSavedToast(true);
    window.setTimeout(() => setSavedToast(false), 1800);
  };

  return (
    <div className="pointer-events-auto fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
      <div className="zen-panel flex max-h-[85vh] w-full max-w-2xl flex-col overflow-hidden rounded-3xl text-[#f4ead5]">
        {/* Header & Tabs */}
        <div className="flex items-center justify-between border-b border-[#d4a548]/20 px-6 py-4">
          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={() => onChangeTab('wishes')}
              className={`flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-sm transition ${
                openTab === 'wishes'
                  ? 'bg-[#d4a548]/25 font-semibold text-[#fde8b8] ring-1 ring-[#d4a548]/50'
                  : 'text-[#cbb894] hover:bg-white/5'
              }`}
            >
              <Heart className="h-4 w-4" />
              祈福红木墙 ({wishes.length})
            </button>
            <button
              onClick={() => onChangeTab('fortunes')}
              className={`flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-sm transition ${
                openTab === 'fortunes'
                  ? 'bg-[#d4a548]/25 font-semibold text-[#fde8b8] ring-1 ring-[#d4a548]/50'
                  : 'text-[#cbb894] hover:bg-white/5'
              }`}
            >
              <ScrollText className="h-4 w-4" />
              灵签档案 ({fortunes.length})
            </button>
            <button
              onClick={() => onChangeTab('ai')}
              className={`flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-sm transition ${
                openTab === 'ai'
                  ? 'bg-[#d4a548]/25 font-semibold text-[#fde8b8] ring-1 ring-[#d4a548]/50'
                  : 'text-[#cbb894] hover:bg-white/5'
              }`}
            >
              <Sparkles className="h-4 w-4" />
              AI 灵境接入
            </button>
          </div>
          <button
            onClick={() => onChangeTab(null)}
            className="rounded-full p-1.5 text-[#cbb894]/70 transition hover:bg-white/10 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-6">
          {openTab === 'wishes' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[#d4a548]/25 bg-black/30 px-4 py-2.5 text-xs">
                <span className="text-[#dfd0b4]">善缘记录</span>
                <div className="flex items-center gap-3">
                  <span className="text-[#f3cf7a]">心灯 <strong>{lanternCount}</strong> 盏</span>
                  <span className="zen-gold-text text-base font-bold">{meritCount} 功德</span>
                </div>
              </div>

              {wishes.length === 0 ? (
                <div className="py-10 text-center text-xs text-[#cbb894]/70">
                  尚无祈福牌 · 燃香许愿即刻镌刻
                </div>
              ) : (
                <div className="grid gap-3 sm:grid-cols-2">
                  {wishes.map((w) => {
                    const selectedPack = w.manifestation?.packs.find(
                      (p) => p.id === w.manifestation?.selectedPackId,
                    );
                    return (
                      <div
                        key={w.id}
                        className="flex flex-col justify-between rounded-2xl border border-red-400/30 bg-gradient-to-b from-[#4f1412]/80 to-[#290a09]/90 p-4 shadow-md"
                      >
                        <div>
                          <div className="flex items-center justify-between text-xs text-amber-200/80">
                            <span>
                              {w.hallName} · {w.deityName}
                            </span>
                            <span>{new Date(w.createdAt).toLocaleDateString()}</span>
                          </div>
                          <p className="mt-2 font-medium text-[#fff0d1]">“{w.wishText}”</p>
                          <p className="mt-2 border-t border-amber-300/15 pt-2 text-xs leading-relaxed text-[#e5d2b0]/85 line-clamp-3">
                            {w.blessingReply}
                          </p>

                          {w.manifestation && (
                            <div className="mt-2.5 flex flex-wrap gap-1">
                              {w.manifestation.packs.map((p) => {
                                const isChosen = p.id === selectedPack?.id;
                                return (
                                  <span
                                    key={p.id}
                                    className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] ${
                                      isChosen
                                        ? 'border border-amber-300/60 bg-amber-400/25 font-bold text-amber-100'
                                        : 'border border-white/15 bg-black/30 text-[#dfd0b4]'
                                    }`}
                                  >
                                    {isChosen && <Star className="h-2.5 w-2.5 fill-amber-300 text-amber-300" />}
                                    {p.celebrityName}
                                  </span>
                                );
                              })}
                            </div>
                          )}
                        </div>

                        {w.manifestation && (
                          <button
                            type="button"
                            onClick={() => {
                              onChangeTab(null);
                              onOpenManifestation(w.manifestation!);
                            }}
                            className="mt-3 flex w-full items-center justify-center gap-1.5 rounded-xl border border-amber-300/40 bg-amber-500/20 px-3 py-1.5 text-xs font-semibold text-[#fde8b8] transition hover:bg-amber-500/30"
                          >
                            <Gift className="h-3.5 w-3.5" />
                            重启神赐锦匣与匣中器物
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {openTab === 'fortunes' && (
            <div className="space-y-3">
              {fortunes.length === 0 ? (
                <div className="py-10 text-center text-xs text-[#cbb894]/70">
                  尚无灵签 · 按住底部签筒即可求签
                </div>
              ) : (
                fortunes.map((rec) => (
                  <div
                    key={rec.id}
                    className="rounded-2xl border border-[#d4a548]/25 bg-black/30 p-4"
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-semibold text-[#f3cf7a]">
                          {rec.hallName} · {rec.slip.numberLabel}《{rec.slip.title}》
                        </span>
                        <span className="rounded-full bg-amber-500/20 px-2.5 py-0.5 text-xs text-amber-200">
                          {rec.slip.grade}
                        </span>
                      </div>
                      <span className="text-xs text-[#cbb894]/60">
                        {new Date(rec.createdAt).toLocaleString()}
                      </span>
                    </div>
                    <p className="mt-2 text-sm text-[#f4ead5]">{rec.slip.poem.join('，')}</p>
                    <p className="mt-1 text-xs text-[#cbb894]/85">{rec.slip.meaning}</p>
                  </div>
                ))
              )}
            </div>
          )}

          {openTab === 'ai' && (
            <form onSubmit={handleSave} className="space-y-4">
              <div className="rounded-xl border border-[#d4a548]/25 bg-amber-950/20 px-3.5 py-2.5 text-xs text-[#dfd0b4]">
                免 Key 云端灵境已就绪 · 支持自定义 API 或本地离线引擎
              </div>

              <div>
                <label className="mb-2 block text-xs font-medium text-[#cbb894]">选择 AI 驱动方式</label>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                  <button
                    type="button"
                    onClick={() => handleProviderSelect('cloud_free')}
                    className={`rounded-xl border px-3 py-2 text-left text-xs transition ${
                      draft.provider === 'cloud_free'
                        ? 'border-[#e2b65a] bg-[#e2b65a]/15 font-semibold text-[#fde8b8]'
                        : 'border-white/10 bg-white/5 text-[#cbb894]'
                    }`}
                  >
                    免费云端 AI（免 Key 默认）
                  </button>
                  {(Object.keys(AI_PROVIDER_PRESETS) as Exclude<AIProviderType, 'offline' | 'cloud_free'>[]).map(
                    (key) => (
                      <button
                        key={key}
                        type="button"
                        onClick={() => handleProviderSelect(key)}
                        className={`rounded-xl border px-3 py-2 text-left text-xs transition ${
                          draft.provider === key
                            ? 'border-[#e2b65a] bg-[#e2b65a]/15 font-semibold text-[#fde8b8]'
                            : 'border-white/10 bg-white/5 text-[#cbb894]'
                        }`}
                      >
                        {AI_PROVIDER_PRESETS[key].label}
                      </button>
                    ),
                  )}
                  <button
                    type="button"
                    onClick={() => handleProviderSelect('offline')}
                    className={`rounded-xl border px-3 py-2 text-left text-xs transition ${
                      draft.provider === 'offline'
                        ? 'border-[#e2b65a] bg-[#e2b65a]/15 font-semibold text-[#fde8b8]'
                        : 'border-white/10 bg-white/5 text-[#cbb894]'
                    }`}
                  >
                    本地禅意引擎（秒出离线版）
                  </button>
                </div>
              </div>

              {draft.provider !== 'offline' && draft.provider !== 'cloud_free' && (
                <div className="space-y-3">
                  <div>
                    <label className="mb-1 block text-xs text-[#cbb894]">API Key</label>
                    <input
                      type="password"
                      value={draft.apiKey}
                      onChange={(e) => setDraft({ ...draft, apiKey: e.target.value })}
                      placeholder={AI_PROVIDER_PRESETS[draft.provider].placeholder}
                      className="w-full rounded-xl border border-[#d4a548]/30 bg-black/40 px-3.5 py-2.5 text-sm text-[#f4ead5] focus:border-[#d4a548] focus:outline-none"
                    />
                  </div>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div>
                      <label className="mb-1 block text-xs text-[#cbb894]">API Base URL</label>
                      <input
                        type="text"
                        value={draft.baseUrl}
                        onChange={(e) => setDraft({ ...draft, baseUrl: e.target.value })}
                        className="w-full rounded-xl border border-[#d4a548]/30 bg-black/40 px-3.5 py-2.5 text-sm text-[#f4ead5] focus:border-[#d4a548] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs text-[#cbb894]">模型名称 (Model)</label>
                      <input
                        type="text"
                        value={draft.model}
                        onChange={(e) => setDraft({ ...draft, model: e.target.value })}
                        className="w-full rounded-xl border border-[#d4a548]/30 bg-black/40 px-3.5 py-2.5 text-sm text-[#f4ead5] focus:border-[#d4a548] focus:outline-none"
                      />
                    </div>
                  </div>
                </div>
              )}

              <div className="flex items-center justify-end gap-3 pt-2">
                {savedToast && (
                  <span className="flex items-center gap-1 text-xs text-emerald-300">
                    <Check className="h-3.5 w-3.5" />
                    已保存至本地
                  </span>
                )}
                <button
                  type="submit"
                  className="rounded-xl bg-gradient-to-r from-[#e2b65a] to-[#b58129] px-5 py-2.5 text-sm font-semibold text-[#1a1007] shadow-lg transition hover:brightness-110"
                >
                  保存灵境配置
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
