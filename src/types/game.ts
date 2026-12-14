export interface Fraction {
  num: number;
  den: number;
}

export type GradeLevel = 3 | 4 | 5;

export type KitchenPhase = 'measuring' | 'blending' | 'baking' | 'done';

export type CameraPreset = 'workbench' | 'pitcher' | 'blender' | 'chefs';

export type TreatType = 'gingerbread' | 'hot_chocolate' | 'walnut_cake' | 'rabanada' | 'panetone' | 'star_pie';

export interface IngredientStep {
  id: string;
  name: string;
  shortLabel: string;
  target: Fraction;
  displayTarget?: string; // Optional mixed representation e.g. "1 1/4"
  colorHex: string;
  isLiquid: boolean;
  availableCups: Fraction[];
  bnccHint: string;
  successNote: string;
}

export interface Recipe {
  id: string;
  title: string;
  grade: GradeLevel;
  bnccCode: string;
  bnccTitle: string;
  bnccObjective: string;
  difficultyLabel: string;
  bakeSeconds: number;
  blendSeconds: number;
  treatType: TreatType;
  batterColorHex: string;
  steps: IngredientStep[];
}

export type HatStyle = 'chef' | 'santa' | 'reindeer' | 'star_crown';
export type HairStyle = 'short' | 'curly' | 'bun' | 'bob';

export interface AvatarConfig {
  name: string;
  skinColor: string;
  hairColor: string;
  hairStyle: HairStyle;
  hatStyle: HatStyle;
  apronColor: string;
  hasGlasses: boolean;
}

export interface PlayerState {
  id: string;
  avatar: AvatarConfig;
  score: number;
  streak: number;
  isHost: boolean;
  lastReaction?: {
    emoji: string;
    label: string;
    at: number;
  };
}

export interface FeedbackMessage {
  id: string;
  tone: 'success' | 'info' | 'warning' | 'celebration';
  title: string;
  detail: string;
  actorName?: string;
}

export interface RoomKitchenState {
  roomCode: string;
  mode: 'coop' | 'solo';
  recipeId: string;
  stepIndex: number;
  currentFraction: Fraction;
  pouredHistory: Fraction[];
  phase: KitchenPhase;
  blendProgress: number; // 0..1
  isBlending: boolean;
  bakeRemaining: number; // seconds
  bakeTotal: number;
  players: PlayerState[];
  completedRecipes: string[];
  lastEvent?: {
    type: 'pour' | 'clear' | 'step_complete' | 'overflow' | 'blend_complete' | 'bake_complete' | 'reaction';
    actorId: string;
    actorName: string;
    cup?: Fraction;
    ingredientColor?: string;
    feedback?: FeedbackMessage;
    timestamp: number;
  };
}

export type ClientWsMessage =
  | { type: 'room:create'; avatar: AvatarConfig; recipeId: string }
  | { type: 'room:join'; roomCode: string; avatar: AvatarConfig }
  | { type: 'room:leave' }
  | { type: 'player:update_avatar'; avatar: AvatarConfig }
  | { type: 'kitchen:select_recipe'; recipeId: string }
  | { type: 'kitchen:pour_cup'; cup: Fraction }
  | { type: 'kitchen:clear_pitcher' }
  | { type: 'kitchen:set_blending'; active: boolean }
  | { type: 'kitchen:start_bake' }
  | { type: 'kitchen:restart_recipe' }
  | { type: 'kitchen:reaction'; emoji: string; label: string };

export type ServerWsMessage =
  | { type: 'connected'; playerId: string }
  | { type: 'room:state'; state: RoomKitchenState }
  | { type: 'room:error'; message: string };
