// Palco dos efeitos: leva a coreografia de cada conjunto até os dados que estão na mesa.

import { kitFrom } from "./three.mjs";
import { ownMaterial, newCrit } from "./shader.mjs";
import * as fenrir from "./fenrir.mjs";
import { criarTela } from "./tela.mjs";
import { FS_RASGO, DUR_RASGO } from "./rasgo.mjs";
import { FS_CORRENTES, DUR_CORRENTES } from "./correntes-tela.mjs";

/** Animações de tela cheia por resultado. */
const TELAS = { critico: { fs: FS_RASGO, dur: DUR_RASGO }, azar: { fs: FS_CORRENTES, dur: DUR_CORRENTES } };

const ATIVOS = new Set();
/** Limpa o que os efeitos deixaram na mesa (chamado quando começa outra rolagem). */
export function limparEfeitos() { for (const c of [...ATIVOS]) c(); }

const IMAGENS = {};
/** Carrega a arte do lobo antes da primeira rolagem. */
export function carregarImagem(url) {
  return (IMAGENS[url] ??= (async () => { const i = new Image(); i.src = url; await i.decode(); return i; })().catch((err) => { delete IMAGENS[url]; throw err; }));
}
/** Textura criada com o construtor da textura dos próprios dados. */
function textura(mesh, img) {
  const T = mesh.material.map.constructor, t = new T(img);
  t.image = img; t.format = 1023; t.type = 1009; t.colorSpace = ""; t.flipY = true;
  t.generateMipmaps = true; t.minFilter = 1008; t.magFilter = 1006; t.needsUpdate = true;
  return t;
}

/** Roda a cada quadro, depois de o Foundry e o Dice So Nice terem desenhado. */
function aCadaQuadro(fn) {
  const tk = canvas?.app?.ticker;
  if (tk) { tk.add(fn, undefined, -100); return () => tk.remove(fn); }
  let vivo = true; const f = () => { if (vivo) { fn(); requestAnimationFrame(f); } }; requestAnimationFrame(f);
  return () => { vivo = false; };
}

/** Segura o "esconder os dados" do Dice So Nice até o efeito acabar. Devolve quem solta. */
function segurarDados() {
  const d = game.dice3d;
  if (typeof d?._afterShow !== "function" || !("timeoutHandle" in d)) return () => {};
  const parar = () => { if (d.timeoutHandle) clearTimeout(d.timeoutHandle); };
  parar(); const t = setTimeout(parar, 120);           // o relógio pode ser ligado logo depois do aviso
  return (religar) => { clearTimeout(t); if (religar) try { d._afterShow(); } catch (err) { console.warn(err); } };
}

/**
 * Anima um resultado. tipo: "sucesso", "falha", "critico" (6 e 6) ou "azar" (1 e 1); logos e mythos: os dois d6 na cena.
 * Devolve a função que desfaz tudo.
 */
export async function rodar(tipo, logos, mythos, { imagem, telaCheia = true } = {}) {
  const box = game.dice3d?.box, scene = box?.diceScene?.scene, camera = box?.diceScene?.camera;
  if (!scene || !camera || !logos?.parent || !mythos?.parent) return null;
  const soltarDados = segurarDados();
  const presos = tipo === "falha" || tipo === "azar";
  const img = presos ? null : await carregarImagem(imagem).catch((err) => { console.error(err); return null; });
  if (!logos.parent || !mythos.parent || (tipo === "sucesso" && !img)) { soltarDados(true); return null; }

  const K = kitFrom(mythos), agora = () => game.dice3d.uniforms.time.value, t0 = agora();
  const lo = { d: logos, k: 1, mat: ownMaterial(logos) }, my = { d: mythos, k: 1, mat: ownMaterial(mythos) };
  if (!lo.mat || !my.mat) { soltarDados(true); return null; }

  // S: raio do dado na mesa, na mesma medida em que os efeitos foram desenhados.
  const ud = my.mat.userData, w = ud.drcNp.value >= 6 ? ud.drcPlanes.value[0].w : .605;
  const S = (1 / ud.drcScale.value) * mythos.getWorldScale(new K.Vec3()).x * (w / .605) / .954;
  const LP = logos.getWorldPosition(new K.Vec3()), MP = mythos.getWorldPosition(new K.Vec3());
  const LQ = logos.getWorldQuaternion(new K.Quat()), MQ = mythos.getWorldQuaternion(new K.Quat());
  const up = new K.Vec3(0, 1, 0), camQ = camera.getWorldQuaternion(new K.Quat());
  const antes = [logos, mythos].map((o) => [o, o.position.clone(), o.quaternion.clone(), o.scale.clone()]);

  const objs = [], por = (o) => { scene.add(o); objs.push(o); o.visible = false; return o; };
  const nasceu = my.el = mythos.children.find((o) => o.comCorrente) ?? null;
  my.el ??= fenrir.correntes(mythos, 1, true);
  my.el.visible = true;
  const cx = { lo, my };
  let tex = null, rasgo = null, camada = null;

  if (tipo === "sucesso") {
    tex = textura(mythos, img); cx.fen = por(fenrir.espirito(mythos, tex));
    // O lobo salta para o lado com espaço; de preferência, para longe do dado de Logos.
    const p = MP.clone().project(camera), r = MP.clone().addScaledVector(new K.Vec3(1, 0, 0).applyQuaternion(camQ), S).project(camera), raio = Math.abs(r.x - p.x) || .05;
    const dir = (1 - p.x) / raio, esq = (1 + p.x) / raio, longe = LP.clone().project(camera).x <= p.x ? 1 : -1;
    cx.lado = (longe > 0 ? dir : esq) >= 4.6 ? longe : (dir >= esq ? 1 : -1);
    if (p.y > .30) cx.inclina = -.60;                    // perto do topo da tela, ele salta para baixo
  }
  if (!TELAS[tipo]) cx.tr = por(fenrir.tranco(mythos));
  if (presos) {
    cx.c1 = por(fenrir.cinta(mythos)); cx.c2 = por(fenrir.cinta(mythos));
    cx.c1.un.uAlto.value = .24; cx.c1.un.uIncl.value = .10; cx.c2.un.uAlto.value = -.16; cx.c2.un.uIncl.value = -.12; cx.c2.un.uFase.value = 2;
    lo.el = fenrir.correntes(logos, 0, false); lo.el.visible = false;
  }

  // Encontro dos dados na falha: meio do caminho, com as faces alinhadas.
  const eixo = MP.clone().sub(LP); eixo.y = 0;
  if (eixo.length() < S * .2) eixo.set(1, 0, 0).applyQuaternion(camQ).setY(0);
  eixo.normalize();
  const meio = LP.clone().add(MP).multiplyScalar(.5), LF = meio.clone().addScaledVector(eixo, -.655 * S), MF = meio.clone().addScaledVector(eixo, .655 * S);
  LF.y = LP.y; MF.y = MP.y;
  const alinhar = (q, m) => {
    let n = null; for (const p of m.userData.drcPlanes.value.slice(0, 6)) { const v = new K.Vec3(p.x, p.y, p.z).applyQuaternion(q); if (!n || Math.abs(v.y) < Math.abs(n.y)) n = v; }
    let a = Math.atan2(n.z, n.x) - Math.atan2(eixo.z, eixo.x); a -= Math.round(a / (Math.PI / 2)) * Math.PI / 2;
    return new K.Quat().setFromAxisAngle(up, a).multiply(q);
  };
  const LQF = alinhar(LQ, lo.mat), MQF = alinhar(MQ, my.mat);

  const colocar = (o, p, q) => {
    const inv = new K.Quat(); o.parent.getWorldQuaternion(inv).invert();
    o.position.copy(o.parent.worldToLocal(p.clone())); o.quaternion.copy(inv.multiply(q));
  };
  const plano = (o, p, lado = 1) => { o.quaternion.copy(camQ); o.scale.set(S * o.raio * lado, S * o.raio, S * o.raio); o.position.copy(p); o.visible = true; };

  const dur = TELAS[tipo]?.dur ?? fenrir.DUR[tipo];
  let fim = false, pronto = false, parar = null;

  function quadro() {
    if (fim) return;
    if (!logos.parent || !mythos.parent) return desfazer();   // os dados saíram da mesa
    const e = agora() - t0;
    if (pronto) return;
    fenrir[tipo](cx, e);
    if (presos) {
      const j = cx.junta, g = Math.min(1, Math.max(0, cx.giro));
      colocar(logos, LP.clone().lerp(LF, j), LQ.clone().slerp(LQF, g)); colocar(mythos, MP.clone().lerp(MF, j), MQ.clone().slerp(MQF, g));
      const a = mythos.getWorldPosition(new K.Vec3()), b = logos.getWorldPosition(new K.Vec3());
      for (const c of [cx.c1, cx.c2]) { c.un.uA.value.copy(a); c.un.uB.value.copy(b); c.un.uS.value = S; }
      if (cx.tr) plano(cx.tr, a.lerp(b, .5));
    } else if (tipo === "sucesso") {
      colocar(mythos, MP.clone().add(new K.Vec3(my.sx * S * 8, 0, my.sz * S * 8)), MQ);
      antes.forEach(([o, , , s], i) => o.scale.copy(s).multiplyScalar(i ? my.k : lo.k));
      plano(cx.fen, MP, cx.lado); plano(cx.tr, MP);
    }
    my.el.un.uCima.value.copy(up).applyQuaternion(my.el.getWorldQuaternion(new K.Quat()).invert());
    if (rasgo) pintarTela(e);
    if (e >= dur) encerrar();
  }

  /** Fim da animação: some o que é passageiro; correntes soltas ou presas ficam até a próxima rolagem. */
  function encerrar() {
    pronto = true;
    if (cx.fen) cx.fen.visible = false; if (cx.tr) cx.tr.visible = false;
    if (!presos) my.el.visible = false;
    fecharTela(); soltarDados(true);
  }

  // ---- 6 e 6: camada de tela cheia
  let foto = null, ctx = null, opaco = "";
  const telaDados = box.renderer?.domElement;
  function abrirTela() {
    const k = Math.min(1, 1080 / window.innerHeight), W = Math.round(window.innerWidth * k), H = Math.round(window.innerHeight * k);
    rasgo = criarTela(TELAS[tipo].fs, W, H, img);
    if (!rasgo) return;
    camada = rasgo.canvas; camada.id = "com-rasgo";
    // Por cima do mapa e dos dados, por baixo da interface do Foundry.
    const zi = parseInt(getComputedStyle(document.getElementById("interface") ?? document.body).zIndex);
    Object.assign(camada.style, { position: "fixed", inset: "0", width: "100vw", height: "100vh", pointerEvents: "none", zIndex: String(Number.isFinite(zi) ? Math.max(1, zi - 1) : 29) });
    foto = document.createElement("canvas"); foto.width = W; foto.height = H; ctx = foto.getContext("2d");
    opaco = telaDados?.style.opacity ?? "";
  }
  /** Copia o mapa e os dados deste quadro. Falso se o navegador não deixar ler as imagens. */
  function fotografar() {
    const mapa = document.getElementById("board") ?? canvas?.app?.canvas ?? canvas?.app?.view;
    if (!mapa?.width || !telaDados?.width) return false;
    const W = foto.width, H = foto.height, kx = W / window.innerWidth, ky = H / window.innerHeight;
    ctx.fillStyle = "#0b0b10"; ctx.fillRect(0, 0, W, H);
    ctx.drawImage(mapa, 0, 0, W, H);
    if (camada.isConnected || temDados()) { const r = telaDados.getBoundingClientRect(); ctx.drawImage(telaDados, r.left * kx, r.top * ky, r.width * kx, r.height * ky); return true; }
    return false;
  }
  /** Os dados aparecem mesmo na cópia? Senão, a camada fica transparente e eles continuam por baixo. */
  function temDados() {
    const c = document.createElement("canvas"); c.width = 64; c.height = 36; const g = c.getContext("2d", { willReadFrequently: true });
    g.drawImage(telaDados, 0, 0, 64, 36); const d = g.getImageData(0, 0, 64, 36).data;
    for (let i = 3; i < d.length; i += 4) if (d[i] > 40) return true;
    return false;
  }
  function pintarTela(e) {
    if (!rasgo.transparente) {
      try { if (!fotografar()) rasgo.transparente = true; } catch { rasgo.transparente = true; }
    }
    try { rasgo.desenhar(e, foto); } catch { rasgo.transparente = true; rasgo.desenhar(e); }
    if (!camada.isConnected) document.body.appendChild(camada);
    if (telaDados) telaDados.style.opacity = rasgo.transparente ? opaco : "0";
  }
  function fecharTela() {
    if (!rasgo) return;
    if (telaDados) telaDados.style.opacity = opaco;
    rasgo.soltar(); rasgo = null;
  }

  function desfazer() {
    if (fim) return;
    fim = true; ATIVOS.delete(desfazer); parar?.();
    fecharTela(); soltarDados(false);
    for (const o of objs) { o.parent?.remove(o); o.material.dispose?.(); }
    if (lo.el) { logos.remove(lo.el); lo.el.material.dispose?.(); }
    if (!nasceu) { mythos.remove(my.el); my.el.material.dispose?.(); }
    else { my.el.visible = true; const U = my.el.un; U.uQ.value = -1; U.uTreme.value = U.uCalor.value = U.uSome.value = 0; U.uVerde.value = 1; }
    tex?.dispose?.();
    const zero = newCrit();
    for (const q of [lo, my]) for (const [n, v] of Object.entries(q.mat.userData.drcCrit)) if (typeof v.value === "number") v.value = zero[n].value;
    for (const [o, p, q, s] of antes) if (o.parent) { o.position.copy(p); o.quaternion.copy(q); o.scale.copy(s); }
  }

  ATIVOS.add(desfazer);
  if (TELAS[tipo] && telaCheia && (img || presos)) abrirTela();
  try { quadro(); } catch (err) { desfazer(); throw err; }
  parar = aCadaQuadro(() => { try { quadro(); } catch (err) { console.error("Dados de City of Mist | efeito", err); desfazer(); } });
  return desfazer;
}
