import type { AvatarConfig, ClientWsMessage, Fraction, RoomKitchenState, ServerWsMessage } from '../types/game.ts';

export type ConnectionStatus = 'disconnected' | 'connecting' | 'connected';

export interface MultiplayerCallbacks {
  onStatusChange: (status: ConnectionStatus) => void;
  onPlayerId: (id: string) => void;
  onRoomState: (state: RoomKitchenState) => void;
  onError: (message: string) => void;
}

export class MultiplayerClient {
  private ws: WebSocket | null = null;
  private callbacks: MultiplayerCallbacks;
  private reconnectTimer: number | null = null;
  private pendingAction: ClientWsMessage | null = null;
  private lastRoomCode: string | null = null;
  private lastAvatar: AvatarConfig | null = null;
  private intentionallyClosed = false;

  constructor(callbacks: MultiplayerCallbacks) {
    this.callbacks = callbacks;
  }

  private connectTimeout: number | null = null;

  private getWsUrl(): string {
    const configured = (import.meta.env.VITE_WS_URL as string | undefined)?.trim();
    if (configured) return configured;
    const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    return `${proto}//${window.location.host}/ws`;
  }

  public connect(initialAction?: ClientWsMessage) {
    this.intentionallyClosed = false;
    if (initialAction) {
      this.pendingAction = initialAction;
      if (initialAction.type === 'room:join') {
        this.lastRoomCode = initialAction.roomCode;
        this.lastAvatar = initialAction.avatar;
      } else if (initialAction.type === 'room:create') {
        this.lastAvatar = initialAction.avatar;
      }
    }

    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      if (this.pendingAction) {
        this.send(this.pendingAction);
        this.pendingAction = null;
      }
      return;
    }

    if (this.ws && this.ws.readyState === WebSocket.CONNECTING) {
      return;
    }

    this.callbacks.onStatusChange('connecting');
    let ws: WebSocket;
    try {
      ws = new WebSocket(this.getWsUrl());
    } catch {
      this.callbacks.onStatusChange('disconnected');
      this.callbacks.onError(
        'Servidor multiplayer WebSocket indisponível nesta hospedagem estática. Configure VITE_WS_URL ou continue jogando no Modo Solo.',
      );
      return;
    }
    this.ws = ws;

    if (this.connectTimeout) window.clearTimeout(this.connectTimeout);
    this.connectTimeout = window.setTimeout(() => {
      if (ws.readyState === WebSocket.CONNECTING) {
        this.intentionallyClosed = true;
        ws.close();
        this.callbacks.onStatusChange('disconnected');
        this.callbacks.onError(
          'Não foi possível conectar ao servidor WebSocket (na Vercel, defina a variável VITE_WS_URL apontando para o server.ts hospedado).',
        );
      }
    }, 5500);

    let opened = false;

    ws.onopen = () => {
      opened = true;
      if (this.connectTimeout) {
        window.clearTimeout(this.connectTimeout);
        this.connectTimeout = null;
      }
      this.callbacks.onStatusChange('connected');
      if (this.pendingAction) {
        this.send(this.pendingAction);
        this.pendingAction = null;
      } else if (this.lastRoomCode && this.lastAvatar) {
        // Auto-rejoin room after transient disconnect
        this.send({ type: 'room:join', roomCode: this.lastRoomCode, avatar: this.lastAvatar });
      }
    };

    ws.onmessage = (event) => {
      try {
        const msg = JSON.parse(String(event.data)) as ServerWsMessage;
        if (msg.type === 'connected') {
          this.callbacks.onPlayerId(msg.playerId);
        } else if (msg.type === 'room:state') {
          this.lastRoomCode = msg.state.roomCode;
          this.callbacks.onRoomState(msg.state);
        } else if (msg.type === 'room:error') {
          this.callbacks.onError(msg.message);
        }
      } catch {
        // Ignore malformed messages
      }
    };

    ws.onclose = () => {
      if (this.connectTimeout) {
        window.clearTimeout(this.connectTimeout);
        this.connectTimeout = null;
      }
      this.ws = null;
      this.callbacks.onStatusChange('disconnected');
      if (!opened && !this.intentionallyClosed) {
        this.callbacks.onError(
          'Servidor multiplayer WebSocket não encontrado neste endereço. Na Vercel, configure VITE_WS_URL apontando para o backend ou jogue no Modo Solo.',
        );
        return;
      }
      if (!this.intentionallyClosed && this.lastRoomCode) {
        this.reconnectTimer = window.setTimeout(() => this.connect(), 2000);
      }
    };

    ws.onerror = () => {
      // Handled by onclose
    };
  }

  public send(msg: ClientWsMessage) {
    if (msg.type === 'player:update_avatar') {
      this.lastAvatar = msg.avatar;
    }
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify(msg));
    }
  }

  public createRoom(avatar: AvatarConfig, recipeId: string) {
    this.connect({ type: 'room:create', avatar, recipeId });
  }

  public joinRoom(roomCode: string, avatar: AvatarConfig) {
    this.connect({ type: 'room:join', roomCode, avatar });
  }

  public leaveRoom() {
    this.intentionallyClosed = true;
    this.lastRoomCode = null;
    this.pendingAction = null;
    if (this.reconnectTimer) {
      window.clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.send({ type: 'room:leave' });
      this.ws.close();
    }
    this.ws = null;
    this.callbacks.onStatusChange('disconnected');
  }

  public pourCup(cup: Fraction) {
    this.send({ type: 'kitchen:pour_cup', cup });
  }

  public clearPitcher() {
    this.send({ type: 'kitchen:clear_pitcher' });
  }

  public selectRecipe(recipeId: string) {
    this.send({ type: 'kitchen:select_recipe', recipeId });
  }

  public setBlending(active: boolean) {
    this.send({ type: 'kitchen:set_blending', active });
  }

  public startBake() {
    this.send({ type: 'kitchen:start_bake' });
  }

  public restartRecipe() {
    this.send({ type: 'kitchen:restart_recipe' });
  }

  public updateAvatar(avatar: AvatarConfig) {
    this.send({ type: 'player:update_avatar', avatar });
  }

  public sendReaction(emoji: string, label: string) {
    this.send({ type: 'kitchen:reaction', emoji, label });
  }
}
