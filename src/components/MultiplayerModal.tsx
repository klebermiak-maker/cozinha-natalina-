import { useState } from 'react';
import { Check, Copy, LogOut, Users, X } from 'lucide-react';
import type { ConnectionStatus } from '../net/multiplayer.ts';
import type { PlayerState } from '../types/game.ts';

interface MultiplayerModalProps {
  connectionStatus: ConnectionStatus;
  roomCode: string | null;
  players: PlayerState[];
  localPlayerId: string;
  error: string | null;
  onCreateRoom: () => void;
  onJoinRoom: (code: string) => void;
  onLeaveRoom: () => void;
  onClose: () => void;
}

export function MultiplayerModal({
  connectionStatus,
  roomCode,
  players,
  localPlayerId,
  error,
  onCreateRoom,
  onJoinRoom,
  onLeaveRoom,
  onClose,
}: MultiplayerModalProps) {
  const [joinCode, setJoinCode] = useState('');
  const [copied, setCopied] = useState(false);

  const handleCopyCode = () => {
    if (!roomCode) return;
    const shareUrl = `${window.location.origin}${window.location.pathname}?sala=${roomCode}`;
    navigator.clipboard?.writeText(shareUrl).catch(() => {});
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-black/70 p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Modo Multiplayer em Tempo Real"
    >
      <div className="w-full max-w-lg rounded-xl bg-[#1a1613] border border-white/15 shadow-2xl overflow-hidden flex flex-col">
        <div className="flex items-center justify-between px-6 py-4 border-b border-white/10">
          <div>
            <h2 className="font-display text-xl font-bold text-[#faf6f0]">
              Cozinha Multiplayer em Tempo Real
            </h2>
            <p className="text-xs text-[#b8afa6] mt-0.5">
              Prepare receitas natalinas em equipe com até 6 colegas ao vivo na mesma bancada 3D.
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-lg text-[#c7beb5] hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
            aria-label="Fechar multiplayer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-5">
          {error && (
            <div className="p-3 rounded-lg bg-red-950/80 border border-red-500/40 text-xs text-red-200">
              {error}
            </div>
          )}

          {roomCode ? (
            <>
              <div className="p-4 rounded-lg bg-[#110e0c] border border-emerald-500/35 flex items-center justify-between gap-4">
                <div>
                  <span className="text-xs text-[#a89f96]">Código da Sala Conectada</span>
                  <div className="font-mono-num text-2xl font-bold text-amber-300 tracking-wider mt-0.5">
                    {roomCode}
                  </div>
                </div>
                <button
                  onClick={handleCopyCode}
                  className="px-3.5 py-2 rounded-lg bg-[#26201c] hover:bg-[#322a25] border border-white/15 text-xs font-semibold text-white inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
                >
                  {copied ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
                  {copied ? 'Link Copiado' : 'Copiar Convite'}
                </button>
              </div>

              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-semibold text-[#d6cec5]">
                    Chefs na Cozinha ({players.length}/6)
                  </span>
                  <span className="text-xs text-emerald-400">
                    {connectionStatus === 'connected' ? 'Sincronizado em tempo real' : 'Reconectando...'}
                  </span>
                </div>
                <div className="space-y-2 max-h-52 overflow-y-auto">
                  {players.map((p) => (
                    <div
                      key={p.id}
                      className="flex items-center justify-between px-3.5 py-2.5 rounded-lg bg-[#14110f] border border-white/10"
                    >
                      <div className="flex items-center gap-3">
                        <span
                          className="w-4 h-4 rounded-full border border-white/30 shrink-0"
                          style={{ backgroundColor: p.avatar.apronColor }}
                        />
                        <div>
                          <div className="text-sm font-semibold text-white">
                            {p.avatar.name}
                            {p.id === localPlayerId && (
                              <span className="text-xs text-emerald-400 font-normal ml-1.5">(Você)</span>
                            )}
                          </div>
                          <div className="text-[11px] text-[#a89f96]">
                            {p.isHost ? 'Anfitrião da Bancada' : 'Chef Convidado'}
                          </div>
                        </div>
                      </div>
                      <div className="font-mono-num text-sm font-semibold text-amber-300">
                        {p.score} pts
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="flex items-center justify-between pt-2 border-t border-white/10">
                <button
                  onClick={onLeaveRoom}
                  className="px-4 py-2 rounded-lg bg-[#2a1a1a] hover:bg-[#3d2121] border border-red-500/30 text-xs font-semibold text-red-200 inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  <LogOut className="w-4 h-4" />
                  Sair da Sala
                </button>
                <button
                  onClick={onClose}
                  className="px-5 py-2 rounded-lg bg-emerald-700 hover:bg-emerald-600 text-sm font-semibold text-white transition-colors cursor-pointer"
                >
                  Voltar à Bancada
                </button>
              </div>
            </>
          ) : (
            <>
              <div className="p-4 rounded-lg bg-[#14110f] border border-white/10 space-y-3">
                <div className="text-sm font-semibold text-white">Criar Nova Cozinha da Turma</div>
                <p className="text-xs text-[#b8afa6] leading-relaxed">
                  Gere um código de sala para convidar colegas. Todos veem os avatares 3D, os despejos de fração e o liquidificador ao vivo!
                </p>
                <button
                  onClick={onCreateRoom}
                  disabled={connectionStatus === 'connecting'}
                  className="w-full py-2.5 px-4 rounded-lg bg-[#b91c1c] hover:bg-[#991b1b] disabled:opacity-60 text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
                >
                  <Users className="w-4 h-4" />
                  {connectionStatus === 'connecting' ? 'Criando sala...' : 'Criar Sala Multiplayer'}
                </button>
              </div>

              <div className="p-4 rounded-lg bg-[#14110f] border border-white/10 space-y-3">
                <label htmlFor="room-code-input" className="block text-sm font-semibold text-white">
                  Entrar em uma Sala Existente
                </label>
                <div className="flex gap-2">
                  <input
                    id="room-code-input"
                    type="text"
                    value={joinCode}
                    onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                    placeholder="Ex.: NATAL-482"
                    maxLength={12}
                    className="flex-1 px-3.5 py-2 rounded-lg bg-[#0e0c0a] border border-white/15 font-mono-num text-sm text-white placeholder-[#78716c] uppercase focus:outline-none focus:border-amber-400"
                  />
                  <button
                    onClick={() => joinCode.trim() && onJoinRoom(joinCode.trim())}
                    disabled={!joinCode.trim() || connectionStatus === 'connecting'}
                    className="px-5 py-2 rounded-lg bg-emerald-700 hover:bg-emerald-600 disabled:opacity-50 text-white text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap"
                  >
                    Entrar
                  </button>
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
