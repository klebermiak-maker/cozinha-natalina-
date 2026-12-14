import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  Camera,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  CircleHelp,
  Eye,
  EyeOff,
  Flame,
  GraduationCap,
  Info,
  Play,
  RotateCcw,
  Sparkles,
  Timer,
  Trash2,
  UserRound,
  Users,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { soundEngine } from './audio/soundEngine.ts';
import { AvatarCustomizerModal } from './components/AvatarCustomizerModal.tsx';
import { FractionBar, FractionMath } from './components/FractionDisplay.tsx';
import { FractionGuideModal } from './components/FractionGuideModal.tsx';
import { InteractiveTutorialModal } from './components/InteractiveTutorialModal.tsx';
import { MultiplayerModal } from './components/MultiplayerModal.tsx';
import { RecipeBookModal } from './components/RecipeBookModal.tsx';
import {
  RECIPES,
  addFractions,
  compareFractions,
  formatFractionText,
  fractionKey,
  fractionToFloat,
  getRecipeById,
  subtractFractions,
} from './data/recipes.ts';
import { MultiplayerClient, type ConnectionStatus } from './net/multiplayer.ts';
import { KitchenSceneManager, type HoverInfo } from './scene/KitchenSceneManager.ts';
import type {
  AvatarConfig,
  CameraPreset,
  FeedbackMessage,
  Fraction,
  KitchenPhase,
  PlayerState,
  RoomKitchenState,
} from './types/game.ts';

const AVATAR_STORAGE_KEY = 'cozinha_natalina_avatar_v1';
const COMPLETED_STORAGE_KEY = 'cozinha_natalina_completed_v1';
const TUTORIAL_STORAGE_KEY = 'cozinha_natalina_tutorial_accepted_v1';

interface TutorialAcceptance {
  accepted: boolean;
  acceptedAt: string | null;
}

function loadTutorialAcceptance(): TutorialAcceptance {
  try {
    const raw = localStorage.getItem(TUTORIAL_STORAGE_KEY);
    if (!raw) return { accepted: false, acceptedAt: null };
    const parsed = JSON.parse(raw) as Partial<TutorialAcceptance>;
    return {
      accepted: Boolean(parsed.accepted),
      acceptedAt: typeof parsed.acceptedAt === 'string' ? parsed.acceptedAt : null,
    };
  } catch {
    return { accepted: false, acceptedAt: null };
  }
}

const DEFAULT_AVATAR: AvatarConfig = {
  name: 'Chef Mirim',
  skinColor: '#e8b896',
  hairColor: '#3b2416',
  hairStyle: 'short',
  hatStyle: 'santa',
  apronColor: '#b91c1c',
  hasGlasses: false,
};

function loadSavedAvatar(): AvatarConfig {
  try {
    const raw = localStorage.getItem(AVATAR_STORAGE_KEY);
    if (!raw) return DEFAULT_AVATAR;
    return { ...DEFAULT_AVATAR, ...(JSON.parse(raw) as Partial<AvatarConfig>) };
  } catch {
    return DEFAULT_AVATAR;
  }
}

function loadSavedCompleted(): string[] {
  try {
    const raw = localStorage.getItem(COMPLETED_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

interface SoloState {
  recipeId: string;
  stepIndex: number;
  currentFraction: Fraction;
  pouredHistory: Fraction[];
  phase: KitchenPhase;
  blendProgress: number;
  isBlending: boolean;
  bakeRemaining: number;
  bakeTotal: number;
  bakeRunning: boolean;
  score: number;
  streak: number;
  completedRecipes: string[];
}

function createInitialSoloState(recipeId: string, completed: string[]): SoloState {
  const recipe = getRecipeById(recipeId);
  return {
    recipeId: recipe.id,
    stepIndex: 0,
    currentFraction: { num: 0, den: 1 },
    pouredHistory: [],
    phase: 'measuring',
    blendProgress: 0,
    isBlending: false,
    bakeRemaining: recipe.bakeSeconds,
    bakeTotal: recipe.bakeSeconds,
    bakeRunning: false,
    score: 0,
    streak: 0,
    completedRecipes: completed,
  };
}

export default function App() {
  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const sceneRef = useRef<KitchenSceneManager | null>(null);
  const mpClientRef = useRef<MultiplayerClient | null>(null);

  // User avatar & UI state
  const [avatar, setAvatar] = useState<AvatarConfig>(loadSavedAvatar);
  const [solo, setSolo] = useState<SoloState>(() =>
    createInitialSoloState('biscoitos-gengibre', loadSavedCompleted()),
  );
  const [roomState, setRoomState] = useState<RoomKitchenState | null>(null);
  const [mpStatus, setMpStatus] = useState<ConnectionStatus>('disconnected');
  const [mpPlayerId, setMpPlayerId] = useState<string>('local');
  const [mpError, setMpError] = useState<string | null>(null);

  const [muted, setMuted] = useState(false);
  const [dockCollapsed, setDockCollapsed] = useState(false);
  const [showVisualGuide, setShowVisualGuide] = useState(true);
  const [cameraPreset, setCameraPreset] = useState<CameraPreset>('workbench');
  const [tutorialAcceptance, setTutorialAcceptance] = useState<TutorialAcceptance>(loadTutorialAcceptance);
  const [activeModal, setActiveModal] = useState<'recipes' | 'guide' | 'tutorial' | 'avatar' | 'multiplayer' | null>(() =>
    loadTutorialAcceptance().accepted ? null : 'tutorial',
  );
  const [feedback, setFeedback] = useState<FeedbackMessage | null>(null);
  const [hoverInfo, setHoverInfo] = useState<HoverInfo | null>(null);

  const lastHandledMpEventTs = useRef<number>(0);
  const lastBakeTickSecond = useRef<number>(-1);
  const soloFeedbackTimer = useRef<number | null>(null);

  const isMultiplayer = roomState !== null;

  // Unified active kitchen state (Room State when in multiplayer, Solo State otherwise)
  const activeRecipeId = isMultiplayer ? roomState.recipeId : solo.recipeId;
  const recipe = useMemo(() => getRecipeById(activeRecipeId), [activeRecipeId]);
  const stepIndex = isMultiplayer ? roomState.stepIndex : solo.stepIndex;
  const currentStep = recipe.steps[Math.min(stepIndex, recipe.steps.length - 1)];
  const currentFraction = isMultiplayer ? roomState.currentFraction : solo.currentFraction;
  const pouredHistory = isMultiplayer ? roomState.pouredHistory : solo.pouredHistory;
  const phase: KitchenPhase = isMultiplayer ? roomState.phase : solo.phase;
  const blendProgress = isMultiplayer ? roomState.blendProgress : solo.blendProgress;
  const isBlending = isMultiplayer ? roomState.isBlending : solo.isBlending;
  const bakeRemaining = isMultiplayer ? roomState.bakeRemaining : solo.bakeRemaining;
  const bakeTotal = isMultiplayer ? roomState.bakeTotal : solo.bakeTotal;
  const bakeRunning = isMultiplayer
    ? roomState.phase === 'baking' && roomState.bakeRemaining < roomState.bakeTotal
    : solo.bakeRunning;
  const completedRecipes = isMultiplayer ? roomState.completedRecipes : solo.completedRecipes;

  const players: PlayerState[] = useMemo(() => {
    if (isMultiplayer) return roomState.players;
    return [
      {
        id: 'local',
        avatar,
        score: solo.score,
        streak: solo.streak,
        isHost: true,
      },
    ];
  }, [isMultiplayer, roomState, avatar, solo.score, solo.streak]);

  const localPlayer = players.find((p) => p.id === (isMultiplayer ? mpPlayerId : 'local')) ?? players[0];

  const showTimedFeedback = useCallback((msg: FeedbackMessage) => {
    setFeedback(msg);
    if (soloFeedbackTimer.current) window.clearTimeout(soloFeedbackTimer.current);
    soloFeedbackTimer.current = window.setTimeout(() => {
      setFeedback((cur) => (cur?.id === msg.id ? null : cur));
    }, 5200);
  }, []);

  // Persist avatar & completed recipes locally
  useEffect(() => {
    try {
      localStorage.setItem(AVATAR_STORAGE_KEY, JSON.stringify(avatar));
    } catch {
      // Ignore storage quota issues
    }
    if (isMultiplayer) {
      mpClientRef.current?.updateAvatar(avatar);
    }
  }, [avatar, isMultiplayer]);

  useEffect(() => {
    try {
      localStorage.setItem(COMPLETED_STORAGE_KEY, JSON.stringify(solo.completedRecipes));
    } catch {
      // Ignore storage quota issues
    }
  }, [solo.completedRecipes]);

  // Action handlers (stored in ref for stable Three.js callbacks)
  const handlePourCup = useCallback(
    (cup: Fraction) => {
      if (phase !== 'measuring' || !currentStep) return;

      if (isMultiplayer) {
        mpClientRef.current?.pourCup(cup);
        return;
      }

      // Local Solo evaluation
      soundEngine.playPour(currentStep.isLiquid, fractionToFloat(cup));
      sceneRef.current?.triggerPourAnimation(cup, currentStep.colorHex);

      setSolo((prev) => {
        if (prev.phase !== 'measuring') return prev;
        const r = getRecipeById(prev.recipeId);
        const step = r.steps[prev.stepIndex];
        if (!step) return prev;

        const nextFrac = addFractions(prev.currentFraction, cup);
        const cmp = compareFractions(nextFrac, step.target);

        if (cmp === 0) {
          soundEngine.playFractionSuccess();
          sceneRef.current?.triggerCelebration('pitcher');
          const nextStreak = prev.streak + 1;
          const earned = 100 + Math.min(50, (nextStreak - 1) * 15);
          showTimedFeedback({
            id: `ok_${Date.now()}`,
            tone: 'success',
            title: `Acertou! ${step.displayTarget ?? formatFractionText(step.target)} de ${step.shortLabel} (+${earned} pts)`,
            detail: step.successNote,
          });

          const nextIndex = prev.stepIndex + 1;
          const finishedAll = nextIndex >= r.steps.length;
          if (finishedAll) {
            sceneRef.current?.setCameraPreset('blender');
            setCameraPreset('blender');
            return {
              ...prev,
              score: prev.score + earned,
              streak: nextStreak,
              phase: 'blending',
              currentFraction: { num: 0, den: 1 },
              pouredHistory: [],
              blendProgress: 0,
              isBlending: false,
            };
          }
          return {
            ...prev,
            score: prev.score + earned,
            streak: nextStreak,
            stepIndex: nextIndex,
            currentFraction: { num: 0, den: 1 },
            pouredHistory: [],
          };
        }

        if (cmp < 0) {
          const ratio = fractionToFloat(nextFrac) / fractionToFloat(step.target);
          soundEngine.playStepProgress(ratio);
          const remaining = subtractFractions(step.target, nextFrac);
          showTimedFeedback({
            id: `step_${Date.now()}`,
            tone: 'info',
            title: `Despejou ${formatFractionText(cup, false)} · Total no jarro: ${formatFractionText(nextFrac)}`,
            detail: `Muito bem! Falta ${formatFractionText(remaining)} para atingir ${step.displayTarget ?? formatFractionText(step.target)}.`,
          });
          return {
            ...prev,
            currentFraction: nextFrac,
            pouredHistory: [...prev.pouredHistory, cup],
          };
        }

        // Overflow!
        soundEngine.playOverflow();
        showTimedFeedback({
          id: `over_${Date.now()}`,
          tone: 'warning',
          title: `Passou da medida! ${formatFractionText(nextFrac)} é maior que ${step.displayTarget ?? formatFractionText(step.target)}`,
          detail: 'Clique em "Esvaziar Medidor" para limpar o jarro e tentar novamente.',
        });
        return {
          ...prev,
          streak: 0,
          currentFraction: nextFrac,
          pouredHistory: [...prev.pouredHistory, cup],
        };
      });
    },
    [phase, currentStep, isMultiplayer, showTimedFeedback],
  );

  const handleClearPitcher = useCallback(() => {
    if (phase !== 'measuring') return;
    if (isMultiplayer) {
      mpClientRef.current?.clearPitcher();
      return;
    }
    setSolo((prev) => ({
      ...prev,
      currentFraction: { num: 0, den: 1 },
      pouredHistory: [],
    }));
    showTimedFeedback({
      id: `clr_${Date.now()}`,
      tone: 'info',
      title: 'Medidor esvaziado',
      detail: 'Pronto! Escolha a fração correta para começar de novo.',
    });
  }, [phase, isMultiplayer, showTimedFeedback]);

  const handleToggleBlender = useCallback(() => {
    if (phase !== 'blending') return;
    if (isMultiplayer) {
      mpClientRef.current?.setBlending(!isBlending);
      return;
    }
    setSolo((prev) => ({ ...prev, isBlending: !prev.isBlending }));
  }, [phase, isMultiplayer, isBlending]);

  const handleStartBake = useCallback(() => {
    if (phase !== 'baking' || bakeRunning) return;
    if (isMultiplayer) {
      mpClientRef.current?.startBake();
      return;
    }
    setSolo((prev) => ({ ...prev, bakeRunning: true }));
    showTimedFeedback({
      id: `bake_${Date.now()}`,
      tone: 'info',
      title: 'Temporizador Festivo iniciado!',
      detail: `Assando ${recipe.title} no forno natalino...`,
    });
  }, [phase, bakeRunning, isMultiplayer, recipe.title, showTimedFeedback]);

  const handleSelectRecipe = useCallback(
    (recipeId: string) => {
      soundEngine.stopBlender();
      setCameraPreset('workbench');
      sceneRef.current?.setCameraPreset('workbench');
      if (isMultiplayer) {
        mpClientRef.current?.selectRecipe(recipeId);
        return;
      }
      setSolo((prev) => ({
        ...createInitialSoloState(recipeId, prev.completedRecipes),
        score: prev.score,
        streak: prev.streak,
      }));
      const r = getRecipeById(recipeId);
      showTimedFeedback({
        id: `rec_${Date.now()}`,
        tone: 'info',
        title: `Nova receita: ${r.title}`,
        detail: `${r.grade}º Ano (${r.bnccCode}) — ${r.bnccObjective}`,
      });
    },
    [isMultiplayer, showTimedFeedback],
  );

  const handleRestartRecipe = useCallback(() => {
    soundEngine.stopBlender();
    setCameraPreset('workbench');
    sceneRef.current?.setCameraPreset('workbench');
    if (isMultiplayer) {
      mpClientRef.current?.restartRecipe();
      return;
    }
    setSolo((prev) => ({
      ...createInitialSoloState(prev.recipeId, prev.completedRecipes),
      score: prev.score,
      streak: prev.streak,
    }));
  }, [isMultiplayer]);

  const handleNextRecipe = useCallback(() => {
    const idx = RECIPES.findIndex((r) => r.id === recipe.id);
    const next = RECIPES[(idx + 1) % RECIPES.length];
    handleSelectRecipe(next.id);
  }, [recipe.id, handleSelectRecipe]);

  // Refs for stable scene event bindings
  const handlersRef = useRef({
    onPourCup: handlePourCup,
    onClickBlender: handleToggleBlender,
    onClickOven: handleStartBake,
  });
  handlersRef.current = {
    onPourCup: handlePourCup,
    onClickBlender: handleToggleBlender,
    onClickOven: handleStartBake,
  };

  // 1. Mount Three.js 3D Kitchen Scene ONCE
  useEffect(() => {
    const mount = canvasMountRef.current;
    if (!mount) return;

    const manager = new KitchenSceneManager(mount, {
      onPourCup: (cup) => handlersRef.current.onPourCup(cup),
      onClickBlender: () => handlersRef.current.onClickBlender(),
      onClickOven: () => handlersRef.current.onClickOven(),
      onHoverChange: (info) => setHoverInfo(info),
    });
    sceneRef.current = manager;

    return () => {
      soundEngine.stopBlender();
      manager.dispose();
      sceneRef.current = null;
    };
  }, []);

  // 2. Initialize Multiplayer WebSocket Client (and auto-join if ?sala=CODE in URL)
  useEffect(() => {
    const client = new MultiplayerClient({
      onStatusChange: (st) => setMpStatus(st),
      onPlayerId: (id) => setMpPlayerId(id),
      onRoomState: (state) => {
        setMpError(null);
        setRoomState(state);
      },
      onError: (msg) => setMpError(msg),
    });
    mpClientRef.current = client;

    const params = new URLSearchParams(window.location.search);
    const inviteCode = params.get('sala');
    if (inviteCode && inviteCode.trim().length >= 4) {
      client.joinRoom(inviteCode.trim().toUpperCase(), loadSavedAvatar());
    }

    return () => {
      client.leaveRoom();
      mpClientRef.current = null;
    };
  }, []);

  // 3. React to incoming Multiplayer Events for 3D animations + Sound Effects
  useEffect(() => {
    if (!roomState?.lastEvent) return;
    const ev = roomState.lastEvent;
    if (ev.timestamp <= lastHandledMpEventTs.current) return;
    lastHandledMpEventTs.current = ev.timestamp;

    if (ev.feedback) {
      showTimedFeedback(ev.feedback);
    }

    if (ev.type === 'pour' && ev.cup) {
      soundEngine.playPour(true, fractionToFloat(ev.cup));
      soundEngine.playStepProgress(0.5);
      sceneRef.current?.triggerPourAnimation(ev.cup, ev.ingredientColor || '#d98a1b');
    } else if (ev.type === 'step_complete' && ev.cup) {
      soundEngine.playPour(true, fractionToFloat(ev.cup));
      soundEngine.playFractionSuccess();
      sceneRef.current?.triggerPourAnimation(ev.cup, ev.ingredientColor || '#d98a1b');
      sceneRef.current?.triggerCelebration('pitcher');
    } else if (ev.type === 'overflow' && ev.cup) {
      soundEngine.playPour(true, fractionToFloat(ev.cup));
      soundEngine.playOverflow();
      sceneRef.current?.triggerPourAnimation(ev.cup, ev.ingredientColor || '#d98a1b');
    } else if (ev.type === 'blend_complete') {
      soundEngine.stopBlender();
      soundEngine.playFractionSuccess();
      sceneRef.current?.triggerCelebration('blender');
    } else if (ev.type === 'bake_complete') {
      soundEngine.playFestiveAlarm();
      sceneRef.current?.triggerCelebration('treat');
      setCameraPreset('workbench');
      sceneRef.current?.setCameraPreset('workbench');
    } else if (ev.type === 'reaction') {
      soundEngine.playCheerPop();
    }
  }, [roomState?.lastEvent, showTimedFeedback]);

  // 4. Solo Mode Blending & Festive Oven Timer Loops
  useEffect(() => {
    if (isMultiplayer) return;
    if (solo.phase === 'blending' && solo.isBlending) {
      const interval = window.setInterval(() => {
        setSolo((prev) => {
          if (prev.phase !== 'blending' || !prev.isBlending) return prev;
          const r = getRecipeById(prev.recipeId);
          const nextProg = Math.min(1, prev.blendProgress + 0.1 / r.blendSeconds);
          if (nextProg >= 1) {
            soundEngine.stopBlender();
            soundEngine.playFractionSuccess();
            sceneRef.current?.triggerCelebration('blender');
            showTimedFeedback({
              id: `blend_${Date.now()}`,
              tone: 'success',
              title: 'Massa perfeitamente batida! (+50 pts)',
              detail: 'Agora clique em "Iniciar Temporizador Festivo" para assar no forno natalino!',
            });
            return {
              ...prev,
              blendProgress: 1,
              isBlending: false,
              phase: 'baking',
              bakeRemaining: r.bakeSeconds,
              bakeTotal: r.bakeSeconds,
              bakeRunning: false,
              score: prev.score + 50,
            };
          }
          return { ...prev, blendProgress: nextProg };
        });
      }, 100);
      return () => window.clearInterval(interval);
    }
  }, [isMultiplayer, solo.phase, solo.isBlending, showTimedFeedback]);

  useEffect(() => {
    if (isMultiplayer) return;
    if (solo.phase === 'baking' && solo.bakeRunning) {
      const interval = window.setInterval(() => {
        setSolo((prev) => {
          if (prev.phase !== 'baking' || !prev.bakeRunning) return prev;
          const nextRem = Math.max(0, prev.bakeRemaining - 0.1);
          if (nextRem <= 0) {
            const r = getRecipeById(prev.recipeId);
            soundEngine.playFestiveAlarm();
            sceneRef.current?.triggerCelebration('treat');
            sceneRef.current?.setCameraPreset('workbench');
            setCameraPreset('workbench');
            showTimedFeedback({
              id: `done_${Date.now()}`,
              tone: 'celebration',
              title: `${r.title} está pronto! (+150 pts)`,
              detail: `Habilidade BNCC ${r.bnccCode} concluída com excelência!`,
            });
            const completed = prev.completedRecipes.includes(r.id)
              ? prev.completedRecipes
              : [...prev.completedRecipes, r.id];
            return {
              ...prev,
              bakeRemaining: 0,
              bakeRunning: false,
              phase: 'done',
              score: prev.score + 150,
              completedRecipes: completed,
            };
          }
          return { ...prev, bakeRemaining: nextRem };
        });
      }, 100);
      return () => window.clearInterval(interval);
    }
  }, [isMultiplayer, solo.phase, solo.bakeRunning, showTimedFeedback]);

  // 5. Sync Blender Motor Audio & Mechanical Festive Timer Ticks (both Solo and Multiplayer!)
  useEffect(() => {
    if (isBlending && phase === 'blending') {
      soundEngine.startBlender();
    } else {
      soundEngine.stopBlender();
    }
  }, [isBlending, phase]);

  useEffect(() => {
    if (phase === 'baking' && bakeRunning) {
      const sec = Math.ceil(bakeRemaining);
      if (sec !== lastBakeTickSecond.current && sec > 0) {
        lastBakeTickSecond.current = sec;
        soundEngine.playTimerTick(sec % 2 === 0);
      }
    } else {
      lastBakeTickSecond.current = -1;
    }
  }, [phase, bakeRunning, bakeRemaining]);

  // 6. Sync React state -> Three.js 3D Scene
  useEffect(() => {
    const mgr = sceneRef.current;
    if (!mgr || !currentStep) return;

    mgr.syncMeasuringCups(currentStep.availableCups, currentStep.colorHex);
    mgr.syncKitchenState({
      phase,
      currentCups: fractionToFloat(currentFraction),
      targetCups: fractionToFloat(currentStep.target),
      ingredientColorHex: currentStep.colorHex,
      batterColorHex: recipe.batterColorHex,
      stepsCompletedRatio: stepIndex / recipe.steps.length,
      isBlending,
      blendProgress,
      bakeRemaining,
      bakeTotal,
      treatType: recipe.treatType,
    });
  }, [
    currentStep,
    phase,
    currentFraction,
    recipe,
    stepIndex,
    isBlending,
    blendProgress,
    bakeRemaining,
    bakeTotal,
  ]);

  useEffect(() => {
    const mgr = sceneRef.current;
    if (!mgr) return;
    mgr.syncPlayers(players, isMultiplayer ? mpPlayerId : 'local');
  }, [players, isMultiplayer, mpPlayerId]);

  // Keyboard shortcut 'H' to toggle Zen/Cinema mode bottom dock
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.key === 'h' || e.key === 'H') {
        setDockCollapsed((c) => !c);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const toggleMute = () => {
    const next = !muted;
    setMuted(next);
    soundEngine.setMuted(next);
  };

  const switchCamera = useCallback((preset: CameraPreset) => {
    setCameraPreset(preset);
    sceneRef.current?.setCameraPreset(preset);
  }, []);

  const handleAcceptTutorial = useCallback(() => {
    const record: TutorialAcceptance = {
      accepted: true,
      acceptedAt: new Date().toISOString(),
    };
    setTutorialAcceptance(record);
    try {
      localStorage.setItem(TUTORIAL_STORAGE_KEY, JSON.stringify(record));
    } catch {
      // Ignore storage quota issues
    }
    setActiveModal(null);
    switchCamera('workbench');
    showTimedFeedback({
      id: `tut_${Date.now()}`,
      tone: 'success',
      title: 'Tutorial concluído e leitura confirmada!',
      detail: 'Agora clique nos medidores 3D na bancada para iniciar sua primeira receita natalina.',
    });
  }, [switchCamera, showTimedFeedback]);

  const isOverflow =
    phase === 'measuring' &&
    currentStep &&
    compareFractions(currentFraction, currentStep.target) > 0;

  return (
    <div className="relative w-full h-full overflow-hidden bg-[#161210] select-none">
      {/* Isolated Full-Viewport 3D WebGL Canvas */}
      <div
        ref={canvasMountRef}
        className="absolute inset-0 w-full h-full"
        aria-label="Cozinha Virtual Natalina 3D Interativa"
      />

      {/* Hover Tooltip for direct 3D raycast interaction */}
      {hoverInfo && !activeModal && (
        <div
          className="fixed z-30 pointer-events-none px-3 py-1.5 rounded-lg bg-[#161311] border border-amber-400/40 shadow-xl"
          style={{
            left: Math.min(window.innerWidth - 220, hoverInfo.x + 14),
            top: Math.max(68, hoverInfo.y - 44),
          }}
        >
          <div className="text-xs font-semibold text-amber-200 whitespace-nowrap">{hoverInfo.label}</div>
          <div className="text-[11px] text-[#c7beb5] whitespace-nowrap">{hoverInfo.sublabel}</div>
        </div>
      )}

      {/* Top Navigation Bar (Clean 3-zone contract, zero backdrop-blur over WebGL, zero pill clutter) */}
      <header className="fixed top-0 left-0 right-0 z-20 flex items-center justify-between gap-6 px-5 py-3 bg-[#151210]/94 border-b border-white/10">
        {/* Zone 1: Brand Wordmark */}
        <div className="font-display text-lg font-bold tracking-tight text-[#faf6f0] whitespace-nowrap shrink-0">
          Cozinha Natalina 3D
        </div>

        {/* Zone 2: Clean Single-Line Navigation Controls */}
        <nav className="flex items-center gap-4 lg:gap-5 text-sm font-medium text-[#d6cec5]">
          <button
            onClick={() => setActiveModal('recipes')}
            className="inline-flex items-center gap-1.5 hover:text-white transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <BookOpen className="w-4 h-4 text-amber-300" />
            <span>Receitas</span>
          </button>
          <button
            onClick={() => setActiveModal('guide')}
            className="inline-flex items-center gap-1.5 hover:text-white transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <GraduationCap className="w-4 h-4 text-amber-300" />
            <span>Guia BNCC</span>
          </button>
          <button
            onClick={() => setActiveModal('tutorial')}
            className="inline-flex items-center gap-1.5 hover:text-white transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <CircleHelp className="w-4 h-4 text-amber-300" />
            <span>Tutorial</span>
          </button>
          <button
            onClick={() => setActiveModal('avatar')}
            className="inline-flex items-center gap-1.5 hover:text-white transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <UserRound className="w-4 h-4 text-amber-300" />
            <span>Avatar 3D</span>
          </button>
          <button
            onClick={() => setActiveModal('multiplayer')}
            className="inline-flex items-center gap-1.5 hover:text-white transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <Users className="w-4 h-4 text-amber-300" />
            <span>{isMultiplayer ? `Sala ${roomState.roomCode} (${players.length})` : 'Multiplayer'}</span>
          </button>
          <button
            onClick={toggleMute}
            className="inline-flex items-center gap-1.5 hover:text-white transition-colors cursor-pointer whitespace-nowrap shrink-0"
            aria-label={muted ? 'Ativar som' : 'Silenciar som'}
          >
            {muted ? <VolumeX className="w-4 h-4 text-red-400" /> : <Volume2 className="w-4 h-4 text-emerald-400" />}
            <span className="hidden sm:inline">{muted ? 'Mudo' : 'Som'}</span>
          </button>
        </nav>

        {/* Zone 3: Unboxed Grade & Score Summary */}
        <div className="hidden md:flex items-center gap-2 text-xs text-[#c7beb5] shrink-0 whitespace-nowrap">
          <span className="font-semibold text-white">{recipe.grade}º Ano</span>
          <span aria-hidden="true">·</span>
          <span className="font-mono-num text-amber-300">{recipe.bnccCode}</span>
          <span aria-hidden="true">·</span>
          <span className="font-mono-num text-emerald-300 font-semibold">
            {localPlayer?.score ?? 0} pts
          </span>
        </div>
      </header>

      {/* Instant Pedagogical Feedback Toast (Dual-coded icon + text, never blocks 3D center) */}
      {feedback && (
        <div className="fixed top-16 left-1/2 -translate-x-1/2 z-20 w-[min(600px,92vw)] pointer-events-none">
          <div
            className={`px-4 py-2.5 rounded-lg border shadow-xl flex items-start gap-3 ${
              feedback.tone === 'success' || feedback.tone === 'celebration'
                ? 'bg-[#12261c] border-emerald-500/50 text-emerald-50'
                : feedback.tone === 'warning'
                  ? 'bg-[#2c1515] border-red-500/50 text-red-50'
                  : 'bg-[#1b1815] border-amber-400/40 text-[#faf6f0]'
            }`}
          >
            {feedback.tone === 'success' && <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />}
            {feedback.tone === 'celebration' && <Sparkles className="w-5 h-5 text-amber-300 shrink-0 mt-0.5" />}
            {feedback.tone === 'warning' && <AlertTriangle className="w-5 h-5 text-red-400 shrink-0 mt-0.5" />}
            {feedback.tone === 'info' && <Info className="w-5 h-5 text-amber-300 shrink-0 mt-0.5" />}
            <div className="min-w-0">
              <div className="text-sm font-semibold leading-snug">
                {feedback.actorName && isMultiplayer ? `${feedback.actorName}: ` : ''}
                {feedback.title}
              </div>
              <div className="text-xs opacity-85 mt-0.5 leading-snug">{feedback.detail}</div>
            </div>
          </div>
        </div>
      )}

      {/* Unified Collapsible Bottom Control Dock (Zero Left/Right Occlusion!) */}
      <div
        className={`fixed bottom-0 left-1/2 -translate-x-1/2 z-20 w-[min(960px,96vw)] transition-transform duration-300 ${
          dockCollapsed ? 'translate-y-[calc(100%-34px)]' : 'translate-y-0 pb-3'
        }`}
      >
        {/* Collapse / Expand Handle */}
        <div className="flex justify-center">
          <button
            onClick={() => setDockCollapsed((c) => !c)}
            className="px-4 py-1.5 rounded-t-lg bg-[#161311]/95 border border-b-0 border-white/15 text-xs font-medium text-[#d6cec5] hover:text-white inline-flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            {dockCollapsed ? (
              <>
                <ChevronUp className="w-3.5 h-3.5" />
                <span>Mostrar Bancada de Frações (H)</span>
              </>
            ) : (
              <>
                <ChevronDown className="w-3.5 h-3.5" />
                <span>Ocultar Controles (H)</span>
              </>
            )}
          </button>
        </div>

        {/* Main Dock Panel */}
        <div className="rounded-xl bg-[#161311]/95 border border-white/15 shadow-2xl p-4 space-y-3">
          {/* Top Row: Recipe Step Progress + Camera Views + Quick Multiplayer Cheers */}
          <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-white/10">
            <div className="flex items-center gap-2 text-xs text-[#c7beb5] min-w-0">
              <span className="font-display text-sm font-semibold text-white truncate">
                {recipe.title}
              </span>
              <span aria-hidden="true">·</span>
              <span className="font-mono-num text-amber-300 whitespace-nowrap">
                {phase === 'measuring'
                  ? `Ingrediente ${stepIndex + 1}/${recipe.steps.length}`
                  : phase === 'blending'
                    ? 'Etapa: Liquidificador'
                    : phase === 'baking'
                      ? 'Etapa: Forno Natalino'
                      : 'Receita Pronta!'}
              </span>
            </div>

            <div className="flex items-center gap-1.5">
              {/* Multiplayer quick cheer buttons */}
              {isMultiplayer && (
                <div className="flex items-center gap-1 mr-2 pr-2 border-r border-white/10">
                  {[
                    { emoji: '👏', label: 'Boa!' },
                    { emoji: '⭐', label: 'Gênio!' },
                    { emoji: '🎄', label: 'Natal!' },
                  ].map((r) => (
                    <button
                      key={r.label}
                      onClick={() => mpClientRef.current?.sendReaction(r.emoji, r.label)}
                      className="px-2 py-1 rounded bg-[#231e1a] hover:bg-[#322a24] text-xs text-white transition-colors cursor-pointer whitespace-nowrap"
                      title={`Enviar reação: ${r.label}`}
                    >
                      {r.emoji}
                    </button>
                  ))}
                </div>
              )}

              {/* Camera Preset Buttons */}
              <Camera className="w-3.5 h-3.5 text-[#a89f96] hidden sm:block mr-0.5" />
              {(
                [
                  { id: 'workbench', label: 'Bancada' },
                  { id: 'pitcher', label: 'Medidor' },
                  { id: 'blender', label: 'Liquidificador' },
                  { id: 'chefs', label: 'Chefs' },
                ] as Array<{ id: CameraPreset; label: string }>
              ).map((cam) => (
                <button
                  key={cam.id}
                  onClick={() => switchCamera(cam.id)}
                  className={`px-2.5 py-1 rounded text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                    cameraPreset === cam.id
                      ? 'bg-[#b91c1c] text-white'
                      : 'bg-[#231e1a] text-[#c7beb5] hover:text-white'
                  }`}
                >
                  {cam.label}
                </button>
              ))}
            </div>
          </div>

          {/* Phase-Specific Interactive Controls */}
          {phase === 'measuring' && currentStep && (
            <div className="space-y-3">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                {/* Ingredient & Target vs Current Fraction Readout */}
                <div className="flex items-center gap-4">
                  <div
                    className="w-3.5 h-10 rounded-sm shrink-0 border border-white/25"
                    style={{ backgroundColor: currentStep.colorHex }}
                  />
                  <div>
                    <div className="text-xs text-[#b8afa6]">
                      Clique nos medidores 3D na bancada ou abaixo para medir:
                    </div>
                    <div className="flex items-center gap-2.5 mt-0.5 flex-wrap">
                      <span className="text-base font-bold text-white">{currentStep.name}</span>
                      <span className="text-xs text-[#a89f96]">Meta:</span>
                      <FractionMath
                        fraction={currentStep.target}
                        displayOverride={currentStep.displayTarget}
                        size="md"
                        className="text-emerald-300"
                      />
                      <span className="text-xs text-[#a89f96]">xícara</span>
                    </div>
                  </div>
                </div>

                {/* Current Measured Amount + Visual Guide Toggle + Clear Button */}
                <div className="flex items-center gap-3 shrink-0">
                  <div className="px-3 py-1.5 rounded-lg bg-[#100d0b] border border-white/10 flex items-center gap-2">
                    <span className="text-xs text-[#a89f96]">No jarro:</span>
                    <FractionMath
                      fraction={currentFraction}
                      size="md"
                      className={isOverflow ? 'text-red-400' : 'text-amber-300'}
                    />
                  </div>

                  <button
                    onClick={() => setShowVisualGuide((v) => !v)}
                    className="px-3 py-2 rounded-lg bg-[#231e1a] hover:bg-[#312924] text-xs font-medium text-[#e7dfd7] inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
                  >
                    {showVisualGuide ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                    <span>Dica Visual</span>
                  </button>

                  <button
                    onClick={handleClearPitcher}
                    disabled={currentFraction.num === 0}
                    className={`px-3 py-2 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap disabled:opacity-40 ${
                      isOverflow
                        ? 'bg-red-700 hover:bg-red-600 text-white'
                        : 'bg-[#231e1a] hover:bg-[#312924] text-[#e7dfd7]'
                    }`}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Esvaziar</span>
                  </button>
                </div>
              </div>

              {/* Optional Interactive BNCC Visual Fraction Bar & Pedagogical Hint */}
              {showVisualGuide && (
                <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-center pt-1">
                  <div className="md:col-span-7">
                    <FractionBar
                      current={currentFraction}
                      target={currentStep.target}
                      ingredientColor={currentStep.colorHex}
                    />
                  </div>
                  <div className="md:col-span-5 text-xs text-[#d6cec5] leading-relaxed">
                    <strong className="text-amber-300">Dica BNCC: </strong>
                    {currentStep.bnccHint}
                    {pouredHistory.length > 0 && (
                      <div className="font-mono-num text-[11px] text-[#a89f96] mt-0.5">
                        Soma atual: {pouredHistory.map((f) => formatFractionText(f, false)).join(' + ')} ={' '}
                        {formatFractionText(currentFraction)}
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Direct Measuring Cup Selector Row (synchronized with clicking 3D cups!) */}
              <div className="flex flex-wrap items-center gap-2 pt-1">
                <span className="text-xs font-semibold text-[#b8afa6] mr-1">Medidores:</span>
                {currentStep.availableCups.map((cup) => (
                  <button
                    key={fractionKey(cup)}
                    onClick={() => handlePourCup(cup)}
                    disabled={Boolean(isOverflow)}
                    className="min-w-[74px] px-3.5 py-2 rounded-lg bg-[#251e19] hover:bg-[#b91c1c] disabled:opacity-40 border border-amber-400/30 hover:border-amber-300 text-white transition-colors cursor-pointer flex items-center justify-center gap-1.5"
                  >
                    <span className="text-xs text-amber-200">+</span>
                    <FractionMath fraction={cup} size="sm" />
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Phase 2: 3D Blender Controls */}
          {phase === 'blending' && (
            <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
              <div className="flex-1 w-full space-y-2">
                <div className="flex items-center justify-between text-sm">
                  <span className="font-semibold text-white">
                    Todos os ingredientes medidos! Hora de bater no Liquidificador 3D
                  </span>
                  <span className="font-mono-num font-bold text-amber-300">
                    {Math.round(blendProgress * 100)}%
                  </span>
                </div>
                <div className="h-3.5 w-full rounded bg-[#27221e] border border-white/15 overflow-hidden">
                  <div
                    className="h-full bg-emerald-500 transition-transform duration-150 origin-left"
                    style={{ width: '100%', transform: `scaleX(${blendProgress})` }}
                  />
                </div>
                <p className="text-xs text-[#b8afa6]">
                  Clique no botão ao lado ou diretamente no liquidificador vermelho na bancada 3D.
                </p>
              </div>
              <button
                onClick={handleToggleBlender}
                className={`shrink-0 px-6 py-3 rounded-lg text-sm font-bold inline-flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap ${
                  isBlending
                    ? 'bg-amber-600 hover:bg-amber-500 text-white'
                    : 'bg-emerald-700 hover:bg-emerald-600 text-white'
                }`}
              >
                <Play className="w-4 h-4 fill-current" />
                {isBlending ? 'Pausar Liquidificador' : 'Ligar Liquidificador'}
              </button>
            </div>
          )}

          {/* Phase 3: Festive Oven Timer Controls */}
          {phase === 'baking' && (
            <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
              <div className="flex-1 w-full space-y-2">
                <div className="flex items-center justify-between text-sm">
                  <span className="font-semibold text-white inline-flex items-center gap-2">
                    <Flame className="w-4 h-4 text-orange-400" />
                    Forno Natalino e Temporizador Festivo
                  </span>
                  <span className="font-mono-num text-lg font-bold text-amber-300">
                    {Math.ceil(bakeRemaining)}s
                  </span>
                </div>
                <div className="h-3.5 w-full rounded bg-[#27221e] border border-white/15 overflow-hidden">
                  <div
                    className="h-full bg-orange-500 transition-transform duration-150 origin-left"
                    style={{
                      width: '100%',
                      transform: `scaleX(${1 - bakeRemaining / Math.max(1, bakeTotal)})`,
                    }}
                  />
                </div>
                <p className="text-xs text-[#b8afa6]">
                  {bakeRunning
                    ? 'Ouça o tique-taque! O sino natalino tocará assim que a receita ficar douradinha.'
                    : 'Acione o temporizador mecânico para assar a receita no forno 3D.'}
                </p>
              </div>
              <button
                onClick={handleStartBake}
                disabled={bakeRunning}
                className="shrink-0 px-6 py-3 rounded-lg bg-[#b91c1c] hover:bg-[#991b1b] disabled:bg-[#3a2a24] disabled:text-[#b8afa6] text-white text-sm font-bold inline-flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
              >
                <Timer className="w-4 h-4" />
                {bakeRunning ? 'Assando no Forno...' : 'Iniciar Temporizador Festivo'}
              </button>
            </div>
          )}

          {/* Phase 4: Completed Christmas Treat Celebration */}
          {phase === 'done' && (
            <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
              <div>
                <div className="text-base font-display font-bold text-amber-300">
                  {recipe.title} pronto na bancada!
                </div>
                <p className="text-xs text-[#d6cec5] mt-0.5">
                  Habilidade BNCC <strong className="font-mono-num text-white">{recipe.bnccCode}</strong> ({recipe.grade}º Ano) concluída com sucesso. Gire a câmera para admirar sua receita natalina em 3D!
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  onClick={handleRestartRecipe}
                  className="px-4 py-2.5 rounded-lg bg-[#251f1b] hover:bg-[#352c26] border border-white/15 text-xs font-semibold text-white inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
                >
                  <RotateCcw className="w-4 h-4" />
                  Preparar Novamente
                </button>
                <button
                  onClick={handleNextRecipe}
                  className="px-5 py-2.5 rounded-lg bg-emerald-700 hover:bg-emerald-600 text-xs font-bold text-white inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
                >
                  <Sparkles className="w-4 h-4" />
                  Próxima Receita
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Modal Drawers (Never shown on initial load) */}
      {activeModal === 'recipes' && (
        <RecipeBookModal
          currentRecipeId={recipe.id}
          completedRecipes={completedRecipes}
          onSelectRecipe={handleSelectRecipe}
          onClose={() => setActiveModal(null)}
        />
      )}

      {activeModal === 'guide' && (
        <FractionGuideModal
          onPracticeRecipe={handleSelectRecipe}
          onClose={() => setActiveModal(null)}
        />
      )}

      {activeModal === 'tutorial' && (
        <InteractiveTutorialModal
          alreadyAccepted={tutorialAcceptance.accepted}
          acceptedAt={tutorialAcceptance.acceptedAt}
          onAccept={handleAcceptTutorial}
          onClose={() => setActiveModal(null)}
          onFocusCamera={switchCamera}
        />
      )}

      {activeModal === 'avatar' && (
        <AvatarCustomizerModal
          avatar={avatar}
          onChange={(next) => setAvatar(next)}
          onClose={() => setActiveModal(null)}
        />
      )}

      {activeModal === 'multiplayer' && (
        <MultiplayerModal
          connectionStatus={mpStatus}
          roomCode={roomState?.roomCode ?? null}
          players={players}
          localPlayerId={isMultiplayer ? mpPlayerId : 'local'}
          error={mpError}
          onCreateRoom={() => mpClientRef.current?.createRoom(avatar, recipe.id)}
          onJoinRoom={(code) => mpClientRef.current?.joinRoom(code, avatar)}
          onLeaveRoom={() => {
            mpClientRef.current?.leaveRoom();
            setRoomState(null);
            setMpError(null);
          }}
          onClose={() => setActiveModal(null)}
        />
      )}
    </div>
  );
}
