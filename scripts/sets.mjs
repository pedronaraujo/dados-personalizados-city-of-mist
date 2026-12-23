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
 * fx: visual (chave em GLSL); labels: pasta dos números; correntes: o d6 nasce acorrentado.
 */
export const SYSTEMS = [
  { id: "com-logos", name: "Logos · Kombi Flor de Lótus", fx: "kombi", labels: "logos", special: {} },
  { id: "com-mythos", name: "Mythos · Fenrir Acorrentado", fx: "fenrir", labels: "mythos", special: {}, correntes: true },
];

/**
 * Conjuntos que o mestre distribui. Cada 2d6 vira um dado de Logos e um de Mythos.
 * sons: pasta em assets/sounds.
 */
export const KITS = {
  fenrir: { label: "Flor de Lótus e Fenrir", logos: "com-logos", mythos: "com-mythos", sons: "fenrir" },
};

/** Acabamento dos números: metal, luz própria, sombra em volta, altura do relevo. */
export const FX_STYLE = {
  kombi: { sparkle: [0, 0, 0], label: [0.05, 0.42, 0.85, 1.0] },
  fenrir: { sparkle: [0, 0, 0], label: [0.1, 0.65, 0.8, 1.0] },
};

/** Raio da geometria do Dice So Nice por forma (corrigido quando o dado surge). */
export const SHAPE_RADIUS = { d4: 0.0366, d6: 0.0277, d8: 0.0308, d10: 0.0276, d12: 0.0281, d20: 0.0310 };

/** Aparência que o Dice So Nice deve usar para um dado do conjunto. */
export const look = (system) => ({ system, colorset: COLORSET, texture: "none", material: "auto", font: "auto" });
