// Conjuntos de dados de City of Mist. Para acrescentar um, veja "Criar um conjunto novo" no README.

export const MODULE_ID = "dados-personalizados-city-of-mist";
export const COLORSET = "com-transparente";

/** Faces de cada tipo de dado, na ordem em que o Dice So Nice espera os rótulos. */
export const FACES = {
  d4: ["1", "2", "3", "4"],
  d6: ["1", "2", "3", "4", "5", "6"],
  d8: ["1", "2", "3", "4", "5", "6", "7", "8"],
  d10: ["1", "2", "3", "4", "5", "6", "7", "8", "9", "0"],
  d100: ["10", "20", "30", "40", "50", "60", "70", "80", "90", "00"],
  d12: Array.from({ length: 12 }, (_, i) => String(i + 1)),
  d20: Array.from({ length: 20 }, (_, i) => String(i + 1)),
};

/**
 * Dados registrados no Dice So Nice.
 * fx: visual (chave em GLSL); labels: pasta dos números; d6: pasta própria do d6; correntes: o d6 nasce acorrentado; casca: veste as peças de pecas.mjs.
 */
export const SYSTEMS = [
  { id: "com-logos", name: "Logos · Kombi Flor de Lótus", fx: "kombi", labels: "logos", special: {} },
  { id: "com-mythos", name: "Mythos · Fenrir Acorrentado", fx: "fenrir", labels: "mythos", special: {}, correntes: true },
  { id: "com-jess-logos", name: "Logos · Pneu e Farol", fx: "borracha", labels: "logos", d6: "borracha", special: {}, casca: true },
  { id: "com-jess-mythos", name: "Mythos · Casca de Ouro", fx: "pomo", labels: "mythos", d6: "pomo", special: {}, casca: true },
  { id: "com-tiao-logos", name: "Logos · Bandagem de Luta", fx: "ferrugem", labels: "logos", d6: "ferrugem", special: {}, casca: true },
  { id: "com-tiao-mythos", name: "Mythos · Ferro em Brasa", fx: "lava", labels: "mythos", d6: "lava", special: {}, casca: true },
  { id: "com-nanci-logos", name: "Logos · Globo de Espelhos", fx: "espelhos", labels: "logos", d6: "espelhos", special: {}, casca: true },
  { id: "com-nanci-mythos", name: "Mythos · Abraço da Aranha", fx: "seda", labels: "mythos", d6: "seda", special: {}, casca: true },
  { id: "com-miro-logos", name: "Logos · Fardo de Jornal", fx: "jornal", labels: "logos", d6: "jornal", special: {}, casca: true },
  { id: "com-miro-mythos", name: "Mythos · Raízes do Poço", fx: "runas", labels: "mythos", d6: "runas", special: {}, casca: true },
  { id: "com-orlando-logos", name: "Logos · Grade de Microfone", fx: "grade", labels: "logos", d6: "grade", special: {}, casca: true },
  { id: "com-orlando-mythos", name: "Mythos · Cordas da Lira", fx: "abismo", labels: "mythos", d6: "abismo", special: {}, casca: true },
  { id: "com-brid-logos", name: "Logos · Teclas", fx: "esmalte", labels: "logos", d6: "esmalte", special: {}, casca: true },
  { id: "com-brid-mythos", name: "Mythos · Penas da Morrígan", fx: "brasa", labels: "mythos", d6: "brasa", special: {}, casca: true },
  { id: "com-yin-logos", name: "Logos · Pulso", fx: "porcelana", labels: "logos", d6: "porcelana", special: {}, casca: true },
  { id: "com-yin-mythos", name: "Mythos · Lótus de Jade", fx: "jade", labels: "mythos", d6: "jade", special: {}, casca: true },
  { id: "com-raquel-logos", name: "Logos · Placa-Mãe", fx: "circuito", labels: "logos", d6: "circuito", special: {}, casca: true },
  { id: "com-raquel-mythos", name: "Mythos · Barro e Palavra", fx: "nucleo", labels: "mythos", d6: "nucleo", special: {}, casca: true },
  { id: "com-ze-logos", name: "Logos · Tinta Fresca", fx: "muro", labels: "logos", d6: "muro", special: {}, casca: true },
  { id: "com-ze-mythos", name: "Mythos · Gorro no Vento", fx: "la", labels: "mythos", d6: "la", special: {}, casca: true },
  { id: "com-barbara-logos", name: "Logos · Ponto-Cruz", fx: "bordado", labels: "logos", d6: "bordado", special: {}, casca: true },
  { id: "com-barbara-mythos", name: "Mythos · Dentes de Ferro", fx: "casca_velha", labels: "mythos", d6: "casca_velha", special: {}, casca: true },
  { id: "com-mano-logos", name: "Logos · Corda de Navio", fx: "container", labels: "logos", d6: "container", special: {}, casca: true },
  { id: "com-mano-mythos", name: "Mythos · Maré Tatuada", fx: "mare", labels: "mythos", d6: "mare", special: {}, casca: true },
  { id: "com-wa-logos", name: "Logos · Relojoaria", fx: "latao", labels: "logos", d6: "latao", special: {}, casca: true },
  { id: "com-wa-mythos", name: "Mythos · Céu Remendado", fx: "ceu", labels: "mythos", d6: "ceu", special: {}, casca: true },
];

/**
 * Conjuntos que o mestre distribui. Cada 2d6 vira um dado de Logos e um de Mythos.
 * sons: pasta em assets/sounds.
 */
export const KITS = {
  fenrir: { label: "Flor de Lótus e Fenrir", logos: "com-logos", mythos: "com-mythos", sons: "fenrir" },
  jess: { label: "Jess · Atalanta", logos: "com-jess-logos", mythos: "com-jess-mythos" },
  tiao: { label: "Tião · Ogum", logos: "com-tiao-logos", mythos: "com-tiao-mythos" },
  nanci: { label: "Nanci · Anansi", logos: "com-nanci-logos", mythos: "com-nanci-mythos" },
  miro: { label: "Miro · Mímir", logos: "com-miro-logos", mythos: "com-miro-mythos" },
  orlando: { label: "Orlando · Orfeu", logos: "com-orlando-logos", mythos: "com-orlando-mythos" },
  brid: { label: "Bríd · Morrígan", logos: "com-brid-logos", mythos: "com-brid-mythos" },
  yin: { label: "Yin · Guanyin", logos: "com-yin-logos", mythos: "com-yin-mythos" },
  raquel: { label: "Raquel · Golem", logos: "com-raquel-logos", mythos: "com-raquel-mythos" },
  ze: { label: "Zé · Saci", logos: "com-ze-logos", mythos: "com-ze-mythos" },
  barbara: { label: "Dona Bárbara · Baba Yaga", logos: "com-barbara-logos", mythos: "com-barbara-mythos" },
  mano: { label: "Mano · Maui", logos: "com-mano-logos", mythos: "com-mano-mythos" },
  wa: { label: "Dona Wa · Nüwa", logos: "com-wa-logos", mythos: "com-wa-mythos" },
};

/** Acabamento dos números: metal, luz própria, sombra em volta, altura do relevo. */
export const FX_STYLE = {
  kombi: { sparkle: [0, 0, 0], label: [0.05, 0.42, 0.85, 1.0] },
  fenrir: { sparkle: [0, 0, 0], label: [0.1, 0.65, 0.8, 1.0] },
  borracha: { sparkle: [0, 0, 0], label: [0.05, 0.50, 0.90, 1.1] },
  pomo: { sparkle: [0, 0, 0], label: [0.1, 0.70, 0.90, 1.1] },
  ferrugem: { sparkle: [0, 0, 0], label: [0.05, 0.50, 0.90, 1.1] },
  lava: { sparkle: [0, 0, 0], label: [0.1, 0.70, 0.90, 1.1] },
  espelhos: { sparkle: [0, 0, 0], label: [0.05, 0.50, 0.90, 1.1] },
  seda: { sparkle: [0, 0, 0], label: [0.1, 0.70, 0.90, 1.1] },
  jornal: { sparkle: [0, 0, 0], label: [0.05, 0.50, 0.90, 1.1] },
  runas: { sparkle: [0, 0, 0], label: [0.1, 0.70, 0.90, 1.1] },
  grade: { sparkle: [0, 0, 0], label: [0.05, 0.50, 0.90, 1.1] },
  abismo: { sparkle: [0, 0, 0], label: [0.1, 0.70, 0.90, 1.1] },
  esmalte: { sparkle: [0, 0, 0], label: [0.05, 0.50, 0.90, 1.1] },
  brasa: { sparkle: [0, 0, 0], label: [0.1, 0.70, 0.90, 1.1] },
  porcelana: { sparkle: [0, 0, 0], label: [0.05, 0.50, 0.90, 1.1] },
  jade: { sparkle: [0, 0, 0], label: [0.1, 0.70, 0.90, 1.1] },
  circuito: { sparkle: [0, 0, 0], label: [0.05, 0.50, 0.90, 1.1] },
  nucleo: { sparkle: [0, 0, 0], label: [0.1, 0.70, 0.90, 1.1] },
  muro: { sparkle: [0, 0, 0], label: [0.05, 0.50, 0.90, 1.1] },
  la: { sparkle: [0, 0, 0], label: [0.1, 0.70, 0.90, 1.1] },
  bordado: { sparkle: [0, 0, 0], label: [0.05, 0.50, 0.90, 1.1] },
  casca_velha: { sparkle: [0, 0, 0], label: [0.1, 0.70, 0.90, 1.1] },
  container: { sparkle: [0, 0, 0], label: [0.05, 0.50, 0.90, 1.1] },
  mare: { sparkle: [0, 0, 0], label: [0.1, 0.70, 0.90, 1.1] },
  latao: { sparkle: [0, 0, 0], label: [0.05, 0.50, 0.90, 1.1] },
  ceu: { sparkle: [0, 0, 0], label: [0.1, 0.70, 0.90, 1.1] },
};

/** Raio da geometria do Dice So Nice por forma (corrigido quando o dado surge). */
export const SHAPE_RADIUS = { d4: 0.0366, d6: 0.0277, d8: 0.0308, d10: 0.0276, d12: 0.0281, d20: 0.0310 };

/** Aparência que o Dice So Nice deve usar para um dado do conjunto. */
export const look = (system) => ({ system, colorset: COLORSET, texture: "none", material: "auto", font: "auto" });
