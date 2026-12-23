// Interface do GM: escolhe o conjunto de dados de cada usuário.

import { MODULE_ID, KITS, look } from "./sets.mjs";

const DSN = "dice-so-nice";
const { ApplicationV2, HandlebarsApplicationMixin } = foundry.applications.api;

/** Tudo o que o conjunto substitui nas configurações do Dice So Nice do usuário. */
const USER_KEYS = ["appearance", "roleAppearance", "sfxList", "saved"];
const ACTOR_KEYS = ["appearance", "roleAppearance"];
const clone = (v) => (v == null ? null : foundry.utils.deepClone(v));

/** Troca o valor inteiro (gravar por cima só mesclaria com o que já existe). */
async function replaceFlag(doc, scope, key, value) {
  if (doc.getFlag(scope, key) !== undefined) await doc.unsetFlag(scope, key);
  if (value != null) await doc.setFlag(scope, key, value);
}

/**
 * Personagens do jogador que têm dados próprios no Dice So Nice (eles valeriam mais que o conjunto).
 * Um personagem dividido com outro jogador só entra se for o personagem principal deste usuário.
 */
function customizedActors(user) {
  if (user.isGM) return [];
  const players = game.users.contents.filter((u) => !u.isGM && u.id !== user.id);
  const owns = (actor, u) => actor.ownership?.[u.id] === 3;
  return game.actors.contents.filter((a) => ACTOR_KEYS.some((k) => a.getFlag(DSN, k) !== undefined)
    && (a.id === user.character?.id || (owns(a, user) && !players.some((u) => owns(a, u)))));
}

/** Avisa os outros navegadores, como o próprio Dice So Nice faz quando alguém salva os dados. */
function refreshDsn(user) {
  try {
    game.socket?.emit(`module.${DSN}`, { type: "update", user: user.id });
    game.dice3d?.DiceFactory?.preloadPresets?.(false, user.id);
  } catch (err) { console.warn(`${MODULE_ID} | aviso ao Dice So Nice`, err); }
}

// Uma troca de cada vez: cada uma grava várias configurações em sequência.
let queue = Promise.resolve();
const inTurn = (fn) => (queue = queue.catch(() => {}).then(fn));

/**
 * Aplica um conjunto no lugar de tudo o que o usuário tinha no Dice So Nice.
 * Nas rolagens de 2d6 quem separa Logos e Mythos é o main.mjs, a partir deste conjunto.
 */
export const applyKit = (user, kitId) => inTurn(async () => {
  const kit = KITS[kitId];
  if (!kit) throw new Error(`Conjunto desconhecido: ${kitId}`);

  // Guarda o que havia antes, uma única vez, para poder voltar.
  const backup = clone(user.getFlag(MODULE_ID, "backup")) ?? {};
  for (const key of USER_KEYS) if (!(key in backup)) backup[key] = clone(user.getFlag(DSN, key));
  backup.actors ??= {};
  const actors = customizedActors(user);
  for (const actor of actors) {
    backup.actors[actor.id] ??= Object.fromEntries(ACTOR_KEYS.map((k) => [k, clone(actor.getFlag(DSN, k))]));
  }
  await user.setFlag(MODULE_ID, "backup", backup);

  // Sai tudo o que estava configurado: dados por tipo, papéis e efeitos especiais.
  // As linhas "para todos" do mestre ficam, porque valem para quem não tem conjunto.
  const old = user.getFlag(DSN, "sfxList");
  const shared = user.isGM && Array.isArray(old) ? clone(old).filter((l) => l?.options?.isGlobal) : [];
  await replaceFlag(user, DSN, "appearance", { global: look(kit.logos), d6: look(kit.logos) });
  await replaceFlag(user, DSN, "roleAppearance", null);
  await replaceFlag(user, DSN, "sfxList", shared);
  // Sem esta marca o Dice So Nice ignora a lista de efeitos e usa a padrão.
  await replaceFlag(user, DSN, "saved", { appearance: true, sfx: true });
  for (const actor of actors) for (const key of ACTOR_KEYS) await replaceFlag(actor, DSN, key, null);
  await user.setFlag(MODULE_ID, "kit", kitId);
  refreshDsn(user);
});

/** Devolve os dados e os efeitos que o usuário tinha antes do conjunto. */
export const removeKit = (user) => inTurn(async () => {
  const backup = clone(user.getFlag(MODULE_ID, "backup"));
  if (backup) {
    for (const key of USER_KEYS) if (key in backup) await replaceFlag(user, DSN, key, backup[key]);
    for (const [id, flags] of Object.entries(backup.actors ?? {})) {
      const actor = game.actors.get(id);
      if (actor) for (const key of ACTOR_KEYS) await replaceFlag(actor, DSN, key, flags?.[key]);
    }
  }
  await replaceFlag(user, MODULE_ID, "kit", null);
  await replaceFlag(user, MODULE_ID, "backup", null);
  refreshDsn(user);
});

export class DistribuirDados extends HandlebarsApplicationMixin(ApplicationV2) {
  static DEFAULT_OPTIONS = {
    id: "com-dice-assignment",
    classes: ["com-dice-app"],
    tag: "div",
    window: { title: "COMDADOS.app.title", icon: "fa-solid fa-dice-d20", resizable: true },
    position: { width: 640, height: "auto" },
    actions: {
      preview: DistribuirDados.#onPreview,
      remove: DistribuirDados.#onRemove,
      reapply: DistribuirDados.#onReapply,
    },
  };

  static PARTS = {
    body: { template: `modules/${MODULE_ID}/templates/assignment.hbs` },
  };

  async _prepareContext() {
    const kits = Object.entries(KITS).map(([id, k]) => ({ id, label: k.label }));
    const users = game.users.contents
      .sort((a, b) => (a.isGM - b.isGM) || a.name.localeCompare(b.name))
      .map((u) => {
        const current = u.getFlag(MODULE_ID, "kit") ?? "";
        return {
          id: u.id,
          name: u.name,
          avatar: u.avatar,
          color: u.color?.css ?? "#888",
          role: u.isGM ? game.i18n.localize("COMDADOS.app.gm") : game.i18n.localize("COMDADOS.app.player"),
          active: u.active,
          current,
          options: kits.map((k) => ({ ...k, selected: k.id === current })),
        };
      });
    return { users, kits, anyKit: users.some((u) => u.current) };
  }

  _onRender(context, options) {
    super._onRender?.(context, options);
    for (const select of this.element.querySelectorAll("select[data-user]")) {
      select.addEventListener("change", async (ev) => {
        const user = game.users.get(ev.currentTarget.dataset.user);
        const kitId = ev.currentTarget.value;
        try {
          if (kitId) await applyKit(user, kitId);
          else await removeKit(user);
          ui.notifications.info(game.i18n.format(kitId ? "COMDADOS.notify.applied" : "COMDADOS.notify.removed",
            { user: user.name, kit: KITS[kitId]?.label ?? "" }));
        } catch (err) {
          console.error(err);
          ui.notifications.error(err.message);
        }
        this.render();
      });
    }
  }

  static #onPreview(_event, target) {
    game.modules.get(MODULE_ID).api.previa(target.dataset.kit, target.dataset.tipo);
  }

  /** Reaplica o conjunto já escolhido (de um usuário ou, sem data-user, de todos). */
  static async #onReapply(_event, target) {
    const chosen = target.dataset.user ? [game.users.get(target.dataset.user)] : game.users.contents;
    const users = chosen.filter((u) => KITS[u?.getFlag(MODULE_ID, "kit")]);
    target.disabled = true;
    try {
      for (const user of users) await applyKit(user, user.getFlag(MODULE_ID, "kit"));
      ui.notifications.info(game.i18n.format("COMDADOS.notify.reapplied", { users: users.map((u) => u.name).join(", ") }));
    } catch (err) {
      console.error(err);
      ui.notifications.error(err.message);
    }
    this.render();
  }

  static async #onRemove(_event, target) {
    const user = game.users.get(target.dataset.user);
    await removeKit(user);
    ui.notifications.info(game.i18n.format("COMDADOS.notify.removed", { user: user.name }));
    this.render();
  }
}
