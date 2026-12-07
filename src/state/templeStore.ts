import { useState, useEffect, useCallback } from 'react';
import type { HallId } from '../data/halls';
import type { FortuneSlip } from '../data/fortunes';
import { DEFAULT_AI_SETTINGS, type AISettings, type OracleMessage } from '../ai/oracleEngine';
import type { DeityFutureManifestation } from '../ai/futurePackEngine';

export interface WishPlaque {
  id: string;
  hallId: HallId;
  hallName: string;
  deityName: string;
  wishText: string;
  blessingReply: string;
  manifestation?: DeityFutureManifestation;
  createdAt: number;
}

export interface DrawnFortuneRecord {
  id: string;
  hallId: HallId;
  hallName: string;
  slip: FortuneSlip;
  createdAt: number;
}

export interface TemplePersistentState {
  meritCount: number;
  lanternCount: number;
  /** Timestamp (ms) until which incense burns in each hall */
  incenseActiveUntil: Partial<Record<HallId, number>>;
  wishes: WishPlaque[];
  fortunes: DrawnFortuneRecord[];
  aiSettings: AISettings;
}

const STORAGE_KEY = 'ai_cloud_zen_temple_v1';

const DEFAULT_STATE: TemplePersistentState = {
  meritCount: 0,
  lanternCount: 0,
  incenseActiveUntil: {},
  wishes: [],
  fortunes: [],
  aiSettings: DEFAULT_AI_SETTINGS,
};

function normalizeLoadedAISettings(saved?: Partial<AISettings>): AISettings {
  if (!saved) return DEFAULT_AI_SETTINGS;
  // Upgrade legacy default ('offline' without explicit user save) to live 'cloud_free'
  if (saved.provider === 'offline' && !saved.userConfigured) {
    return DEFAULT_AI_SETTINGS;
  }
  return {
    ...DEFAULT_AI_SETTINGS,
    ...saved,
  };
}

function loadState(): TemplePersistentState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_STATE;
    const parsed = JSON.parse(raw) as Partial<TemplePersistentState>;
    return {
      meritCount: typeof parsed.meritCount === 'number' ? parsed.meritCount : 0,
      lanternCount: typeof parsed.lanternCount === 'number' ? parsed.lanternCount : 0,
      incenseActiveUntil: parsed.incenseActiveUntil ?? {},
      wishes: Array.isArray(parsed.wishes) ? parsed.wishes : [],
      fortunes: Array.isArray(parsed.fortunes) ? parsed.fortunes : [],
      aiSettings: normalizeLoadedAISettings(parsed.aiSettings),
    };
  } catch {
    return DEFAULT_STATE;
  }
}

export function useTempleStore() {
  const [state, setState] = useState<TemplePersistentState>(() => loadState());
  const [now, setNow] = useState<number>(() => Date.now());
  const [chatByHall, setChatByHall] = useState<Partial<Record<HallId, OracleMessage[]>>>({});

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota errors
    }
  }, [state]);

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 5000);
    return () => window.clearInterval(timer);
  }, []);

  const addMerit = useCallback((delta = 1) => {
    setState((prev) => ({
      ...prev,
      meritCount: prev.meritCount + delta,
    }));
  }, []);

  const lightLantern = useCallback((count = 1) => {
    setState((prev) => ({
      ...prev,
      lanternCount: prev.lanternCount + count,
      meritCount: prev.meritCount + count * 2,
    }));
  }, []);

  const lightIncense = useCallback((hallId: HallId, durationMinutes = 15) => {
    const until = Date.now() + durationMinutes * 60 * 1000;
    setState((prev) => ({
      ...prev,
      meritCount: prev.meritCount + 3,
      incenseActiveUntil: {
        ...prev.incenseActiveUntil,
        [hallId]: until,
      },
    }));
  }, []);

  const isIncenseLit = useCallback(
    (hallId: HallId): boolean => {
      const until = state.incenseActiveUntil[hallId] ?? 0;
      return until > now;
    },
    [state.incenseActiveUntil, now],
  );

  const recordFortune = useCallback((hallId: HallId, hallName: string, slip: FortuneSlip) => {
    const rec: DrawnFortuneRecord = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      hallId,
      hallName,
      slip,
      createdAt: Date.now(),
    };
    setState((prev) => ({
      ...prev,
      meritCount: prev.meritCount + 1,
      fortunes: [rec, ...prev.fortunes].slice(0, 40),
    }));
  }, []);

  const recordWish = useCallback(
    (
      hallId: HallId,
      hallName: string,
      deityName: string,
      wishText: string,
      blessingReply: string,
      manifestation?: DeityFutureManifestation,
    ): string => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      const plaque: WishPlaque = {
        id,
        hallId,
        hallName,
        deityName,
        wishText,
        blessingReply,
        manifestation,
        createdAt: Date.now(),
      };
      setState((prev) => ({
        ...prev,
        meritCount: prev.meritCount + (manifestation ? 3 : 2),
        wishes: [plaque, ...prev.wishes].slice(0, 50),
      }));
      return id;
    },
    [],
  );

  const attachManifestationToLatestWish = useCallback((manifestation: DeityFutureManifestation) => {
    setState((prev) => {
      const idx = prev.wishes.findIndex(
        (w) => w.hallId === manifestation.hallId && w.wishText === manifestation.wishText,
      );
      if (idx === -1) {
        const plaque: WishPlaque = {
          id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          hallId: manifestation.hallId,
          hallName: manifestation.hallName,
          deityName: manifestation.deityName,
          wishText: manifestation.wishText,
          blessingReply: manifestation.deityBlessing,
          manifestation,
          createdAt: Date.now(),
        };
        return {
          ...prev,
          meritCount: prev.meritCount + 3,
          wishes: [plaque, ...prev.wishes].slice(0, 50),
        };
      }
      const updated = [...prev.wishes];
      updated[idx] = { ...updated[idx], manifestation };
      return { ...prev, wishes: updated };
    });
  }, []);

  const selectFuturePack = useCallback((manifestationId: string, packId: string) => {
    setState((prev) => {
      let newlyClaimed = false;
      const updatedWishes = prev.wishes.map((w) => {
        if (w.manifestation?.id !== manifestationId) return w;
        if (!w.manifestation.selectedPackId) {
          newlyClaimed = true;
        }
        return {
          ...w,
          manifestation: {
            ...w.manifestation,
            selectedPackId: packId,
          },
        };
      });
      return {
        ...prev,
        meritCount: prev.meritCount + (newlyClaimed ? 3 : 0),
        wishes: updatedWishes,
      };
    });
  }, []);

  const updateAISettings = useCallback((aiSettings: AISettings) => {
    setState((prev) => ({
      ...prev,
      aiSettings: { ...aiSettings, userConfigured: true },
    }));
  }, []);

  const appendChatMessage = useCallback((hallId: HallId, message: OracleMessage) => {
    setChatByHall((prev) => ({
      ...prev,
      [hallId]: [...(prev[hallId] ?? []), message],
    }));
  }, []);

  const clearHallChat = useCallback((hallId: HallId) => {
    setChatByHall((prev) => ({ ...prev, [hallId]: [] }));
  }, []);

  return {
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
  };
}
