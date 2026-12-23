// Peças do three.js tiradas dos próprios dados: o Dice So Nice não expõe a biblioteca.

const DOUBLE_SIDE = 2;

/** Peças do three.js tiradas dos próprios dados do Dice So Nice. */
export function kitFrom(mesh) {
  return {
    Mesh: mesh.constructor, Geometry: mesh.geometry.constructor, Attribute: mesh.geometry.attributes.position.constructor,
    Material: mesh.material.constructor, Vec3: mesh.position.constructor, Quat: mesh.quaternion.constructor, Mat4: mesh.matrix.constructor,
  };
}

function attr(K, array, size) {
  const a = new K.Attribute(array, size);
  if (a.itemSize !== size) { a.array = array; a.itemSize = size; a.count = array.length / size; }
  return a;
}

export function planeGeo(K) {
  const g = new K.Geometry();
  g.setAttribute("position", attr(K, new Float32Array([-.5, -.5, 0, .5, -.5, 0, .5, .5, 0, -.5, .5, 0]), 3));
  g.setAttribute("normal", attr(K, new Float32Array([0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1]), 3));
  g.setAttribute("uv", attr(K, new Float32Array([0, 0, 1, 0, 1, 1, 0, 1]), 2));
  g.setIndex([0, 1, 2, 0, 2, 3]);
  return g;
}

/** Material com shader próprio, criado a partir do material dos dados. Saída com alfa pré-multiplicado. */
export function shaderMat(K, key, vs, fs, uniforms, opts = {}) {
  const m = new K.Material();
  m.onBeforeCompile = (sh) => { Object.assign(sh.uniforms, uniforms); sh.vertexShader = vs; sh.fragmentShader = fs; };
  m.customProgramCacheKey = () => `com-fx-${key}`;
  m.transparent = true;
  m.premultipliedAlpha = true;
  m.depthWrite = false;
  m.depthTest = !!opts.depthTest;
  m.side = DOUBLE_SIDE;
  m.toneMapped = false;
  m.mixer = { update() {} };
  return m;
}
