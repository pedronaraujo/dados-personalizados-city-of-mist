// Motor das animações de tela cheia (WebGL2 próprio, por cima do Foundry).
/** Camada de tela cheia: fs recebe a cena (uCena), o tempo (e) e, se houver, uma ilustração (uLobo). */
export function criarTela(fs, w, h, imagem, transparente = false) {
  const cv = document.createElement("canvas"); cv.width = w; cv.height = h; const g = cv.getContext("webgl2", { preserveDrawingBuffer: true, alpha: true, premultipliedAlpha: true });
  if (!g) return null;
  const sh = (tp, s) => { const o = g.createShader(tp); g.shaderSource(o, s); g.compileShader(o); if (!g.getShaderParameter(o, g.COMPILE_STATUS)) console.error("rasgo", g.getShaderInfoLog(o)); return o; };
  const P = g.createProgram(); g.attachShader(P, sh(g.VERTEX_SHADER, "#version 300 es\nout vec2 vUv;void main(){vec2 p=vec2(gl_VertexID%2,gl_VertexID/2)*2.;vUv=p;gl_Position=vec4(p*2.-1.,0.,1.);}")); g.attachShader(P, sh(g.FRAGMENT_SHADER, fs)); g.linkProgram(P); g.useProgram(P);
  const tex = (un, img, mip) => { const T = g.createTexture(); g.activeTexture(g.TEXTURE0 + un); g.bindTexture(g.TEXTURE_2D, T); g.pixelStorei(g.UNPACK_FLIP_Y_WEBGL, true); if (img) g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, img); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE); if (mip) g.generateMipmap(g.TEXTURE_2D); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, mip ? g.LINEAR_MIPMAP_LINEAR : g.LINEAR); return T; };
  if (imagem) tex(1, imagem, true); tex(0); const L = (n) => g.getUniformLocation(P, n); g.uniform1i(L("uCena"), 0); g.uniform1i(L("uLobo"), 1); g.uniform1f(L("uAsp"), w / h); let transp = transparente;
  return { canvas: cv, get transparente() { return transp; }, set transparente(v) { transp = v; }, soltar() { g.getExtension("WEBGL_lose_context")?.loseContext(); cv.remove(); }, desenhar(e, cena) { g.uniform1f(L("uTransp"), transp ? 1 : 0); g.activeTexture(g.TEXTURE0); if (cena && !transp) g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, cena); g.uniform1f(L("e"), e); g.viewport(0, 0, w, h); g.drawArrays(g.TRIANGLES, 0, 3); } };
}
