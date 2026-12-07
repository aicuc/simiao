import React, { useEffect, useRef, useImperativeHandle, forwardRef, useState } from 'react';
import * as THREE from 'three';
import { HALLS, HALL_MAP, getHallFacingYaw, hallLocalToWorld, type HallId } from '../data/halls';
import { buildTempleWorld, type InteractMeta, type TempleWorld, type TimePhase } from '../engine/templeBuilder';
import { FloatingMotesSystem } from '../engine/smokeSystem';
import { PilgrimAvatar, PilgrimCrowdManager } from '../engine/pilgrimSystem';
import { DivineMiracleSystem } from '../engine/divineMiracleSystem';
import { SkyLanternSystem } from '../engine/skyLanternSystem';
import { templeAudio } from '../audio/TempleAudioEngine';

export type CameraViewMode = 'first' | 'third';

export interface TempleCanvasHandle {
  walkToHall: (hallId: HallId, autoKneel?: boolean) => void;
  walkToCourtyard: () => void;
  kneelInHall: (hallId: HallId, cushionIndex?: number) => void;
  standUp: () => void;
  performBow: () => void;
  performWishRitual: (hallId: HallId) => void;
  triggerDivineGiftDescent: (hallId: HallId) => void;
  openDroppedParcelVisual: (parcelIndex: number, celebrityName: string) => void;
  clearDivineGiftVisual: () => void;
  triggerIncenseVisual: (hallId: HallId, lit: boolean) => void;
  triggerWoodfishVisual: (hallId: HallId) => void;
  triggerBowlVisual: (hallId: HallId) => void;
  triggerFortuneVisual: (hallId: HallId) => void;
  spawnSkyLantern: (count?: number) => void;
}

interface TempleCanvasProps {
  incenseLitMap: Partial<Record<HallId, boolean>>;
  timePhase: TimePhase;
  viewMode: CameraViewMode;
  onLocationChange: (hallId: HallId | null) => void;
  onKneelingChange: (kneeling: boolean, hallId: HallId | null) => void;
  onHoverChange: (label: string | null) => void;
  onInteract: (meta: InteractMeta) => void;
  onToggleViewMode?: () => void;
}

interface Waypoint {
  x: number;
  z: number;
  targetYaw?: number;
  targetPitch?: number;
  kneelHallId?: HallId;
  bowOnArrival?: boolean;
}

/**
 * Checks whether (wx, wz) lies inside a hall interior or porch and returns { hallId, localX, localZ }.
 */
function worldToHallLocal(wx: number, wz: number): { hallId: HallId; lx: number; lz: number } | null {
  for (const h of HALLS) {
    const dx = wx - h.position[0];
    const dz = wz - h.position[1];
    const cos = Math.cos(-h.rotationY);
    const sin = Math.sin(-h.rotationY);
    const lx = dx * cos + dz * sin;
    const lz = -dx * sin + dz * cos;
    if (Math.abs(lx) <= h.width / 2 + 0.3 && Math.abs(lz) <= h.depth / 2 + 1.6) {
      return { hallId: h.id, lx, lz };
    }
  }
  return null;
}

/**
 * Smooth ground elevation at world (wx, wz): 0 in courtyard, ramped on hall steps, elevated inside halls.
 */
function getGroundElevation(wx: number, wz: number): number {
  const hit = worldToHallLocal(wx, wz);
  if (!hit) return 0;
  const h = HALL_MAP[hit.hallId];
  const halfD = h.depth / 2;
  if (hit.lz <= halfD + 0.5) return h.floorElevation;
  const stepDist = hit.lz - (halfD + 0.5);
  const t = Math.max(0, Math.min(1, 1 - stepDist / 1.4));
  return h.floorElevation * t;
}

/**
 * Keeps manual WASD movement inside valid courtyard & hall walkable spaces and away from altars/cauldron.
 */
function clampWalkablePosition(nx: number, nz: number, prevX: number, prevZ: number): [number, number] {
  // Outside courtyard boundary
  let x = Math.max(-17.4, Math.min(17.4, nx));
  let z = Math.max(-17.2, Math.min(15.2, nz));

  // Avoid central courtyard bronze cauldron at (0, -0.5)
  const cDist = Math.hypot(x, z + 0.5);
  if (cDist < 1.38) {
    const angle = Math.atan2(z + 0.5, x);
    x = Math.cos(angle) * 1.38;
    z = -0.5 + Math.sin(angle) * 1.38;
  }

  // Check hall walls & altar clearance
  const hit = worldToHallLocal(x, z);
  if (hit) {
    const h = HALL_MAP[hit.hallId];
    const halfW = h.width / 2 - 0.55;
    const halfD = h.depth / 2;

    // Prevent crossing side/back walls except through the doorway opening (|lx| < 1.35)
    const inSideWallZone = Math.abs(hit.lz - (halfD - 0.25)) < 0.42;
    if (inSideWallZone && Math.abs(hit.lx) > 1.25) {
      return [prevX, prevZ];
    }

    // Check if inside hall bounds or coming from side outside walls
    const prevHit = worldToHallLocal(prevX, prevZ);
    const wasOutside = !prevHit || prevHit.hallId !== hit.hallId;
    if (wasOutside && Math.abs(hit.lx) > halfW && hit.lz < halfD + 0.8) {
      return [prevX, prevZ];
    }

    // Prevent walking past the altar table at localZ = -halfD + 2.75
    const minWalkLocalZ = -halfD + 3.45;
    if (hit.lz < minWalkLocalZ && Math.abs(hit.lx) <= halfW + 0.4) {
      const clampedWorld = hallLocalToWorld(h, Math.max(-halfW, Math.min(halfW, hit.lx)), 0, minWalkLocalZ);
      return [clampedWorld[0], clampedWorld[2]];
    }

    // Clamp to side walls when inside
    if (hit.lz < halfD - 0.2 && Math.abs(hit.lx) > halfW) {
      const clampedLx = Math.sign(hit.lx) * halfW;
      const clampedWorld = hallLocalToWorld(h, clampedLx, 0, hit.lz);
      return [clampedWorld[0], clampedWorld[2]];
    }
  }

  return [x, z];
}

function detectHallInside(wx: number, wz: number): HallId | null {
  const hit = worldToHallLocal(wx, wz);
  if (!hit) return null;
  const h = HALL_MAP[hit.hallId];
  if (Math.abs(hit.lx) <= h.width / 2 && hit.lz <= h.depth / 2 + 0.15) {
    return h.id;
  }
  return null;
}

function isCameraPointBlocked(cx: number, cz: number): boolean {
  if (Math.abs(cx) > 18.2 || cz < -18.2) return true;
  const hit = worldToHallLocal(cx, cz);
  if (!hit) return false;
  const h = HALL_MAP[hit.hallId];
  const halfW = h.width / 2;
  const halfD = h.depth / 2;
  if (hit.lz < halfD + 0.15) {
    // Side/back walls or front wall flanking doorway
    if (Math.abs(hit.lx) > halfW - 0.5 || hit.lz < -halfD + 0.55) {
      return true;
    }
    if (Math.abs(hit.lz - (halfD - 0.25)) < 0.45 && Math.abs(hit.lx) > 1.2) {
      return true;
    }
  }
  return false;
}

export const TempleCanvas = forwardRef<TempleCanvasHandle, TempleCanvasProps>(
  (
    {
      incenseLitMap,
      timePhase,
      viewMode,
      onLocationChange,
      onKneelingChange,
      onHoverChange,
      onInteract,
      onToggleViewMode,
    },
    ref
  ) => {
    const containerRef = useRef<HTMLDivElement | null>(null);
    const worldRef = useRef<TempleWorld | null>(null);
    const miracleRef = useRef<DivineMiracleSystem | null>(null);
    const skyLanternRef = useRef<SkyLanternSystem | null>(null);
    const timePhaseRef = useRef<TimePhase>(timePhase);
    timePhaseRef.current = timePhase;
    const viewModeRef = useRef<CameraViewMode>(viewMode);
    viewModeRef.current = viewMode;
    const [webglError, setWebglError] = useState<string | null>(null);
    const [retryNonce, setRetryNonce] = useState(0);

    // Mutable navigation state read inside animation loop
    const navRef = useRef({
      pos: new THREE.Vector3(0, 1.68, 13.5),
      yaw: 0,
      pitch: 0.04,
      targetYaw: 0,
      targetPitch: 0.04,
      waypoints: [] as Waypoint[],
      isKneeling: false,
      kneelHallId: null as HallId | null,
      eyeHeightOffset: 1.68,
      thirdPersonDist: 2.65,
      bowTime: 0, // >0 during 3-kowtow bow animation
      currentHall: null as HallId | null,
      keys: new Set<string>(),
      dragging: false,
      dragDistance: 0,
      lastMouseX: 0,
      lastMouseY: 0,
    });

    const callbacksRef = useRef({
      onLocationChange,
      onKneelingChange,
      onHoverChange,
      onInteract,
      onToggleViewMode,
    });
    callbacksRef.current = {
      onLocationChange,
      onKneelingChange,
      onHoverChange,
      onInteract,
      onToggleViewMode,
    };

    const buildPathToHall = (hallId: HallId, autoKneel: boolean, cushionIdx = 1) => {
      const nav = navRef.current;
      const destHall = HALL_MAP[hallId];
      const waypoints: Waypoint[] = [];

      // Stand up cleanly first if kneeling
      if (nav.isKneeling) {
        nav.isKneeling = false;
        nav.kneelHallId = null;
        callbacksRef.current.onKneelingChange(false, null);
      }

      const currentHallId = detectHallInside(nav.pos.x, nav.pos.z);

      // If currently inside a DIFFERENT hall, step out to its courtyard porch first
      if (currentHallId && currentHallId !== hallId) {
        const curWorld = worldRef.current?.halls[currentHallId];
        if (curWorld) {
          waypoints.push({
            x: curWorld.outsideWorldPosition[0],
            z: curWorld.outsideWorldPosition[2],
          });
        }
      }

      const destRuntime = worldRef.current?.halls[hallId];
      if (!destRuntime) return;

      // Avoid crossing right through the central cauldron at (0, -0.5)
      if (currentHallId !== hallId) {
        const ox = destRuntime.outsideWorldPosition[0];
        const oz = destRuntime.outsideWorldPosition[2];
        const startX = waypoints.length > 0 ? waypoints[0].x : nav.pos.x;
        const startZ = waypoints.length > 0 ? waypoints[0].z : nav.pos.z;

        // Check midpoint distance to cauldron (0, -0.5)
        const midX = (startX + ox) / 2;
        const midZ = (startZ + oz) / 2;
        if (Math.hypot(midX, midZ + 0.5) < 2.4) {
          const sideSign = startX >= 0 ? 1 : -1;
          waypoints.push({ x: sideSign * 3.4, z: -0.5 });
        }

        waypoints.push({ x: ox, z: oz });
        waypoints.push({
          x: destRuntime.entryWorldPosition[0],
          z: destRuntime.entryWorldPosition[2],
          targetYaw: getHallFacingYaw(destHall),
          targetPitch: 0.06,
        });
      }

      if (autoKneel) {
        const cPos = destRuntime.cushionWorldPositions[cushionIdx] ?? destRuntime.cushionWorldPositions[1];
        waypoints.push({
          x: cPos[0],
          z: cPos[2],
          targetYaw: getHallFacingYaw(destHall),
          targetPitch: 0.25,
          kneelHallId: hallId,
        });
      }

      nav.waypoints = waypoints;
      templeAudio.unlockAndStartAmbient(destHall.baseFreq);
    };

    useImperativeHandle(ref, () => ({
      walkToHall: (hallId, autoKneel = false) => {
        buildPathToHall(hallId, autoKneel, 1);
      },
      walkToCourtyard: () => {
        const nav = navRef.current;
        if (nav.isKneeling) {
          nav.isKneeling = false;
          nav.kneelHallId = null;
          callbacksRef.current.onKneelingChange(false, null);
        }
        const curHall = detectHallInside(nav.pos.x, nav.pos.z);
        const wps: Waypoint[] = [];
        if (curHall && worldRef.current?.halls[curHall]) {
          const out = worldRef.current.halls[curHall].outsideWorldPosition;
          wps.push({ x: out[0], z: out[2] });
        }
        wps.push({ x: 0, z: 4.5, targetYaw: 0, targetPitch: 0.05 });
        nav.waypoints = wps;
        templeAudio.unlockAndStartAmbient(136.1);
      },
      kneelInHall: (hallId, cushionIndex = 1) => {
        buildPathToHall(hallId, true, cushionIndex);
      },
      standUp: () => {
        const nav = navRef.current;
        if (nav.isKneeling) {
          nav.isKneeling = false;
          nav.kneelHallId = null;
          nav.targetPitch = 0.04;
          callbacksRef.current.onKneelingChange(false, null);
        }
      },
      performBow: () => {
        const nav = navRef.current;
        nav.bowTime = 3.6;
        templeAudio.playKneelBow(false);
        window.setTimeout(() => templeAudio.playKneelBow(false), 1150);
        window.setTimeout(() => templeAudio.playKneelBow(true), 2350);
      },
      performWishRitual: (hallId) => {
        const nav = navRef.current;
        const destHall = HALL_MAP[hallId];
        const destRuntime = worldRef.current?.halls[hallId];
        if (!destRuntime) return;

        destRuntime.targetDoorOpen = true;
        destRuntime.incenseSticks.visible = true;
        destRuntime.smokeEmitter.active = true;
        miracleRef.current?.startWishAscent(hallId);

        const cPos = destRuntime.cushionWorldPositions[1];
        const facingYaw = getHallFacingYaw(destHall);
        const distToCushion = Math.hypot(nav.pos.x - cPos[0], nav.pos.z - cPos[2]);

        if (distToCushion < 1.8) {
          nav.waypoints = [];
          nav.pos.x = cPos[0];
          nav.pos.z = cPos[2];
          nav.targetYaw = facingYaw;
          nav.targetPitch = 0.22;
          nav.isKneeling = true;
          nav.kneelHallId = hallId;
          callbacksRef.current.onKneelingChange(true, hallId);
          nav.bowTime = 3.6;
          templeAudio.playKneelBow(false);
          window.setTimeout(() => templeAudio.playKneelBow(false), 1150);
          window.setTimeout(() => templeAudio.playKneelBow(true), 2350);
        } else {
          // Place cleanly at hall threshold if currently outside, then step onto cushion and bow 3 times
          if (detectHallInside(nav.pos.x, nav.pos.z) !== hallId) {
            nav.isKneeling = false;
            nav.kneelHallId = null;
            nav.pos.x = destRuntime.entryWorldPosition[0];
            nav.pos.z = destRuntime.entryWorldPosition[2];
            nav.yaw = facingYaw;
            nav.targetYaw = facingYaw;
            nav.targetPitch = 0.12;
          }
          nav.waypoints = [
            {
              x: cPos[0],
              z: cPos[2],
              targetYaw: facingYaw,
              targetPitch: 0.22,
              kneelHallId: hallId,
              bowOnArrival: true,
            },
          ];
        }
      },
      triggerDivineGiftDescent: (hallId) => {
        const nav = navRef.current;
        const destHall = HALL_MAP[hallId];
        const halfD = destHall.depth / 2;
        const cushionZ = -halfD + 2.8 + 1.05;
        // Stand up & step half a pace back so all 3 dropped parcels land right in front of your feet!
        const standBackWorld = hallLocalToWorld(destHall, 0, 0, cushionZ + 0.92);
        if (nav.isKneeling) {
          nav.isKneeling = false;
          nav.kneelHallId = null;
          callbacksRef.current.onKneelingChange(false, null);
        }
        nav.waypoints = [
          {
            x: standBackWorld[0],
            z: standBackWorld[2],
            targetYaw: getHallFacingYaw(destHall),
            targetPitch: -0.15,
          },
        ];
        miracleRef.current?.triggerGiftDescent(hallId);
      },
      openDroppedParcelVisual: (parcelIndex, celebrityName) => {
        miracleRef.current?.markParcelOpened(parcelIndex, celebrityName);
      },
      clearDivineGiftVisual: () => {
        miracleRef.current?.clear();
      },
      triggerIncenseVisual: (hallId, lit) => {
        const h = worldRef.current?.halls[hallId];
        if (!h) return;
        h.incenseSticks.visible = lit;
        h.smokeEmitter.active = lit;
      },
      triggerWoodfishVisual: (hallId) => {
        const h = worldRef.current?.halls[hallId];
        if (h) h.malletAnimTime = 1.0;
      },
      triggerBowlVisual: (hallId) => {
        const h = worldRef.current?.halls[hallId];
        if (h) h.bowlPulseTime = 1.0;
      },
      triggerFortuneVisual: (hallId) => {
        const h = worldRef.current?.halls[hallId];
        if (h) {
          h.fortuneStickPop.visible = false;
          h.fortuneAnimTime = 1.15;
        }
      },
      spawnSkyLantern: (count = 1) => {
        const nav = navRef.current;
        skyLanternRef.current?.spawnLanterns(nav.pos, nav.yaw, count);
      },
    }));

    // Sync time-of-day sky & lighting phase into 3D scene
    useEffect(() => {
      worldRef.current?.setTimePhase(timePhase);
    }, [timePhase]);

    // Sync persisted incense state into 3D scene
    useEffect(() => {
      if (!worldRef.current) return;
      HALLS.forEach((cfg) => {
        const lit = Boolean(incenseLitMap[cfg.id]);
        const h = worldRef.current!.halls[cfg.id];
        h.incenseSticks.visible = lit;
        h.smokeEmitter.active = lit;
      });
    }, [incenseLitMap]);

    useEffect(() => {
      const container = containerRef.current;
      if (!container) return;

      let renderer: THREE.WebGLRenderer | null = null;
      try {
        renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'default' });
      } catch {
        try {
          renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'low-power' });
        } catch (err) {
          console.error('WebGLRenderer initialization failed:', err);
          setWebglError('当前浏览器暂无法创建 3D 显卡渲染环境（WebGL 可能被临时拦截或未开启硬件加速）。');
          return;
        }
      }
      setWebglError(null);

      const scene = new THREE.Scene();
      scene.fog = new THREE.FogExp2(0x110e15, 0.0155);

      const camera = new THREE.PerspectiveCamera(
        60,
        container.clientWidth / Math.max(1, container.clientHeight),
        0.1,
        200,
      );
      camera.rotation.order = 'YXZ';

      renderer.setSize(container.clientWidth, container.clientHeight);
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.18;
      container.appendChild(renderer.domElement);

      const templeWorld = buildTempleWorld(scene.fog as THREE.FogExp2);
      templeWorld.setTimePhase(timePhaseRef.current);
      worldRef.current = templeWorld;
      scene.add(templeWorld.root);

      // Sync initial incense state
      HALLS.forEach((cfg) => {
        const lit = Boolean(incenseLitMap[cfg.id]);
        templeWorld.halls[cfg.id].incenseSticks.visible = lit;
        templeWorld.halls[cfg.id].smokeEmitter.active = lit;
      });

      const motes = new FloatingMotesSystem(260);
      scene.add(motes.points);

      const selfAvatar = new PilgrimAvatar(
        {
          robeColor: 0x8d3f31,
          trimColor: 0x5c2419,
          sashColor: 0xe6be72,
          scale: 1.0,
          label: '我',
        },
        { isPlayer: true, showLabel: true }
      );
      scene.add(selfAvatar.root);

      const crowdManager = new PilgrimCrowdManager(scene);
      const miracleSystem = new DivineMiracleSystem();
      miracleRef.current = miracleSystem;
      scene.add(miracleSystem.root);

      const skyLanterns = new SkyLanternSystem(24, 6);
      skyLanternRef.current = skyLanterns;
      scene.add(skyLanterns.root);

      const raycaster = new THREE.Raycaster();
      const pointer = new THREE.Vector2();
      let hoveredLabel: string | null = null;

      const updateHover = (clientX: number, clientY: number) => {
        const rect = renderer.domElement.getBoundingClientRect();
        pointer.x = ((clientX - rect.left) / rect.width) * 2 - 1;
        pointer.y = -((clientY - rect.top) / rect.height) * 2 + 1;
        raycaster.setFromCamera(pointer, camera);
        const targets = [...miracleSystem.getInteractables(), ...templeWorld.interactables];
        const hits = raycaster.intersectObjects(targets, true);
        let found: InteractMeta | null = null;
        for (const hit of hits) {
          if (hit.distance < 24 && hit.object.userData?.interact) {
            found = hit.object.userData.interact as InteractMeta;
            break;
          }
        }
        const nextLabel = found ? found.label : null;
        if (nextLabel !== hoveredLabel) {
          hoveredLabel = nextLabel;
          callbacksRef.current.onHoverChange(nextLabel);
          renderer.domElement.style.cursor = nextLabel ? 'pointer' : navRef.current.dragging ? 'grabbing' : 'grab';
        }
      };

      const onPointerDown = (e: PointerEvent) => {
        const nav = navRef.current;
        nav.dragging = true;
        nav.dragDistance = 0;
        nav.lastMouseX = e.clientX;
        nav.lastMouseY = e.clientY;
        templeAudio.unlockAndStartAmbient();
      };

      const onPointerMove = (e: PointerEvent) => {
        const nav = navRef.current;
        if (nav.dragging) {
          const dx = e.clientX - nav.lastMouseX;
          const dy = e.clientY - nav.lastMouseY;
          nav.dragDistance += Math.hypot(dx, dy);
          nav.lastMouseX = e.clientX;
          nav.lastMouseY = e.clientY;
          nav.targetYaw -= dx * 0.0042;
          nav.targetPitch = Math.max(-0.72, Math.min(0.85, nav.targetPitch - dy * 0.0036));
          renderer.domElement.style.cursor = 'grabbing';
        } else {
          updateHover(e.clientX, e.clientY);
        }
      };

      const onPointerUp = (e: PointerEvent) => {
        const nav = navRef.current;
        const wasClick = nav.dragging && nav.dragDistance < 6;
        nav.dragging = false;
        renderer.domElement.style.cursor = hoveredLabel ? 'pointer' : 'grab';

        if (!wasClick) return;
        const rect = renderer.domElement.getBoundingClientRect();
        pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
        pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
        raycaster.setFromCamera(pointer, camera);
        const targets = [...miracleSystem.getInteractables(), ...templeWorld.interactables];
        const hits = raycaster.intersectObjects(targets, true);
        for (const hit of hits) {
          if (hit.distance < 26 && hit.object.userData?.interact) {
            const meta = hit.object.userData.interact as InteractMeta;
            callbacksRef.current.onInteract(meta);
            break;
          }
        }
      };

      const onKeyDown = (e: KeyboardEvent) => {
        const tag = (e.target as HTMLElement | null)?.tagName;
        if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
        const code = e.code;
        if (code === 'KeyV' && !e.repeat) {
          callbacksRef.current.onToggleViewMode?.();
          return;
        }
        if (['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(code)) {
          navRef.current.keys.add(code);
          navRef.current.waypoints = [];
          if (navRef.current.isKneeling) {
            navRef.current.isKneeling = false;
            navRef.current.kneelHallId = null;
            callbacksRef.current.onKneelingChange(false, null);
          }
        }
      };

      const onKeyUp = (e: KeyboardEvent) => {
        navRef.current.keys.delete(e.code);
      };

      const onWheel = (e: WheelEvent) => {
        if (viewModeRef.current !== 'third') return;
        e.preventDefault();
        navRef.current.thirdPersonDist = THREE.MathUtils.clamp(
          navRef.current.thirdPersonDist + e.deltaY * 0.0022,
          1.6,
          4.6
        );
      };

      const onResize = () => {
        if (!container) return;
        const w = container.clientWidth;
        const h = Math.max(1, container.clientHeight);
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h);
      };

      let contextLost = false;
      const onContextLost = (e: Event) => {
        e.preventDefault();
        contextLost = true;
      };
      const onContextRestored = () => {
        contextLost = false;
      };

      const domEl = renderer.domElement;
      domEl.addEventListener('webglcontextlost', onContextLost);
      domEl.addEventListener('webglcontextrestored', onContextRestored);
      domEl.addEventListener('pointerdown', onPointerDown);
      domEl.addEventListener('wheel', onWheel, { passive: false });
      window.addEventListener('pointermove', onPointerMove);
      window.addEventListener('pointerup', onPointerUp);
      window.addEventListener('keydown', onKeyDown);
      window.addEventListener('keyup', onKeyUp);
      window.addEventListener('resize', onResize);

      let prevTime = performance.now();
      let animId = 0;
      const selfFootPos = new THREE.Vector3();
      const playerBroadcastPos = new THREE.Vector3();

      const animate = (nowMs: number) => {
        animId = requestAnimationFrame(animate);
        const dt = Math.min(0.05, (nowMs - prevTime) / 1000);
        prevTime = nowMs;
        if (contextLost || document.hidden) return;
        const elapsed = nowMs / 1000;
        const nav = navRef.current;
        const prevPosX = nav.pos.x;
        const prevPosZ = nav.pos.z;

        // 1. Auto-navigation along waypoints
        if (nav.waypoints.length > 0) {
          const wp = nav.waypoints[0];
          const dx = wp.x - nav.pos.x;
          const dz = wp.z - nav.pos.z;
          const dist = Math.hypot(dx, dz);

          if (dist > 0.1) {
            const speed = Math.min(4.6, 2.2 + dist * 0.9);
            const step = Math.min(dist, speed * dt);
            nav.pos.x += (dx / dist) * step;
            nav.pos.z += (dz / dist) * step;

            // Smoothly turn toward walking direction unless near destination with explicit yaw
            if (dist > 0.65) {
              const moveYaw = Math.atan2(-dx, -dz);
              let diff = moveYaw - nav.targetYaw;
              while (diff > Math.PI) diff -= Math.PI * 2;
              while (diff < -Math.PI) diff += Math.PI * 2;
              nav.targetYaw += diff * Math.min(1, dt * 4.5);
            } else if (wp.targetYaw !== undefined) {
              let diff = wp.targetYaw - nav.targetYaw;
              while (diff > Math.PI) diff -= Math.PI * 2;
              while (diff < -Math.PI) diff += Math.PI * 2;
              nav.targetYaw += diff * Math.min(1, dt * 6.0);
            }
            if (wp.targetPitch !== undefined) {
              nav.targetPitch += (wp.targetPitch - nav.targetPitch) * Math.min(1, dt * 3.5);
            }
          } else {
            nav.pos.x = wp.x;
            nav.pos.z = wp.z;
            if (wp.targetYaw !== undefined) nav.targetYaw = wp.targetYaw;
            if (wp.targetPitch !== undefined) nav.targetPitch = wp.targetPitch;
            if (wp.kneelHallId) {
              nav.isKneeling = true;
              nav.kneelHallId = wp.kneelHallId;
              callbacksRef.current.onKneelingChange(true, wp.kneelHallId);
              if (wp.bowOnArrival) {
                nav.bowTime = 3.6;
                templeAudio.playKneelBow(false);
                window.setTimeout(() => templeAudio.playKneelBow(false), 1150);
                window.setTimeout(() => templeAudio.playKneelBow(true), 2350);
              } else {
                templeAudio.playKneelBow(false);
              }
            }
            nav.waypoints.shift();
          }
        } else {
          // 2. Manual WASD / Arrow keys movement
          let forward = 0;
          let strafe = 0;
          if (nav.keys.has('KeyW') || nav.keys.has('ArrowUp')) forward += 1;
          if (nav.keys.has('KeyS') || nav.keys.has('ArrowDown')) forward -= 1;
          if (nav.keys.has('KeyA') || nav.keys.has('ArrowLeft')) strafe -= 1;
          if (nav.keys.has('KeyD') || nav.keys.has('ArrowRight')) strafe += 1;

          if (forward !== 0 || strafe !== 0) {
            const len = Math.hypot(forward, strafe);
            forward /= len;
            strafe /= len;
            const speed = 3.8 * dt;
            const sinY = Math.sin(nav.yaw);
            const cosY = Math.cos(nav.yaw);
            const moveX = (-sinY * forward + cosY * strafe) * speed;
            const moveZ = (-cosY * forward - sinY * strafe) * speed;
            const [cx, cz] = clampWalkablePosition(
              nav.pos.x + moveX,
              nav.pos.z + moveZ,
              nav.pos.x,
              nav.pos.z,
            );
            nav.pos.x = cx;
            nav.pos.z = cz;
          }
        }

        // 3. Smooth standing/kneeling eye height + kowtow 3-bow animation
        const groundY = getGroundElevation(nav.pos.x, nav.pos.z);
        const goalEyeOffset = nav.isKneeling ? 0.88 : 1.68;
        nav.eyeHeightOffset += (goalEyeOffset - nav.eyeHeightOffset) * Math.min(1, dt * 4.2);

        let bowDipY = 0;
        let bowPitchOffset = 0;
        if (nav.bowTime > 0) {
          nav.bowTime = Math.max(0, nav.bowTime - dt);
          const progress = 3.6 - nav.bowTime; // 0 .. 3.6s (3 bows of 1.2s each)
          const cycle = (progress % 1.2) / 1.2;
          const dip = Math.sin(cycle * Math.PI);
          bowDipY = -dip * 0.22;
          bowPitchOffset = -dip * 0.56;
        }

        const breathOffset = nav.isKneeling ? Math.sin(elapsed * 1.4) * 0.008 : 0;
        nav.pos.y = groundY + nav.eyeHeightOffset + bowDipY + breathOffset;

        // Smooth camera orientation damping
        let yawDiff = nav.targetYaw - nav.yaw;
        while (yawDiff > Math.PI) yawDiff -= Math.PI * 2;
        while (yawDiff < -Math.PI) yawDiff += Math.PI * 2;
        nav.yaw += yawDiff * Math.min(1, dt * 10);
        nav.pitch += (nav.targetPitch - nav.pitch) * Math.min(1, dt * 10);

        const walkSpeed = dt > 0 ? Math.hypot(nav.pos.x - prevPosX, nav.pos.z - prevPosZ) / dt : 0;
        const bowProgress = nav.bowTime > 0 ? ((3.6 - nav.bowTime) % 1.2) / 1.2 : 0;
        const isThirdPerson = viewModeRef.current === 'third';

        if (isThirdPerson) {
          const focusY = groundY + (nav.isKneeling ? 0.92 : 1.46) + bowDipY * 0.45;
          const camPitch = THREE.MathUtils.clamp(nav.pitch + bowPitchOffset * 0.35, -0.45, 0.55);
          const dirBackX = Math.sin(nav.yaw) * Math.cos(camPitch);
          const dirBackY = -Math.sin(camPitch);
          const dirBackZ = Math.cos(nav.yaw) * Math.cos(camPitch);

          let chosenDist = nav.thirdPersonDist;
          for (const factor of [1, 0.82, 0.65, 0.5, 0.36]) {
            const testDist = nav.thirdPersonDist * factor;
            const tx = nav.pos.x + dirBackX * testDist;
            const tz = nav.pos.z + dirBackZ * testDist;
            if (!isCameraPointBlocked(tx, tz)) {
              chosenDist = testDist;
              break;
            }
            chosenDist = testDist;
          }

          const camX = nav.pos.x + dirBackX * chosenDist;
          const camY = Math.max(groundY + 0.38, focusY + 0.18 + dirBackY * chosenDist);
          const camZ = nav.pos.z + dirBackZ * chosenDist;
          camera.position.set(camX, camY, camZ);
          camera.lookAt(nav.pos.x, focusY, nav.pos.z);
        } else {
          camera.position.copy(nav.pos);
          camera.rotation.set(nav.pitch + bowPitchOffset, nav.yaw, 0, 'YXZ');
        }

        selfFootPos.set(nav.pos.x, groundY, nav.pos.z);
        selfAvatar.update(dt, {
          position: selfFootPos,
          yaw: nav.yaw,
          walkSpeed,
          isKneeling: nav.isKneeling,
          bowProgress,
          statusLabel: nav.isKneeling ? '我 · 礼拜中' : '我',
          visible: isThirdPerson,
        });

        playerBroadcastPos.set(nav.pos.x, groundY + 1.68, nav.pos.z);
        crowdManager.update(dt, {
          pos: playerBroadcastPos,
          yaw: nav.yaw,
          walkSpeed,
          isKneeling: nav.isKneeling,
          bowProgress,
        });

        // 4. Detect Hall transitions
        const detectedHall = detectHallInside(nav.pos.x, nav.pos.z);
        if (detectedHall !== nav.currentHall) {
          nav.currentHall = detectedHall;
          callbacksRef.current.onLocationChange(detectedHall);
          if (detectedHall) {
            templeAudio.setHallTone(HALL_MAP[detectedHall].baseFreq);
            templeAudio.playDoorOpen();
          } else {
            templeAudio.setHallTone(136.1);
          }
        }

        // 5. Update 3D Temple animations, visitors & smoke
        templeWorld.update(dt, elapsed, nav.pos, crowdManager.getVisitorPositions());
        miracleSystem.update(dt, elapsed);
        skyLanterns.update(dt, elapsed);
        motes.update(elapsed);

        renderer.render(scene, camera);
      };

      animId = requestAnimationFrame(animate);

      return () => {
        cancelAnimationFrame(animId);
        domEl.removeEventListener('webglcontextlost', onContextLost);
        domEl.removeEventListener('webglcontextrestored', onContextRestored);
        domEl.removeEventListener('pointerdown', onPointerDown);
        domEl.removeEventListener('wheel', onWheel);
        window.removeEventListener('pointermove', onPointerMove);
        window.removeEventListener('pointerup', onPointerUp);
        window.removeEventListener('keydown', onKeyDown);
        window.removeEventListener('keyup', onKeyUp);
        window.removeEventListener('resize', onResize);
        crowdManager.dispose();
        selfAvatar.dispose();
        miracleSystem.dispose();
        miracleRef.current = null;
        skyLanterns.dispose();
        skyLanternRef.current = null;
        scene.traverse((obj) => {
          const mesh = obj as THREE.Mesh;
          if (mesh.geometry) mesh.geometry.dispose();
          const mat = mesh.material;
          if (Array.isArray(mat)) {
            mat.forEach((m) => m.dispose());
          } else if (mat) {
            mat.dispose();
          }
        });
        renderer?.dispose();
        worldRef.current = null;
        if (domEl.parentNode === container) {
          container.removeChild(domEl);
        }
      };
    }, [retryNonce]);

    return (
      <div ref={containerRef} className="relative h-full w-full select-none overflow-hidden">
        {webglError && (
          <div className="absolute inset-0 z-30 flex items-center justify-center bg-[#0a0705]/95 px-6 text-center">
            <div className="zen-panel max-w-md rounded-2xl p-6 text-sm text-[#e9dabf]">
              <div className="text-base font-semibold text-[#fde6a6]">3D 禅境渲染暂未就绪</div>
              <p className="mt-2 text-xs leading-relaxed text-[#cbb894]">{webglError}</p>
              <p className="mt-1 text-xs text-[#cbb894]/80">
                可关闭本标签页后重新打开，或在浏览器设置中开启“硬件/图形加速”后重试。
              </p>
              <div className="mt-4 flex justify-center gap-3">
                <button
                  onClick={() => setRetryNonce((n) => n + 1)}
                  className="rounded-xl bg-gradient-to-r from-[#e2b65a] to-[#b58129] px-4 py-2 text-xs font-semibold text-[#1a1007]"
                >
                  重新加载 3D 殿堂
                </button>
                <button
                  onClick={() => window.location.reload()}
                  className="rounded-xl border border-white/15 bg-white/5 px-4 py-2 text-xs text-[#fde8b8]"
                >
                  刷新页面
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  },
);

TempleCanvas.displayName = 'TempleCanvas';
