import React, { useEffect, useState } from 'react';
import {
  X,
  Gift,
  Sparkles,
  Key,
  Layers,
  ShoppingBag,
  Compass,
  Check,
  Copy,
  ExternalLink,
  Star,
  Flame,
  PackageOpen,
} from 'lucide-react';
import { HALLS, HALL_MAP, type HallId } from '../data/halls';
import { templeAudio } from '../audio/TempleAudioEngine';
import type {
  CelebrityFuturePack,
  DeityFutureManifestation,
  PackAccentTheme,
} from '../ai/futurePackEngine';

interface FuturePacksModalProps {
  open: boolean;
  defaultHallId: HallId;
  manifestation: DeityFutureManifestation | null;
  focusedParcelIndex: number | null;
  unboxedMap: Record<string, boolean>;
  isHistoricalView?: boolean;
  onClose: () => void;
  onPreviewHall?: (hallId: HallId) => void;
  onSubmitRitualWish: (hallId: HallId, wishText: string) => void;
  onTearOpenParcel: (parcelIndex: number, pack: CelebrityFuturePack) => void;
  onSwitchFocusedParcel: (parcelIndex: number) => void;
  onSelectPack: (manifestationId: string, packId: string) => void;
  onConsultDeityAboutPack: (manifestation: DeityFutureManifestation, pack: CelebrityFuturePack) => void;
}

const PARCEL_LABELS = ['包裹 · 壹', '包裹 · 贰', '包裹 · 叁', '包裹 · 肆'];

const THEME_STYLES: Record<
  PackAccentTheme,
  {
    badge: string;
    seal: string;
    glowText: string;
    chip: string;
  }
> = {
  gold: {
    badge: 'border-amber-300/45 bg-amber-500/20 text-amber-200',
    seal: 'border-amber-300/60 bg-gradient-to-br from-[#e2b65a] to-[#9b691c] text-[#1a1007]',
    glowText: 'text-[#fde6a6]',
    chip: 'border-amber-400/35 bg-amber-500/12 text-amber-100',
  },
  jade: {
    badge: 'border-emerald-300/45 bg-emerald-500/20 text-emerald-200',
    seal: 'border-emerald-200/60 bg-gradient-to-br from-[#72d5a3] to-[#2e855c] text-[#071b12]',
    glowText: 'text-emerald-200',
    chip: 'border-emerald-400/35 bg-emerald-500/12 text-emerald-100',
  },
  crimson: {
    badge: 'border-rose-300/45 bg-rose-500/20 text-rose-200',
    seal: 'border-rose-200/60 bg-gradient-to-br from-[#f28b82] to-[#a5352d] text-[#1f0707]',
    glowText: 'text-rose-200',
    chip: 'border-rose-400/35 bg-rose-500/12 text-rose-100',
  },
  azure: {
    badge: 'border-sky-300/45 bg-sky-500/20 text-sky-200',
    seal: 'border-sky-200/60 bg-gradient-to-br from-[#7dd3fc] to-[#2574a9] text-[#061826]',
    glowText: 'text-sky-200',
    chip: 'border-sky-400/35 bg-sky-500/12 text-sky-100',
  },
  violet: {
    badge: 'border-purple-300/45 bg-purple-500/20 text-purple-200',
    seal: 'border-purple-200/60 bg-gradient-to-br from-[#d8b4fe] to-[#7e3af2] text-[#17072b]',
    glowText: 'text-purple-200',
    chip: 'border-purple-400/35 bg-purple-500/12 text-purple-100',
  },
};

export const FuturePacksModal: React.FC<FuturePacksModalProps> = ({
  open,
  defaultHallId,
  manifestation,
  focusedParcelIndex,
  unboxedMap,
  isHistoricalView = false,
  onClose,
  onPreviewHall,
  onSubmitRitualWish,
  onTearOpenParcel,
  onSwitchFocusedParcel,
  onSelectPack,
  onConsultDeityAboutPack,
}) => {
  const [selectedHallId, setSelectedHallId] = useState<HallId>(defaultHallId);
  const [wishInput, setWishInput] = useState('');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [tearingAnim, setTearingAnim] = useState(false);

  useEffect(() => {
    setSelectedHallId(defaultHallId);
  }, [defaultHallId, open]);

  if (!open) return null;

  const targetHall = HALL_MAP[selectedHallId];

  const handleCopy = (text: string, keyId: string) => {
    navigator.clipboard?.writeText(text).catch(() => {});
    setCopiedKey(keyId);
    window.setTimeout(() => {
      setCopiedKey((prev) => (prev === keyId ? null : prev));
    }, 1800);
  };

  const handleSubmitWish = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = wishInput.trim();
    if (!clean) return;
    setWishInput('');
    onSubmitRitualWish(selectedHallId, clean);
  };

  // MODE A: Semi-transparent Floating Wish Slip (3D temple stays clearly visible behind!)
  if (!manifestation) {
    return (
      <div className="pointer-events-auto fixed inset-0 z-40 flex items-end justify-center bg-black/25 p-4 pb-8 sm:items-center sm:pb-4 backdrop-blur-[2px]">
        <div className="zen-panel relative w-full max-w-xl overflow-hidden rounded-3xl border border-[#e2b65a]/45 bg-gradient-to-b from-[#24140d]/92 to-[#120a07]/95 p-5 sm:p-6 text-[#f4ead5] shadow-[0_24px_70px_rgba(0,0,0,0.85)]">
          <button
            onClick={onClose}
            aria-label="收起许愿笺"
            className="absolute right-4 top-4 rounded-full p-2 text-[#cbb894]/75 transition hover:bg-white/10 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>

          <div className="flex items-center justify-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#d4a548]/35 bg-[#d4a548]/10 px-3 py-0.5 text-[11px] tracking-[0.18em] text-[#f3cf7a]">
              <Flame className="h-3 w-3" />
              焚香三拜 · 祈愿降匣
            </span>
          </div>

          <form onSubmit={handleSubmitWish} className="mt-3.5 space-y-3.5">
            <div className="grid grid-cols-5 gap-1.5">
              {HALLS.map((h) => {
                const active = h.id === selectedHallId;
                return (
                  <button
                    key={h.id}
                    type="button"
                    onClick={() => {
                      setSelectedHallId(h.id);
                      onPreviewHall?.(h.id);
                    }}
                    className={`flex flex-col items-center rounded-xl border px-2 py-2 text-center transition ${
                      active
                        ? 'border-[#e2b65a] bg-[#e2b65a]/20 text-[#fff1cf] shadow-[0_0_16px_rgba(226,182,90,0.22)]'
                        : 'border-white/10 bg-white/[0.03] text-[#cbb894] hover:border-[#d4a548]/40'
                    }`}
                  >
                    <span className="text-xs font-bold">{h.shortName}</span>
                    <span className="mt-0.5 w-full truncate text-[10px] opacity-75">
                      {Number(h.baseFreq.toFixed(1))}Hz
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="rounded-2xl border border-[#d4a548]/30 bg-gradient-to-b from-[#331210]/70 to-[#1a0908]/85 p-3">
              <textarea
                value={wishInput}
                onChange={(e) => setWishInput(e.target.value)}
                rows={2}
                placeholder={`向${targetHall.deityName}默念心愿…`}
                className="w-full resize-none bg-transparent text-sm leading-relaxed text-[#fff3d6] placeholder-[#b99b7c]/65 focus:outline-none"
              />
              <div className="mt-2 flex flex-wrap gap-1.5 border-t border-amber-300/15 pt-2">
                {targetHall.sampleWishes.map((sample) => (
                  <button
                    key={sample}
                    type="button"
                    onClick={() => setWishInput(sample)}
                    className="rounded-full border border-amber-200/20 bg-black/30 px-2.5 py-0.5 text-[11px] text-[#e7d4b5] transition hover:border-[#e2b65a]/60 hover:text-[#fff2d0]"
                  >
                    {sample}
                  </button>
                ))}
              </div>
            </div>

            <button
              type="submit"
              disabled={!wishInput.trim()}
              className="animate-pulse-glow flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-[#e6bc63] via-[#d49e3d] to-[#b07921] py-3 text-sm font-bold tracking-widest text-[#1a1006] shadow-xl transition hover:brightness-110 disabled:opacity-40"
            >
              <Flame className="h-4 w-4" />
              燃香三拜呈愿
            </button>
          </form>
        </div>
      </div>
    );
  }

  // MODE B: Hands-on Unwrapping & Inspecting a Dropped Parcel!
  const pIdx = focusedParcelIndex ?? 0;
  const pack = manifestation.packs[pIdx] ?? manifestation.packs[0];
  const isUnboxed = isHistoricalView || Boolean(unboxedMap[pack.id]);
  const activeTheme = THEME_STYLES[pack.accentTheme];

  const remainingUnopened = isHistoricalView
    ? 0
    : manifestation.packs.filter((p) => !unboxedMap[p.id]).length;

  const handleUntieClick = () => {
    if (tearingAnim) return;
    setTearingAnim(true);
    templeAudio.playParcelUnwrap();
    window.setTimeout(() => {
      setTearingAnim(false);
      onTearOpenParcel(pIdx, pack);
    }, 420);
  };

  // Sub-state B1: Holding the UNOPENED parcel you just picked up off the floor — let the user tear open the knot!
  if (!isUnboxed) {
    return (
      <div className="pointer-events-auto fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-sm">
        <div className="zen-panel relative w-full max-w-md overflow-hidden rounded-3xl border border-[#e2b65a]/55 bg-gradient-to-b from-[#2c1510]/95 to-[#140a07]/98 p-6 text-center text-[#f4ead5] shadow-[0_25px_80px_rgba(0,0,0,0.88)]">
          <button
            onClick={onClose}
            aria-label="先放回地上"
            className="absolute right-4 top-4 rounded-full p-2 text-[#cbb894]/70 transition hover:bg-white/10 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>

          <div className="inline-block rounded-full border border-[#d4a548]/35 bg-[#d4a548]/10 px-3 py-0.5 text-[11px] tracking-[0.18em] text-[#e2b65a]">
            {manifestation.deityName} · {PARCEL_LABELS[pIdx] ?? `包裹 · ${pIdx + 1}`}
          </div>

          {/* Interactive Wrapped Parcel Box */}
          <button
            type="button"
            onClick={handleUntieClick}
            className={`group relative mx-auto my-5 flex h-44 w-56 flex-col items-center justify-center rounded-3xl border-2 border-[#f3cf7a]/70 bg-gradient-to-br from-[#7c1d18] via-[#541310] to-[#340b09] shadow-[0_18px_45px_rgba(0,0,0,0.75),0_0_32px_rgba(243,207,122,0.28)] transition-all duration-300 hover:scale-105 ${
              tearingAnim ? 'scale-110 opacity-40 rotate-3' : 'animate-float-slow'
            }`}
          >
            {/* Horizontal & Vertical Golden Ribbon Cords */}
            <div className="pointer-events-none absolute inset-x-0 top-1/2 h-5 -translate-y-1/2 bg-gradient-to-r from-[#b88428] via-[#fce29a] to-[#b88428] opacity-90 shadow" />
            <div className="pointer-events-none absolute inset-y-0 left-1/2 w-5 -translate-x-1/2 bg-gradient-to-b from-[#b88428] via-[#fce29a] to-[#b88428] opacity-90 shadow" />

            {/* Center Knot Seal */}
            <div className="relative z-10 flex h-16 w-16 items-center justify-center rounded-2xl border-2 border-[#fff3c4] bg-gradient-to-br from-[#f5cd70] to-[#9e6816] text-[#1f1104] shadow-xl transition group-hover:rotate-6 group-hover:scale-110">
              <span className="text-sm font-black tracking-widest">拆封</span>
            </div>
          </button>

          <div className="mt-2 flex flex-col gap-2">
            <button
              type="button"
              onClick={handleUntieClick}
              className="animate-pulse-glow flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-[#f0c76e] via-[#d8a13f] to-[#b0781e] py-3 text-sm font-bold tracking-wider text-[#1a0f05] shadow-xl transition hover:brightness-110"
            >
              <PackageOpen className="h-4 w-4" />
              亲手拆封
            </button>
            <button
              type="button"
              onClick={onClose}
              className="py-1 text-xs text-[#cbb894]/75 transition hover:text-white"
            >
              暂放地面
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Sub-state B2: Opened Parcel Contents!
  return (
    <div className="pointer-events-auto fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-3 sm:p-5 backdrop-blur-md">
      <div className="zen-panel relative flex max-h-[90vh] w-full max-w-4xl flex-col overflow-hidden rounded-3xl text-[#f4ead5]">
        {/* Header with Opened Parcels Switcher */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#d4a548]/25 bg-black/40 px-5 py-3.5 sm:px-6">
          <div className="flex items-center gap-3">
            <div className={`flex h-10 w-10 items-center justify-center rounded-xl border text-xs font-black ${activeTheme.seal}`}>
              {pack.avatarBadge}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className={`rounded-full border px-2.5 py-0.5 text-[10px] font-semibold ${activeTheme.badge}`}>
                  {PARCEL_LABELS[pIdx]} · {pack.celebrityCategory}
                </span>
                <h2 className="zen-gold-text text-base font-bold sm:text-lg">
                  拆出惊喜：{pack.celebrityName} · {pack.packName}
                </h2>
              </div>
              <p className="text-[11px] text-[#cbb894]/85">{pack.celebrityEraAndRole}</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {/* Switch between ALREADY opened parcels; unopened ones encourage returning to the floor! */}
            <div className="hidden items-center gap-1 sm:flex">
              {manifestation.packs.map((p, idx) => {
                const opened = isHistoricalView || Boolean(unboxedMap[p.id]);
                const active = idx === pIdx;
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => {
                      if (opened) {
                        onSwitchFocusedParcel(idx);
                      } else {
                        onClose();
                      }
                    }}
                    className={`rounded-full border px-2.5 py-1 text-[11px] transition ${
                      active
                        ? 'border-[#e2b65a] bg-[#e2b65a]/25 font-bold text-[#fff1cf]'
                        : opened
                          ? 'border-white/15 bg-white/5 text-[#dfd0b4] hover:border-[#d4a548]/50'
                          : 'border-dashed border-amber-300/30 bg-black/30 text-amber-200/70 hover:border-amber-300/60'
                    }`}
                    title={opened ? `查看${p.celebrityName}的包裹` : '回到殿内地上拆开此包裹'}
                  >
                    {opened ? p.celebrityName.split(/[（(]/)[0] : `包裹${ idx + 1 }·未拆`}
                  </button>
                );
              })}
            </div>

            <button
              onClick={onClose}
              aria-label="关闭包裹详情"
              className="rounded-full p-2 text-[#cbb894]/75 transition hover:bg-white/10 hover:text-white"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Opened Parcel Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-5">
          {/* Deity Slip tucked inside the parcel */}
          <div className="rounded-2xl border border-[#d4a548]/30 bg-gradient-to-r from-[#29180d]/90 to-[#1b1009]/95 px-4 py-3 text-xs leading-relaxed text-[#f3e4c8]">
            <span className="mr-2 rounded bg-[#d4a548]/20 px-1.5 py-0.5 text-[10px] font-bold text-[#f3cf7a]">
              {manifestation.deityName}
            </span>
            {pack.matchReason}
          </div>

          {/* Section 1: The Future Vision inside this Parcel */}
          <div className="rounded-2xl border border-[#d4a548]/30 bg-gradient-to-br from-[#261910]/95 via-[#17100b]/95 to-[#101920]/85 p-4 sm:p-5">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-[#f3cf7a]">
              <Compass className="h-4 w-4" />
              <span>未来图景</span>
            </div>

            <h3 className="zen-gold-text mt-2 text-lg font-bold sm:text-xl">
              {pack.futureHeadline}
            </h3>

            <p className="mt-2 text-sm leading-relaxed text-[#f7ebd4]">{pack.futureVision}</p>

            <div className="mt-4 grid gap-2.5 sm:grid-cols-3">
              {pack.milestones.map((ms, mIdx) => (
                <div key={mIdx} className="rounded-xl border border-white/10 bg-black/35 p-3">
                  <div className={`text-xs font-bold ${activeTheme.glowText}`}>{ms.stage}</div>
                  <p className="mt-1 text-xs leading-relaxed text-[#dfd0b4]/90">{ms.scene}</p>
                </div>
              ))}
            </div>

            <div className="mt-3.5 border-l-2 border-[#e2b65a]/60 pl-3 text-xs italic text-[#e5cfa4]/90">
              “{pack.celebrityQuote}” —— {pack.celebrityName}
            </div>
          </div>

          {/* Section 2: Items Unpacked from the Parcel */}
          <div className="space-y-3">
            <div className="flex items-center gap-2 text-sm font-bold text-[#fde8b8]">
              <Gift className="h-4 w-4 text-[#e2b65a]" />
              <span>匣中器物</span>
            </div>

            <div className="grid gap-4 lg:grid-cols-12">
              {/* Keywords + Key Products */}
              <div className="space-y-4 lg:col-span-5">
                <div className="rounded-2xl border border-white/10 bg-white/[0.025] p-4">
                  <div className="mb-2.5 flex items-center gap-1.5 text-xs font-bold tracking-wider text-[#f3cf7a]">
                    <Key className="h-3.5 w-3.5" />
                    心法词
                  </div>
                  <div className="space-y-2.5">
                    {pack.keywords.map((kw, kIdx) => {
                      const copyId = `kw_${pack.id}_${kIdx}`;
                      return (
                        <div key={kIdx} className="rounded-xl border border-white/10 bg-black/35 p-3">
                          <div className="flex items-center justify-between gap-2">
                            <span className={`rounded-lg border px-2.5 py-0.5 text-xs font-bold ${activeTheme.chip}`}>
                              # {kw.word}
                            </span>
                            <button
                              type="button"
                              onClick={() => handleCopy(kw.word, copyId)}
                              className="flex items-center gap-1 text-[11px] text-[#cbb894]/70 hover:text-[#fde8b8]"
                            >
                              {copiedKey === copyId ? (
                                <>
                                  <Check className="h-3 w-3 text-emerald-300" />
                                  <span className="text-emerald-300">已复制</span>
                                </>
                              ) : (
                                <>
                                  <Copy className="h-3 w-3" />
                                  <span>复制</span>
                                </>
                              )}
                            </button>
                          </div>
                          <p className="mt-1.5 text-xs leading-relaxed text-[#dfd0b4]/90">{kw.insight}</p>
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div className="rounded-2xl border border-white/10 bg-white/[0.025] p-4">
                  <div className="mb-2.5 flex items-center gap-1.5 text-xs font-bold tracking-wider text-[#f3cf7a]">
                    <Layers className="h-3.5 w-3.5" />
                    核心载体
                  </div>
                  <div className="space-y-2.5">
                    {pack.keyProducts.map((kp, kpIdx) => (
                      <div key={kpIdx} className="rounded-xl border border-white/10 bg-black/35 p-3">
                        <div className="text-[10px] font-medium text-[#e2b65a]/90">{kp.type}</div>
                        <div className="mt-0.5 text-xs font-bold text-[#fff1d4]">{kp.name}</div>
                        <p className="mt-1 text-xs leading-relaxed text-[#cbb894]/90">{kp.usage}</p>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Essential Goods (重要商品) */}
              <div className="rounded-2xl border border-[#d4a548]/30 bg-gradient-to-b from-[#23170e]/75 to-[#140d08]/90 p-4 lg:col-span-7">
                <div className="mb-3 flex items-center gap-1.5 text-xs font-bold tracking-wider text-[#fde6a6]">
                  <ShoppingBag className="h-4 w-4 text-[#e2b65a]" />
                  通关好物
                </div>

                <div className="space-y-3">
                  {pack.essentialGoods.map((good, gIdx) => {
                    const copyId = `good_${pack.id}_${gIdx}`;
                    const encodedQ = encodeURIComponent(good.searchQuery || good.name);
                    return (
                      <div
                        key={gIdx}
                        className="rounded-2xl border border-[#d4a548]/25 bg-black/45 p-3.5 transition hover:border-[#e2b65a]/55"
                      >
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <div>
                            <span className="inline-block rounded-full border border-[#d4a548]/30 bg-[#d4a548]/12 px-2.5 py-0.5 text-[10px] font-medium text-[#f3cf7a]">
                              {good.category}
                            </span>
                            <h4 className="mt-1.5 text-sm font-bold text-[#fff4dc]">{good.name}</h4>
                          </div>

                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => handleCopy(good.searchQuery || good.name, copyId)}
                              className="flex items-center gap-1 rounded-lg border border-white/15 bg-white/5 px-2.5 py-1 text-[11px] text-[#e5d5b7] transition hover:border-[#d4a548]/50 hover:text-white"
                            >
                              {copiedKey === copyId ? (
                                <>
                                  <Check className="h-3 w-3 text-emerald-300" />
                                  <span className="text-emerald-300">已复制</span>
                                </>
                              ) : (
                                <>
                                  <Copy className="h-3 w-3" />
                                  <span>复制商品词</span>
                                </>
                              )}
                            </button>
                            <a
                              href={`https://so.m.jd.com/ware/search.action?keyword=${encodedQ}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="flex items-center gap-1 rounded-lg border border-[#d4a548]/35 bg-[#d4a548]/15 px-2.5 py-1 text-[11px] font-medium text-[#fde6a6] transition hover:bg-[#d4a548]/30"
                            >
                              <span>去寻物</span>
                              <ExternalLink className="h-3 w-3" />
                            </a>
                          </div>
                        </div>

                        <p className="mt-2 text-xs leading-relaxed text-[#dfd0b4]/90">
                          <span className="font-semibold text-[#e2b65a]">为何必备：</span>
                          {good.whyNeeded}
                        </p>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>

          {/* Bottom Bar */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#d4a548]/20 pt-4">
            {remainingUnopened > 0 ? (
              <button
                type="button"
                onClick={onClose}
                className="animate-pulse-glow flex items-center gap-2 rounded-xl border border-amber-300/60 bg-amber-500/20 px-4 py-2.5 text-xs font-bold text-[#fff0c4] transition hover:bg-amber-500/35"
              >
                <PackageOpen className="h-4 w-4 text-[#f5c869]" />
                拆剩余 {remainingUnopened} 匣 →
              </button>
            ) : (
              <span className="rounded-full border border-[#d4a548]/25 bg-white/5 px-3 py-1 text-xs text-[#cbb894]">
                三匣尽启
              </span>
            )}

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => onConsultDeityAboutPack(manifestation, pack)}
                className="flex items-center gap-1.5 rounded-xl border border-[#d4a548]/40 bg-white/5 px-3.5 py-2.5 text-xs font-medium text-[#fde8b8] transition hover:bg-[#d4a548]/15"
              >
                <Sparkles className="h-3.5 w-3.5 text-[#e2b65a]" />
                AI 首步指点
              </button>

              <button
                type="button"
                onClick={() => onSelectPack(manifestation.id, pack.id)}
                className={`flex items-center gap-1.5 rounded-xl px-4 py-2.5 text-xs font-bold shadow-lg transition ${
                  manifestation.selectedPackId === pack.id
                    ? 'border border-emerald-400/50 bg-emerald-500/25 text-emerald-100'
                    : 'bg-gradient-to-r from-[#e2b65a] to-[#b58129] text-[#1a1007] hover:brightness-110'
                }`}
              >
                {manifestation.selectedPackId === pack.id ? (
                  <>
                    <Check className="h-4 w-4" />
                    已珍藏
                  </>
                ) : (
                  <>
                    <Star className="h-4 w-4" />
                    珍藏此匣 (+3)
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
