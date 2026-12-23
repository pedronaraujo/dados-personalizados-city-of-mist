// Dados Personalizados de City of Mist — conjuntos animados para o Dice So Nice.

import { MODULE_ID, SYSTEMS, KITS, FACES, COLORSET, look } from "./sets.mjs";
import { prepareMaterial, injectShader, onSpawn } from "./shader.mjs";
import { correntes } from "./fenrir.mjs";
import { vestir } from "./casca.mjs";
import { PECAS } from "./pecas.mjs";
import { rodar, limparEfeitos, carregarImagem } from "./palco.mjs";
import { DistribuirDados, applyKit, removeKit } from "./app.mjs";

/** Pasta em que o módulo é servido (funciona qualquer que seja o nome da pasta). */
const ROOT = new URL("../", import.meta.url);
const RAIZ = ROOT.origin === window.location.origin ? ROOT.pathname.replace(/^\//, "") : ROOT.href;
const LOBO = new URL("assets/img/fenrir.webp", ROOT).href;
const GRUPO = "City of Mist · Personalizados";

/** d4, d10, d100 e d20 têm números próprios, ajustados à face real. */
const PASTA = { d4: "d4/", d10: "d10/", d100: "d10/", d20: "d20/" };
const pref = (k) => game.settings.get(MODULE_ID, k);

Hooks.once("init", () => {
  game.settings.registerMenu(MODULE_ID, "distribuir", { name: "COMDADOS.menu.name", label: "COMDADOS.menu.label", hint: "COMDADOS.menu.hint", icon: "fa-solid fa-dice", type: DistribuirDados, restricted: true });
  const reg = (k, o) => game.settings.register(MODULE_ID, k, { name: `COMDADOS.settings.${k}.name`, hint: `COMDADOS.settings.${k}.hint`, scope: "client", config: true, ...o });
  reg("efeitos", { type: Boolean, default: true });
  reg("telaCheia", { type: Boolean, default: true });
  reg("sons", { type: Boolean, default: true });
  reg("volume", { type: Number, default: 0.8, range: { min: 0, max: 1, step: 0.05 } });
  game.modules.get(MODULE_ID).api = { KITS, applyKit, removeKit, previa, abrir: () => new DistribuirDados().render(true) };
});

Hooks.once("diceSoNiceReady", (dice3d) => registrar(dice3d));

/** Registra os dados no Dice So Nice. */
export async function registrar(dice3d) {
  let DiceSystem;
  try { ({ DiceSystem } = await import(new URL(foundry.utils.getRoute("modules/dice-so-nice/api.js"), window.location.origin).href)); }
  catch (err) {
    console.error(`${MODULE_ID} | Dice So Nice sem api.js`, err);
    ui.notifications?.error(game.i18n.localize("COMDADOS.notify.updateDsn"), { permanent: true });
    return;
  }
  dice3d.addColorset({
    name: COLORSET, description: "COMDADOS.colorset", category: GRUPO, foreground: "#00000000", background: "#00000000",
    outline: "none", edge: "#00000000", texture: "none", material: "plastic", font: "Arial", visibility: "hidden",
  }, "default");
  for (const sys of SYSTEMS) {
    const s = new DiceSystem(sys.id, sys.name, "default", GRUPO);
    s.registerProcessMaterialCallback((type, material) => prepareMaterial(sys.fx, type, material));
    s.registerBeforeShaderCompileCallback((shader, material) => injectShader(shader, material));
    s.on(DiceSystem.DICE_EVENT_TYPE.SPAWN, ({ dice }) => nascer(dice, sys));
    dice3d.addSystem(s, "default");
    for (const [type, faces] of Object.entries(FACES)) {
      const sp = sys.special[type] ?? {};
      dice3d.addDicePreset({ type, system: sys.id, colorset: COLORSET, labels: faces.map((f) => `${RAIZ}assets/labels/${type === "d6" && sys.d6 ? sys.d6 : sys.labels}/${sp[f] ?? (PASTA[type] ?? "") + f}.webp`) });
    }
  }
  carregarImagem(LOBO).catch(() => {});
}

function nascer(dado, sys) {
  onSpawn(dado);
  // Os efeitos especiais do servidor e do jogador não entram nos dados dos conjuntos.
  if (Array.isArray(dado?.specialEffects)) dado.specialEffects = [];
  if (!(sys.correntes || sys.casca) || dado?.material?.userData?.drcFaces !== 6) return;
  try {
    for (const o of dado.children.filter((o) => o.comCorrente)) dado.remove(o);
    (sys.casca ? vestir(dado, sys.fx, PECAS[sys.fx]) : correntes(dado, 1, true)).un.uNasce.value = game.dice3d.uniforms.time.value;
  } catch (err) { console.error(`${MODULE_ID} | correntes`, err); }
}

// ---------------------------------------------------------------------------
// Rolagem

const autor = (msg, ctx) => msg?.author ?? ctx?.user ?? null;
const kitDe = (user) => KITS[user?.getFlag?.(MODULE_ID, "kit")] ?? null;

/**
 * Cópia da rolagem só para exibir, com um termo por d6: o primeiro é Logos, o segundo é Mythos.
 * O Dice So Nice escolhe o dado por termo, e um "2d6" sairia com dois dados iguais.
 */
export function rolagemDoConjunto(roll, kit) {
  const { Die, OperatorTerm } = foundry.dice.terms, terms = []; let n = 0;
  for (const term of roll.terms) {
    if (!(term instanceof Die) || term.faces !== 6 || !term.results?.length) { terms.push(term); continue; }
    term.results.forEach((r, i) => {
      if (i) terms.push(new OperatorTerm({ operator: "+" }));
      const d = Die.fromData({ ...term.toJSON(), number: 1, results: [foundry.utils.deepClone(r)] });
      d.options = { ...foundry.utils.deepClone(term.options ?? {}), appearance: look(n++ % 2 ? kit.mythos : kit.logos) };
      terms.push(d);
    });
  }
  if (!n) return null;
  const copia = Roll.fromTerms(terms, { ...roll.options });
  for (const k of ["ghost", "secret"]) if (roll[k]) copia[k] = true;
  return copia;
}

Hooks.on("diceSoNiceRollStart", (messageId, ctx) => {
  limparEfeitos();
  const kit = kitDe(autor(game.messages.get(messageId), ctx));
  // Parte sempre da rolagem original: o conjunto vale mais que os dados sorteados por outros módulos (Mist HUD).
  if (!kit || !messageId || !ctx?.roll?.terms) return;
  try { const copia = rolagemDoConjunto(ctx.roll, kit); if (copia) ctx.dsnRoll = copia; }
  catch (err) { console.error(`${MODULE_ID} | rolagem`, err); }
});

/** Os dois d6 de um teste, na ordem Logos e Mythos; nulo se a rolagem não for de 2d6. */
function parDeDados(roll) {
  const v = (roll?.dice ?? []).filter((d) => d.faces === 6).flatMap((d) => d.results.map((r) => r.result));
  return v.length === 2 ? v : null;
}
/** Total do teste com o Poder. O sistema City of Mist o mostra no cartão; numa rolagem comum, é o total dela. */
export function totalDoTeste(msg, roll) {
  const html = new DOMParser().parseFromString(msg?.content ?? "", "text/html").querySelector(".city-roll .roll-total")?.textContent;
  const n = parseInt(html?.trim() ?? "", 10);
  if (Number.isFinite(n)) return n;
  return roll.total + (roll.options?.modifiers ?? []).filter((m) => !m.strikeout).reduce((s, m) => s + (Number(m.amount) || 0), 0);
}
/** "critico" (6 e 6), "azar" (1 e 1), "sucesso" (10+), "falha" (6 ou menos) ou nulo (7 a 9). */
export function resultado(dados, total) {
  if (dados[0] === 6 && dados[1] === 6) return "critico";
  if (dados[0] === 1 && dados[1] === 1) return "azar";
  return total >= 10 ? "sucesso" : total <= 6 ? "falha" : null;
}

const valor = (m) => { const v = m.result ?? m.userData?.result ?? m.notation?.result; return typeof v === "object" ? v?.result ?? v?.value ?? null : v ?? null; };
function achar(sistema, numero) {
  const L = [];
  game.dice3d?.box?.diceScene?.scene?.traverse((o) => { if (o.isMesh && o.shape === "d6" && o.material?.userData?.system === sistema) L.push(o); });
  return L.filter((o) => valor(o) === numero).pop() ?? L.pop() ?? null;
}

async function animar(kit, tipo, dados) {
  if (!tipo || !kit.sons || !pref("efeitos")) return;
  const logos = achar(kit.logos, dados[0]), mythos = achar(kit.mythos, dados[1]);
  if (!logos || !mythos) return;
  limparEfeitos();
  if (await rodar(tipo, logos, mythos, { imagem: LOBO, telaCheia: pref("telaCheia") })) tocar(kit, tipo);
}

function tocar(kit, tipo) {
  if (!pref("sons")) return;
  foundry.audio.AudioHelper.play({ src: `${RAIZ}assets/sounds/${kit.sons}/${tipo}.ogg`, volume: pref("volume"), autoplay: true, loop: false }, false);
}

Hooks.on("diceSoNiceRollComplete", (messageId) => {
  const msg = game.messages.get(messageId), kit = kitDe(autor(msg));
  if (!kit) return;
  const roll = msg.rolls?.find(parDeDados);
  if (!roll) return;
  const dados = parDeDados(roll);
  animar(kit, resultado(dados, totalDoTeste(msg, roll)), dados).catch((err) => console.error(`${MODULE_ID} | efeito`, err));
});

/** Joga o conjunto só para quem pediu, já com o resultado escolhido. */
export async function previa(kitId, tipo) {
  const kit = KITS[kitId], dados = { sucesso: [5, 6], falha: [1, 3], critico: [6, 6], azar: [1, 1] }[tipo] ?? [4, 3];
  if (!game.dice3d) return ui.notifications.warn(game.i18n.localize("COMDADOS.notify.noDsn"));
  const roll = await new Roll("1d6 + 1d6").evaluate();
  roll.dice.forEach((d, i) => { d.results[0].result = dados[i]; d.options.appearance = look(i ? kit.mythos : kit.logos); });
  roll._total = dados[0] + dados[1];
  limparEfeitos();
  await game.dice3d.showForRoll(roll, game.user, false);
  await animar(kit, tipo, dados);
}
