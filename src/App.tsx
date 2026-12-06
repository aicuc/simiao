import React, { useRef, useState, useMemo, useCallback, useEffect } from 'react';
import {
  Flame,
  Volume2,
  VolumeX,
  Sparkles,
  ScrollText,
  Compass,
  HeartHandshake,
  HandHeart,
  Bell,
  CircleDot,
  HelpCircle,
  Sun,
  Moon,
  Sunrise,
  Sunset,
  Clock,
  Eye,
  Users,
  Gift,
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
  const [showGuide, setShowGuide] = useState(true);
  const [timeMode, setTimeMode] = useState<TimeMode>('auto');
  const [autoTime, setAutoTime] = useState(() => resolveTimePhaseFromDate());
  const [viewMode, setViewMode] = useState<CameraViewMode>('third');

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
      showToast(`已在「${HALL_MAP[hallId].name}」敬奉三炷清香（功德 +3）`);
    },
    [lightIncense, showToast],
  );

  const handleKnockWoodfish = useCallback(
    (hallId: HallId) => {
      templeAudio.unlockAndStartAmbient(HALL_MAP[hallId].baseFreq);
      templeAudio.playWoodenFish();
      addMerit(1);
      canvasRef.current?.triggerWoodfishVisual(hallId);
      showToast('木鱼轻叩，妄念渐消（功德 +1）');
    },
    [addMerit, showToast],
  );

  const handleStrikeBowl = useCallback(
    (hallId: HallId) => {
      const h = HALL_MAP[hallId];
      templeAudio.unlockAndStartAmbient(h.baseFreq);
      templeAudio.playSingingBowl(h.baseFreq * 2);
      canvasRef.current?.triggerBowlVisual(hallId);
      showToast(`颂钵余韵悠长，心神澄明`);
    },
    [showToast],
  );

  const handleDrawFortune = useCallback(
    (hallId: HallId) => {
      const h = HALL_MAP[hallId];
      templeAudio.unlockAndStartAmbient(h.baseFreq);
      templeAudio.playFortuneShake();
      canvasRef.current?.triggerFortuneVisual(hallId);
      showToast('诚心摇签中…');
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
    showToast(`虔诚三拜叩首，所愿皆悉（功德 +3）`);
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
        showToast('大宝鼎前叩响幽钟，愿风调雨顺、十方安宁（功德 +2）');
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

      // Unlock hall ambience, light 3 incense sticks, kneel on center cushion & bow 3 times!
      templeAudio.unlockAndStartAmbient(hall.baseFreq);
      templeAudio.playIncenseChime();
      lightIncense(hallId);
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
            className={`rounded-full px-3.5 py-1.5 text-xs transition ${
              currentHallId === null
                ? 'bg-[#d4a548]/25 font-semibold text-[#fde8b8] ring-1 ring-[#d4a548]/45'
                : 'text-[#cbb894] hover:bg-white/5 hover:text-white'
            }`}
          >
            庭院中庭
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
                className={`flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs transition ${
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
        <div className="pointer-events-auto flex flex-wrap items-center justify-end gap-2">
          <div
            className="zen-panel flex items-center gap-0.5 rounded-full p-1 text-[11px]"
            role="group"
            aria-label="时辰昼夜切换"
          >
            {(
              [
                { mode: 'auto' as TimeMode, short: `自动·${autoTime.label}`, icon: Clock, toast: `已开启「跟随真实日出日落」（${autoTime.clockText} · ${autoTime.label}）` },
                { mode: 'dawn' as TimeMode, short: '晨曦', icon: Sunrise, toast: '已切换至「晨钟破晓」天象' },
                { mode: 'day' as TimeMode, short: '白昼', icon: Sun, toast: '已切换至「白昼晴空」天象' },
                { mode: 'dusk' as TimeMode, short: '黄昏', icon: Sunset, toast: '已切换至「暮鼓晚照」天象' },
                { mode: 'night' as TimeMode, short: '禅夜', icon: Moon, toast: '已切换至「星月禅夜」天象' },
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
                  title={mode === 'auto' ? `跟随本地时间 (${autoTime.clockText})` : short}
                  className={`flex items-center gap-1 rounded-full px-2.5 py-1 transition ${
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
            className="zen-panel flex items-center gap-1.5 rounded-full px-3.5 py-2 text-xs text-[#f4ead5] transition hover:border-[#d4a548]/60"
          >
            {viewMode === 'third' ? (
              <>
                <Users className="h-3.5 w-3.5 text-[#e2b65a]" />
                <span>第三人称</span>
              </>
            ) : (
              <>
                <Eye className="h-3.5 w-3.5 text-[#e2b65a]" />
                <span>第一人称</span>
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
            className="animate-pulse-glow flex items-center gap-1.5 rounded-full bg-gradient-to-r from-[#e2b65a] to-[#b58129] px-3.5 py-2 text-xs font-bold text-[#1a1007] shadow-lg transition hover:brightness-110"
          >
            <Flame className="h-3.5 w-3.5" />
            <span>虔诚许愿</span>
          </button>

          <button
            onClick={() => setModalTab('wishes')}
            className="zen-panel flex items-center gap-1.5 rounded-full px-3.5 py-2 text-xs text-[#f4ead5] transition hover:border-[#d4a548]/60"
          >
            <ScrollText className="h-3.5 w-3.5 text-[#e2b65a]" />
            <span>功德</span>
            <span className="font-bold text-[#fde6a6]">{state.meritCount}</span>
          </button>

          <button
            onClick={() => setModalTab('ai')}
            className="zen-panel flex items-center gap-1.5 rounded-full px-3.5 py-2 text-xs text-[#f4ead5] transition hover:border-[#d4a548]/60"
          >
            <Sparkles className="h-3.5 w-3.5 text-[#e2b65a]" />
            <span className="hidden sm:inline">AI 设置</span>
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

      {/* Subtle Welcome / Controls Hint */}
      {showGuide && !currentHallId && (
        <div className="zen-panel pointer-events-auto fixed left-4 top-24 z-20 max-w-xs rounded-2xl p-4 text-xs leading-relaxed text-[#dfd0b4] sm:left-6">
          <div className="mb-1.5 flex items-center justify-between">
            <span className="font-semibold text-[#f3cf7a]">入寺礼佛指引</span>
            <button onClick={() => setShowGuide(false)} className="text-[#cbb894]/70 hover:text-white">
              收起
            </button>
          </div>
          <ul className="space-y-1 text-[11px] text-[#d5c5a5]/90">
            <li>• <strong>拖拽画面</strong> 环顾古刹，<strong>WASD / 方向键</strong> 漫步，<strong>V 键 / 顶部按钮</strong> 切换一/三人称</li>
            <li>• 点击 <strong>虔诚许愿</strong> 在神佛座前燃香三拜呈递心愿，诚心所至或有神明降赐神秘锦匣</li>
            <li>• 进殿后点击 <strong>草编蒲团</strong> 即可真实跪坐仰视拜佛（滚轮可调第三人称视距）</li>
            <li>• 点击供桌 <strong>香炉、木鱼、颂钵、签筒</strong> 或直接与神佛对话倾诉</li>
          </ul>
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

      {/* Hall Description Banner (when standing inside a hall and drawer closed) */}
      {activeHall && !oracleOpen && (
        <div className="zen-panel pointer-events-auto fixed left-4 top-24 z-20 hidden w-72 rounded-2xl p-4 sm:left-6 md:block">
          <div className="text-[11px] tracking-widest text-[#d4a548]">{activeHall.subtitle}</div>
          <div className="mt-0.5 text-base font-bold text-[#fde8b8]">
            {activeHall.name} · {activeHall.deityName}
          </div>
          <p className="mt-1.5 text-xs leading-relaxed text-[#d9c9aa]/85">{activeHall.description}</p>
          <div className="mt-3 flex items-center gap-2 text-[11px]">
            <span className="rounded-full bg-white/5 px-2.5 py-0.5 text-[#cbb894]">
              {isKneeling ? '正跪蒲团仰礼中' : '殿前站立参拜'}
            </span>
            {isIncenseLit(activeHall.id) && (
              <span className="rounded-full bg-amber-500/20 px-2.5 py-0.5 text-amber-200">三炷清香缭绕</span>
            )}
          </div>
        </div>
      )}

      {/* Immersive 3D Prayer & Surprise Divine Gift Descent HUD */}
      {ritualOverlay && (
        <>
          {ritualOverlay.phase === 'praying' ? (
            <div className="pointer-events-none fixed inset-x-0 top-24 z-30 flex justify-center px-4">
              <div className="zen-panel max-w-lg rounded-2xl border border-[#e2b65a]/45 bg-[#19100a]/88 px-6 py-3.5 text-center shadow-2xl">
                <div className="text-[11px] tracking-[0.25em] text-[#e2b65a]">
                  {HALL_MAP[ritualOverlay.hallId].name} · 虔诚三拜呈愿
                </div>
                <div className="mt-1 text-sm font-medium text-[#fff1d0]">
                  {
                    [
                      `一拜呈心 · 三炷清香化作金芒直达${HALL_MAP[ritualOverlay.hallId].deityName}座前…`,
                      `二拜涤虑 · 殿上烛火微晃，${HALL_MAP[ritualOverlay.hallId].deityName}正垂目静听你心中所求…`,
                      `三拜礼成 · 莲台金光微动，冥冥之中似有灵应将临…`,
                    ][prayerStepIdx]
                  }
                </div>
              </div>
            </div>
          ) : (
            !futurePacksOpen && (
              <div className="pointer-events-none fixed inset-x-0 top-20 z-30 flex justify-center px-4">
                <div className="zen-panel pointer-events-auto flex flex-wrap items-center justify-center gap-3 rounded-full border border-[#f3cf7a]/60 bg-[#1c1109]/92 px-5 py-2.5 text-xs shadow-[0_12px_36px_rgba(0,0,0,0.7)]">
                  <span className="flex items-center gap-1.5 font-semibold text-[#fde6a6]">
                    <Sparkles className="h-3.5 w-3.5 text-[#f5c869]" />
                    {HALL_MAP[ritualOverlay.hallId].deityName}座前掉下了 3 个神秘包裹！请直接点击地上的包裹亲手拆开
                    （已拆{' '}
                    {pendingManifestation
                      ? pendingManifestation.packs.filter((p) => unboxedMap[p.id]).length
                      : 0}
                    /3）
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
                        收妥包裹
                      </button>
                    )}
                </div>
              </div>
            )
          )}
        </>
      )}

      {/* Bottom Interactive Ritual Dock */}
      {ritualOverlay?.phase !== 'praying' && (
        <footer className="pointer-events-none fixed inset-x-0 bottom-5 z-20 flex justify-center px-3">
          {!activeHall ? (
            <div className="zen-panel pointer-events-auto flex flex-wrap items-center justify-center gap-2 rounded-2xl px-4 py-2.5">
              <button
                onClick={() => {
                  setShowGuide(false);
                  setIsHistoricalView(false);
                  setActiveManifestation(null);
                  setFuturePacksOpen(true);
                }}
                className="animate-pulse-glow flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#e6bc63] to-[#b58129] px-4 py-2 text-xs font-bold text-[#1a1007] shadow-lg transition hover:brightness-110"
              >
                <Flame className="h-4 w-4" />
                焚香许愿
              </button>
              <button
                onClick={() => {
                  setShowGuide(false);
                  canvasRef.current?.walkToHall('daxiong', true);
                }}
                className="flex items-center gap-1.5 rounded-xl border border-[#d4a548]/45 bg-[#d4a548]/15 px-3.5 py-2 text-xs font-semibold text-[#fde8b8] transition hover:bg-[#d4a548]/25"
              >
                <Compass className="h-4 w-4 text-[#e2b65a]" />
                步入大雄宝殿跪拜
              </button>
            <button
              onClick={() => {
                setShowGuide(false);
                canvasRef.current?.walkToHall('caishen', false);
              }}
              className="rounded-xl border border-[#d4a548]/30 bg-white/5 px-3.5 py-2 text-xs text-[#fde8b8] transition hover:bg-[#d4a548]/15"
            >
              求财运 · 财神殿
            </button>
            <button
              onClick={() => {
                setShowGuide(false);
                canvasRef.current?.walkToHall('yaoshi', false);
              }}
              className="rounded-xl border border-[#d4a548]/30 bg-white/5 px-3.5 py-2 text-xs text-[#fde8b8] transition hover:bg-[#d4a548]/15"
            >
              求健康 · 药师殿
            </button>
            <button
              onClick={() => {
                setShowGuide(false);
                canvasRef.current?.walkToHall('wenshu', false);
              }}
              className="rounded-xl border border-[#d4a548]/30 bg-white/5 px-3.5 py-2 text-xs text-[#fde8b8] transition hover:bg-[#d4a548]/15"
            >
              求学业 · 文殊殿
            </button>
            <button
              onClick={() => {
                setShowGuide(false);
                canvasRef.current?.walkToHall('guanyin', false);
              }}
              className="rounded-xl border border-[#d4a548]/30 bg-white/5 px-3.5 py-2 text-xs text-[#fde8b8] transition hover:bg-[#d4a548]/15"
            >
              求心愿 · 观音阁
            </button>
            <button
              onClick={() => {
                templeAudio.unlockAndStartAmbient(136.1);
                templeAudio.playTempleBell();
                addMerit(1);
                showToast('幽钟长鸣，尘虑顿息（功德 +1）');
              }}
              className="flex items-center gap-1.5 rounded-xl border border-white/15 bg-black/40 px-3 py-2 text-xs text-[#cbb894] transition hover:border-[#d4a548]/50 hover:text-[#fde8b8]"
            >
              <Bell className="h-3.5 w-3.5" />
              叩钟
            </button>
          </div>
        ) : (
          <div className="zen-panel pointer-events-auto flex flex-wrap items-center justify-center gap-2 rounded-2xl px-4 py-2.5">
            <button
              onClick={() => handleLightIncense(activeHall.id)}
              className={`flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-medium transition ${
                isIncenseLit(activeHall.id)
                  ? 'border-amber-400/50 bg-amber-500/20 text-amber-200'
                  : 'border-[#d4a548]/35 bg-white/5 text-[#fde8b8] hover:bg-[#d4a548]/15'
              }`}
            >
              <Flame className="h-3.5 w-3.5" />
              {isIncenseLit(activeHall.id) ? '添香续愿' : '敬三炷香'}
            </button>

            {!isKneeling ? (
              <button
                onClick={() => canvasRef.current?.kneelInHall(activeHall.id, 1)}
                className="animate-pulse-glow flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#e2b65a] to-[#b58129] px-4 py-2 text-xs font-semibold text-[#1a1007] transition hover:brightness-110"
              >
                <HeartHandshake className="h-4 w-4" />
                跪上蒲团拜佛
              </button>
            ) : (
              <>
                <button
                  onClick={handleBow}
                  className="animate-pulse-glow flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#e2b65a] to-[#b58129] px-4 py-2 text-xs font-semibold text-[#1a1007] transition hover:brightness-110"
                >
                  <HandHeart className="h-4 w-4" />
                  虔诚三拜叩首 (+3)
                </button>
                <button
                  onClick={() => canvasRef.current?.standUp()}
                  className="rounded-xl border border-white/15 bg-black/40 px-3 py-2 text-xs text-[#cbb894] transition hover:text-white"
                >
                  起身
                </button>
              </>
            )}

            <button
              onClick={() => handleKnockWoodfish(activeHall.id)}
              className="flex items-center gap-1.5 rounded-xl border border-[#d4a548]/30 bg-white/5 px-3 py-2 text-xs text-[#e8d9ba] transition hover:bg-[#d4a548]/15"
            >
              <CircleDot className="h-3.5 w-3.5" />
              敲木鱼
            </button>

            <button
              onClick={() => handleStrikeBowl(activeHall.id)}
              className="rounded-xl border border-[#d4a548]/30 bg-white/5 px-3 py-2 text-xs text-[#e8d9ba] transition hover:bg-[#d4a548]/15"
            >
              叩颂钵
            </button>

            <button
              onClick={() => handleDrawFortune(activeHall.id)}
              className="flex items-center gap-1.5 rounded-xl border border-[#d4a548]/35 bg-[#d4a548]/10 px-3.5 py-2 text-xs font-medium text-[#fde6a6] transition hover:bg-[#d4a548]/20"
            >
              <ScrollText className="h-3.5 w-3.5" />
              摇签求签
            </button>

            <button
              onClick={() => {
                setIsHistoricalView(false);
                setActiveManifestation(null);
                setFuturePacksOpen(true);
              }}
              className="flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#e2b65a] to-[#b58129] px-3.5 py-2 text-xs font-bold text-[#1a1007] shadow-md transition hover:brightness-110"
            >
              <Flame className="h-3.5 w-3.5" />
              燃香许愿
            </button>

            <button
              onClick={() => setOracleOpen((v) => !v)}
              className="flex items-center gap-1.5 rounded-xl border border-amber-300/45 bg-amber-500/20 px-3.5 py-2 text-xs font-semibold text-[#fff0c7] transition hover:bg-amber-500/30"
            >
              <Sparkles className="h-3.5 w-3.5" />
              {oracleOpen ? '收起禅示' : '日常倾诉'}
            </button>

            <button
              onClick={() => canvasRef.current?.walkToCourtyard()}
              className="rounded-xl border border-white/15 bg-black/40 px-3 py-2 text-xs text-[#cbb894] transition hover:text-white"
            >
              出殿
            </button>
          </div>
        )}
      </footer>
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
