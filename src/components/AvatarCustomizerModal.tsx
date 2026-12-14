import { X } from 'lucide-react';
import type { AvatarConfig, HairStyle, HatStyle } from '../types/game.ts';

interface AvatarCustomizerModalProps {
  avatar: AvatarConfig;
  onChange: (next: AvatarConfig) => void;
  onClose: () => void;
}

const SKIN_TONES = ['#f9d8c0', '#e8b896', '#d1986e', '#a96e46', '#7b492a', '#4f2d18'];
const HAIR_COLORS = ['#1c1917', '#4a2c18', '#854d0e', '#b45309', '#c2410c', '#e5e7eb'];
const APRON_COLORS = [
  { label: 'Natal Vermelho', hex: '#b91c1c' },
  { label: 'Pinheiro', hex: '#15803d' },
  { label: 'Azul Inverno', hex: '#1d4ed8' },
  { label: 'Dourado', hex: '#b45309' },
  { label: 'Vinho', hex: '#7e22ce' },
  { label: 'Chocolate', hex: '#573620' },
];

const HAT_OPTIONS: Array<{ id: HatStyle; label: string }> = [
  { id: 'santa', label: 'Gorro do Noel' },
  { id: 'chef', label: 'Touca de Chef' },
  { id: 'reindeer', label: 'Tiara de Rena' },
  { id: 'star_crown', label: 'Estrela Natalina' },
];

const HAIR_OPTIONS: Array<{ id: HairStyle; label: string }> = [
  { id: 'short', label: 'Curto' },
  { id: 'curly', label: 'Cacheado' },
  { id: 'bun', label: 'Coque' },
  { id: 'bob', label: 'Chanel' },
];

export function AvatarCustomizerModal({ avatar, onChange, onClose }: AvatarCustomizerModalProps) {
  const update = (patch: Partial<AvatarConfig>) => {
    onChange({ ...avatar, ...patch });
  };

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-black/65 p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Personalizar Avatar 3D do Chef"
    >
      <div className="w-full max-w-lg rounded-xl bg-[#1a1613] border border-white/15 shadow-2xl overflow-hidden flex flex-col max-h-[88vh]">
        <div className="flex items-center justify-between px-6 py-4 border-b border-white/10">
          <div>
            <h2 className="font-display text-xl font-bold text-[#faf6f0]">
              Personalizar Chef 3D
            </h2>
            <p className="text-xs text-[#b8afa6] mt-0.5">
              As mudanças aparecem ao vivo no seu avatar atrás da bancada e no multiplayer.
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-lg text-[#c7beb5] hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
            aria-label="Fechar personalização"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-5 overflow-y-auto">
          {/* Name */}
          <div>
            <label htmlFor="chef-name" className="block text-xs font-semibold text-[#d6cec5] mb-1.5">
              Nome do Aluno / Chef
            </label>
            <input
              id="chef-name"
              type="text"
              maxLength={18}
              value={avatar.name}
              onChange={(e) => update({ name: e.target.value })}
              placeholder="Ex.: Sofia, Lucas, Turma 4B"
              className="w-full px-3.5 py-2.5 rounded-lg bg-[#110e0c] border border-white/15 text-sm text-white placeholder-[#78716c] focus:outline-none focus:border-amber-400"
            />
          </div>

          {/* Festive Hat */}
          <div>
            <span className="block text-xs font-semibold text-[#d6cec5] mb-2">Chapéu Festivo</span>
            <div className="grid grid-cols-2 gap-2">
              {HAT_OPTIONS.map((hat) => (
                <button
                  key={hat.id}
                  onClick={() => update({ hatStyle: hat.id })}
                  className={`py-2 px-3 rounded-lg text-sm font-medium border transition-colors cursor-pointer ${
                    avatar.hatStyle === hat.id
                      ? 'bg-[#b91c1c] border-amber-400/70 text-white'
                      : 'bg-[#110e0c] border-white/10 text-[#c7beb5] hover:border-white/25'
                  }`}
                >
                  {hat.label}
                </button>
              ))}
            </div>
          </div>

          {/* Hair Style */}
          <div>
            <span className="block text-xs font-semibold text-[#d6cec5] mb-2">Estilo de Cabelo</span>
            <div className="grid grid-cols-4 gap-2">
              {HAIR_OPTIONS.map((hair) => (
                <button
                  key={hair.id}
                  onClick={() => update({ hairStyle: hair.id })}
                  className={`py-2 px-2 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${
                    avatar.hairStyle === hair.id
                      ? 'bg-emerald-700 border-emerald-400/70 text-white'
                      : 'bg-[#110e0c] border-white/10 text-[#c7beb5] hover:border-white/25'
                  }`}
                >
                  {hair.label}
                </button>
              ))}
            </div>
          </div>

          {/* Skin & Hair Swatches */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <span className="block text-xs font-semibold text-[#d6cec5] mb-2">Tom de Pele</span>
              <div className="flex flex-wrap gap-2">
                {SKIN_TONES.map((hex) => (
                  <button
                    key={hex}
                    onClick={() => update({ skinColor: hex })}
                    aria-label={`Tom de pele ${hex}`}
                    className={`w-8 h-8 rounded-full border-2 transition-transform cursor-pointer ${
                      avatar.skinColor === hex ? 'border-amber-300 scale-110' : 'border-white/20'
                    }`}
                    style={{ backgroundColor: hex }}
                  />
                ))}
              </div>
            </div>
            <div>
              <span className="block text-xs font-semibold text-[#d6cec5] mb-2">Cor do Cabelo</span>
              <div className="flex flex-wrap gap-2">
                {HAIR_COLORS.map((hex) => (
                  <button
                    key={hex}
                    onClick={() => update({ hairColor: hex })}
                    aria-label={`Cor de cabelo ${hex}`}
                    className={`w-8 h-8 rounded-full border-2 transition-transform cursor-pointer ${
                      avatar.hairColor === hex ? 'border-amber-300 scale-110' : 'border-white/20'
                    }`}
                    style={{ backgroundColor: hex }}
                  />
                ))}
              </div>
            </div>
          </div>

          {/* Apron Color */}
          <div>
            <span className="block text-xs font-semibold text-[#d6cec5] mb-2">Cor do Avental</span>
            <div className="grid grid-cols-3 gap-2">
              {APRON_COLORS.map((ap) => (
                <button
                  key={ap.hex}
                  onClick={() => update({ apronColor: ap.hex })}
                  className={`flex items-center gap-2 py-2 px-2.5 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${
                    avatar.apronColor === ap.hex
                      ? 'bg-[#26201c] border-amber-400 text-white'
                      : 'bg-[#110e0c] border-white/10 text-[#c7beb5] hover:border-white/25'
                  }`}
                >
                  <span
                    className="w-4 h-4 rounded-full shrink-0 border border-white/30"
                    style={{ backgroundColor: ap.hex }}
                  />
                  <span className="truncate">{ap.label}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Glasses toggle */}
          <div className="flex items-center justify-between pt-2 border-t border-white/10">
            <div>
              <span className="text-sm font-medium text-white">Usar Óculos Dourados</span>
              <p className="text-xs text-[#a89f96]">Adiciona armação de metal ao seu avatar 3D</p>
            </div>
            <button
              onClick={() => update({ hasGlasses: !avatar.hasGlasses })}
              className={`px-4 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                avatar.hasGlasses
                  ? 'bg-emerald-700 text-white'
                  : 'bg-[#2a241f] text-[#c7beb5] hover:text-white'
              }`}
            >
              {avatar.hasGlasses ? 'Com Óculos' : 'Sem Óculos'}
            </button>
          </div>
        </div>

        <div className="px-6 py-3.5 border-t border-white/10 bg-[#13100e] flex justify-end">
          <button
            onClick={onClose}
            className="px-5 py-2 rounded-lg bg-[#b91c1c] hover:bg-[#991b1b] text-white text-sm font-semibold transition-colors cursor-pointer"
          >
            Salvar e Voltar à Cozinha
          </button>
        </div>
      </div>
    </div>
  );
}
