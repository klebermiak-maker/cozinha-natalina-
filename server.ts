import http from 'http';
import path from 'path';
import fs from 'fs';
import express from 'express';
import { WebSocketServer, WebSocket } from 'ws';
import {
  addFractions,
  compareFractions,
  formatFractionText,
  getRecipeById,
  subtractFractions,
} from './src/data/recipes.ts';
import type {
  AvatarConfig,
  ClientWsMessage,
  Fraction,
  PlayerState,
  RoomKitchenState,
  ServerWsMessage,
} from './src/types/game.ts';

const PORT = 3000;
const MAX_PLAYERS_PER_ROOM = 6;
const VALID_HAT_STYLES = new Set(['chef', 'santa', 'reindeer', 'star_crown']);
const VALID_HAIR_STYLES = new Set(['short', 'curly', 'bun', 'bob']);

interface ConnectedClient {
  id: string;
  ws: WebSocket;
  roomCode: string | null;
}

interface ServerRoom {
  state: RoomKitchenState;
  clients: Map<string, ConnectedClient>;
  lastTickMs: number;
}

const rooms = new Map<string, ServerRoom>();
const clients = new Map<WebSocket, ConnectedClient>();

function randomId(prefix = 'p'): string {
  return `${prefix}_${Math.random().toString(36).slice(2, 9)}`;
}

function generateRoomCode(): string {
  const digits = Math.floor(100 + Math.random() * 900);
  const code = `NATAL-${digits}`;
  return rooms.has(code) ? generateRoomCode() : code;
}

function sanitizeColor(hex: unknown, fallback: string): string {
  if (typeof hex === 'string' && /^#[0-9a-fA-F]{6}$/.test(hex)) return hex;
  return fallback;
}

function sanitizeAvatar(raw: unknown): AvatarConfig {
  const obj = (raw && typeof raw === 'object' ? raw : {}) as Partial<AvatarConfig>;
  const cleanName = typeof obj.name === 'string' ? obj.name.trim().slice(0, 18) : '';
  return {
    name: cleanName || 'Chef Mirim',
    skinColor: sanitizeColor(obj.skinColor, '#e8b896'),
    hairColor: sanitizeColor(obj.hairColor, '#3b2416'),
    hairStyle: VALID_HAIR_STYLES.has(String(obj.hairStyle)) ? obj.hairStyle! : 'short',
    hatStyle: VALID_HAT_STYLES.has(String(obj.hatStyle)) ? obj.hatStyle! : 'santa',
    apronColor: sanitizeColor(obj.apronColor, '#b91c1c'),
    hasGlasses: Boolean(obj.hasGlasses),
  };
}

function sanitizeFraction(raw: unknown): Fraction | null {
  if (!raw || typeof raw !== 'object') return null;
  const f = raw as Partial<Fraction>;
  const num = Number(f.num);
  const den = Number(f.den);
  if (!Number.isInteger(num) || !Number.isInteger(den) || num <= 0 || num > 12 || den <= 0 || den > 16) {
    return null;
  }
  return { num, den };
}

function sendJson(ws: WebSocket, msg: ServerWsMessage) {
  if (ws.readyState === WebSocket.OPEN) {
    ws.send(JSON.stringify(msg));
  }
}

function broadcastRoom(room: ServerRoom) {
  const payload = JSON.stringify({ type: 'room:state', state: room.state } satisfies ServerWsMessage);
  for (const client of room.clients.values()) {
    if (client.ws.readyState === WebSocket.OPEN) {
      client.ws.send(payload);
    }
  }
}

function createInitialRoomState(roomCode: string, recipeId: string, hostPlayer: PlayerState): RoomKitchenState {
  const recipe = getRecipeById(recipeId);
  return {
    roomCode,
    mode: 'coop',
    recipeId: recipe.id,
    stepIndex: 0,
    currentFraction: { num: 0, den: 1 },
    pouredHistory: [],
    phase: 'measuring',
    blendProgress: 0,
    isBlending: false,
    bakeRemaining: recipe.bakeSeconds,
    bakeTotal: recipe.bakeSeconds,
    players: [hostPlayer],
    completedRecipes: [],
  };
}

function resetRoomRecipe(room: ServerRoom, recipeId: string) {
  const recipe = getRecipeById(recipeId);
  room.state.recipeId = recipe.id;
  room.state.stepIndex = 0;
  room.state.currentFraction = { num: 0, den: 1 };
  room.state.pouredHistory = [];
  room.state.phase = 'measuring';
  room.state.blendProgress = 0;
  room.state.isBlending = false;
  room.state.bakeRemaining = recipe.bakeSeconds;
  room.state.bakeTotal = recipe.bakeSeconds;
}

function leaveCurrentRoom(client: ConnectedClient) {
  if (!client.roomCode) return;
  const room = rooms.get(client.roomCode);
  client.roomCode = null;
  if (!room) return;

  room.clients.delete(client.id);
  room.state.players = room.state.players.filter((p) => p.id !== client.id);

  if (room.clients.size === 0) {
    rooms.delete(room.state.roomCode);
    return;
  }

  // Reassign host if needed
  if (!room.state.players.some((p) => p.isHost) && room.state.players.length > 0) {
    room.state.players[0].isHost = true;
  }
  broadcastRoom(room);
}

function handlePourCup(room: ServerRoom, player: PlayerState, cup: Fraction) {
  const state = room.state;
  if (state.phase !== 'measuring') return;

  const recipe = getRecipeById(state.recipeId);
  const step = recipe.steps[state.stepIndex];
  if (!step) return;

  const nextFraction = addFractions(state.currentFraction, cup);
  const cmp = compareFractions(nextFraction, step.target);

  state.currentFraction = nextFraction;
  state.pouredHistory = [...state.pouredHistory, cup];

  if (cmp === 0) {
    // Exact fraction match!
    player.streak += 1;
    player.score += 100 + Math.min(50, (player.streak - 1) * 15);
    const nextStepIndex = state.stepIndex + 1;
    const isLastIngredient = nextStepIndex >= recipe.steps.length;

    state.lastEvent = {
      type: 'step_complete',
      actorId: player.id,
      actorName: player.avatar.name,
      cup,
      ingredientColor: step.colorHex,
      timestamp: Date.now(),
      feedback: {
        id: randomId('fb'),
        tone: 'success',
        title: `Acerto exato! ${formatFractionText(step.target)} de ${step.shortLabel}`,
        detail: step.successNote,
        actorName: player.avatar.name,
      },
    };

    if (isLastIngredient) {
      state.phase = 'blending';
      state.currentFraction = { num: 0, den: 1 };
      state.pouredHistory = [];
      state.blendProgress = 0;
      state.isBlending = false;
    } else {
      state.stepIndex = nextStepIndex;
      state.currentFraction = { num: 0, den: 1 };
      state.pouredHistory = [];
    }
  } else if (cmp < 0) {
    const remaining = subtractFractions(step.target, nextFraction);
    state.lastEvent = {
      type: 'pour',
      actorId: player.id,
      actorName: player.avatar.name,
      cup,
      ingredientColor: step.colorHex,
      timestamp: Date.now(),
      feedback: {
        id: randomId('fb'),
        tone: 'info',
        title: `Adicionou ${formatFractionText(cup, false)} · Total: ${formatFractionText(nextFraction)}`,
        detail: `Falta exatamente ${formatFractionText(remaining)} para chegar em ${step.displayTarget ?? formatFractionText(step.target)}!`,
        actorName: player.avatar.name,
      },
    };
  } else {
    player.streak = 0;
    state.lastEvent = {
      type: 'overflow',
      actorId: player.id,
      actorName: player.avatar.name,
      cup,
      ingredientColor: step.colorHex,
      timestamp: Date.now(),
      feedback: {
        id: randomId('fb'),
        tone: 'warning',
        title: `Passou da medida! ${formatFractionText(nextFraction)} > ${step.displayTarget ?? formatFractionText(step.target)}`,
        detail: 'Clique em "Esvaziar Medidor" para tentar novamente com calma.',
        actorName: player.avatar.name,
      },
    };
  }

  broadcastRoom(room);
}

// Server-authoritative simulation ticker (10Hz) for blending progress & oven timer
setInterval(() => {
  const now = Date.now();
  for (const room of rooms.values()) {
    const dt = Math.min(0.25, (now - room.lastTickMs) / 1000);
    room.lastTickMs = now;
    const state = room.state;
    const recipe = getRecipeById(state.recipeId);

    if (state.phase === 'blending' && state.isBlending) {
      state.blendProgress = Math.min(1, state.blendProgress + dt / recipe.blendSeconds);
      if (state.blendProgress >= 1) {
        state.isBlending = false;
        state.phase = 'baking';
        state.bakeRemaining = recipe.bakeSeconds;
        state.bakeTotal = recipe.bakeSeconds;
        state.players.forEach((p) => {
          p.score += 50;
        });
        state.lastEvent = {
          type: 'blend_complete',
          actorId: 'system',
          actorName: 'Cozinha',
          timestamp: now,
          feedback: {
            id: randomId('fb'),
            tone: 'success',
            title: 'Massa batida com perfeição!',
            detail: 'Agora leve ao Forno Festivo e acompanhe o temporizador natalino!',
          },
        };
      }
      broadcastRoom(room);
    } else if (state.phase === 'baking' && state.bakeRemaining > 0 && state.bakeRemaining < state.bakeTotal + 0.001) {
      // Baking runs only after someone clicked Start Bake (tracked by bakeRemaining < bakeTotal or explicit flag)
      // We start baking by nudging bakeRemaining down by 0.01s on start_bake
      if (state.bakeRemaining < state.bakeTotal) {
        state.bakeRemaining = Math.max(0, state.bakeRemaining - dt);
        if (state.bakeRemaining <= 0) {
          state.phase = 'done';
          if (!state.completedRecipes.includes(recipe.id)) {
            state.completedRecipes.push(recipe.id);
          }
          state.players.forEach((p) => {
            p.score += 150;
          });
          state.lastEvent = {
            type: 'bake_complete',
            actorId: 'system',
            actorName: 'Forno Natalino',
            timestamp: now,
            feedback: {
              id: randomId('fb'),
              tone: 'celebration',
              title: `${recipe.title} ficou pronto!`,
              detail: `Parabéns à equipe! Habilidade BNCC ${recipe.bnccCode} concluída com sucesso!`,
            },
          };
        }
        broadcastRoom(room);
      }
    }
  }
}, 100);

async function startServer() {
  const app = express();
  app.use(express.json());

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, activeRooms: rooms.size });
  });

  const server = http.createServer(app);
  const wss = new WebSocketServer({ server, path: '/ws' });

  wss.on('connection', (ws) => {
    const client: ConnectedClient = {
      id: randomId('chef'),
      ws,
      roomCode: null,
    };
    clients.set(ws, client);
    sendJson(ws, { type: 'connected', playerId: client.id });

    ws.on('message', (raw) => {
      let msg: ClientWsMessage;
      try {
        msg = JSON.parse(String(raw)) as ClientWsMessage;
      } catch {
        return;
      }

      if (msg.type === 'room:create') {
        leaveCurrentRoom(client);
        const roomCode = generateRoomCode();
        const hostPlayer: PlayerState = {
          id: client.id,
          avatar: sanitizeAvatar(msg.avatar),
          score: 0,
          streak: 0,
          isHost: true,
        };
        const room: ServerRoom = {
          state: createInitialRoomState(roomCode, msg.recipeId || 'biscoitos-gengibre', hostPlayer),
          clients: new Map([[client.id, client]]),
          lastTickMs: Date.now(),
        };
        rooms.set(roomCode, room);
        client.roomCode = roomCode;
        broadcastRoom(room);
        return;
      }

      if (msg.type === 'room:join') {
        const cleanCode = String(msg.roomCode || '')
          .trim()
          .toUpperCase()
          .slice(0, 12);
        const room = rooms.get(cleanCode);
        if (!room) {
          sendJson(ws, { type: 'room:error', message: `Sala "${cleanCode}" não encontrada. Verifique o código.` });
          return;
        }
        if (room.clients.size >= MAX_PLAYERS_PER_ROOM) {
          sendJson(ws, { type: 'room:error', message: 'Esta cozinha já está cheia (máx. 6 chefs).' });
          return;
        }
        leaveCurrentRoom(client);
        const player: PlayerState = {
          id: client.id,
          avatar: sanitizeAvatar(msg.avatar),
          score: 0,
          streak: 0,
          isHost: false,
        };
        room.clients.set(client.id, client);
        room.state.players.push(player);
        client.roomCode = cleanCode;
        broadcastRoom(room);
        return;
      }

      if (msg.type === 'room:leave') {
        leaveCurrentRoom(client);
        return;
      }

      if (!client.roomCode) return;
      const room = rooms.get(client.roomCode);
      if (!room) return;
      const player = room.state.players.find((p) => p.id === client.id);
      if (!player) return;

      switch (msg.type) {
        case 'player:update_avatar': {
          player.avatar = sanitizeAvatar(msg.avatar);
          broadcastRoom(room);
          break;
        }
        case 'kitchen:select_recipe': {
          resetRoomRecipe(room, String(msg.recipeId || 'biscoitos-gengibre'));
          broadcastRoom(room);
          break;
        }
        case 'kitchen:restart_recipe': {
          resetRoomRecipe(room, room.state.recipeId);
          broadcastRoom(room);
          break;
        }
        case 'kitchen:pour_cup': {
          const cup = sanitizeFraction(msg.cup);
          if (cup) handlePourCup(room, player, cup);
          break;
        }
        case 'kitchen:clear_pitcher': {
          if (room.state.phase === 'measuring') {
            room.state.currentFraction = { num: 0, den: 1 };
            room.state.pouredHistory = [];
            room.state.lastEvent = {
              type: 'clear',
              actorId: player.id,
              actorName: player.avatar.name,
              timestamp: Date.now(),
              feedback: {
                id: randomId('fb'),
                tone: 'info',
                title: 'Medidor esvaziado',
                detail: `${player.avatar.name} limpou o jarro para medir novamente.`,
                actorName: player.avatar.name,
              },
            };
            broadcastRoom(room);
          }
          break;
        }
        case 'kitchen:set_blending': {
          if (room.state.phase === 'blending') {
            room.state.isBlending = Boolean(msg.active);
            broadcastRoom(room);
          }
          break;
        }
        case 'kitchen:start_bake': {
          if (room.state.phase === 'baking' && room.state.bakeRemaining >= room.state.bakeTotal) {
            room.state.bakeRemaining = Math.max(0.1, room.state.bakeTotal - 0.05);
            broadcastRoom(room);
          }
          break;
        }
        case 'kitchen:reaction': {
          const emoji = String(msg.emoji || '⭐').slice(0, 4);
          const label = String(msg.label || 'Boa!').slice(0, 14);
          player.lastReaction = { emoji, label, at: Date.now() };
          room.state.lastEvent = {
            type: 'reaction',
            actorId: player.id,
            actorName: player.avatar.name,
            timestamp: Date.now(),
          };
          broadcastRoom(room);
          break;
        }
      }
    });

    ws.on('close', () => {
      leaveCurrentRoom(client);
      clients.delete(ws);
    });
  });

  const isProd = process.env.NODE_ENV === 'production';
  const distDir = path.resolve(process.cwd(), 'dist');

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else if (fs.existsSync(distDir)) {
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`Cozinha Natalina 3D server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
