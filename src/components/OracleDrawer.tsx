import React, { useState, useRef, useEffect } from 'react';
import { Sparkles, Send, X, Flame, HeartHandshake, RotateCcw, Gift } from 'lucide-react';
import type { HallConfig } from '../data/halls';
import type { FortuneSlip } from '../data/fortunes';
import { getAIModeBadgeText, type OracleMessage, type AISettings } from '../ai/oracleEngine';

interface OracleDrawerProps {
  open: boolean;
  hall: HallConfig;
  isKneeling: boolean;
  hasIncense: boolean;
  currentFortune: FortuneSlip | null;
  messages: OracleMessage[];
  aiSettings: AISettings;
  loading: boolean;
  onClose: () => void;
  onSendWish: (wishText: string) => void;
  onPerformRitualWishFromDrawer: (wishText?: string) => void;
  onOpenManifestationById: (manifestationId: string) => void;
  onClearChat: () => void;
  onOpenSettings: () => void;
  onLightIncense: () => void;
  onKneel: () => void;
}

export const OracleDrawer: React.FC<OracleDrawerProps> = ({
  open,
  hall,
  isKneeling,
  hasIncense,
  currentFortune,
  messages,
  aiSettings,
  loading,
  onClose,
  onSendWish,
  onPerformRitualWishFromDrawer,
  onOpenManifestationById,
  onClearChat,
  onOpenSettings,
  onLightIncense,
  onKneel,
}) => {
  const [input, setInput] = useState('');
  const scrollRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, loading, open]);

  if (!open) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = input.trim();
    if (!trimmed || loading) return;
    onSendWish(trimmed);
    setInput('');
  };

  const handleSolemnWish = () => {
    const trimmed = input.trim();
    if (trimmed) {
      setInput('');
      onPerformRitualWishFromDrawer(trimmed);
    } else {
      const lastUserMsg = [...messages].reverse().find((m) => m.role === 'user');
      onPerformRitualWishFromDrawer(lastUserMsg?.content);
    }
  };

  return (
    <aside className="zen-panel pointer-events-auto fixed right-4 top-20 bottom-24 z-30 flex w-[390px] max-w-[calc(100vw-2rem)] flex-col rounded-2xl text-[#f4ead5]">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-[#d4a548]/20 px-4 py-3">
        <div className="flex items-center gap-2">
          <span
            className="inline-block h-2.5 w-2.5 rounded-full"
            style={{ backgroundColor: hall.accentColor, boxShadow: `0 0 10px ${hall.accentColor}` }}
          />
          <h2 className="text-sm font-bold tracking-wide text-[#fde8b8]">
            {hall.name} · {Number(hall.baseFreq.toFixed(1))}Hz
          </h2>
          <span className="rounded-full bg-white/5 px-2 py-0.5 text-[10px] text-[#cbb894]">
            {hall.deityName.replace(/^.*·\s*/, '')}
          </span>
        </div>
        <div className="flex items-center gap-1.5">
          {messages.length > 0 && (
            <button
              onClick={onClearChat}
              title="开启新祈愿"
              className="rounded-lg p-1.5 text-[#cbb894]/70 transition hover:bg-white/10 hover:text-[#fde8b8]"
            >
              <RotateCcw className="h-4 w-4" />
            </button>
          )}
          <button
            onClick={onClose}
            aria-label="关闭祈愿面板"
            className="rounded-lg p-1.5 text-[#cbb894]/70 transition hover:bg-white/10 hover:text-[#fde8b8]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Ritual & AI Mode Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#d4a548]/15 bg-black/25 px-4 py-2.5 text-xs">
        <div className="flex items-center gap-1.5">
          <button
            onClick={onLightIncense}
            className={`flex items-center gap-1 rounded-full px-2.5 py-1 transition ${
              hasIncense
                ? 'border border-amber-400/40 bg-amber-500/20 text-amber-200'
                : 'border border-white/15 bg-white/5 text-[#cbb894] hover:border-amber-400/40'
            }`}
          >
            <Flame className="h-3.5 w-3.5" />
            {hasIncense ? '清香已燃' : '点三炷香'}
          </button>
          <button
            onClick={onKneel}
            className={`flex items-center gap-1 rounded-full px-2.5 py-1 transition ${
              isKneeling
                ? 'border border-emerald-400/40 bg-emerald-500/20 text-emerald-200'
                : 'border border-white/15 bg-white/5 text-[#cbb894] hover:border-amber-400/40'
            }`}
          >
            <HeartHandshake className="h-3.5 w-3.5" />
            {isKneeling ? '正跪蒲团' : '跪坐祈祷'}
          </button>
        </div>
        <button
          onClick={onOpenSettings}
          className="flex items-center gap-1 rounded-full border border-[#d4a548]/30 bg-[#d4a548]/10 px-2.5 py-1 text-[#ebd094] transition hover:bg-[#d4a548]/20"
        >
          <Sparkles className="h-3 w-3" />
          {getAIModeBadgeText(aiSettings)}
        </button>
      </div>

      {/* Drawn Fortune Summary Badge */}
      {currentFortune && (
        <div className="mx-4 mt-2.5 flex items-center justify-between rounded-full border border-[#d4a548]/30 bg-[#24160d]/85 px-3 py-1 text-[11px]">
          <span className="font-semibold text-[#f3cf7a]">
            灵签 · {currentFortune.numberLabel}《{currentFortune.title}》
          </span>
          <span className="text-[#cbb894]">{currentFortune.grade}</span>
        </div>
      )}

      {/* Dialogue Stream */}
      <div ref={scrollRef} className="flex-1 space-y-3 overflow-y-auto px-4 py-3">
        <div className="rounded-xl border border-[#d4a548]/20 bg-[#22160f]/75 px-3 py-2.5 text-xs leading-relaxed text-[#f2e5cb]">
          {hall.incenseGreeting}
        </div>

        {messages.length === 0 && (
          <div className="flex flex-col gap-1.5 pt-0.5">
            {hall.sampleWishes.map((w) => (
              <div
                key={w}
                className="flex items-center justify-between gap-1.5 rounded-xl border border-[#d4a548]/20 bg-white/[0.03] px-2.5 py-1.5 text-xs text-[#e8d9ba]"
              >
                <button
                  type="button"
                  onClick={() => onSendWish(w)}
                  disabled={loading}
                  className="flex-1 truncate text-left transition hover:text-[#fff1cf]"
                >
                  {w}
                </button>
                <button
                  type="button"
                  onClick={() => onPerformRitualWishFromDrawer(w)}
                  disabled={loading}
                  className="shrink-0 rounded-lg border border-[#d4a548]/35 bg-[#d4a548]/15 px-2 py-0.5 text-[10px] font-semibold text-[#fde6a6] transition hover:bg-[#d4a548]/30"
                >
                  三拜
                </button>
              </div>
            ))}
          </div>
        )}

        {messages.map((msg, idx) => (
          <div
            key={idx}
            className={`rounded-xl p-3.5 text-sm leading-relaxed whitespace-pre-line ${
              msg.role === 'user'
                ? 'ml-6 border border-amber-300/20 bg-amber-900/25 text-[#fdeac3]'
                : 'mr-2 border border-[#d4a548]/25 bg-[#1b120d]/90 text-[#f5ebd6]'
            }`}
          >
            <div className="mb-1 text-[11px] font-medium opacity-75">
              {msg.role === 'user' ? '善信所祈' : `${hall.deityName} · 禅示`}
            </div>
            {msg.content}

            {msg.role === 'assistant' && msg.manifestationId && (
              <button
                type="button"
                onClick={() => onOpenManifestationById(msg.manifestationId!)}
                className="mt-3 flex w-full items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-[#e2b65a] to-[#b58129] px-3 py-2 text-xs font-bold text-[#1b1006] shadow transition hover:brightness-110"
              >
                <Gift className="h-3.5 w-3.5" />
                重启神明赐下的流光锦匣
              </button>
            )}

            {msg.role === 'user' && (
              <div className="mt-2 flex justify-end">
                <button
                  type="button"
                  onClick={() => onPerformRitualWishFromDrawer(msg.content)}
                  className="flex items-center gap-1 rounded-full border border-amber-300/35 bg-amber-500/15 px-2.5 py-0.5 text-[11px] text-amber-200 transition hover:bg-amber-500/30"
                >
                  <Flame className="h-3 w-3" />
                  以此愿行三拜大礼
                </button>
              </div>
            )}
          </div>
        ))}

        {loading && (
          <div className="mr-2 rounded-xl border border-[#d4a548]/20 bg-[#1b120d]/70 px-3 py-2 text-xs text-[#d8be86]">
            静心垂听中…
          </div>
        )}
      </div>

      {/* Prayer Input */}
      <form onSubmit={handleSubmit} className="border-t border-[#d4a548]/20 p-3 space-y-2">
        <div className="flex items-end gap-2">
          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                handleSubmit(e);
              }
            }}
            rows={2}
            placeholder="默念心愿…"
            className="flex-1 resize-none rounded-xl border border-[#d4a548]/25 bg-black/40 px-3 py-2 text-sm text-[#f4ead5] placeholder-[#9e8c6f] focus:border-[#d4a548] focus:outline-none"
          />
          <button
            type="submit"
            disabled={!input.trim() || loading}
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#d4a548]/40 bg-[#d4a548]/20 text-[#fde6a6] transition hover:bg-[#d4a548]/35 disabled:opacity-40"
            title="倾诉"
          >
            <Send className="h-4 w-4" />
          </button>
        </div>

        <button
          type="button"
          onClick={handleSolemnWish}
          disabled={loading}
          className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-[#e2b65a] to-[#b58129] py-2 text-xs font-bold text-[#1a1007] shadow-md transition hover:brightness-110 disabled:opacity-40"
        >
          <Flame className="h-3.5 w-3.5" />
          燃香三拜呈愿
        </button>
      </form>
    </aside>
  );
};
