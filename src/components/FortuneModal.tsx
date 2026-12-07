import React from 'react';
import { X, Sparkles, RefreshCw } from 'lucide-react';
import type { FortuneSlip } from '../data/fortunes';
import type { HallConfig } from '../data/halls';

interface FortuneModalProps {
  slip: FortuneSlip | null;
  hall: HallConfig;
  onClose: () => void;
  onAskDeityExplain: (slip: FortuneSlip) => void;
  onRedraw: () => void;
}

export const FortuneModal: React.FC<FortuneModalProps> = ({
  slip,
  hall,
  onClose,
  onAskDeityExplain,
  onRedraw,
}) => {
  if (!slip) return null;

  const badgeTone =
    slip.grade === '上上签'
      ? 'border-amber-300/60 bg-amber-500/25 text-amber-200'
      : slip.grade === '上签'
        ? 'border-emerald-300/50 bg-emerald-500/20 text-emerald-200'
        : slip.grade === '中平签'
          ? 'border-sky-300/40 bg-sky-500/20 text-sky-200'
          : 'border-rose-300/40 bg-rose-500/20 text-rose-200';

  return (
    <div className="pointer-events-auto fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
      <div className="zen-panel relative w-full max-w-md overflow-hidden rounded-3xl p-6 text-[#f4ead5]">
        {/* Decorative top seal */}
        <button
          onClick={onClose}
          aria-label="关闭灵签"
          className="absolute right-4 top-4 rounded-full p-2 text-[#cbb894]/70 transition hover:bg-white/10 hover:text-white"
        >
          <X className="h-4 w-4" />
        </button>

        <div className="flex flex-col items-center text-center">
          <div className="rounded-full border border-[#d4a548]/30 bg-[#d4a548]/10 px-3 py-0.5 text-[11px] tracking-[0.18em] text-[#e9c87a]">
            {hall.name} · {Number(hall.baseFreq.toFixed(1))}Hz
          </div>
          <div className="mt-2.5 flex items-center gap-2">
            <span className="text-xs font-medium text-[#cbb894]">{slip.numberLabel}</span>
            <span className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold ${badgeTone}`}>
              {slip.grade}
            </span>
          </div>
          <h3 className="zen-gold-text mt-1.5 text-2xl font-bold tracking-widest">《{slip.title}》</h3>
        </div>

        {/* Poem Scroll */}
        <div className="my-4 rounded-2xl border border-[#d4a548]/30 bg-gradient-to-b from-[#2b1a10]/85 to-[#160e09]/95 px-5 py-4 text-center shadow-inner">
          <div className="space-y-1.5 text-lg font-medium tracking-[0.22em] text-[#fce8be]">
            {slip.poem.map((line, i) => (
              <div key={i}>{line}</div>
            ))}
          </div>
        </div>

        {/* Crisp Interpretation Chips */}
        <div className="space-y-2 text-xs leading-relaxed text-[#e8dac0]">
          <div className="flex items-start gap-2 rounded-xl bg-black/30 px-3 py-2.5">
            <span className="shrink-0 rounded bg-[#d4a548]/20 px-1.5 py-0.5 text-[10px] font-bold text-[#f3cf7a]">
              签意
            </span>
            <span>{slip.meaning}</span>
          </div>
          <div className="flex items-start gap-2 rounded-xl bg-black/30 px-3 py-2.5">
            <span className="shrink-0 rounded bg-[#d4a548]/20 px-1.5 py-0.5 text-[10px] font-bold text-[#f3cf7a]">
              点拨
            </span>
            <span>{slip.advice}</span>
          </div>
        </div>

        {/* Actions */}
        <div className="mt-4 flex items-center gap-2">
          <button
            onClick={onRedraw}
            className="flex items-center justify-center gap-1.5 rounded-xl border border-[#d4a548]/30 bg-white/5 px-3.5 py-2.5 text-xs font-medium text-[#e8d9ba] transition hover:bg-white/10"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            再摇一签
          </button>
          <button
            onClick={() => onAskDeityExplain(slip)}
            className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-[#e2b65a] to-[#b58129] px-4 py-2.5 text-xs font-bold text-[#1a1007] shadow-lg transition hover:brightness-110"
          >
            <Sparkles className="h-3.5 w-3.5" />
            AI 解签
          </button>
        </div>
      </div>
    </div>
  );
};
