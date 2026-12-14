import type { Fraction, GradeLevel, Recipe } from '../types/game.ts';

export function gcd(a: number, b: number): number {
  let x = Math.abs(Math.round(a));
  let y = Math.abs(Math.round(b));
  while (y !== 0) {
    const t = y;
    y = x % y;
    x = t;
  }
  return x || 1;
}

export function simplifyFraction(f: Fraction): Fraction {
  if (f.num === 0) return { num: 0, den: 1 };
  const d = gcd(f.num, f.den);
  return { num: f.num / d, den: f.den / d };
}

export function addFractions(a: Fraction, b: Fraction): Fraction {
  const num = a.num * b.den + b.num * a.den;
  const den = a.den * b.den;
  return simplifyFraction({ num, den });
}

export function subtractFractions(a: Fraction, b: Fraction): Fraction {
  const num = a.num * b.den - b.num * a.den;
  const den = a.den * b.den;
  return simplifyFraction({ num, den });
}

export function compareFractions(a: Fraction, b: Fraction): -1 | 0 | 1 {
  const lhs = a.num * b.den;
  const rhs = b.num * a.den;
  if (lhs < rhs) return -1;
  if (lhs > rhs) return 1;
  return 0;
}

export function fractionToFloat(f: Fraction): number {
  if (f.den === 0) return 0;
  return f.num / f.den;
}

export function formatFractionText(f: Fraction, preferMixed = true): string {
  const s = simplifyFraction(f);
  if (s.num === 0) return '0';
  if (s.den === 1) return `${s.num}`;
  if (preferMixed && s.num > s.den) {
    const whole = Math.floor(s.num / s.den);
    const rem = s.num % s.den;
    return rem === 0 ? `${whole}` : `${whole} ${rem}/${s.den}`;
  }
  return `${s.num}/${s.den}`;
}

export function fractionKey(f: Fraction): string {
  return `${f.num}/${f.den}`;
}

export const GRADE_INFO: Record<
  GradeLevel,
  {
    label: string;
    bnccSummary: string;
    codes: string;
    focus: string;
  }
> = {
  3: {
    label: '3º Ano',
    codes: 'EF03MA09',
    bnccSummary: 'Metade, terça, quarta e quinta partes',
    focus: 'Associar divisões exatas às frações unitárias 1/2, 1/3, 1/4 e 1/5 no medidor.',
  },
  4: {
    label: '4º Ano',
    codes: 'EF04MA09',
    bnccSummary: 'Frações unitárias e composição de medidas',
    focus: 'Compor medidas como 3/4, 2/3 e 3/5 somando frações unitárias no recipiente graduado.',
  },
  5: {
    label: '5º Ano',
    codes: 'EF05MA03 · EF05MA04 · EF05MA05',
    bnccSummary: 'Frações equivalentes, maiores que 1 e somas',
    focus: 'Combinar denominadores diferentes, reconhecer equivalências e montar frações mistas (> 1 xícara).',
  },
};

export const RECIPES: Recipe[] = [
  // ==================== 3º ANO (EF03MA09) ====================
  {
    id: 'biscoitos-gengibre',
    title: 'Biscoitos de Gengibre do Noel',
    grade: 3,
    bnccCode: 'EF03MA09',
    bnccTitle: 'Metade, terça, quarta e quinta partes',
    bnccObjective: 'Reconhecer 1/2, 1/3, 1/4 e 1/5 como partes iguais de uma xícara inteira.',
    difficultyLabel: 'Iniciante · Frações Unitárias',
    blendSeconds: 4,
    bakeSeconds: 8,
    treatType: 'gingerbread',
    batterColorHex: '#b46936',
    steps: [
      {
        id: 'mel-gengibre',
        name: 'Mel Dourado com Gengibre',
        shortLabel: 'Mel',
        target: { num: 1, den: 2 },
        colorHex: '#d98a1b',
        isLiquid: true,
        availableCups: [
          { num: 1, den: 2 },
          { num: 1, den: 3 },
          { num: 1, den: 4 },
          { num: 1, den: 5 },
          { num: 1, den: 1 },
        ],
        bnccHint: '1/2 significa metade de 1 xícara! Escolha o medidor de 1/2 (ou dois de 1/4).',
        successNote: 'Excelente! 1/2 xícara é exatamente a metade de um inteiro.',
      },
      {
        id: 'manteiga-gengibre',
        name: 'Manteiga Derretida',
        shortLabel: 'Manteiga',
        target: { num: 1, den: 4 },
        colorHex: '#f5d26b',
        isLiquid: true,
        availableCups: [
          { num: 1, den: 2 },
          { num: 1, den: 3 },
          { num: 1, den: 4 },
          { num: 1, den: 5 },
          { num: 1, den: 8 },
        ],
        bnccHint: '1/4 é a quarta parte de 1 xícara — dividindo o inteiro em 4 partes iguais.',
        successNote: 'Muito bem! Você mediu 1/4 (a quarta parte) com precisão de chef.',
      },
      {
        id: 'leite-gengibre',
        name: 'Leite Morno com Canela',
        shortLabel: 'Leite',
        target: { num: 1, den: 3 },
        colorHex: '#f4ece0',
        isLiquid: true,
        availableCups: [
          { num: 1, den: 2 },
          { num: 1, den: 3 },
          { num: 1, den: 4 },
          { num: 1, den: 5 },
          { num: 1, den: 6 },
        ],
        bnccHint: '1/3 representa a terça parte de 1 xícara (dividida em 3 partes iguais).',
        successNote: 'Perfeito! 1/3 é a terça parte exata para deixar a massa macia.',
      },
      {
        id: 'acucar-gengibre',
        name: 'Açúcar Mascavo Natalino',
        shortLabel: 'Açúcar',
        target: { num: 1, den: 5 },
        colorHex: '#a56738',
        isLiquid: false,
        availableCups: [
          { num: 1, den: 2 },
          { num: 1, den: 3 },
          { num: 1, den: 4 },
          { num: 1, den: 5 },
          { num: 1, den: 1 },
        ],
        bnccHint: '1/5 é a quinta parte! Dividimos 1 xícara em 5 partes iguais.',
        successNote: 'Sensacional! 1/5 de açúcar mascavo medido na medida certa.',
      },
    ],
  },
  {
    id: 'chocolate-quente',
    title: 'Chocolate Quente da Vila Natalina',
    grade: 3,
    bnccCode: 'EF03MA09',
    bnccTitle: 'Frações unitárias no cotidiano',
    bnccObjective: 'Comparar e selecionar medidores de 1/2, 1/3, 1/4 e 1 inteiro.',
    difficultyLabel: 'Iniciante · Frações Unitárias',
    blendSeconds: 4,
    bakeSeconds: 6,
    treatType: 'hot_chocolate',
    batterColorHex: '#5c331c',
    steps: [
      {
        id: 'leite-choc',
        name: 'Leite Cremoso Integral',
        shortLabel: 'Leite',
        target: { num: 1, den: 1 },
        colorHex: '#f8f4ec',
        isLiquid: true,
        availableCups: [
          { num: 1, den: 4 },
          { num: 1, den: 3 },
          { num: 1, den: 2 },
          { num: 1, den: 1 },
        ],
        bnccHint: '1 xícara inteira pode ser medida com 1 inteiro ou com duas metades (1/2 + 1/2)!',
        successNote: 'Perfeito! 1 inteiro completo no medidor graduado.',
      },
      {
        id: 'cacau-choc',
        name: 'Cacau Especial em Pó',
        shortLabel: 'Cacau',
        target: { num: 1, den: 4 },
        colorHex: '#4f2c1b',
        isLiquid: false,
        availableCups: [
          { num: 1, den: 8 },
          { num: 1, den: 5 },
          { num: 1, den: 4 },
          { num: 1, den: 3 },
          { num: 1, den: 2 },
        ],
        bnccHint: 'Procure a quarta parte da xícara (1/4) ou some dois medidores de 1/8.',
        successNote: 'Acertou! 1/4 de cacau deixa o chocolate bem cremoso.',
      },
      {
        id: 'creme-choc',
        name: 'Creme de Leite Fresco',
        shortLabel: 'Creme',
        target: { num: 1, den: 3 },
        colorHex: '#fff5dd',
        isLiquid: true,
        availableCups: [
          { num: 1, den: 6 },
          { num: 1, den: 4 },
          { num: 1, den: 3 },
          { num: 1, den: 2 },
        ],
        bnccHint: '1/3 é a terça parte de uma xícara (ou dois sextos: 1/6 + 1/6).',
        successNote: 'Maravilha! 1/3 de creme de leite pronto para bater.',
      },
    ],
  },

  // ==================== 4º ANO (EF04MA09) ====================
  {
    id: 'bolo-canela-nozes',
    title: 'Bolo de Canela e Nozes de Natal',
    grade: 4,
    bnccCode: 'EF04MA09',
    bnccTitle: 'Composição de frações unitárias',
    bnccObjective: 'Usar frações unitárias (1/2, 1/3, 1/4, 1/5) para compor frações maiores como 3/4, 2/3 e 3/5.',
    difficultyLabel: 'Intermediário · Soma de Unitárias',
    blendSeconds: 5,
    bakeSeconds: 9,
    treatType: 'walnut_cake',
    batterColorHex: '#c68b52',
    steps: [
      {
        id: 'farinha-bolo',
        name: 'Farinha de Trigo com Canela',
        shortLabel: 'Farinha',
        target: { num: 3, den: 4 },
        colorHex: '#ede1cb',
        isLiquid: false,
        availableCups: [
          { num: 1, den: 4 },
          { num: 1, den: 2 },
          { num: 1, den: 3 },
          { num: 1, den: 5 },
          { num: 1, den: 8 },
        ],
        bnccHint: 'Para formar 3/4, você pode usar 1/4 três vezes (1/4 + 1/4 + 1/4) ou combinar 1/2 + 1/4!',
        successNote: 'Brilhante! Você compôs 3/4 de xícara com exatidão matemática.',
      },
      {
        id: 'leite-bolo',
        name: 'Leite com Essência de Baunilha',
        shortLabel: 'Leite',
        target: { num: 2, den: 3 },
        colorHex: '#f6efde',
        isLiquid: true,
        availableCups: [
          { num: 1, den: 6 },
          { num: 1, den: 4 },
          { num: 1, den: 3 },
          { num: 1, den: 2 },
        ],
        bnccHint: '2/3 são duas terças partes: adicione 1/3 + 1/3 no medidor!',
        successNote: 'Incrível! Duas vezes 1/3 formam exatamente 2/3.',
      },
      {
        id: 'mel-bolo',
        name: 'Calda de Mel e Nozes',
        shortLabel: 'Calda',
        target: { num: 3, den: 5 },
        colorHex: '#c77c26',
        isLiquid: true,
        availableCups: [
          { num: 1, den: 5 },
          { num: 1, den: 4 },
          { num: 1, den: 3 },
          { num: 1, den: 2 },
        ],
        bnccHint: '3/5 são três quintas partes! Use o medidor de 1/5 três vezes seguidas.',
        successNote: 'Show de frações! 1/5 + 1/5 + 1/5 = 3/5.',
      },
      {
        id: 'manteiga-bolo',
        name: 'Manteiga de Nozes (2/4 = 1/2)',
        shortLabel: 'Manteiga',
        target: { num: 1, den: 2 },
        displayTarget: '2/4',
        colorHex: '#eab953',
        isLiquid: true,
        availableCups: [
          { num: 1, den: 4 },
          { num: 1, den: 8 },
          { num: 1, den: 3 },
          { num: 1, den: 2 },
        ],
        bnccHint: 'Repare na equivalência: 2/4 é igual a 1/2! Use 1/4 duas vezes ou direto 1/2.',
        successNote: 'Você descobriu a equivalência! 2/4 e 1/2 ocupam exatamente o mesmo volume.',
      },
    ],
  },
  {
    id: 'rabanada-dourada',
    title: 'Rabanada Dourada da Vovó',
    grade: 4,
    bnccCode: 'EF04MA09',
    bnccTitle: 'Leitura em medidores graduados',
    bnccObjective: 'Interpretar marcas fracionárias no medidor graduado e compor medidas exatas.',
    difficultyLabel: 'Intermediário · Medidor Graduado',
    blendSeconds: 4,
    bakeSeconds: 8,
    treatType: 'rabanada',
    batterColorHex: '#dfb169',
    steps: [
      {
        id: 'leite-rab',
        name: 'Leite Condensado com Leite',
        shortLabel: 'Leite',
        target: { num: 3, den: 4 },
        colorHex: '#f8eed4',
        isLiquid: true,
        availableCups: [
          { num: 1, den: 4 },
          { num: 1, den: 2 },
          { num: 1, den: 3 },
          { num: 1, den: 8 },
        ],
        bnccHint: 'Some frações até atingir a marca de 3/4 no jarro graduado.',
        successNote: 'Perfeito! 3/4 de calda leitosa para embeber as rabanadas.',
      },
      {
        id: 'acucar-rab',
        name: 'Açúcar com Canela Moída',
        shortLabel: 'Canela',
        target: { num: 2, den: 5 },
        colorHex: '#b97b49',
        isLiquid: false,
        availableCups: [
          { num: 1, den: 5 },
          { num: 1, den: 4 },
          { num: 1, den: 3 },
          { num: 1, den: 2 },
        ],
        bnccHint: '2/5 correspondem a dois medidores de 1/5!',
        successNote: 'Acertou em cheio! 1/5 + 1/5 = 2/5.',
      },
      {
        id: 'baunilha-rab',
        name: 'Creme de Baunilha Festiva',
        shortLabel: 'Creme',
        target: { num: 2, den: 3 },
        colorHex: '#f4dfa6',
        isLiquid: true,
        availableCups: [
          { num: 1, den: 6 },
          { num: 1, den: 3 },
          { num: 1, den: 4 },
          { num: 1, den: 2 },
        ],
        bnccHint: 'Use 1/3 + 1/3 (ou 1/2 + 1/6!) para alcançar 2/3.',
        successNote: 'Excelente! 2/3 medidos com perfeição.',
      },
    ],
  },

  // ==================== 5º ANO (EF05MA03 / EF05MA04 / EF05MA05) ====================
  {
    id: 'panetone-magico',
    title: 'Panetone Mágico de Chocolate',
    grade: 5,
    bnccCode: 'EF05MA03 · EF05MA04',
    bnccTitle: 'Frações equivalentes e maiores que 1',
    bnccObjective: 'Combinar denominadores diferentes (1/2 + 1/3 = 5/6) e formar frações impróprias/mistas (1 1/4 = 5/4).',
    difficultyLabel: 'Avançado · Equivalências & Mistas',
    blendSeconds: 5,
    bakeSeconds: 10,
    treatType: 'panetone',
    batterColorHex: '#c8924d',
    steps: [
      {
        id: 'farinha-pane',
        name: 'Farinha Especial para Panetone',
        shortLabel: 'Farinha',
        target: { num: 5, den: 4 },
        displayTarget: '1 1/4',
        colorHex: '#efe5d2',
        isLiquid: false,
        availableCups: [
          { num: 1, den: 1 },
          { num: 1, den: 2 },
          { num: 1, den: 4 },
          { num: 1, den: 3 },
          { num: 1, den: 8 },
        ],
        bnccHint: '1 1/4 (ou 5/4) é maior que 1 xícara! Combine 1 inteiro + 1/4, ou 1/2 + 1/2 + 1/4.',
        successNote: 'Sensacional! 1 inteiro + 1/4 equivale a 5/4 (fração maior que a unidade).',
      },
      {
        id: 'leite-pane',
        name: 'Leite Morno com Fermento',
        shortLabel: 'Leite',
        target: { num: 5, den: 6 },
        colorHex: '#f5efe2',
        isLiquid: true,
        availableCups: [
          { num: 1, den: 2 },
          { num: 1, den: 3 },
          { num: 1, den: 6 },
          { num: 1, den: 4 },
        ],
        bnccHint: 'Desafio de equivalência! 1/2 = 3/6 e 1/3 = 2/6. Então 1/2 + 1/3 = 5/6!',
        successNote: 'Genial! Você somou denominadores diferentes: 1/2 (3/6) + 1/3 (2/6) = 5/6!',
      },
      {
        id: 'cacau-pane',
        name: 'Gotas de Chocolate Belga',
        shortLabel: 'Chocolate',
        target: { num: 3, den: 4 },
        colorHex: '#4a2616',
        isLiquid: false,
        availableCups: [
          { num: 1, den: 2 },
          { num: 1, den: 4 },
          { num: 1, den: 8 },
          { num: 1, den: 3 },
        ],
        bnccHint: 'Você pode somar 1/2 + 1/4, ou até 1/2 + 1/8 + 1/8 = 6/8 = 3/4!',
        successNote: 'Chef de matemática! 3/4 de chocolate garantido na massa.',
      },
      {
        id: 'manteiga-pane',
        name: 'Manteiga Aromatizada (4/6 = 2/3)',
        shortLabel: 'Manteiga',
        target: { num: 2, den: 3 },
        displayTarget: '4/6',
        colorHex: '#f1c757',
        isLiquid: true,
        availableCups: [
          { num: 1, den: 2 },
          { num: 1, den: 3 },
          { num: 1, den: 6 },
          { num: 1, den: 4 },
        ],
        bnccHint: '4/6 é equivalente a 2/3! Experimente 1/2 + 1/6 ou 1/3 + 1/3.',
        successNote: 'Equivalência dominada! 4/6 = 2/3 = 1/2 + 1/6.',
      },
    ],
  },
  {
    id: 'torta-estrela',
    title: 'Torta Estrela de Frutas Natalinas',
    grade: 5,
    bnccCode: 'EF05MA04 · EF05MA05',
    bnccTitle: 'Comparação e soma de frações equivalentes',
    bnccObjective: 'Usar oitavos, quartos e metades (7/8) e frações mistas (1 1/2) com autonomia.',
    difficultyLabel: 'Mestre · Oitavos & Mistas',
    blendSeconds: 5,
    bakeSeconds: 10,
    treatType: 'star_pie',
    batterColorHex: '#c84b44',
    steps: [
      {
        id: 'calda-torta',
        name: 'Calda de Frutas Vermelhas',
        shortLabel: 'Frutas',
        target: { num: 7, den: 8 },
        colorHex: '#b92638',
        isLiquid: true,
        availableCups: [
          { num: 1, den: 2 },
          { num: 1, den: 4 },
          { num: 1, den: 8 },
          { num: 1, den: 3 },
        ],
        bnccHint: 'Como montar 7/8? Lembre que 1/2 = 4/8 e 1/4 = 2/8. Some 1/2 + 1/4 + 1/8!',
        successNote: 'Impressionante! 4/8 + 2/8 + 1/8 = 7/8 de calda de frutas!',
      },
      {
        id: 'farinha-torta',
        name: 'Farinha Dourada da Torta',
        shortLabel: 'Farinha',
        target: { num: 3, den: 2 },
        displayTarget: '1 1/2',
        colorHex: '#f2e6cf',
        isLiquid: false,
        availableCups: [
          { num: 1, den: 1 },
          { num: 1, den: 2 },
          { num: 1, den: 4 },
          { num: 1, den: 3 },
        ],
        bnccHint: '1 1/2 equivale a 3/2! Use 1 inteiro + 1/2, ou três medidores de 1/2.',
        successNote: 'Excelente! 1 1/2 = 3/2 medido perfeitamente no jarro.',
      },
      {
        id: 'creme-torta',
        name: 'Creme de Baunilha e Especiarias',
        shortLabel: 'Creme',
        target: { num: 5, den: 6 },
        colorHex: '#f8e6ba',
        isLiquid: true,
        availableCups: [
          { num: 1, den: 2 },
          { num: 1, den: 3 },
          { num: 1, den: 6 },
          { num: 1, den: 4 },
        ],
        bnccHint: '5/6 pode ser feito somando 1/2 + 1/3 ou 1/3 + 1/3 + 1/6!',
        successNote: 'Mestre das frações! 5/6 pronto para ir ao liquidificador.',
      },
    ],
  },
];

export function getRecipeById(id: string): Recipe {
  return RECIPES.find((r) => r.id === id) ?? RECIPES[0];
}
