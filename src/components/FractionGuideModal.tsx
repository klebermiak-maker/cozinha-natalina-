import { useState } from 'react';
import { BookMarked, ChefHat, Equal, Plus, Sparkles, X } from 'lucide-react';
import { GRADE_INFO, addFractions, formatFractionText, fractionToFloat } from '../data/recipes.ts';
import type { Fraction, GradeLevel } from '../types/game.ts';
import { FractionMath } from './FractionDisplay.tsx';

interface FractionGuideModalProps {
  onPracticeRecipe: (recipeId: string) => void;
  onClose: () => void;
}

type GuideTab = 'equivalence' | 'addition' | 'bncc';

interface ChristmasPreset {
  id: string;
  label: string;
  treatName: string;
  base: Fraction;
  maxMult: number;
  crustColor: string;
  fillColor: string;
  accentColor: string;
  story: string;
  bncc: string;
}

const CHRISTMAS_PRESETS: ChristmasPreset[] = [
  {
    id: 'torta-metade',
    label: '1/2 = 2/4 = 4/8',
    treatName: 'Torta de Frutas Natalina',
    base: { num: 1, den: 2 },
    maxMult: 4,
    crustColor: '#d99b52',
    fillColor: '#b91c1c',
    accentColor: '#fde047',
    story: 'Cortar metade da torta em 2 ou 4 fatias menores não muda quanto você come — muda apenas o tamanho das fatias!',
    bncc: 'EF04MA09 · EF05MA04',
  },
  {
    id: 'panetone-terco',
    label: '1/3 = 2/6 = 3/9',
    treatName: 'Panetone de Chocolate',
    base: { num: 1, den: 3 },
    maxMult: 3,
    crustColor: '#b4692e',
    fillColor: '#5c331c',
    accentColor: '#f59e0b',
    story: 'Uma fatia de 1/3 do panetone ocupa exatamente o mesmo espaço que 2 fatias de 1/6 ou 3 fatias de 1/9.',
    bncc: 'EF04MA09 · EF05MA04',
  },
  {
    id: 'bolo-tres-quartos',
    label: '3/4 = 6/8',
    treatName: 'Bolo de Nozes e Canela',
    base: { num: 3, den: 4 },
    maxMult: 2,
    crustColor: '#c68b52',
    fillColor: '#92400e',
    accentColor: '#34d399',
    story: 'Três quartos (3/4) do bolo divididos ao meio viram seis oitavos (6/8) — a mesma porção natalina na mesa!',
    bncc: 'EF05MA04 · EF05MA05',
  },
  {
    id: 'biscoito-dois-tercos',
    label: '2/3 = 4/6',
    treatName: 'Bandeja de Biscoitos de Gengibre',
    base: { num: 2, den: 3 },
    maxMult: 2,
    crustColor: '#a15928',
    fillColor: '#d97706',
    accentColor: '#fef3c7',
    story: 'Em 2/3 da bandeja cabem exatamente 4/6 quando dividimos cada parte em duas metades iguais.',
    bncc: 'EF05MA04',
  },
];

const ADDITION_CUPS: Fraction[] = [
  { num: 1, den: 2 },
  { num: 1, den: 3 },
  { num: 1, den: 4 },
  { num: 1, den: 6 },
  { num: 1, den: 8 },
];

const GRADE_PRACTICE_RECIPES: Record<GradeLevel, { recipeId: string; title: string; examples: string }> = {
  3: {
    recipeId: 'biscoitos-gengibre',
    title: 'Biscoitos de Gengibre do Noel',
    examples: '1/2 (metade), 1/3 (terça parte), 1/4 (quarta parte) e 1/5 (quinta parte)',
  },
  4: {
    recipeId: 'bolo-canela-nozes',
    title: 'Bolo de Canela e Nozes de Natal',
    examples: '3/4 = 1/4 + 1/4 + 1/4, 2/3 = 1/3 + 1/3 e equivalência 2/4 = 1/2',
  },
  5: {
    recipeId: 'panetone-magico',
    title: 'Panetone Mágico de Chocolate',
    examples: '1/2 + 1/3 = 5/6, fração mista 1 1/4 = 5/4 e equivalência 4/6 = 2/3',
  },
};

/** Custom crisp SVG Christmas Pie / Cake slice diagram */
function ChristmasPieSvg({
  num,
  den,
  crustColor,
  fillColor,
  accentColor,
}: {
  num: number;
  den: number;
  crustColor: string;
  fillColor: string;
  accentColor: string;
}) {
  const cx = 90;
  const cy = 90;
  const rOuter = 78;
  const rInner = 68;

  const slices = Array.from({ length: den }).map((_, i) => {
    const startAngle = (i / den) * Math.PI * 2 - Math.PI / 2;
    const endAngle = ((i + 1) / den) * Math.PI * 2 - Math.PI / 2;
    const midAngle = (startAngle + endAngle) / 2;

    const x1 = cx + Math.cos(startAngle) * rInner;
    const y1 = cy + Math.sin(startAngle) * rInner;
    const x2 = cx + Math.cos(endAngle) * rInner;
    const y2 = cy + Math.sin(endAngle) * rInner;
    const largeArc = endAngle - startAngle > Math.PI ? 1 : 0;

    const d = `M ${cx} ${cy} L ${x1} ${y1} A ${rInner} ${rInner} 0 ${largeArc} 1 ${x2} ${y2} Z`;
    const isFilled = i < num;

    const berryX = cx + Math.cos(midAngle) * (rInner * 0.56);
    const berryY = cy + Math.sin(midAngle) * (rInner * 0.56);

    return { d, isFilled, berryX, berryY, i };
  });

  return (
    <svg viewBox="0 0 180 180" className="w-36 h-36 sm:w-40 sm:h-40 shrink-0" role="img" aria-label={`Fração ${num}/${den}`}>
      {/* Golden pastry crust ring */}
      <circle cx={cx} cy={cy} r={rOuter} fill={crustColor} stroke="#78350f" strokeWidth="2.5" />
      <circle cx={cx} cy={cy} r={rInner} fill="#251f1b" />

      {slices.map((s) => (
        <g key={s.i}>
          <path
            d={s.d}
            fill={s.isFilled ? fillColor : '#251f1b'}
            stroke="#fef3c7"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          {s.isFilled && (
            <circle cx={s.berryX} cy={s.berryY} r={den > 6 ? 3.5 : 5} fill={accentColor} opacity="0.92" />
          )}
        </g>
      ))}

      {/* Center festive holly garnish */}
      <circle cx={cx} cy={cy} r="7" fill="#15803d" stroke="#fef3c7" strokeWidth="1.5" />
      <circle cx={cx} cy={cy} r="3" fill="#ef4444" />
    </svg>
  );
}

/** Segmented Christmas ribbon bar comparing two equivalent fractions */
function ChristmasRibbonBar({ num, den, color }: { num: number; den: number; color: string }) {
  return (
    <div className="w-full">
      <div className="h-7 w-full rounded-md bg-[#251f1b] border border-white/15 overflow-hidden flex">
        {Array.from({ length: den }).map((_, i) => (
          <div
            key={i}
            className="flex-1 border-r border-white/30 last:border-r-0 flex items-center justify-center text-[10px] font-mono-num font-semibold transition-colors"
            style={{
              backgroundColor: i < num ? color : 'transparent',
              color: i < num ? '#ffffff' : '#78716c',
            }}
          >
            {den <= 8 ? `1/${den}` : ''}
          </div>
        ))}
      </div>
    </div>
  );
}

export function FractionGuideModal({ onPracticeRecipe, onClose }: FractionGuideModalProps) {
  const [tab, setTab] = useState<GuideTab>('equivalence');
  const [presetIdx, setPresetIdx] = useState(0);
  const [multiplier, setMultiplier] = useState(2);

  // Interactive Addition Sandbox state
  const [cupA, setCupA] = useState<Fraction>({ num: 1, den: 2 });
  const [cupB, setCupB] = useState<Fraction>({ num: 1, den: 3 });

  const preset = CHRISTMAS_PRESETS[presetIdx];
  const clampedMult = Math.min(multiplier, preset.maxMult);
  const eqNum = preset.base.num * clampedMult;
  const eqDen = preset.base.den * clampedMult;

  // Common denominator calculation for the Addition Combiner
  const commonDen = (cupA.den * cupB.den) / gcdSimple(cupA.den, cupB.den);
  const convA = cupA.num * (commonDen / cupA.den);
  const convB = cupB.num * (commonDen / cupB.den);
  const sumRawNum = convA + convB;
  const sumSimplified = addFractions(cupA, cupB);
  const sumFloat = fractionToFloat(sumSimplified);

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-black/75 p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Guia Visual de Frações BNCC"
    >
      <div className="w-full max-w-3xl rounded-xl bg-[#1a1613] border border-white/15 shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-white/10">
          <div>
            <h2 className="font-display text-xl font-bold text-[#faf6f0]">
              Guia Visual de Frações BNCC
            </h2>
            <p className="text-xs text-[#b8afa6] mt-0.5">
              Apoio pedagógico interativo · Equivalência, soma de medidores e habilidades do 3º ao 5º Ano
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-lg text-[#c7beb5] hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
            aria-label="Fechar guia de frações"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Interactive Mode Tabs */}
        <div className="px-6 pt-4">
          <div className="grid grid-cols-3 gap-1.5 p-1 rounded-lg bg-[#110e0c] border border-white/10">
            <button
              onClick={() => setTab('equivalence')}
              className={`py-2 px-3 rounded-md text-xs sm:text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                tab === 'equivalence'
                  ? 'bg-[#b91c1c] text-white'
                  : 'text-[#c7beb5] hover:text-white hover:bg-white/5'
              }`}
            >
              Equivalência no Natal
            </button>
            <button
              onClick={() => setTab('addition')}
              className={`py-2 px-3 rounded-md text-xs sm:text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                tab === 'addition'
                  ? 'bg-[#b91c1c] text-white'
                  : 'text-[#c7beb5] hover:text-white hover:bg-white/5'
              }`}
            >
              Somando Medidores
            </button>
            <button
              onClick={() => setTab('bncc')}
              className={`py-2 px-3 rounded-md text-xs sm:text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                tab === 'bncc'
                  ? 'bg-[#b91c1c] text-white'
                  : 'text-[#c7beb5] hover:text-white hover:bg-white/5'
              }`}
            >
              Mapa BNCC (3º–5º)
            </button>
          </div>
        </div>

        {/* Tab Body */}
        <div className="p-6 overflow-y-auto space-y-5">
          {tab === 'equivalence' && (
            <>
              {/* Christmas Treat Presets */}
              <div className="flex flex-wrap gap-2">
                {CHRISTMAS_PRESETS.map((item, idx) => (
                  <button
                    key={item.id}
                    onClick={() => {
                      setPresetIdx(idx);
                      setMultiplier(2);
                    }}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors cursor-pointer whitespace-nowrap ${
                      idx === presetIdx
                        ? 'bg-[#2a211b] border-amber-400 text-amber-200'
                        : 'bg-[#120f0d] border-white/10 text-[#c7beb5] hover:border-white/25'
                    }`}
                  >
                    <span className="font-mono-num">{item.label}</span> · {item.treatName.split(' ')[0]}
                  </button>
                ))}
              </div>

              {/* Dual Visual Pie Comparator */}
              <div className="p-5 rounded-xl bg-[#13100e] border border-white/10 space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#b8afa6]">
                  <span className="font-display text-base font-semibold text-white">
                    {preset.treatName}
                  </span>
                  <span className="font-mono-num text-amber-300">{preset.bncc}</span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-11 items-center gap-4">
                  {/* Left: Original Fraction */}
                  <div className="sm:col-span-5 flex flex-col items-center gap-2.5">
                    <ChristmasPieSvg
                      num={preset.base.num}
                      den={preset.base.den}
                      crustColor={preset.crustColor}
                      fillColor={preset.fillColor}
                      accentColor={preset.accentColor}
                    />
                    <div className="flex items-center gap-2">
                      <FractionMath fraction={preset.base} size="lg" className="text-amber-300" />
                      <span className="text-xs text-[#c7beb5]">
                        ({preset.base.num} de {preset.base.den} fatias)
                      </span>
                    </div>
                  </div>

                  {/* Center Equals & Multiplier indicator */}
                  <div className="sm:col-span-1 flex flex-col items-center justify-center gap-1">
                    <div className="w-9 h-9 rounded-full bg-emerald-900/60 border border-emerald-400/50 flex items-center justify-center text-emerald-300">
                      <Equal className="w-5 h-5" />
                    </div>
                    <span className="font-mono-num text-xs font-bold text-emerald-300">
                      ×{clampedMult}
                    </span>
                  </div>

                  {/* Right: Equivalent Subdivided Fraction */}
                  <div className="sm:col-span-5 flex flex-col items-center gap-2.5">
                    <ChristmasPieSvg
                      num={eqNum}
                      den={eqDen}
                      crustColor={preset.crustColor}
                      fillColor={preset.fillColor}
                      accentColor={preset.accentColor}
                    />
                    <div className="flex items-center gap-2">
                      <FractionMath
                        fraction={{ num: eqNum, den: eqDen }}
                        displayOverride={`${eqNum}/${eqDen}`}
                        size="lg"
                        className="text-emerald-300"
                      />
                      <span className="text-xs text-[#c7beb5]">
                        ({eqNum} de {eqDen} fatias)
                      </span>
                    </div>
                  </div>
                </div>

                {/* Multiplier Interactive Controls */}
                <div className="pt-3 border-t border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="text-xs text-[#d6cec5]">
                    Divida cada fatia em partes menores:{' '}
                    <span className="font-mono-num text-amber-300 font-semibold">
                      ({preset.base.num}×{clampedMult}) / ({preset.base.den}×{clampedMult}) = {eqNum}/{eqDen}
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    {Array.from({ length: preset.maxMult }).map((_, i) => {
                      const k = i + 1;
                      return (
                        <button
                          key={k}
                          onClick={() => setMultiplier(k)}
                          className={`px-3 py-1.5 rounded-md font-mono-num text-xs font-bold transition-colors cursor-pointer ${
                            clampedMult === k
                              ? 'bg-emerald-700 text-white'
                              : 'bg-[#241e1a] text-[#c7beb5] hover:text-white'
                          }`}
                        >
                          ×{k}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Matching Linear Ribbon Bars showing identical length! */}
                <div className="space-y-2 pt-2">
                  <div className="text-[11px] text-[#b8afa6]">
                    Comparação em barra de medição (repare que o tamanho preenchido é idêntico!):
                  </div>
                  <ChristmasRibbonBar num={preset.base.num} den={preset.base.den} color={preset.fillColor} />
                  <ChristmasRibbonBar num={eqNum} den={eqDen} color="#15803d" />
                </div>

                <p className="text-xs text-[#e5ddd5] leading-relaxed bg-[#1c1714] p-3 rounded-lg border border-white/10">
                  <strong className="text-amber-300">Por que são equivalentes? </strong>
                  {preset.story}
                </p>
              </div>
            </>
          )}

          {tab === 'addition' && (
            <div className="space-y-4">
              <p className="text-xs text-[#d6cec5] leading-relaxed">
                Escolha dois medidores de cozinha natalina abaixo para descobrir como frações com denominadores diferentes se somam usando uma fração equivalente comum!
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="p-4 rounded-xl bg-[#13100e] border border-white/10 space-y-2.5">
                  <div className="text-xs font-semibold text-amber-300">1º Medidor (Ingrediente A)</div>
                  <div className="flex flex-wrap gap-1.5">
                    {ADDITION_CUPS.map((c) => {
                      const active = c.num === cupA.num && c.den === cupA.den;
                      return (
                        <button
                          key={`a-${c.den}`}
                          onClick={() => setCupA(c)}
                          className={`px-3 py-2 rounded-lg font-mono-num text-xs font-bold border transition-colors cursor-pointer ${
                            active
                              ? 'bg-[#b91c1c] border-amber-300 text-white'
                              : 'bg-[#1f1a16] border-white/10 text-[#c7beb5] hover:border-white/30'
                          }`}
                        >
                          {c.num}/{c.den}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="p-4 rounded-xl bg-[#13100e] border border-white/10 space-y-2.5">
                  <div className="text-xs font-semibold text-emerald-300">2º Medidor (Ingrediente B)</div>
                  <div className="flex flex-wrap gap-1.5">
                    {ADDITION_CUPS.map((c) => {
                      const active = c.num === cupB.num && c.den === cupB.den;
                      return (
                        <button
                          key={`b-${c.den}`}
                          onClick={() => setCupB(c)}
                          className={`px-3 py-2 rounded-lg font-mono-num text-xs font-bold border transition-colors cursor-pointer ${
                            active
                              ? 'bg-emerald-700 border-emerald-300 text-white'
                              : 'bg-[#1f1a16] border-white/10 text-[#c7beb5] hover:border-white/30'
                          }`}
                        >
                          {c.num}/{c.den}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Live Visual Addition Proof */}
              <div className="p-5 rounded-xl bg-[#13100e] border border-white/10 space-y-4">
                <div className="flex flex-wrap items-center justify-center gap-3 sm:gap-4 text-white">
                  <FractionMath fraction={cupA} size="lg" className="text-amber-300" />
                  <Plus className="w-5 h-5 text-[#a89f96]" />
                  <FractionMath fraction={cupB} size="lg" className="text-emerald-300" />
                  <Equal className="w-5 h-5 text-[#a89f96]" />
                  <span className="font-mono-num text-sm text-[#c7beb5]">
                    ({convA}/{commonDen} + {convB}/{commonDen})
                  </span>
                  <Equal className="w-5 h-5 text-[#a89f96]" />
                  <FractionMath fraction={sumSimplified} size="lg" className="text-white" />
                </div>

                {/* Combined bar partitioned by commonDen (up to 1.5 cups if > 1) */}
                <div className="space-y-1.5">
                  <div className="h-8 w-full rounded-md bg-[#251f1b] border border-white/15 overflow-hidden flex">
                    {Array.from({ length: Math.max(commonDen, sumRawNum) }).map((_, i) => {
                      const isA = i < convA;
                      const isB = i >= convA && i < sumRawNum;
                      return (
                        <div
                          key={i}
                          className="flex-1 border-r border-white/25 last:border-r-0 flex items-center justify-center text-[10px] font-mono-num font-semibold"
                          style={{
                            backgroundColor: isA ? '#b91c1c' : isB ? '#15803d' : 'transparent',
                            color: isA || isB ? '#ffffff' : '#78716c',
                          }}
                        >
                          {commonDen <= 12 ? `1/${commonDen}` : ''}
                        </div>
                      );
                    })}
                  </div>
                  <div className="flex items-center justify-between text-xs text-[#b8afa6]">
                    <span>
                      Denominador comum: <strong className="font-mono-num text-white">{commonDen}</strong> partes iguais
                    </span>
                    <span className="font-mono-num text-amber-300 font-semibold">
                      Resultado: {formatFractionText(sumSimplified)} xícara{' '}
                      {sumFloat > 1 ? '(fração maior que 1 inteiro!)' : sumFloat === 1 ? '(exatamente 1 inteiro!)' : ''}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          )}

          {tab === 'bncc' && (
            <div className="space-y-3">
              {([3, 4, 5] as GradeLevel[]).map((grade) => {
                const info = GRADE_INFO[grade];
                const rec = GRADE_PRACTICE_RECIPES[grade];
                return (
                  <div
                    key={grade}
                    className="p-4 rounded-xl bg-[#13100e] border border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-2 text-xs text-[#b8afa6]">
                        <BookMarked className="w-3.5 h-3.5 text-amber-300" />
                        <span className="font-semibold text-white">{info.label}</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono-num text-amber-300">{info.codes}</span>
                      </div>
                      <div className="text-sm font-semibold text-[#faf6f0]">{info.bnccSummary}</div>
                      <p className="text-xs text-[#c7beb5] leading-relaxed">{info.focus}</p>
                      <div className="text-[11px] text-[#a89f96] pt-0.5">
                        Exemplos na cozinha: <span className="text-[#e7dfd7]">{rec.examples}</span>
                      </div>
                    </div>
                    <button
                      onClick={() => {
                        onPracticeRecipe(rec.recipeId);
                        onClose();
                      }}
                      className="shrink-0 px-4 py-2 rounded-lg bg-[#b91c1c] hover:bg-[#991b1b] text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
                    >
                      <ChefHat className="w-4 h-4" />
                      Praticar ({info.label})
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-3.5 border-t border-white/10 bg-[#13100e] flex items-center justify-between gap-4">
          <div className="text-xs text-[#a89f96] inline-flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5 text-amber-300 shrink-0" />
            <span>Use este guia sempre que tiver dúvida ao medir uma fração na receita!</span>
          </div>
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-lg bg-emerald-700 hover:bg-emerald-600 text-white text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap"
          >
            Voltar à Cozinha 3D
          </button>
        </div>
      </div>
    </div>
  );
}

function gcdSimple(a: number, b: number): number {
  let x = Math.abs(a);
  let y = Math.abs(b);
  while (y !== 0) {
    const t = y;
    y = x % y;
    x = t;
  }
  return x || 1;
}
