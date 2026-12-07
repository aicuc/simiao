import React, { useRef, useState, useMemo, useCallback, useEffect } from 'react';
import {
  Flame,
  Volume2,
  VolumeX,
  Sparkles,
  ScrollText,
  HelpCircle,
  Sun,
  Moon,
  Sunrise,
  Sunset,
  Clock,
  Eye,
  Users,
} from 'lucide-react';
import { HALLS, HALL_MAP, type HallId } from './data/halls';
import { drawFortuneForHall, type FortuneSlip } from './data/fortunes';
import {
  resolveTimePhaseFromDate,
  type InteractMeta,
  type TimeMode,
  type TimePhase,
} from './engine/templeBuilder';
import { templeAudio } from './audio/TempleAudioEngine';
import { askDeityOracle } from './ai/oracleEngine';
import {
  generateDeityFuturePacks,
  type CelebrityFuturePack,
  type DeityFutureManifestation,
} from './ai/futurePackEngine';
import { useTempleStore } from './state/templeStore';
import { TempleCanvas, type CameraViewMode, type TempleCanvasHandle } from './components/TempleCanvas';
import { TactileRitualDock } from './components/TactileRitualDock';
import { OracleDrawer } from './components/OracleDrawer';
import { FortuneModal } from './components/FortuneModal';
import { MeritAndWishesModal } from './components/MeritAndWishesModal';
import { FuturePacksModal } from './components/FuturePacksModal';

export function App() {
  const canvasRef = useRef<TempleCanvasHandle | null>(null);
  const {
    state,
    chatByHall,
    addMerit,
    lightLantern,
    lightIncense,
    isIncenseLit,
    recordFortune,
    recordWish,
    attachManifestationToLatestWish,
    selectFuturePack,
    updateAISettings,
    appendChatMessage,
    clearHallChat,
  } = useTempleStore();

  const [currentHallId, setCurrentHallId] = useState<HallId | null>(null);
  const [isKneeling, setIsKneeling] = useState(false);
  const [hoverLabel, setHoverLabel] = useState<string | null>(null);
  const [muted, setMuted] = useState(false);
  const [oracleOpen, setOracleOpen] = useState(false);
  const [oracleLoading, setOracleLoading] = useState(false);
  const [futurePacksOpen, setFuturePacksOpen] = useState(false);
  const [activeManifestation, setActiveManifestation] = useState<DeityFutureManifestation | null>(null);
  const [pendingManifestation, setPendingManifestation] = useState<DeityFutureManifestation | null>(null);
  const pendingManifestationRef = useRef<DeityFutureManifestation | null>(null);
  pendingManifestationRef.current = pendingManifestation;
  const [ritualOverlay, setRitualOverlay] = useState<{
    phase: 'praying' | 'gift_descending';
    hallId: HallId;
    wishText: string;
  } | null>(null);
  const [prayerStepIdx, setPrayerStepIdx] = useState(0);
  const [focusedParcelIndex, setFocusedParcelIndex] = useState<number | null>(null);
  const [unboxedMap, setUnboxedMap] = useState<Record<string, boolean>>({});
  const [isHistoricalView, setIsHistoricalView] = useState(false);
  const [activeFortune, setActiveFortune] = useState<FortuneSlip | null>(null);
  const [fortuneModalSlip, setFortuneModalSlip] = useState<FortuneSlip | null>(null);
  const [modalTab, setModalTab] = useState<'wishes' | 'fortunes' | 'ai' | null>(null);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [showGuide, setShowGuide] = useState(false);
  const [showGesturePill, setShowGesturePill] = useState(true);
  const [lanternBurstSignal, setLanternBurstSignal] = useState(0);
  const [timeMode, setTimeMode] = useState<TimeMode>('auto');
  const [autoTime, setAutoTime] = useState(() => resolveTimePhaseFromDate());
  const [viewMode, setViewMode] = useState<CameraViewMode>('third');

  useEffect(() => {
    const timer = window.setTimeout(() => setShowGesturePill(false), 7500);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    const id = window.setInterval(() => {
      setAutoTime(resolveTimePhaseFromDate());
    }, 30000);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    if (ritualOverlay?.phase !== 'praying') {
      setPrayerStepIdx(0);
      return;
    }
    const t1 = window.setTimeout(() => setPrayerStepIdx(1), 1350);
    const t2 = window.setTimeout(() => setPrayerStepIdx(2), 2750);
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
    };
  }, [ritualOverlay]);

  const effectiveTimePhase: TimePhase = timeMode === 'auto' ? autoTime.phase : timeMode;

  const activeHall = currentHallId ? HALL_MAP[currentHallId] : null;

  const incenseLitMap = useMemo(() => {
    const map: Partial<Record<HallId, boolean>> = {};
    HALLS.forEach((h) => {
      map[h.id] = isIncenseLit(h.id);
    });
    return map;
  }, [isIncenseLit]);

  const showToast = useCallback((msg: string) => {
    setToastMsg(msg);
    window.setTimeout(() => {
      setToastMsg((prev) => (prev === msg ? null : prev));
    }, 2800);
  }, []);

  const toggleViewMode = useCallback(() => {
    const next: CameraViewMode = viewMode === 'third' ? 'first' : 'third';
    setViewMode(next);
    showToast(next === 'third' ? '已切换至第三人称视角（滚轮可缩放距离）' : '已切换至第一人称沉浸视角');
  }, [viewMode, showToast]);

  const handleLightIncense = useCallback(
    (hallId: HallId) => {
      templeAudio.unlockAndStartAmbient(HALL_MAP[hallId].baseFreq);
      templeAudio.playIncenseChime();
      lightIncense(hallId);
      canvasRef.current?.triggerIncenseVisual(hallId, true);
      showToast(`${HALL_MAP[hallId].shortName}敬香 · 功德 +3`);
    },
    [lightIncense, showToast],
  );

  const handleKnockWoodfish = useCallback(
    (hallId: HallId, combo = 1, silentToast = false) => {
      templeAudio.unlockAndStartAmbient(HALL_MAP[hallId].baseFreq);
      templeAudio.playWoodenFish(combo);
      addMerit(1);
      canvasRef.current?.triggerWoodfishVisual(hallId);
      if (!silentToast) {
        showToast('木鱼轻叩 · 功德 +1');
      }
    },
    [addMerit, showToast],
  );

  const handleStrikeBowl = useCallback(
    (hallId: HallId, silentToast = false) => {
      const h = HALL_MAP[hallId];
      templeAudio.unlockAndStartAmbient(h.baseFreq);
      templeAudio.playSingingBowl(h.baseFreq * 2);
      addMerit(1);
      canvasRef.current?.triggerBowlVisual(hallId);
      if (!silentToast) {
        showToast(`颂钵清音 · ${Number(h.baseFreq.toFixed(1))}Hz`);
      }
    },
    [addMerit, showToast],
  );

  const handleInstantFortunePop = useCallback(
    (hallId: HallId) => {
      const h = HALL_MAP[hallId];
      const slip = drawFortuneForHall(hallId);
      setActiveFortune(slip);
      setFortuneModalSlip(slip);
      recordFortune(hallId, h.name, slip);
    },
    [recordFortune],
  );

  const handleLightSkyLantern = useCallback(() => {
    const freq = currentHallId ? HALL_MAP[currentHallId].baseFreq : 136.1;
    templeAudio.unlockAndStartAmbient(freq);
    templeAudio.playLanternChime();
    lightLantern(1);
    canvasRef.current?.spawnSkyLantern(1);
  }, [currentHallId, lightLantern]);

  const handleDrawFortune = useCallback(
    (hallId: HallId) => {
      const h = HALL_MAP[hallId];
      templeAudio.unlockAndStartAmbient(h.baseFreq);
      templeAudio.playFortuneShake();
      canvasRef.current?.triggerFortuneVisual(hallId);
      showToast('摇签中…');
      window.setTimeout(() => {
        const slip = drawFortuneForHall(hallId);
        setActiveFortune(slip);
        setFortuneModalSlip(slip);
        recordFortune(hallId, h.name, slip);
      }, 1050);
    },
    [recordFortune, showToast],
  );

  const handleBow = useCallback(() => {
    if (!currentHallId) return;
    templeAudio.unlockAndStartAmbient(HALL_MAP[currentHallId].baseFreq);
    canvasRef.current?.performBow();
    addMerit(3);
    showToast('虔诚三拜 · 功德 +3');
  }, [currentHallId, addMerit, showToast]);

  const handleInteract = useCallback(
    (meta: InteractMeta) => {
      setShowGuide(false);
      if (meta.type === 'door' && meta.hallId) {
        canvasRef.current?.walkToHall(meta.hallId, false);
        return;
      }
      if (meta.type === 'cushion' && meta.hallId) {
        canvasRef.current?.kneelInHall(meta.hallId, meta.cushionIndex ?? 1);
        return;
      }
      if (meta.type === 'incense' && meta.hallId) {
        handleLightIncense(meta.hallId);
        return;
      }
      if (meta.type === 'woodfish' && meta.hallId) {
        handleKnockWoodfish(meta.hallId);
        return;
      }
      if (meta.type === 'bowl' && meta.hallId) {
        handleStrikeBowl(meta.hallId);
        return;
      }
      if (meta.type === 'fortune' && meta.hallId) {
        handleDrawFortune(meta.hallId);
        return;
      }
      if (meta.type === 'deity' && meta.hallId) {
        if (currentHallId !== meta.hallId) {
          canvasRef.current?.kneelInHall(meta.hallId, 1);
        }
        setOracleOpen(true);
        return;
      }
      if (meta.type === 'divine_gift') {
        const ready = pendingManifestationRef.current;
        if (ready) {
          const pIdx = typeof meta.giftIndex === 'number' ? meta.giftIndex : 0;
          setIsHistoricalView(false);
          setFocusedParcelIndex(pIdx);
          setActiveManifestation(ready);
          setFuturePacksOpen(true);
        }
        return;
      }
      if (meta.type === 'courtyard_cauldron') {
        templeAudio.unlockAndStartAmbient(136.1);
        templeAudio.playTempleBell();
        addMerit(2);
        canvasRef.current?.spawnSkyLantern(1);
        showToast('宝鼎幽钟 · 功德 +2');
      }
    },
    [
      addMerit,
      currentHallId,
      handleDrawFortune,
      handleKnockWoodfish,
      handleLightIncense,
      handleStrikeBowl,
      showToast,
    ],
  );

  const handleSendWish = useCallback(
    async (wishText: string, explicitHallId?: HallId) => {
      const targetHallId = explicitHallId ?? currentHallId ?? 'daxiong';
      const hall = HALL_MAP[targetHallId];
      templeAudio.unlockAndStartAmbient(hall.baseFreq);

      const userMsg = { role: 'user' as const, content: wishText, timestamp: Date.now() };
      appendChatMessage(targetHallId, userMsg);
      setOracleLoading(true);

      const history = chatByHall[targetHallId] ?? [];
      const res = await askDeityOracle(
        state.aiSettings,
        {
          hall,
          hasIncense: isIncenseLit(targetHallId),
          isKneeling,
          meritCount: state.meritCount,
          currentFortune: activeFortune?.hallFocus === targetHallId ? activeFortune : activeFortune,
          history,
        },
        wishText,
      );

      setOracleLoading(false);
      appendChatMessage(targetHallId, {
        role: 'assistant',
        content: res.reply,
        timestamp: Date.now(),
      });
      recordWish(hall.id, hall.name, hall.deityName, wishText, res.reply);
      templeAudio.playIncenseChime();
      lightLantern(1);
      canvasRef.current?.spawnSkyLantern(1);
      setLanternBurstSignal((n) => n + 1);

      if (res.fallbackReason) {
        showToast(`云端 AI 繁忙，已由禅意引擎即刻响应`);
      }
    },
    [
      activeFortune,
      appendChatMessage,
      chatByHall,
      currentHallId,
      isIncenseLit,
      isKneeling,
      recordWish,
      showToast,
      state.aiSettings,
      state.meritCount,
    ],
  );

  const handleTearOpenParcel = useCallback((parcelIndex: number, pack: CelebrityFuturePack) => {
    setUnboxedMap((prev) => ({ ...prev, [pack.id]: true }));
    canvasRef.current?.openDroppedParcelVisual(parcelIndex, pack.celebrityName);
  }, []);

  const handleStartImmersiveWish = useCallback(
    async (hallId: HallId, wishText: string, fromDrawer = false) => {
      const hall = HALL_MAP[hallId];
      setShowGuide(false);
      setFuturePacksOpen(false);
      setOracleOpen(false);
      setActiveManifestation(null);
      setPendingManifestation(null);
      setFocusedParcelIndex(null);
      setUnboxedMap({});
      setIsHistoricalView(false);
      canvasRef.current?.clearDivineGiftVisual();

      // Unlock hall ambience, light 3 incense sticks, release floating lotus lanterns, kneel & bow 3 times!
      templeAudio.unlockAndStartAmbient(hall.baseFreq);
      templeAudio.playIncenseChime();
      lightIncense(hallId);
      lightLantern(1);
      canvasRef.current?.spawnSkyLantern(3);
      setLanternBurstSignal((n) => n + 1);
      canvasRef.current?.performWishRitual(hallId);
      setRitualOverlay({ phase: 'praying', hallId, wishText });

      if (!fromDrawer) {
        appendChatMessage(hallId, {
          role: 'user',
          content: wishText,
          timestamp: Date.now(),
        });
      }

      // Ensure all 3 solemn kowtow bows complete before the parcels drop onto the floor!
      const [manifestation] = await Promise.all([
        generateDeityFuturePacks(state.aiSettings, {
          hall,
          wishText,
          hasIncense: true,
          isKneeling: true,
          currentFortune: activeFortune,
        }),
        new Promise((resolve) => window.setTimeout(resolve, 4100)),
      ]);

      attachManifestationToLatestWish(manifestation);
      appendChatMessage(hallId, {
        role: 'assistant',
        content: `${manifestation.deityBlessing}\n\n（座前啪嗒落下三个神秘包裹，拆开即可查看包裹里的未来与物品）`,
        timestamp: Date.now(),
        manifestationId: manifestation.id,
      });

      // Drop 3 physical wrapped parcels from the statue onto the hall floor in front of the user!
      templeAudio.playTempleBell();
      canvasRef.current?.triggerDivineGiftDescent(hallId);
      setPendingManifestation(manifestation);
      setActiveManifestation(manifestation);
      setRitualOverlay({ phase: 'gift_descending', hallId, wishText });
    },
    [
      activeFortune,
      appendChatMessage,
      attachManifestationToLatestWish,
      lightIncense,
      lightLantern,
      state.aiSettings,
    ],
  );

  const handleSelectFuturePack = useCallback(
    (manifestationId: string, packId: string) => {
      selectFuturePack(manifestationId, packId);
      setActiveManifestation((prev) =>
        prev && prev.id === manifestationId ? { ...prev, selectedPackId: packId } : prev,
      );
      setPendingManifestation((prev) =>
        prev && prev.id === manifestationId ? { ...prev, selectedPackId: packId } : prev,
      );
      templeAudio.playSingingBowl(activeHall?.baseFreq ? activeHall.baseFreq * 2 : 272.2);
      showToast('已收下这份未来包裹，心愿牌已镌刻于祈福红木墙！');
    },
    [selectFuturePack, activeHall, showToast],
  );

  const handleOpenManifestationById = useCallback(
    (manifestationId: string) => {
      const found = state.wishes.find((w) => w.manifestation?.id === manifestationId)?.manifestation;
      if (found) {
        setIsHistoricalView(true);
        setFocusedParcelIndex(0);
        setActiveManifestation(found);
        setFuturePacksOpen(true);
      }
    },
    [state.wishes],
  );

  const handleConsultDeityAboutPack = useCallback(
    (manifestation: DeityFutureManifestation, pack: CelebrityFuturePack) => {
      setFuturePacksOpen(false);
      if (currentHallId !== manifestation.hallId) {
        canvasRef.current?.walkToHall(manifestation.hallId, true);
      }
      setOracleOpen(true);
      const followUp = `我决定参考您赐予的【${pack.celebrityName} · ${pack.packName}】路线来实现「${manifestation.wishText}」。围绕关键词「${pack.keywords.map((k) => k.word).join('、')}」，请指点我接下来 7 天最该落地的第一步行动。`;
      handleSendWish(followUp, manifestation.hallId);
    },
    [currentHallId, handleSendWish],
  );

  const handleAskDeityExplainSlip = useCallback(
    (slip: FortuneSlip) => {
      const hallId = currentHallId ?? (slip.hallFocus === 'all' ? 'daxiong' : slip.hallFocus);
      setActiveFortune(slip);
      setFortuneModalSlip(null);
      setModalTab(null);
      setOracleOpen(true);
      handleSendWish(
        `我方才在${HALL_MAP[hallId].name}求得【${slip.numberLabel} · ${slip.grade}《${slip.title}》】，签诗为“${slip.poem.join('，')}”。请结合当下时运与我心中所忧，为我细解此签并指点迷津。`,
      );
    },
    [currentHallId, handleSendWish],
  );

  const toggleMute = () => {
    const next = !muted;
    setMuted(next);
    templeAudio.setMuted(next);
    if (!next) {
      templeAudio.unlockAndStartAmbient(activeHall?.baseFreq ?? 136.1);
    }
  };

  return (
    <div className="relative h-screen w-screen overflow-hidden bg-[#0a0705]">
      {/* Fullscreen 3D Immersive Temple Viewport */}
      <TempleCanvas
        ref={canvasRef}
        incenseLitMap={incenseLitMap}
        timePhase={effectiveTimePhase}
        viewMode={viewMode}
        onToggleViewMode={toggleViewMode}
        onLocationChange={(hallId) => {
          setCurrentHallId(hallId);
          if (!hallId) setOracleOpen(false);
        }}
        onKneelingChange={(kneeling) => setIsKneeling(kneeling)}
        onHoverChange={setHoverLabel}
        onInteract={handleInteract}
      />

      {/* Top Navigation & Status Bar */}
      <header className="pointer-events-none fixed inset-x-0 top-0 z-20 flex flex-wrap items-center justify-between gap-2 px-4 py-3 sm:px-6">
        {/* Temple Title & Current Location */}
        <div className="zen-panel pointer-events-auto flex items-center gap-3 rounded-full px-4 py-2">
          <div className="flex h-7 w-7 items-center justify-center rounded-full border border-[#d4a548]/50 bg-[#d4a548]/15 text-xs font-bold text-[#fde6a6]">
            禅
          </div>
          <div>
            <div className="text-sm font-semibold tracking-wider text-[#fde8b8]">云禅古寺</div>
            <div className="text-[11px] text-[#cbb894]/80">
              {activeHall ? `${activeHall.name} · ${activeHall.deityName}` : '山门禅院中庭'}
            </div>
          </div>
        </div>

        {/* 5 Halls Quick Walk Navigation */}
        <nav className="zen-panel pointer-events-auto hidden items-center gap-1 rounded-full p-1 lg:flex">
          <button
            onClick={() => {
              setShowGuide(false);
              canvasRef.current?.walkToCourtyard();
            }}
            className={`rounded-full px-3 py-1.5 text-xs transition ${
              currentHallId === null
                ? 'bg-[#d4a548]/25 font-semibold text-[#fde8b8] ring-1 ring-[#d4a548]/45'
                : 'text-[#cbb894] hover:bg-white/5 hover:text-white'
            }`}
          >
            中庭
          </button>
          {HALLS.map((h) => {
            const active = currentHallId === h.id;
            const lit = isIncenseLit(h.id);
            return (
              <button
                key={h.id}
                onClick={() => {
                  setShowGuide(false);
                  canvasRef.current?.walkToHall(h.id, false);
                }}
                className={`flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs transition ${
                  active
                    ? 'bg-[#d4a548]/25 font-semibold text-[#fde8b8] ring-1 ring-[#d4a548]/45'
                    : 'text-[#cbb894] hover:bg-white/5 hover:text-white'
                }`}
              >
                <span
                  className="h-1.5 w-1.5 rounded-full"
                  style={{
                    backgroundColor: lit ? '#ff9d3b' : h.accentColor,
                    opacity: lit ? 1 : 0.65,
                  }}
                />
                {h.shortName}
              </button>
            );
          })}
        </nav>

        {/* Right Controls: Time-of-Day Switcher, Merit, AI Settings, Audio */}
        <div className="pointer-events-auto flex flex-wrap items-center justify-end gap-1.5">
          <div
            className="zen-panel flex items-center gap-0.5 rounded-full p-1 text-[11px]"
            role="group"
            aria-label="时辰昼夜切换"
          >
            {(
              [
                { mode: 'auto' as TimeMode, short: '实时', icon: Clock, toast: `实时天象 · ${autoTime.label}` },
                { mode: 'dawn' as TimeMode, short: '晨', icon: Sunrise, toast: '晨钟破晓' },
                { mode: 'day' as TimeMode, short: '昼', icon: Sun, toast: '白昼晴空' },
                { mode: 'dusk' as TimeMode, short: '昏', icon: Sunset, toast: '暮鼓晚照' },
                { mode: 'night' as TimeMode, short: '夜', icon: Moon, toast: '星月禅夜' },
              ] as const
            ).map(({ mode, short, icon: Icon, toast }) => {
              const active = timeMode === mode;
              return (
                <button
                  key={mode}
                  onClick={() => {
                    if (mode === 'auto') setAutoTime(resolveTimePhaseFromDate());
                    setTimeMode(mode);
                    showToast(toast);
                  }}
                  title={mode === 'auto' ? `跟随本地时间 (${autoTime.clockText} · ${autoTime.label})` : toast}
                  className={`flex items-center gap-1 rounded-full px-2 py-1 transition ${
                    active
                      ? 'bg-[#d4a548]/25 font-semibold text-[#fde8b8] ring-1 ring-[#d4a548]/45'
                      : 'text-[#cbb894] hover:bg-white/5 hover:text-white'
                  }`}
                >
                  <Icon className="h-3 w-3 text-[#e2b65a]" />
                  <span>{short}</span>
                </button>
              );
            })}
          </div>

          <button
            onClick={toggleViewMode}
            title="按 V 键快速切换视角"
            className="zen-panel flex items-center gap-1 rounded-full px-2.5 py-2 text-xs text-[#f4ead5] transition hover:border-[#d4a548]/60"
          >
            {viewMode === 'third' ? (
              <>
                <Users className="h-3.5 w-3.5 text-[#e2b65a]" />
                <span>三人称</span>
              </>
            ) : (
              <>
                <Eye className="h-3.5 w-3.5 text-[#e2b65a]" />
                <span>一人称</span>
              </>
            )}
          </button>

          <button
            onClick={() => {
              setShowGuide(false);
              setIsHistoricalView(false);
              setActiveManifestation(null);
              setFuturePacksOpen(true);
            }}
            className="animate-pulse-glow flex items-center gap-1 rounded-full bg-gradient-to-r from-[#e2b65a] to-[#b58129] px-3 py-2 text-xs font-bold text-[#1a1007] shadow-lg transition hover:brightness-110"
          >
            <Flame className="h-3.5 w-3.5" />
            <span>许愿</span>
          </button>

          <button
            onClick={() => setModalTab('wishes')}
            className="zen-panel flex items-center gap-1 rounded-full px-2.5 py-2 text-xs text-[#f4ead5] transition hover:border-[#d4a548]/60"
          >
            <ScrollText className="h-3.5 w-3.5 text-[#e2b65a]" />
            <span>功德</span>
            <span className="font-bold text-[#fde6a6]">{state.meritCount}</span>
          </button>

          <button
            onClick={() => setModalTab('ai')}
            title="AI 灵境设置"
            className="zen-panel flex items-center gap-1 rounded-full px-2.5 py-2 text-xs text-[#f4ead5] transition hover:border-[#d4a548]/60"
          >
            <Sparkles className="h-3.5 w-3.5 text-[#e2b65a]" />
            <span className="hidden sm:inline">AI</span>
          </button>

          <button
            onClick={toggleMute}
            aria-label={muted ? '开启禅音' : '静音'}
            className="zen-panel flex h-9 w-9 items-center justify-center rounded-full text-[#f4ead5] transition hover:border-[#d4a548]/60"
          >
            {muted ? <VolumeX className="h-4 w-4 text-rose-300" /> : <Volume2 className="h-4 w-4 text-[#e2b65a]" />}
          </button>

          <button
            onClick={() => setShowGuide((v) => !v)}
            aria-label="游览指引"
            className="zen-panel flex h-9 w-9 items-center justify-center rounded-full text-[#cbb894] transition hover:text-[#fde8b8]"
          >
            <HelpCircle className="h-4 w-4" />
          </button>

          <a
            href="https://github.com/aicuc/simiao"
            target="_blank"
            rel="noopener noreferrer"
            title="在 GitHub 点亮 Star ★ 或 Fork 云禅古寺"
            className="zen-panel hidden sm:flex items-center gap-1 rounded-full px-3 py-2 text-xs text-[#fde8b8] transition hover:border-[#d4a548]/70 hover:bg-[#d4a548]/15"
          >
            <span>★ GitHub</span>
          </a>
        </div>
      </header>

      {/* Mobile / Narrow Screen Hall Switcher */}
      <div className="pointer-events-auto fixed inset-x-3 top-16 z-20 flex gap-1.5 overflow-x-auto py-1 lg:hidden">
        <button
          onClick={() => canvasRef.current?.walkToCourtyard()}
          className={`shrink-0 rounded-full border px-3 py-1 text-xs backdrop-blur-md ${
            currentHallId === null
              ? 'border-[#d4a548]/60 bg-[#2b1d12]/90 text-[#fde8b8]'
              : 'border-white/10 bg-black/50 text-[#cbb894]'
          }`}
        >
          中庭
        </button>
        {HALLS.map((h) => (
          <button
            key={h.id}
            onClick={() => canvasRef.current?.walkToHall(h.id, false)}
            className={`shrink-0 rounded-full border px-3 py-1 text-xs backdrop-blur-md ${
              currentHallId === h.id
                ? 'border-[#d4a548]/60 bg-[#2b1d12]/90 text-[#fde8b8]'
                : 'border-white/10 bg-black/50 text-[#cbb894]'
            }`}
          >
            {h.name}
          </button>
        ))}
      </div>

      {/* Ultra-Minimal Auto-Fading Floating Gesture Pill */}
      {showGesturePill && !showGuide && !ritualOverlay && (
        <div className="pointer-events-none fixed left-1/2 top-16 z-20 hidden -translate-x-1/2 lg:block">
          <div className="rounded-full border border-[#d4a548]/25 bg-black/45 px-3.5 py-1 text-[11px] tracking-wider text-[#e5d4b3]/85 backdrop-blur-md">
            WASD 漫步 · 拖拽环顾 · 点击法器互动
          </div>
        </div>
      )}

      {/* Compact On-Demand Controls Popover (? button only) */}
      {showGuide && (
        <div className="zen-panel pointer-events-auto fixed right-4 top-16 z-30 w-68 rounded-2xl p-3.5 text-xs text-[#dfd0b4] sm:right-6">
          <div className="mb-2 flex items-center justify-between">
            <span className="font-semibold text-[#f3cf7a]">操作速览</span>
            <button onClick={() => setShowGuide(false)} className="text-[#cbb894]/70 hover:text-white">
              收起
            </button>
          </div>
          <div className="flex flex-wrap gap-1.5 text-[11px]">
            <span className="rounded-lg border border-white/10 bg-white/5 px-2 py-1">WASD 漫步</span>
            <span className="rounded-lg border border-white/10 bg-white/5 px-2 py-1">拖拽环顾</span>
            <span className="rounded-lg border border-white/10 bg-white/5 px-2 py-1">Space 敲木鱼</span>
            <span className="rounded-lg border border-white/10 bg-white/5 px-2 py-1">V 切换视角</span>
            <span className="rounded-lg border border-white/10 bg-white/5 px-2 py-1">转圈摩颂钵</span>
            <span className="rounded-lg border border-white/10 bg-white/5 px-2 py-1">按住摇灵签</span>
          </div>
        </div>
      )}

      {/* Center Hover Reticle Prompt */}
      {hoverLabel && (
        <div className="pointer-events-none fixed left-1/2 top-1/2 z-20 -translate-x-1/2 translate-y-6">
          <div className="rounded-full border border-[#d4a548]/50 bg-black/75 px-4 py-1.5 text-xs font-medium tracking-wide text-[#fde8b8] shadow-xl backdrop-blur-md">
            点击 · {hoverLabel}
          </div>
        </div>
      )}

      {/* Ephemeral Ritual Toast */}
      {toastMsg && (
        <div className="pointer-events-none fixed left-1/2 top-24 z-40 -translate-x-1/2">
          <div className="rounded-full border border-[#d4a548]/45 bg-[#1b120c]/95 px-5 py-2 text-xs font-medium text-[#fde6a6] shadow-2xl backdrop-blur-md">
            {toastMsg}
          </div>
        </div>
      )}

      {/* Crisp Atmospheric Hall Badge & Poetic Wish Chips (when standing inside a hall) */}
      {activeHall && !oracleOpen && (
        <div className="zen-panel pointer-events-auto fixed left-4 top-20 z-20 hidden max-w-xs rounded-2xl px-3.5 py-2.5 sm:left-6 md:block">
          <div className="flex flex-wrap items-center gap-1.5">
            <span
              className="h-2 w-2 rounded-full"
              style={{ backgroundColor: activeHall.accentColor, boxShadow: `0 0 8px ${activeHall.accentColor}` }}
            />
            <span className="text-xs font-bold text-[#fde8b8]">
              {activeHall.name} · {Number(activeHall.baseFreq.toFixed(1))}Hz
            </span>
            <span className="rounded-full bg-white/5 px-2 py-0.5 text-[10px] text-[#cbb894]">
              {isKneeling ? '跪礼中' : '参拜'}
            </span>
            {isIncenseLit(activeHall.id) && (
              <span className="rounded-full bg-amber-500/20 px-2 py-0.5 text-[10px] text-amber-200">清香已燃</span>
            )}
          </div>
          <div className="mt-2 flex flex-wrap gap-1">
            {activeHall.domain.split(' · ').map((tag) => (
              <button
                key={tag}
                type="button"
                onClick={() => setOracleOpen(true)}
                className="rounded-full border border-[#d4a548]/25 bg-[#d4a548]/10 px-2.5 py-0.5 text-[10px] text-[#f3cf7a] transition hover:border-[#d4a548]/55 hover:bg-[#d4a548]/20"
              >
                {tag}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Immersive 3D Prayer & Surprise Divine Gift Descent HUD */}
      {ritualOverlay && (
        <>
          {ritualOverlay.phase === 'praying' ? (
            <div className="pointer-events-none fixed inset-x-0 top-20 z-30 flex justify-center px-4">
              <div className="zen-panel rounded-full border border-[#e2b65a]/45 bg-[#19100a]/90 px-5 py-2 text-center shadow-2xl">
                <span className="mr-2 text-[11px] tracking-widest text-[#e2b65a]">
                  {HALL_MAP[ritualOverlay.hallId].shortName}
                </span>
                <span className="text-xs font-semibold text-[#fff1d0]">
                  {['一拜呈心 · 清香化金芒', '二拜涤虑 · 慈目静垂听', '三拜礼成 · 灵应将临'][prayerStepIdx]}
                </span>
              </div>
            </div>
          ) : (
            !futurePacksOpen && (
              <div className="pointer-events-none fixed inset-x-0 top-20 z-30 flex justify-center px-4">
                <div className="zen-panel pointer-events-auto flex flex-wrap items-center justify-center gap-2.5 rounded-full border border-[#f3cf7a]/60 bg-[#1c1109]/92 px-4 py-2 text-xs shadow-[0_12px_36px_rgba(0,0,0,0.7)]">
                  <span className="flex items-center gap-1.5 font-semibold text-[#fde6a6]">
                    <Sparkles className="h-3.5 w-3.5 text-[#f5c869]" />
                    座前降下三枚锦匣 · 点击地面拆封 (
                    {pendingManifestation
                      ? pendingManifestation.packs.filter((p) => unboxedMap[p.id]).length
                      : 0}
                    /3)
                  </span>
                  {pendingManifestation &&
                    pendingManifestation.packs.some((p) => unboxedMap[p.id]) && (
                      <button
                        type="button"
                        onClick={() => {
                          canvasRef.current?.clearDivineGiftVisual();
                          setRitualOverlay(null);
                        }}
                        className="rounded-full border border-white/15 bg-white/10 px-2.5 py-0.5 text-[11px] text-[#dfd0b4] transition hover:text-white"
                      >
                        收妥
                      </button>
                    )}
                </div>
              </div>
            )
          )}
        </>
      )}

      {/* Sleek Translucent Tactile Ritual Instrument Dock (随身法器交互台) */}
      {ritualOverlay?.phase !== 'praying' && (
        <TactileRitualDock
          activeHall={activeHall}
          isKneeling={isKneeling}
          hasIncense={activeHall ? isIncenseLit(activeHall.id) : false}
          oracleOpen={oracleOpen}
          lanternCount={state.lanternCount}
          spaceShortcutEnabled={!futurePacksOpen && modalTab === null}
          lanternBurstSignal={lanternBurstSignal}
          onKnockWoodfish={(combo) => {
            setShowGesturePill(false);
            handleKnockWoodfish(currentHallId ?? 'daxiong', combo, true);
          }}
          onStrikeBowl={() => {
            setShowGesturePill(false);
            handleStrikeBowl(currentHallId ?? 'daxiong', true);
          }}
          onRubBowlMerit={() => {
            addMerit(1);
            if (currentHallId) canvasRef.current?.triggerBowlVisual(currentHallId);
          }}
          onShakeFortuneStart={() => {
            setShowGesturePill(false);
            if (currentHallId) canvasRef.current?.triggerFortuneVisual(currentHallId);
          }}
          onFortunePopped={() => handleInstantFortunePop(currentHallId ?? 'daxiong')}
          onLightLantern={() => {
            setShowGesturePill(false);
            handleLightSkyLantern();
          }}
          onOpenWishModal={() => {
            setShowGuide(false);
            setShowGesturePill(false);
            setIsHistoricalView(false);
            setActiveManifestation(null);
            setFuturePacksOpen(true);
          }}
          onEnterMainHallKneel={() => {
            setShowGuide(false);
            setShowGesturePill(false);
            canvasRef.current?.walkToHall('daxiong', true);
          }}
          onStrikeTempleBell={() => {
            setShowGesturePill(false);
            templeAudio.unlockAndStartAmbient(136.1);
            templeAudio.playTempleBell();
            addMerit(1);
            showToast('幽钟长鸣 · 功德 +1');
          }}
          onLightIncense={() => {
            if (activeHall) handleLightIncense(activeHall.id);
          }}
          onKneel={() => {
            if (activeHall) canvasRef.current?.kneelInHall(activeHall.id, 1);
          }}
          onStandUp={() => canvasRef.current?.standUp()}
          onBow={handleBow}
          onToggleOracle={() => setOracleOpen((v) => !v)}
          onLeaveHall={() => canvasRef.current?.walkToCourtyard()}
        />
      )}

      {/* AI Deity Oracle Drawer */}
      {activeHall && (
        <OracleDrawer
          open={oracleOpen}
          hall={activeHall}
          isKneeling={isKneeling}
          hasIncense={isIncenseLit(activeHall.id)}
          currentFortune={activeFortune}
          messages={chatByHall[activeHall.id] ?? []}
          aiSettings={state.aiSettings}
          loading={oracleLoading}
          onClose={() => setOracleOpen(false)}
          onSendWish={handleSendWish}
          onPerformRitualWishFromDrawer={(wishText) => {
            if (wishText && wishText.trim()) {
              handleStartImmersiveWish(activeHall.id, wishText.trim(), true);
            } else {
              setOracleOpen(false);
              setIsHistoricalView(false);
              setActiveManifestation(null);
              setFuturePacksOpen(true);
            }
          }}
          onOpenManifestationById={handleOpenManifestationById}
          onClearChat={() => clearHallChat(activeHall.id)}
          onOpenSettings={() => setModalTab('ai')}
          onLightIncense={() => handleLightIncense(activeHall.id)}
          onKneel={() => canvasRef.current?.kneelInHall(activeHall.id, 1)}
        />
      )}

      {/* Wish Slip & Hands-on Dropped Parcel Unbox Modal */}
      <FuturePacksModal
        open={futurePacksOpen}
        defaultHallId={currentHallId ?? 'caishen'}
        manifestation={activeManifestation}
        focusedParcelIndex={focusedParcelIndex}
        unboxedMap={unboxedMap}
        isHistoricalView={isHistoricalView}
        onClose={() => setFuturePacksOpen(false)}
        onPreviewHall={(hallId) => {
          if (currentHallId !== hallId) {
            canvasRef.current?.walkToHall(hallId, true);
          }
        }}
        onSubmitRitualWish={(hallId, wishText) => handleStartImmersiveWish(hallId, wishText, false)}
        onTearOpenParcel={handleTearOpenParcel}
        onSwitchFocusedParcel={(idx) => setFocusedParcelIndex(idx)}
        onSelectPack={handleSelectFuturePack}
        onConsultDeityAboutPack={handleConsultDeityAboutPack}
      />

      {/* Drawn Fortune Slip Card Modal */}
      {fortuneModalSlip && (
        <FortuneModal
          slip={fortuneModalSlip}
          hall={activeHall ?? HALL_MAP[fortuneModalSlip.hallFocus === 'all' ? 'daxiong' : fortuneModalSlip.hallFocus]}
          onClose={() => setFortuneModalSlip(null)}
          onAskDeityExplain={handleAskDeityExplainSlip}
          onRedraw={() => {
            const hId = currentHallId ?? (fortuneModalSlip.hallFocus === 'all' ? 'daxiong' : fortuneModalSlip.hallFocus);
            setFortuneModalSlip(null);
            handleDrawFortune(hId);
          }}
        />
      )}

      {/* Merit, Wishes Wall, Fortune Archive & AI Settings Modal */}
      <MeritAndWishesModal
        openTab={modalTab}
        meritCount={state.meritCount}
        lanternCount={state.lanternCount}
        wishes={state.wishes}
        fortunes={state.fortunes}
        aiSettings={state.aiSettings}
        onChangeTab={setModalTab}
        onSaveAISettings={updateAISettings}
        onOpenManifestation={(manifestation) => {
          setIsHistoricalView(true);
          setFocusedParcelIndex(0);
          setActiveManifestation(manifestation);
          setFuturePacksOpen(true);
        }}
      />
    </div>
  );
}

export default App;
