import { useState } from 'react';
import { Check, ChefHat, X } from 'lucide-react';
import { GRADE_INFO, RECIPES, formatFractionText } from '../data/recipes.ts';
import type { GradeLevel } from '../types/game.ts';

interface RecipeBookModalProps {
  currentRecipeId: string;
  completedRecipes: string[];
  onSelectRecipe: (recipeId: string) => void;
  onClose: () => void;
}

export function RecipeBookModal({
  currentRecipeId,
  completedRecipes,
  onSelectRecipe,
  onClose,
}: RecipeBookModalProps) {
  const activeRecipe = RECIPES.find((r) => r.id === currentRecipeId) ?? RECIPES[0];
  const [selectedGrade, setSelectedGrade] = useState<GradeLevel>(activeRecipe.grade);
  const gradeRecipes = RECIPES.filter((r) => r.grade === selectedGrade);
  const gradeMeta = GRADE_INFO[selectedGrade];

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-black/70 p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Livro de Receitas Natalinas BNCC"
    >
      <div className="w-full max-w-2xl rounded-xl bg-[#1a1613] border border-white/15 shadow-2xl overflow-hidden flex flex-col max-h-[88vh]">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-white/10">
          <div>
            <h2 className="font-display text-xl font-bold text-[#faf6f0]">
              Livro de Receitas Natalinas
            </h2>
            <p className="text-xs text-[#b8afa6] mt-0.5">
              Alinhado à BNCC · Ensino Fundamental I (3º, 4º e 5º Ano)
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-lg text-[#c7beb5] hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
            aria-label="Fechar livro de receitas"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Grade Segmented Tabs */}
        <div className="px-6 pt-4">
          <div className="grid grid-cols-3 gap-1.5 p-1 rounded-lg bg-[#110e0c] border border-white/10">
            {([3, 4, 5] as GradeLevel[]).map((grade) => (
              <button
                key={grade}
                onClick={() => setSelectedGrade(grade)}
                className={`py-2 px-3 rounded-md text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                  selectedGrade === grade
                    ? 'bg-[#b91c1c] text-white'
                    : 'text-[#c7beb5] hover:text-white hover:bg-white/5'
                }`}
              >
                {GRADE_INFO[grade].label}
              </button>
            ))}
          </div>

          <div className="mt-3 pb-3 border-b border-white/10 text-xs text-[#d6cec5] flex flex-wrap items-center gap-x-2 gap-y-1">
            <span className="font-mono-num font-semibold text-amber-300">{gradeMeta.codes}</span>
            <span aria-hidden="true">·</span>
            <span>{gradeMeta.focus}</span>
          </div>
        </div>

        {/* Recipes List */}
        <div className="p-6 space-y-3 overflow-y-auto">
          {gradeRecipes.map((recipe) => {
            const isCurrent = recipe.id === currentRecipeId;
            const isCompleted = completedRecipes.includes(recipe.id);

            return (
              <div
                key={recipe.id}
                className={`p-4 rounded-lg border transition-colors ${
                  isCurrent
                    ? 'bg-[#251f1b] border-amber-400/50'
                    : 'bg-[#14110f] border-white/10 hover:border-white/25'
                }`}
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="space-y-1.5">
                    <div className="flex items-center gap-2 text-xs text-[#b8afa6]">
                      <span className="font-mono-num text-amber-300">{recipe.bnccCode}</span>
                      <span aria-hidden="true">·</span>
                      <span>{recipe.difficultyLabel}</span>
                      {isCompleted && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="inline-flex items-center gap-1 text-emerald-400 font-semibold">
                            <Check className="w-3.5 h-3.5" /> Concluída
                          </span>
                        </>
                      )}
                    </div>
                    <h3 className="font-display text-lg font-semibold text-white">
                      {recipe.title}
                    </h3>
                    <p className="text-xs text-[#c7beb5] leading-relaxed">
                      {recipe.bnccObjective}
                    </p>
                    <div className="pt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#a89f96]">
                      {recipe.steps.map((s) => (
                        <span key={s.id} className="font-mono-num">
                          {s.shortLabel}:{' '}
                          <strong className="text-[#f5efe6]">
                            {s.displayTarget ?? formatFractionText(s.target)}
                          </strong>
                        </span>
                      ))}
                    </div>
                  </div>

                  <button
                    onClick={() => {
                      onSelectRecipe(recipe.id);
                      onClose();
                    }}
                    className={`shrink-0 px-4 py-2 rounded-lg text-sm font-semibold inline-flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap ${
                      isCurrent
                        ? 'bg-emerald-700 text-white hover:bg-emerald-600'
                        : 'bg-[#b91c1c] text-white hover:bg-[#991b1b]'
                    }`}
                  >
                    <ChefHat className="w-4 h-4" />
                    {isCurrent ? 'Preparando' : 'Preparar'}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
