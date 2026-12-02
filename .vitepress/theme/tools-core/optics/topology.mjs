import { isGlass } from "../lens/schema.mjs";

// A stop on a glass exit is a physical interface, not an air dummy.
export function isVirtualSurface(surfaces, i) {
  const s = surfaces[i];
  if (!s || s.material?.kind === "MIRROR" || isGlass(s.material)) return false;
  if (i > 0 && isGlass(surfaces[i - 1].material)) return false;
  return !!s.isStop || (!Number.isFinite(s.radius) && !Object.values(s.coeffs || {}).some(Boolean));
}

export function identifyElements(surfaces) {
  const elements = [];
  for (let i = 0; i < surfaces.length; i++) {
    if (surfaces[i].material?.kind === "MIRROR") {
      elements.push({ kind: "mirror", indices: [i] });
    } else if (isGlass(surfaces[i].material)) {
      const indices = [i];
      while (i + 1 < surfaces.length) {
        if (isGlass(surfaces[i].material)) indices.push(++i);
        else if (surfaces[i].material?.kind === "AIR" && surfaces[i].thickness === 0
          && isGlass(surfaces[i + 1].material)) indices.push(++i);
        else break;
      }
      elements.push({ kind: indices.length > 2 ? "cemented" : "singlet", indices });
    }
  }
  return elements;
}
