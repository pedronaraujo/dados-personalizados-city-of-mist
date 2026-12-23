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
 * fx: visual (chave em GLSL); labels: pasta dos números; d6: pasta própria do d6; correntes: o d6 nasce acorrentado.
 */
export const SYSTEMS = [
  { id: "com-logos", name: "Logos · Kombi Flor de Lótus", fx: "kombi", labels: "logos", special: {} },
  { id: "com-mythos", name: "Mythos · Fenrir Acorrentado", fx: "fenrir", labels: "mythos", special: {}, correntes: true },
  { id: "com-jess-logos", name: "Logos · Moto de Entrega", fx: "moto", labels: "logos", d6: "moto", special: {} },
  { id: "com-jess-mythos", name: "Mythos · Maçã Dourada", fx: "maca", labels: "mythos", d6: "maca", special: {} },
  { id: "com-tiao-logos", name: "Logos · Luva de Vale-Tudo", fx: "luva", labels: "logos", d6: "luva", special: {} },
  { id: "com-tiao-mythos", name: "Mythos · Facão em Brasa", fx: "facao", labels: "mythos", d6: "facao", special: {} },
  { id: "com-nanci-logos", name: "Logos · Taça da Festa", fx: "taca", labels: "logos", d6: "taca", special: {} },
  { id: "com-nanci-mythos", name: "Mythos · Teia de Ouro", fx: "teia", labels: "mythos", d6: "teia", special: {} },
  { id: "com-miro-logos", name: "Logos · O Arquivo", fx: "arquivo", labels: "logos", d6: "arquivo", special: {} },
  { id: "com-miro-mythos", name: "Mythos · O Poço", fx: "poco", labels: "mythos", d6: "poco", special: {} },
  { id: "com-orlando-logos", name: "Logos · Microfone do Bar", fx: "microfone", labels: "logos", d6: "microfone", special: {} },
  { id: "com-orlando-mythos", name: "Mythos · Lira", fx: "lira", labels: "mythos", d6: "lira", special: {} },
  { id: "com-brid-logos", name: "Logos · Máquina de Escrever", fx: "maquina", labels: "logos", d6: "maquina", special: {} },
  { id: "com-brid-mythos", name: "Mythos · O Corvo", fx: "corvo", labels: "mythos", d6: "corvo", special: {} },
  { id: "com-yin-logos", name: "Logos · Ambulância", fx: "ambulancia", labels: "logos", d6: "ambulancia", special: {} },
  { id: "com-yin-mythos", name: "Mythos · Mil Braços", fx: "lotus", labels: "mythos", d6: "lotus", special: {} },
  { id: "com-raquel-logos", name: "Logos · Robô de Carga", fx: "robo", labels: "logos", d6: "robo", special: {} },
  { id: "com-raquel-mythos", name: "Mythos · O Golem", fx: "golem", labels: "mythos", d6: "golem", special: {} },
  { id: "com-ze-logos", name: "Logos · Lata de Spray", fx: "spray", labels: "logos", d6: "spray", special: {} },
  { id: "com-ze-mythos", name: "Mythos · Redemoinho", fx: "redemoinho", labels: "mythos", d6: "redemoinho", special: {} },
  { id: "com-barbara-logos", name: "Logos · O Sobrado", fx: "sobrado", labels: "logos", d6: "sobrado", special: {} },
  { id: "com-barbara-mythos", name: "Mythos · Casa de Pés de Galinha", fx: "isba", labels: "mythos", d6: "isba", special: {} },
  { id: "com-mano-logos", name: "Logos · O Porto", fx: "porto", labels: "logos", d6: "porto", special: {} },
  { id: "com-mano-mythos", name: "Mythos · Anzol Encantado", fx: "anzol", labels: "mythos", d6: "anzol", special: {} },
  { id: "com-wa-logos", name: "Logos · Rádio Antigo", fx: "radio", labels: "logos", d6: "radio", special: {} },
  { id: "com-wa-mythos", name: "Mythos · Cinco Pedras", fx: "ceu", labels: "mythos", d6: "ceu", special: {} },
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
  moto: { sparkle: [0, 0, 0], label: [0.05, 0.42, 0.85, 1.0] },
  maca: { sparkle: [0, 0, 0], label: [0.1, 0.60, 0.85, 1.0] },
  luva: { sparkle: [0, 0, 0], label: [0.05, 0.42, 0.85, 1.0] },
  facao: { sparkle: [0, 0, 0], label: [0.1, 0.60, 0.85, 1.0] },
  taca: { sparkle: [0, 0, 0], label: [0.05, 0.42, 0.85, 1.0] },
  teia: { sparkle: [0, 0, 0], label: [0.1, 0.60, 0.85, 1.0] },
  arquivo: { sparkle: [0, 0, 0], label: [0.05, 0.42, 0.85, 1.0] },
  poco: { sparkle: [0, 0, 0], label: [0.1, 0.60, 0.85, 1.0] },
  microfone: { sparkle: [0, 0, 0], label: [0.05, 0.42, 0.85, 1.0] },
  lira: { sparkle: [0, 0, 0], label: [0.1, 0.60, 0.85, 1.0] },
  maquina: { sparkle: [0, 0, 0], label: [0.05, 0.42, 0.85, 1.0] },
  corvo: { sparkle: [0, 0, 0], label: [0.1, 0.60, 0.85, 1.0] },
  ambulancia: { sparkle: [0, 0, 0], label: [0.05, 0.42, 0.85, 1.0] },
  lotus: { sparkle: [0, 0, 0], label: [0.1, 0.60, 0.85, 1.0] },
  robo: { sparkle: [0, 0, 0], label: [0.05, 0.42, 0.85, 1.0] },
  golem: { sparkle: [0, 0, 0], label: [0.1, 0.60, 0.85, 1.0] },
  spray: { sparkle: [0, 0, 0], label: [0.05, 0.42, 0.85, 1.0] },
  redemoinho: { sparkle: [0, 0, 0], label: [0.1, 0.60, 0.85, 1.0] },
  sobrado: { sparkle: [0, 0, 0], label: [0.05, 0.42, 0.85, 1.0] },
  isba: { sparkle: [0, 0, 0], label: [0.1, 0.60, 0.85, 1.0] },
  porto: { sparkle: [0, 0, 0], label: [0.05, 0.42, 0.85, 1.0] },
  anzol: { sparkle: [0, 0, 0], label: [0.1, 0.60, 0.85, 1.0] },
  radio: { sparkle: [0, 0, 0], label: [0.05, 0.42, 0.85, 1.0] },
  ceu: { sparkle: [0, 0, 0], label: [0.1, 0.60, 0.85, 1.0] },
};

/** Raio da geometria do Dice So Nice por forma (corrigido quando o dado surge). */
export const SHAPE_RADIUS = { d4: 0.0366, d6: 0.0277, d8: 0.0308, d10: 0.0276, d12: 0.0281, d20: 0.0310 };

/** Aparência que o Dice So Nice deve usar para um dado do conjunto. */
export const look = (system) => ({ system, colorset: COLORSET, texture: "none", material: "auto", font: "auto" });
