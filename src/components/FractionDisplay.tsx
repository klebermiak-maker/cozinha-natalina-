import type { Fraction } from '../types/game.ts';
import { fractionToFloat, simplifyFraction } from '../data/recipes.ts';

interface FractionMathProps {
  fraction: Fraction;
  displayOverride?: string;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

/** Renders a mathematically proper stacked fraction (e.g. 3/4 or mixed 1 1/4) */
export function FractionMath({ fraction, displayOverride, size = 'md', className = '' }: FractionMathProps) {
  const numCls =
    size === 'lg'
      ? 'text-xl leading-none font-bold'
      : size === 'sm'
        ? 'text-xs leading-none font-semibold'
        : 'text-sm leading-none font-bold';
  const wholeCls =
    size === 'lg'
      ? 'text-2xl font-bold mr-1'
      : size === 'sm'
        ? 'text-sm font-semibold mr-0.5'
        : 'text-base font-bold mr-1';

  if (displayOverride) {
    const parts = displayOverride.trim().split(' ');
    if (parts.length === 2 && parts[1].includes('/')) {
      const [n, d] = parts[1].split('/');
      return (
        <span className={`inline-flex items-center font-mono-num ${className}`}>
          <span className={wholeCls}>{parts[0]}</span>
          <span className="inline-flex flex-col items-center">
            <span className={`${numCls} border-b border-current px-1 pb-0.5`}>{n}</span>
            <span className={`${numCls} pt-0.5`}>{d}</span>
          </span>
        </span>
      );
    }
    if (displayOverride.includes('/')) {
      const [n, d] = displayOverride.split('/');
      return (
        <span className={`inline-flex flex-col items-center font-mono-num ${className}`}>
          <span className={`${numCls} border-b border-current px-1 pb-0.5`}>{n}</span>
          <span className={`${numCls} pt-0.5`}>{d}</span>
        </span>
      );
    }
  }

  const s = simplifyFraction(fraction);
  if (s.num === 0) {
    return <span className={`font-mono-num ${wholeCls} ${className}`}>0</span>;
  }
  if (s.den === 1) {
    return <span className={`font-mono-num ${wholeCls} ${className}`}>{s.num}</span>;
  }
  if (s.num > s.den) {
    const whole = Math.floor(s.num / s.den);
    const rem = s.num % s.den;
    return (
      <span className={`inline-flex items-center font-mono-num ${className}`}>
        <span className={wholeCls}>{whole}</span>
        <span className="inline-flex flex-col items-center">
          <span className={`${numCls} border-b border-current px-1 pb-0.5`}>{rem}</span>
          <span className={`${numCls} pt-0.5`}>{s.den}</span>
        </span>
      </span>
    );
  }
  return (
    <span className={`inline-flex flex-col items-center font-mono-num ${className}`}>
      <span className={`${numCls} border-b border-current px-1 pb-0.5`}>{s.num}</span>
      <span className={`${numCls} pt-0.5`}>{s.den}</span>
    </span>
  );
}

interface FractionBarProps {
  current: Fraction;
  target: Fraction;
  ingredientColor: string;
}

/**
 * Interactive visual fraction bar segmented by the target denominator,
 * allowing 3rd–5th grade students to see part-whole equivalence directly.
 */
export function FractionBar({ current, target, ingredientColor }: FractionBarProps) {
  const targetVal = fractionToFloat(target);
  const currentVal = fractionToFloat(current);
  const maxCups = targetVal > 1 ? 1.5 : 1;
  const segments = Math.max(2, Math.round(maxCups * target.den));
  const fillPct = Math.min(100, (currentVal / maxCups) * 100);
  const targetPct = Math.min(100, (targetVal / maxCups) * 100);
  const isOverflow = currentVal > targetVal + 0.0001;
  const isExact = Math.abs(currentVal - targetVal) < 0.0001;

  return (
    <div className="w-full space-y-1">
      <div className="relative h-5 w-full rounded bg-[#27221e] border border-white/15 overflow-hidden">
        {/* Filled liquid bar */}
        <div
          className="h-full transition-transform duration-300 origin-left"
          style={{
            width: '100%',
            transform: `scaleX(${fillPct / 100})`,
            backgroundColor: isOverflow ? '#dc2626' : isExact ? '#10b981' : ingredientColor,
          }}
        />
        {/* Equal fraction part dividers */}
        <div className="absolute inset-0 flex pointer-events-none">
          {Array.from({ length: segments }).map((_, i) => (
            <div
              key={i}
              className="flex-1 border-r border-white/25 last:border-r-0"
            />
          ))}
        </div>
        {/* Target marker line */}
        <div
          className="absolute top-0 bottom-0 w-0.5 bg-emerald-300 pointer-events-none"
          style={{ left: `${targetPct}%` }}
        />
      </div>
      <div className="flex items-center justify-between text-[11px] text-[#c7beb5] font-mono-num">
        <span>0</span>
        <span>Dividido em partes de 1/{target.den}</span>
        <span>{maxCups === 1 ? '1 xícara' : '1 1/2 xícara'}</span>
      </div>
    </div>
  );
}
