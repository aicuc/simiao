import React, { useState, useRef, useEffect, useCallback } from 'react';
import {
  Flame,
  Compass,
  Bell,
  HeartHandshake,
  HandHeart,
  Sparkles,
} from 'lucide-react';
import type { HallConfig } from '../data/halls';
import { templeAudio } from '../audio/TempleAudioEngine';

interface FloatingParticle {
  id: number;
  text: string;
  slot: 'woodfish' | 'bowl' | 'fortune' | 'lantern';
  offsetX: number;
  highlight?: boolean;
}

interface ScreenLanternEmber {
  id: number;
  startXPercent: number;
  driftX: number;
}

export interface TactileRitualDockProps {
  activeHall: HallConfig | null;
  isKneeling: boolean;
  hasIncense: boolean;
  oracleOpen: boolean;
  lanternCount: number;
  spaceShortcutEnabled: boolean;
  lanternBurstSignal?: number;
  onKnockWoodfish: (combo: number) => void;
  onStrikeBowl: () => void;
  onRubBowlMerit: () => void;
  onShakeFortuneStart: () => void;
  onFortunePopped: () => void;
  onLightLantern: () => void;
  onOpenWishModal: () => void;
  onEnterMainHallKneel: () => void;
  onStrikeTempleBell: () => void;
  onLightIncense: () => void;
  onKneel: () => void;
  onStandUp: () => void;
  onBow: () => void;
  onToggleOracle: () => void;
  onLeaveHall: () => void;
}

const SLOT_X_PERCENT: Record<FloatingParticle['slot'], number> = {
  woodfish: 14,
  bowl: 38,
  fortune: 62,
  lantern: 86,
};

export const TactileRitualDock: React.FC<TactileRitualDockProps> = ({
  activeHall,
  isKneeling,
  hasIncense,
  oracleOpen,
  lanternCount,
  spaceShortcutEnabled,
  lanternBurstSignal = 0,
  onKnockWoodfish,
  onStrikeBowl,
  onRubBowlMerit,
  onShakeFortuneStart,
  onFortunePopped,
  onLightLantern,
  onOpenWishModal,
  onEnterMainHallKneel,
  onStrikeTempleBell,
  onLightIncense,
  onKneel,
  onStandUp,
  onBow,
  onToggleOracle,
  onLeaveHall,
}) => {
  const baseFreq = activeHall?.baseFreq ?? 136.1;
  const freqLabel = `${Number(baseFreq.toFixed(1))}Hz`;

  // Floating particles & screen-space floating lotus lantern embers
  const [particles, setParticles] = useState<FloatingParticle[]>([]);
  const [lanternEmbers, setLanternEmbers] = useState<ScreenLanternEmber[]>([]);
  const nextIdRef = useRef(1);

  const spawnParticle = useCallback(
    (slot: FloatingParticle['slot'], text: string, highlight = false) => {
      const id = nextIdRef.current++;
      const offsetX = (Math.random() - 0.5) * 26;
      setParticles((prev) => [...prev.slice(-13), { id, text, slot, offsetX, highlight }]);
      window.setTimeout(() => {
        setParticles((prev) => prev.filter((p) => p.id !== id));
      }, 1180);
    },
    [],
  );

  const spawnLanternEmber = useCallback((customXPercent?: number) => {
    const id = nextIdRef.current++;
    const startXPercent = customXPercent ?? 76 + (Math.random() - 0.5) * 18;
    const driftX = (Math.random() - 0.5) * 56;
    setLanternEmbers((prev) => [...prev.slice(-10), { id, startXPercent, driftX }]);
    window.setTimeout(() => {
      setLanternEmbers((prev) => prev.filter((e) => e.id !== id));
    }, 3150);
  }, []);

  // Spawn floating lotus embers whenever a wish is submitted externally
  const prevBurstRef = useRef(lanternBurstSignal);
  useEffect(() => {
    if (lanternBurstSignal > prevBurstRef.current) {
      prevBurstRef.current = lanternBurstSignal;
      [32, 50, 68].forEach((pct, idx) => {
        window.setTimeout(() => spawnLanternEmber(pct), idx * 180);
      });
    }
  }, [lanternBurstSignal, spawnLanternEmber]);

  // =========================================================================
  // 1. 🪵 连击电子木鱼 (Tactile Wooden Fish + Combo + [Space] + 60 BPM Auto)
  // =========================================================================
  const [combo, setCombo] = useState(0);
  const comboRef = useRef(0);
  const comboResetTimerRef = useRef<number | null>(null);
  const [woodfishPressed, setWoodfishPressed] = useState(false);
  const [woodfishRippleId, setWoodfishRippleId] = useState(0);
  const [autoBeat, setAutoBeat] = useState(false);
  const autoBeatRef = useRef(autoBeat);
  autoBeatRef.current = autoBeat;
  const onKnockWoodfishRef = useRef(onKnockWoodfish);
  onKnockWoodfishRef.current = onKnockWoodfish;

  const triggerWoodfishTap = useCallback(
    (isAuto = false) => {
      const nextCombo = comboRef.current + 1;
      comboRef.current = nextCombo;
      setCombo(nextCombo);

      if (comboResetTimerRef.current) {
        window.clearTimeout(comboResetTimerRef.current);
      }
      comboResetTimerRef.current = window.setTimeout(() => {
        if (!autoBeatRef.current) {
          comboRef.current = 0;
          setCombo(0);
        }
      }, 2800);

      setWoodfishPressed(true);
      setWoodfishRippleId(nextIdRef.current++);
      window.setTimeout(() => setWoodfishPressed(false), 115);

      onKnockWoodfishRef.current(nextCombo);

      const isMilestone = nextCombo > 1 && nextCombo % 10 === 0;
      const label = isMilestone
        ? `连击 ×${nextCombo} · 心澄`
        : isAuto
          ? nextCombo % 2 === 0
            ? '心静 +1'
            : '功德 +1'
          : nextCombo % 3 === 0
            ? '心静 +1'
            : '功德 +1';
      spawnParticle('woodfish', label, isMilestone);
    },
    [spawnParticle],
  );

  // 60 BPM meditative auto-tap rhythm
  useEffect(() => {
    if (!autoBeat) return;
    triggerWoodfishTap(true);
    const id = window.setInterval(() => {
      triggerWoodfishTap(true);
    }, 1000);
    return () => window.clearInterval(id);
  }, [autoBeat, triggerWoodfishTap]);

  // Global [Space] key listener when not typing in an input
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (!spaceShortcutEnabled || e.code !== 'Space' || e.repeat) return;
      const target = e.target as HTMLElement | null;
      const active = document.activeElement as HTMLElement | null;
      const checkEl = target ?? active;
      if (checkEl) {
        const tag = checkEl.tagName;
        if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || checkEl.isContentEditable) {
          return;
        }
      }
      e.preventDefault();
      triggerWoodfishTap(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [spaceShortcutEnabled, triggerWoodfishTap]);

  useEffect(() => {
    return () => {
      if (comboResetTimerRef.current) window.clearTimeout(comboResetTimerRef.current);
      templeAudio.stopBowlRimRub();
    };
  }, []);

  // =========================================================================
  // 2. 🥣 沉浸式摩擦颂钵 (Tap to Strike / Hold & Circle to Rub Rim Resonance)
  // =========================================================================
  const bowlPadRef = useRef<HTMLDivElement | null>(null);
  const [bowlRippleId, setBowlRippleId] = useState(0);
  const [bowlResonance, setBowlResonance] = useState(0);
  const [malletAngle, setMalletAngle] = useState(-Math.PI / 4);
  const [isRubbingBowl, setIsRubbingBowl] = useState(false);

  const rubRef = useRef({
    down: false,
    pointerId: -1,
    startTime: 0,
    lastX: 0,
    lastY: 0,
    totalDist: 0,
    cx: 0,
    cy: 0,
    angle: -Math.PI / 4,
    userMovedAngle: false,
    audioStarted: false,
    energy: 0,
    lastMeritAt: 0,
    rafId: 0,
  });

  const stopBowlInteraction = useCallback(
    (allowTapStrike: boolean) => {
      const r = rubRef.current;
      if (!r.down) return;
      r.down = false;
      if (r.rafId) cancelAnimationFrame(r.rafId);

      const elapsedMs = performance.now() - r.startTime;
      const wasQuickTap = allowTapStrike && !r.audioStarted && elapsedMs < 240 && r.totalDist < 14;

      if (r.audioStarted) {
        templeAudio.stopBowlRimRub();
      }
      r.audioStarted = false;
      setIsRubbingBowl(false);
      setBowlResonance(0);

      if (wasQuickTap) {
        setBowlRippleId(nextIdRef.current++);
        onStrikeBowl();
        spawnParticle('bowl', `清音 · ${freqLabel}`);
      }
    },
    [freqLabel, onStrikeBowl, spawnParticle],
  );

  const handleBowlPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.preventDefault();
    const el = bowlPadRef.current;
    if (!el) return;
    try {
      el.setPointerCapture(e.pointerId);
    } catch {
      // Ignore synthetic events without active pointerId
    }

    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const initAngle = Math.atan2(e.clientY - cy, e.clientX - cx);
    const now = performance.now();

    const r = rubRef.current;
    r.down = true;
    r.pointerId = e.pointerId;
    r.startTime = now;
    r.lastX = e.clientX;
    r.lastY = e.clientY;
    r.totalDist = 0;
    r.cx = cx;
    r.cy = cy;
    r.angle = initAngle;
    r.userMovedAngle = false;
    r.audioStarted = false;
    r.energy = 0.36;
    r.lastMeritAt = now;

    let prevFrame = now;
    const step = (frameNow: number) => {
      if (!r.down) return;
      const dt = Math.min(0.05, (frameNow - prevFrame) / 1000);
      prevFrame = frameNow;

      if (frameNow - r.startTime > 155 || r.totalDist >= 10) {
        if (!r.audioStarted) {
          r.audioStarted = true;
          setIsRubbingBowl(true);
          templeAudio.unlockAndStartAmbient(baseFreq);
          templeAudio.startBowlRimRub(baseFreq);
          spawnParticle('bowl', `摩钵共鸣 · ${freqLabel}`);
        }
        // Gentle baseline hum when holding; circular motion swells resonance to 100%
        r.energy = Math.max(0.34, r.energy - dt * 0.42);
        if (!r.userMovedAngle) {
          r.angle += dt * 2.5;
        }
        templeAudio.updateBowlRimRub(r.energy, baseFreq);
        setBowlResonance(r.energy);
        setMalletAngle(r.angle);

        if (frameNow - r.lastMeritAt >= 2000) {
          r.lastMeritAt = frameNow;
          onRubBowlMerit();
          spawnParticle('bowl', '泛音澄心 +1', true);
        }
      }
      r.rafId = requestAnimationFrame(step);
    };
    r.rafId = requestAnimationFrame(step);
  };

  const handleBowlPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const r = rubRef.current;
    if (!r.down) return;
    const dx = e.clientX - r.lastX;
    const dy = e.clientY - r.lastY;
    r.lastX = e.clientX;
    r.lastY = e.clientY;
    r.totalDist += Math.hypot(dx, dy);

    const rx = e.clientX - r.cx;
    const ry = e.clientY - r.cy;
    const rad = Math.hypot(rx, ry);
    if (rad >= 5) {
      const nextAngle = Math.atan2(ry, rx);
      let dTheta = nextAngle - r.angle;
      while (dTheta > Math.PI) dTheta -= Math.PI * 2;
      while (dTheta < -Math.PI) dTheta += Math.PI * 2;
      r.angle = nextAngle;
      r.userMovedAngle = true;
      r.energy = Math.min(1, r.energy + Math.min(0.28, Math.abs(dTheta) * 0.48));
      setMalletAngle(nextAngle);
    }
  };

  // =========================================================================
  // 3. 🎋 按住蓄力摇签筒 (Hold-to-Shake Bamboo Fortune Cylinder 0% -> 100%)
  // =========================================================================
  const [shakeProgress, setShakeProgress] = useState(0);
  const [isShaking, setIsShaking] = useState(false);
  const [stickEjectId, setStickEjectId] = useState(0);

  const shakeRef = useRef({
    holding: false,
    progress: 0,
    startTime: 0,
    lastRattleAt: 0,
    rafId: 0,
  });

  const handleFortunePointerDown = (e: React.PointerEvent<HTMLButtonElement>) => {
    e.preventDefault();
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Ignore synthetic events
    }

    templeAudio.unlockAndStartAmbient(baseFreq);
    templeAudio.playBambooRattleTick(0.35);
    onShakeFortuneStart();

    const now = performance.now();
    const s = shakeRef.current;
    s.holding = true;
    s.progress = 8;
    s.startTime = now;
    s.lastRattleAt = now;
    setIsShaking(true);
    setShakeProgress(8);

    let prev = now;
    const loop = (frameNow: number) => {
      if (!s.holding) return;
      const dt = Math.min(0.05, (frameNow - prev) / 1000);
      prev = frameNow;

      s.progress = Math.min(100, s.progress + dt * 94);
      setShakeProgress(s.progress);

      const rattleInterval = Math.max(68, 108 - s.progress * 0.36);
      if (frameNow - s.lastRattleAt >= rattleInterval) {
        s.lastRattleAt = frameNow;
        templeAudio.playBambooRattleTick(s.progress / 100);
      }

      if (s.progress >= 100) {
        s.holding = false;
        setIsShaking(false);
        setShakeProgress(0);
        setStickEjectId(nextIdRef.current++);
        templeAudio.playFortunePop();
        spawnParticle('fortune', '灵签跃出 +1', true);
        window.setTimeout(() => {
          onFortunePopped();
        }, 220);
        return;
      }

      s.rafId = requestAnimationFrame(loop);
    };
    s.rafId = requestAnimationFrame(loop);
  };

  const stopFortuneHold = useCallback(() => {
    const s = shakeRef.current;
    if (!s.holding) return;
    s.holding = false;
    if (s.rafId) cancelAnimationFrame(s.rafId);
    setIsShaking(false);

    const heldMs = performance.now() - s.startTime;
    if (heldMs < 240 && s.progress < 32) {
      // Tactile single-tap nudge: rattle twice & hint hold-to-draw
      templeAudio.playBambooRattleTick(0.5);
      setShakeProgress(34);
      spawnParticle('fortune', '按住蓄满出签');
      window.setTimeout(() => setShakeProgress(0), 260);
    } else {
      setShakeProgress(0);
    }
  }, [spawnParticle]);

  // =========================================================================
  // 4. 🕯️ 供灯祈福 (1-Click Floating Lotus Sky Lanterns)
  // =========================================================================
  const [lanternRippleId, setLanternRippleId] = useState(0);

  const handleLanternClick = () => {
    setLanternRippleId(nextIdRef.current++);
    onLightLantern();
    spawnParticle('lantern', '心灯祈福 +2', true);
    spawnLanternEmber(84 + (Math.random() - 0.5) * 10);
  };

  const ringRadius = 23;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const fortuneDashOffset = ringCircumference * (1 - shakeProgress / 100);

  return (
    <footer className="pointer-events-none fixed inset-x-0 bottom-3.5 z-20 flex flex-col items-center px-2.5 sm:bottom-4">
      {/* Screen-Space Floating Lotus Lantern Embers */}
      <div className="pointer-events-none fixed inset-x-0 bottom-20 z-20 h-64 overflow-visible">
        {lanternEmbers.map((ember) => (
          <div
            key={ember.id}
            style={
              {
                left: `${ember.startXPercent}%`,
                '--drift-x': `${ember.driftX}px`,
              } as React.CSSProperties
            }
            className="animate-lantern-ember absolute bottom-0 flex flex-col items-center"
          >
            <div className="relative flex h-7 w-7 items-center justify-center">
              <div className="absolute inset-0 rounded-full bg-amber-400/45 blur-md" />
              <svg viewBox="0 0 32 32" className="relative h-6 w-6 drop-shadow-[0_0_8px_rgba(255,196,88,0.95)]">
                <path
                  d="M16 5 C19 10, 20 14, 16 18 C12 14, 13 10, 16 5 Z"
                  fill="#fff3c4"
                />
                <path
                  d="M9 17 C11 14, 14 16, 16 20 C18 16, 21 14, 23 17 C21 21, 19 23, 16 23 C13 23, 11 21, 9 17 Z"
                  fill="#f59e6c"
                />
                <ellipse cx="16" cy="23.5" rx="7.5" ry="2.2" fill="#e2b65a" opacity="0.85" />
              </svg>
            </div>
          </div>
        ))}
      </div>

      {/* Main Translucent Zen Tactile Instrument & Ritual Console */}
      <div className="zen-panel pointer-events-auto relative flex max-w-full flex-wrap items-center justify-center gap-1.5 rounded-2xl border border-[#d4a548]/35 px-2.5 py-2 shadow-[0_20px_55px_rgba(0,0,0,0.75)] sm:gap-2.5 sm:px-3.5">
        {/* Tactile 4-Instrument Cluster */}
        <div className="relative flex items-center gap-1.5 sm:gap-2">
          {/* Floating Golden Ripple Particles Layer */}
          <div className="pointer-events-none absolute inset-x-0 -top-3 z-30 h-0 overflow-visible">
            {particles.map((p) => (
              <div
                key={p.id}
                style={{ left: `calc(${SLOT_X_PERCENT[p.slot]}% + ${p.offsetX}px)` }}
                className={`animate-particle-up absolute bottom-0 whitespace-nowrap rounded-full border px-2 py-0.5 text-[11px] font-bold tracking-wide shadow-lg backdrop-blur-sm ${
                  p.highlight
                    ? 'border-amber-200/70 bg-amber-500/30 text-[#fff6d6]'
                    : 'border-[#e2b65a]/40 bg-[#1c120b]/85 text-[#fde6a6]'
                }`}
              >
                {p.text}
              </div>
            ))}
          </div>

          {/* 1. 🪵 连击电子木鱼 + 60BPM Auto-Meditation Toggle */}
          <div className="relative flex items-center rounded-xl border border-[#d4a548]/30 bg-gradient-to-b from-[#281a11]/90 to-[#160e09]/95 p-1 pr-1.5">
            <button
              type="button"
              onClick={() => triggerWoodfishTap(false)}
              title="点击或按 [Space] 空格键敲击木鱼"
              className="group relative flex items-center gap-2 rounded-lg px-2 py-1 text-left transition hover:bg-[#d4a548]/12 focus:outline-none"
            >
              <div className="relative flex h-10 w-10 items-center justify-center">
                {woodfishRippleId > 0 && (
                  <span
                    key={woodfishRippleId}
                    className="animate-zen-ripple pointer-events-none absolute inset-0 rounded-full border border-[#f5cd75]/80"
                  />
                )}
                {combo >= 2 && (
                  <span className="pointer-events-none absolute -inset-0.5 rounded-full border border-amber-300/45 shadow-[0_0_12px_rgba(245,198,92,0.35)]" />
                )}

                {/* Sculpted Sandalwood & Gold Wooden Fish SVG */}
                <svg
                  viewBox="0 0 48 48"
                  className={`h-9 w-9 transition-transform duration-100 ${
                    woodfishPressed ? 'scale-[0.86] -rotate-3' : 'group-hover:scale-105'
                  }`}
                >
                  <defs>
                    <radialGradient id="wfBody" cx="38%" cy="32%" r="68%">
                      <stop offset="0%" stopColor="#f5cc78" />
                      <stop offset="52%" stopColor="#bd8132" />
                      <stop offset="100%" stopColor="#6a3e14" />
                    </radialGradient>
                  </defs>
                  <ellipse cx="24" cy="39" rx="13" ry="3.2" fill="#8b1e1e" opacity="0.85" />
                  <path
                    d="M10 27 C10 15, 22 10, 32 14 C39 17, 41 24, 38 31 C35 36, 26 38, 17 36 C12 35, 10 31, 10 27 Z"
                    fill="url(#wfBody)"
                    stroke="#fde6a6"
                    strokeWidth="1.2"
                  />
                  <path
                    d="M12 28 C18 26.5, 26 27, 32 29.5"
                    stroke="#2a1408"
                    strokeWidth="2.4"
                    strokeLinecap="round"
                    fill="none"
                  />
                  <circle cx="29.5" cy="22.5" r="2.2" fill="#2a1408" />
                  <circle cx="25" cy="19.5" r="1.3" fill="#fde8b8" opacity="0.7" />
                </svg>
              </div>

              <div className="leading-tight">
                <div className="flex items-center gap-1">
                  <span className="text-xs font-bold text-[#fde8b8]">木鱼</span>
                  <span className="hidden rounded border border-[#d4a548]/35 bg-black/40 px-1 py-0.2 text-[9px] font-medium text-[#cbb894] sm:inline">
                    Space
                  </span>
                </div>
                <div className="mt-0.5 text-[10px] font-medium text-[#e2b65a]">
                  {combo >= 2 ? `连击 ×${combo}` : '功德 +1'}
                </div>
              </div>
            </button>

            {/* 60 BPM Auto Meditation Toggle */}
            <button
              type="button"
              onClick={() => setAutoBeat((v) => !v)}
              title="开启/关闭 60 BPM 自动静心木鱼节拍"
              className={`ml-0.5 flex flex-col items-center justify-center rounded-lg border px-1.5 py-1 text-[10px] leading-tight transition ${
                autoBeat
                  ? 'border-amber-300/65 bg-amber-500/25 font-bold text-[#fff1c9] shadow-[0_0_12px_rgba(245,195,88,0.3)]'
                  : 'border-white/10 bg-white/[0.04] text-[#cbb894]/85 hover:border-[#d4a548]/40 hover:text-[#fde8b8]'
              }`}
            >
              <span>☯</span>
              <span className="text-[9px]">{autoBeat ? '60BPM' : '自动'}</span>
            </button>
          </div>

          {/* 2. 🥣 沉浸式摩擦颂钵 (Tap to Strike / Hold & Circle to Rub Rim) */}
          <div
            ref={bowlPadRef}
            role="button"
            tabIndex={0}
            aria-label={`颂钵 ${freqLabel} 点击叩击，按住转圈摩钵共鸣`}
            title={`点击叩响颂钵 (${freqLabel}) · 按住转圈摩钵泛音共鸣`}
            onPointerDown={handleBowlPointerDown}
            onPointerMove={handleBowlPointerMove}
            onPointerUp={() => stopBowlInteraction(true)}
            onPointerCancel={() => stopBowlInteraction(false)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                setBowlRippleId(nextIdRef.current++);
                onStrikeBowl();
                spawnParticle('bowl', `清音 · ${freqLabel}`);
              }
            }}
            className={`group relative flex cursor-pointer touch-none select-none items-center gap-2 rounded-xl border px-2.5 py-1.5 transition ${
              isRubbingBowl
                ? 'border-amber-300/75 bg-amber-500/20 shadow-[0_0_24px_rgba(245,196,88,0.38)]'
                : 'border-[#d4a548]/30 bg-gradient-to-b from-[#281a11]/90 to-[#160e09]/95 hover:border-[#d4a548]/60'
            }`}
          >
            <div className="relative flex h-10 w-10 items-center justify-center">
              {bowlRippleId > 0 && (
                <span
                  key={bowlRippleId}
                  className="animate-zen-ripple pointer-events-none absolute inset-0 rounded-full border-2 border-[#fbd37c]/85"
                />
              )}

              {/* Glowing Sacred Mandala Resonance Waves when rubbing */}
              {isRubbingBowl && (
                <>
                  <svg
                    viewBox="0 0 64 64"
                    style={{ opacity: 0.35 + bowlResonance * 0.65 }}
                    className="animate-mandala-spin pointer-events-none absolute -inset-2.5 h-15 w-15"
                  >
                    <circle
                      cx="32"
                      cy="32"
                      r="27"
                      fill="none"
                      stroke="#fde08d"
                      strokeWidth="1"
                      strokeDasharray="4 4"
                    />
                    {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => (
                      <ellipse
                        key={deg}
                        cx="32"
                        cy="9"
                        rx="3.2"
                        ry="6"
                        fill="none"
                        stroke="#f6c45c"
                        strokeWidth="1"
                        transform={`rotate(${deg} 32 32)`}
                      />
                    ))}
                  </svg>
                  {/* Orbiting Wooden Mallet Rim Contact Point */}
                  <span
                    style={{
                      transform: `translate(${Math.cos(malletAngle) * 18}px, ${Math.sin(malletAngle) * 18}px)`,
                    }}
                    className="pointer-events-none absolute h-2.5 w-2.5 rounded-full bg-[#fff5d1] shadow-[0_0_10px_#ffcf5c]"
                  />
                </>
              )}

              {/* Bronze Singing Bowl Top-Angle SVG */}
              <svg viewBox="0 0 48 48" className="h-9 w-9 transition-transform group-hover:scale-105">
                <defs>
                  <linearGradient id="bowlGold" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="#ffe7a3" />
                    <stop offset="50%" stopColor="#d49c3d" />
                    <stop offset="100%" stopColor="#754c14" />
                  </linearGradient>
                </defs>
                <circle
                  cx="24"
                  cy="24"
                  r="17"
                  fill="#1f130a"
                  stroke="url(#bowlGold)"
                  strokeWidth="3"
                />
                <circle
                  cx="24"
                  cy="24"
                  r="11.5"
                  fill="none"
                  stroke="#f5cd75"
                  strokeWidth="1"
                  opacity={0.45 + bowlResonance * 0.55}
                />
                <circle
                  cx="24"
                  cy="24"
                  r="4.5"
                  fill="#e2b65a"
                  opacity={0.45 + bowlResonance * 0.55}
                />
              </svg>
            </div>

            <div className="leading-tight">
              <div className="text-xs font-bold text-[#fde8b8]">
                {isRubbingBowl ? '摩钵共鸣' : '颂钵'}
              </div>
              <div className="mt-0.5 text-[10px] font-medium text-[#e2b65a]">
                {isRubbingBowl ? `${Math.round(bowlResonance * 100)}% 泛音` : freqLabel}
              </div>
            </div>
          </div>

          {/* 3. 🎋 按住蓄力摇签筒 (Hold-to-Shake Bamboo Fortune Cylinder) */}
          <button
            type="button"
            onPointerDown={handleFortunePointerDown}
            onPointerUp={stopFortuneHold}
            onPointerCancel={stopFortuneHold}
            title="按住不放摇动竹签筒，蓄满 100% 跃出灵签"
            className={`group relative flex cursor-pointer touch-none select-none items-center gap-2 rounded-xl border px-2.5 py-1.5 text-left transition focus:outline-none ${
              isShaking
                ? 'border-amber-300/75 bg-amber-500/20 shadow-[0_0_20px_rgba(245,196,88,0.35)]'
                : 'border-[#d4a548]/30 bg-gradient-to-b from-[#281a11]/90 to-[#160e09]/95 hover:border-[#d4a548]/60'
            }`}
          >
            <div className="relative flex h-10 w-10 items-center justify-center">
              {/* Golden Sincerity Progress Ring (0% -> 100%) */}
              <svg viewBox="0 0 52 52" className="pointer-events-none absolute inset-0 h-full w-full -rotate-90">
                <circle
                  cx="26"
                  cy="26"
                  r={ringRadius}
                  fill="none"
                  stroke="rgba(212, 165, 72, 0.18)"
                  strokeWidth="2.6"
                />
                {shakeProgress > 0 && (
                  <circle
                    cx="26"
                    cy="26"
                    r={ringRadius}
                    fill="none"
                    stroke="#ffd875"
                    strokeWidth="3"
                    strokeLinecap="round"
                    strokeDasharray={ringCircumference}
                    strokeDashoffset={fortuneDashOffset}
                  />
                )}
              </svg>

              {/* Ejected Golden Fortune Slip Visual at 100% */}
              {stickEjectId > 0 && (
                <span
                  key={stickEjectId}
                  className="animate-stick-eject pointer-events-none absolute left-1/2 top-0 z-20 h-6 w-1.5 rounded-full bg-gradient-to-t from-[#d4a548] via-[#fff2c2] to-[#e11d48] shadow-[0_0_10px_#ffd875]"
                />
              )}

              {/* Bamboo Cylinder + Divination Sticks SVG */}
              <svg
                viewBox="0 0 48 48"
                className={`h-8 w-8 transition-transform ${
                  isShaking ? 'animate-bamboo-shake' : 'group-hover:scale-105'
                }`}
              >
                {/* Bamboo sticks peeking out */}
                <line x1="19" y1="9" x2="21" y2="20" stroke="#f5d07a" strokeWidth="2" strokeLinecap="round" />
                <line x1="24" y1="7" x2="24" y2="20" stroke="#ffe7a3" strokeWidth="2.2" strokeLinecap="round" />
                <line x1="29" y1="10" x2="27" y2="20" stroke="#e2b65a" strokeWidth="2" strokeLinecap="round" />
                <circle cx="24" cy="7" r="1.3" fill="#ef4444" />
                {/* Cylinder body */}
                <rect
                  x="15"
                  y="18"
                  width="18"
                  height="22"
                  rx="3.5"
                  fill="#7c4d1e"
                  stroke="#f3cf7a"
                  strokeWidth="1.4"
                />
                <line x1="15.5" y1="24" x2="32.5" y2="24" stroke="#f3cf7a" strokeWidth="1" opacity="0.7" />
                <line x1="15.5" y1="34" x2="32.5" y2="34" stroke="#f3cf7a" strokeWidth="1" opacity="0.7" />
              </svg>
            </div>

            <div className="leading-tight">
              <div className="text-xs font-bold text-[#fde8b8]">摇签筒</div>
              <div className="mt-0.5 text-[10px] font-medium text-[#e2b65a]">
                {shakeProgress > 0 ? `${Math.round(shakeProgress)}% 诚心` : '按住求签'}
              </div>
            </div>
          </button>

          {/* 4. 🕯️ 供灯祈福 (1-Click Floating Lotus Sky Lanterns) */}
          <button
            type="button"
            onClick={handleLanternClick}
            title="点亮一盏祈福莲花灯升入古寺夜空（功德 +2）"
            className="group relative flex items-center gap-2 rounded-xl border border-[#d4a548]/30 bg-gradient-to-b from-[#281a11]/90 to-[#160e09]/95 px-2.5 py-1.5 text-left transition hover:border-amber-300/60 hover:bg-amber-500/10 focus:outline-none"
          >
            <div className="relative flex h-10 w-10 items-center justify-center">
              {lanternRippleId > 0 && (
                <span
                  key={lanternRippleId}
                  className="animate-zen-ripple pointer-events-none absolute inset-0 rounded-full border border-amber-300/80"
                />
              )}
              <div className="pointer-events-none absolute h-6 w-6 rounded-full bg-amber-400/25 blur-sm transition group-hover:bg-amber-300/40" />
              {/* Glowing Lotus Lantern SVG */}
              <svg viewBox="0 0 48 48" className="relative h-9 w-9 transition-transform group-hover:scale-105">
                {/* Warm candle flame */}
                <path
                  d="M24 9 C28 15, 29 20, 24 25 C19 20, 20 15, 24 9 Z"
                  fill="#fff4c4"
                />
                <path
                  d="M24 13 C26.5 17, 26.8 20, 24 23.5 C21.2 20, 21.5 17, 24 13 Z"
                  fill="#ffb732"
                />
                {/* Lotus petals */}
                <path
                  d="M12 25 C15 21, 20 23, 24 29 C28 23, 33 21, 36 25 C34 31, 29 34, 24 34 C19 34, 14 31, 12 25 Z"
                  fill="#f29aa8"
                  stroke="#fde6a6"
                  strokeWidth="1"
                />
                <ellipse cx="24" cy="35" rx="11" ry="2.8" fill="#d4a548" />
              </svg>
            </div>

            <div className="leading-tight">
              <div className="text-xs font-bold text-[#fde8b8]">点亮心灯</div>
              <div className="mt-0.5 text-[10px] font-medium text-[#e2b65a]">
                {lanternCount > 0 ? `已供 ${lanternCount} 盏` : '莲灯升空'}
              </div>
            </div>
          </button>
        </div>

        {/* Subtle Gold Divider */}
        <div className="hidden h-9 w-px bg-[#d4a548]/25 md:block" />

        {/* Contextual Hall / Courtyard Quick Ritual Pills */}
        {!activeHall ? (
          <div className="flex flex-wrap items-center justify-center gap-1.5">
            <button
              type="button"
              onClick={onOpenWishModal}
              className="animate-pulse-glow flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#e6bc63] to-[#b58129] px-3.5 py-2 text-xs font-bold text-[#1a1007] shadow-md transition hover:brightness-110"
            >
              <Flame className="h-3.5 w-3.5" />
              <span>焚香许愿</span>
            </button>

            <button
              type="button"
              onClick={onEnterMainHallKneel}
              className="flex items-center gap-1.5 rounded-xl border border-[#d4a548]/40 bg-[#d4a548]/12 px-3 py-2 text-xs font-semibold text-[#fde8b8] transition hover:bg-[#d4a548]/25"
            >
              <Compass className="h-3.5 w-3.5 text-[#e2b65a]" />
              <span>入殿跪拜</span>
            </button>

            <button
              type="button"
              onClick={onStrikeTempleBell}
              className="flex items-center gap-1 rounded-xl border border-white/15 bg-black/40 px-2.5 py-2 text-xs text-[#cbb894] transition hover:border-[#d4a548]/50 hover:text-[#fde8b8]"
              title="叩响庭院古钟"
            >
              <Bell className="h-3.5 w-3.5 text-[#e2b65a]" />
              <span>叩钟</span>
            </button>
          </div>
        ) : (
          <div className="flex flex-wrap items-center justify-center gap-1.5">
            <button
              type="button"
              onClick={onLightIncense}
              className={`flex items-center gap-1 rounded-xl border px-3 py-2 text-xs font-medium transition ${
                hasIncense
                  ? 'border-amber-400/50 bg-amber-500/20 text-amber-200'
                  : 'border-[#d4a548]/35 bg-white/5 text-[#fde8b8] hover:bg-[#d4a548]/15'
              }`}
            >
              <Flame className="h-3.5 w-3.5" />
              <span>{hasIncense ? '添香' : '敬香'}</span>
            </button>

            {!isKneeling ? (
              <button
                type="button"
                onClick={onKneel}
                className="flex items-center gap-1.5 rounded-xl border border-[#d4a548]/45 bg-[#d4a548]/15 px-3 py-2 text-xs font-semibold text-[#fde8b8] transition hover:bg-[#d4a548]/25"
              >
                <HeartHandshake className="h-3.5 w-3.5 text-[#e2b65a]" />
                <span>跪拜</span>
              </button>
            ) : (
              <>
                <button
                  type="button"
                  onClick={onBow}
                  className="animate-pulse-glow flex items-center gap-1 rounded-xl bg-gradient-to-r from-[#e2b65a] to-[#b58129] px-3 py-2 text-xs font-bold text-[#1a1007] transition hover:brightness-110"
                >
                  <HandHeart className="h-3.5 w-3.5" />
                  <span>三拜 +3</span>
                </button>
                <button
                  type="button"
                  onClick={onStandUp}
                  className="rounded-xl border border-white/15 bg-black/40 px-2.5 py-2 text-xs text-[#cbb894] transition hover:text-white"
                >
                  起身
                </button>
              </>
            )}

            <button
              type="button"
              onClick={onOpenWishModal}
              className="flex items-center gap-1 rounded-xl bg-gradient-to-r from-[#e2b65a] to-[#b58129] px-3 py-2 text-xs font-bold text-[#1a1007] shadow-md transition hover:brightness-110"
            >
              <Flame className="h-3.5 w-3.5" />
              <span>许愿</span>
            </button>

            <button
              type="button"
              onClick={onToggleOracle}
              className="flex items-center gap-1 rounded-xl border border-amber-300/45 bg-amber-500/20 px-3 py-2 text-xs font-semibold text-[#fff0c7] transition hover:bg-amber-500/30"
            >
              <Sparkles className="h-3.5 w-3.5" />
              <span>{oracleOpen ? '收起' : '禅示'}</span>
            </button>

            <button
              type="button"
              onClick={onLeaveHall}
              className="rounded-xl border border-white/15 bg-black/40 px-2.5 py-2 text-xs text-[#cbb894] transition hover:text-white"
            >
              出殿
            </button>
          </div>
        )}
      </div>
    </footer>
  );
};
