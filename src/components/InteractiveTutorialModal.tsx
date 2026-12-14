import { useEffect, useState } from 'react';
import {
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Flame,
  GraduationCap,
  MousePointerClick,
  RotateCcw,
  Sparkles,
  Users,
  X,
} from 'lucide-react';
import { soundEngine } from '../audio/soundEngine.ts';
import type { CameraPreset } from '../types/game.ts';
import { FractionMath } from './FractionDisplay.tsx';

interface InteractiveTutorialModalProps {
  alreadyAccepted: boolean;
  acceptedAt: string | null;
  onAccept: () => void;
  onClose: () => void;
  onFocusCamera: (preset: CameraPreset) => void;
}

interface TutorialStepMeta {
  title: string;
  subtitle: string;
  camera: CameraPreset;
}

const STEPS: TutorialStepMeta[] = [
  {
    title: 'Explore a Cozinha Natalina em 3D',
    subtitle: 'Passo 1 de 4 · Navegação e Bancada Interativa',
    camera: 'workbench',
  },
  {
    title: 'Pratique com os Medidores de Frações',
    subtitle: 'Passo 2 de 4 · Desafio Interativo Rápido',
    camera: 'pitcher',
  },
  {
    title: 'Liquidificador 3D, Forno e Guia BNCC',
    subtitle: 'Passo 3 de 4 · Etapas da Receita e Sons Festivos',
    camera: 'blender',
  },
  {
    title: 'Avatar 3D, Multiplayer e Aceite de Leitura',
    subtitle: 'Passo 4 de 4 · Confirmação para Iniciar',
    camera: 'chefs',
  },
];

export function InteractiveTutorialModal({
  alreadyAccepted,
  acceptedAt,
  onAccept,
  onClose,
  onFocusCamera,
}: InteractiveTutorialModalProps) {
  const [step, setStep] = useState(0);
  const [practiceQuarters, setPracticeQuarters] = useState(0);
  const [hasReadChecked, setHasReadChecked] = useState(alreadyAccepted);

  const currentMeta = STEPS[step];
  const isLastStep = step === STEPS.length - 1;
  const practiceSolved = practiceQuarters === 2;

  useEffect(() => {
    onFocusCamera(currentMeta.camera);
  }, [currentMeta.camera, onFocusCamera]);

  const handlePracticeAddQuarter = () => {
    if (practiceQuarters >= 3) return;
    const next = practiceQuarters + 1;
    setPracticeQuarters(next);
    if (next === 1) {
      soundEngine.playPour(true, 0.25);
      soundEngine.playStepProgress(0.5);
    } else if (next === 2) {
      soundEngine.playPour(true, 0.25);
      soundEngine.playFractionSuccess();
    } else {
      soundEngine.playOverflow();
    }
  };

  const formattedDate = acceptedAt
    ? new Date(acceptedAt).toLocaleString('pt-BR', {
        day: '2-digit',
        month: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
      })
    : null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/72 p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Tutorial Interativo da Cozinha Natalina 3D"
    >
      <div className="w-full max-w-2xl rounded-xl bg-[#1a1613] border border-white/15 shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-white/10">
          <div>
            <div className="text-xs font-mono-num text-amber-300">{currentMeta.subtitle}</div>
            <h2 className="font-display text-xl font-bold text-[#faf6f0] mt-0.5">
              {currentMeta.title}
            </h2>
          </div>
          {alreadyAccepted && (
            <button
              onClick={onClose}
              className="p-2 rounded-lg text-[#c7beb5] hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
              aria-label="Fechar tutorial"
            >
              <X className="w-5 h-5" />
            </button>
          )}
        </div>

        {/* Stepper Progress Bar */}
        <div className="px-6 pt-4">
          <div className="grid grid-cols-4 gap-2">
            {STEPS.map((s, idx) => (
              <button
                key={s.title}
                onClick={() => setStep(idx)}
                className={`h-2 rounded-full transition-colors cursor-pointer ${
                  idx <= step ? 'bg-emerald-500' : 'bg-[#2c2520]'
                }`}
                aria-label={`Ir para o passo ${idx + 1}`}
              />
            ))}
          </div>
        </div>

        {/* Step Content */}
        <div className="p-6 overflow-y-auto space-y-4">
          {step === 0 && (
            <div className="space-y-4">
              <p className="text-sm text-[#e7dfd7] leading-relaxed">
                Bem-vindo à <strong className="text-white">Cozinha Natalina 3D</strong>! Aqui você aprende frações do 3º, 4º e 5º ano (BNCC) preparando receitas deliciosas de Natal em uma bancada 3D interativa.
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="p-4 rounded-lg bg-[#13100e] border border-white/10 space-y-1.5">
                  <div className="flex items-center gap-2 text-sm font-semibold text-amber-300">
                    <MousePointerClick className="w-4 h-4" />
                    <span>Interaja Direto no 3D</span>
                  </div>
                  <p className="text-xs text-[#c7beb5] leading-relaxed">
                    Clique diretamente nos medidores de cobre sobre o mármore, no liquidificador vermelho ou nos botões do painel inferior.
                  </p>
                </div>

                <div className="p-4 rounded-lg bg-[#13100e] border border-white/10 space-y-1.5">
                  <div className="flex items-center gap-2 text-sm font-semibold text-emerald-300">
                    <Sparkles className="w-4 h-4" />
                    <span>Gire a Câmera Livremente</span>
                  </div>
                  <p className="text-xs text-[#c7beb5] leading-relaxed">
                    Arraste o mouse para girar a cozinha, use o scroll para dar zoom ou troque rapidamente entre as câmeras <strong className="text-white">Bancada</strong>, <strong className="text-white">Medidor</strong>, <strong className="text-white">Liquidificador</strong> e <strong className="text-white">Chefs</strong>.
                  </p>
                </div>
              </div>
            </div>
          )}

          {step === 1 && (
            <div className="space-y-4">
              <p className="text-sm text-[#e7dfd7] leading-relaxed">
                Cada ingrediente pede uma fração exata de xícara. Você pode combinar medidores equivalentes! Experimente agora neste teste rápido:
              </p>

              {/* Mini Hands-On Interactive Fraction Challenge */}
              <div className="p-4 rounded-xl bg-[#13100e] border border-amber-400/35 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-sm font-semibold text-white">
                    <span>Meta de teste: forme</span>
                    <FractionMath fraction={{ num: 1, den: 2 }} size="md" className="text-emerald-300" />
                    <span>xícara usando medidores de</span>
                    <FractionMath fraction={{ num: 1, den: 4 }} size="md" className="text-amber-300" />
                  </div>
                  <span className="font-mono-num text-xs text-amber-300 font-semibold">
                    No jarro: {practiceQuarters}/4
                  </span>
                </div>

                {/* Segmented visual bar */}
                <div className="h-8 w-full rounded-md bg-[#241e1a] border border-white/15 overflow-hidden flex">
                  {[0, 1, 2, 3].map((i) => (
                    <div
                      key={i}
                      className="flex-1 border-r border-white/25 last:border-r-0 flex items-center justify-center font-mono-num text-xs font-bold transition-colors"
                      style={{
                        backgroundColor:
                          i < practiceQuarters
                            ? practiceQuarters > 2
                              ? '#dc2626'
                              : practiceQuarters === 2
                                ? '#10b981'
                                : '#d98a1b'
                            : 'transparent',
                        color: i < practiceQuarters ? '#ffffff' : '#78716c',
                      }}
                    >
                      1/4
                    </div>
                  ))}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <button
                      onClick={handlePracticeAddQuarter}
                      disabled={practiceQuarters >= 3}
                      className="px-4 py-2 rounded-lg bg-[#b91c1c] hover:bg-[#991b1b] disabled:opacity-40 text-white text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                    >
                      <span>+ Despejar 1/4 xícara</span>
                    </button>
                    {practiceQuarters > 0 && (
                      <button
                        onClick={() => setPracticeQuarters(0)}
                        className="px-3 py-2 rounded-lg bg-[#251f1b] hover:bg-[#332b26] text-xs font-medium text-[#d6cec5] inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        Esvaziar
                      </button>
                    )}
                  </div>

                  <div className="text-xs font-medium">
                    {practiceQuarters === 0 && (
                      <span className="text-[#b8afa6]">Clique em "+ Despejar 1/4 xícara" para testar!</span>
                    )}
                    {practiceQuarters === 1 && (
                      <span className="text-amber-300">Ótimo! 1/4 no jarro — adicione mais 1/4 para chegar em 1/2.</span>
                    )}
                    {practiceSolved && (
                      <span className="text-emerald-400 inline-flex items-center gap-1.5 font-semibold">
                        <CheckCircle2 className="w-4 h-4" />
                        Perfeito! 1/4 + 1/4 = 2/4 = 1/2!
                      </span>
                    )}
                    {practiceQuarters > 2 && (
                      <span className="text-red-400">Passou de 1/2 (3/4 &gt; 1/2)! Clique em "Esvaziar".</span>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-4">
              <p className="text-sm text-[#e7dfd7] leading-relaxed">
                Depois de medir todos os ingredientes corretamente, sua receita passa por duas etapas festivas com sons interativos:
              </p>

              <div className="space-y-2.5">
                <div className="p-3.5 rounded-lg bg-[#13100e] border border-white/10 flex items-start gap-3">
                  <Flame className="w-5 h-5 text-orange-400 shrink-0 mt-0.5" />
                  <div>
                    <div className="text-sm font-semibold text-white">Liquidificador 3D e Temporizador Festivo</div>
                    <p className="text-xs text-[#c7beb5] mt-0.5 leading-relaxed">
                      Ligue o liquidificador para bater a massa e acione o temporizador mecânico do forno. Quando a receita ficar pronta, o sino natalino toca e o doce 3D aparece na bancada!
                    </p>
                  </div>
                </div>

                <div className="p-3.5 rounded-lg bg-[#13100e] border border-white/10 flex items-start gap-3">
                  <GraduationCap className="w-5 h-5 text-amber-300 shrink-0 mt-0.5" />
                  <div>
                    <div className="text-sm font-semibold text-white">Guia Visual de Frações BNCC</div>
                    <p className="text-xs text-[#c7beb5] mt-0.5 leading-relaxed">
                      Ficou em dúvida sobre equivalência ou soma de frações? Abra o menu <strong className="text-white">Guia BNCC</strong> no topo a qualquer momento para comparar tortas, panetones e medidores.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-4">
              <div className="p-4 rounded-lg bg-[#13100e] border border-white/10 flex items-start gap-3">
                <Users className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
                <div>
                  <div className="text-sm font-semibold text-white">Personalize seu Chef e Cozinhe em Equipe</div>
                  <p className="text-xs text-[#c7beb5] mt-1 leading-relaxed">
                    No menu superior, acesse <strong className="text-white">Avatar 3D</strong> para escolher seu nome, chapéu festivo, cabelo e avental, ou abra <strong className="text-white">Multiplayer</strong> para criar/entrar em uma sala com colegas em tempo real.
                  </p>
                </div>
              </div>

              {/* Mandatory Reading Acceptance Checkbox */}
              <div
                className={`p-4 rounded-xl border transition-colors ${
                  hasReadChecked
                    ? 'bg-[#12241b] border-emerald-500/50'
                    : 'bg-[#161210] border-amber-400/40'
                }`}
              >
                <label className="flex items-start gap-3 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={hasReadChecked}
                    onChange={(e) => setHasReadChecked(e.target.checked)}
                    className="sr-only"
                  />
                  <span
                    className={`mt-0.5 w-5 h-5 rounded flex items-center justify-center border shrink-0 transition-colors ${
                      hasReadChecked
                        ? 'bg-emerald-600 border-emerald-400 text-white'
                        : 'bg-[#0e0c0a] border-white/35 text-transparent'
                    }`}
                    aria-hidden="true"
                  >
                    <Check className="w-3.5 h-3.5 stroke-[3]" />
                  </span>
                  <div className="space-y-1">
                    <span className="block text-sm font-semibold text-white">
                      Li e compreendi as instruções da Cozinha Natalina 3D
                    </span>
                    <span className="block text-xs text-[#c7beb5] leading-relaxed">
                      Confirmo que li o tutorial interativo sobre como usar os medidores de frações, o liquidificador 3D, o temporizador festivo e o Guia BNCC.
                    </span>
                    {alreadyAccepted && formattedDate && (
                      <span className="block text-[11px] font-mono-num text-emerald-300 pt-1">
                        Aceite de leitura registrado em {formattedDate}
                      </span>
                    )}
                  </div>
                </label>
              </div>
            </div>
          )}
        </div>

        {/* Footer Controls */}
        <div className="px-6 py-4 border-t border-white/10 bg-[#13100e] flex items-center justify-between gap-3">
          <button
            onClick={() => setStep((s) => Math.max(0, s - 1))}
            disabled={step === 0}
            className="px-4 py-2 rounded-lg bg-[#241e1a] hover:bg-[#322a24] disabled:opacity-35 text-xs font-semibold text-[#e7dfd7] inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
          >
            <ChevronLeft className="w-4 h-4" />
            Anterior
          </button>

          {!isLastStep ? (
            <button
              onClick={() => setStep((s) => Math.min(STEPS.length - 1, s + 1))}
              className="px-5 py-2.5 rounded-lg bg-[#b91c1c] hover:bg-[#991b1b] text-white text-sm font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
            >
              <span>Próximo Passo</span>
              <ChevronRight className="w-4 h-4" />
            </button>
          ) : (
            <button
              onClick={() => {
                if (!hasReadChecked) return;
                soundEngine.playFractionSuccess();
                onAccept();
              }}
              disabled={!hasReadChecked}
              className="px-5 py-2.5 rounded-lg bg-emerald-700 hover:bg-emerald-600 disabled:bg-[#2a241f] disabled:text-[#78716c] disabled:cursor-not-allowed text-white text-sm font-bold inline-flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>{alreadyAccepted ? 'Confirmar e Voltar' : 'Aceitar e Começar a Cozinhar'}</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
