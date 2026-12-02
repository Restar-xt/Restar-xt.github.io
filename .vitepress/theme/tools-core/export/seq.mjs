// CODE V (.seq) 导出器
import { convertConic } from "../optics/sag.mjs";
import { resolveZoomSurfaces } from "./zmx.mjs";
import { lookupGlass } from "../glass/match.mjs";

const fmt = (x) => {
  if (x === Infinity || x === -Infinity || !Number.isFinite(x)) return "1e20";
  return Number(x.toPrecision(12)).toString();
};

export function toSeq(sys, options = {}) {
  const surfaces = resolveZoomSurfaces(sys, options.zoomPositionIndex ?? 0);
  const convention = sys.asphereConvention || "STANDARD";
  const lines = [];

  lines.push("RDM; LEN");
  const title = (sys.meta?.title || sys.meta?.source || "Patent Lens").replace(/['"]/g, "");
  lines.push(`TITLE '${title}'`);

  if (sys.aperture?.type === "EPD" && Number.isFinite(sys.aperture.value)) {
    lines.push(`EPD ${fmt(sys.aperture.value)}`);
  } else if (Number.isFinite(sys.aperture?.value)) {
    lines.push(`FNO ${fmt(sys.aperture.value)}`);
  } else if (Number.isFinite(sys.patentSpec?.fno)) {
    lines.push(`FNO ${fmt(sys.patentSpec.fno)}`);
  }

  lines.push("DIM M");
  const waves = sys.wavelengths?.values || [0.5875618, 0.4861327, 0.6562725];
  lines.push(`WL ${waves.map((w) => (w * 1000).toFixed(1)).join(" ")}`);
  lines.push(`REF ${(sys.wavelengths?.primary ?? 0) + 1}`);

  const fields = sys.fields?.values?.length ? sys.fields.values : [0];
  if (sys.fields?.type === "IMAGE_HEIGHT") {
    lines.push(`YIM ${fields.join(" ")}`);
  } else {
    lines.push(`YAN ${fields.join(" ")}`);
  }

  const objDist = sys.object?.distance;
  lines.push(`SO 0.0 ${objDist === Infinity || !Number.isFinite(objDist) ? "1e20" : fmt(objDist)}`);

  surfaces.forEach((s) => {
    const rStr = s.radius === Infinity || s.radius === -Infinity || !Number.isFinite(s.radius) ? "0.0" : fmt(s.radius);
    const dStr = fmt(s.thickness ?? 0);
    let glassStr = "";
    const m = s.material;
    if (m?.kind === "MIRROR") {
      glassStr = " REFL";
    } else if (m?.kind === "CATALOG" && m.name) {
      const info = lookupGlass(m.name);
      if (info && info.maker !== "PLASTIC") {
        glassStr = ` ${info.name}_${info.maker}`;
      } else if (Number.isFinite(m.nd)) {
        const code = `${Math.round((m.nd - 1) * 1000).toString().padStart(3, "0")}.${Math.round((m.vd ?? 50) * 10).toString().padStart(3, "0")}`;
        glassStr = ` ${code}`;
      }
    } else if (m?.kind === "MODEL" && Number.isFinite(m.nd)) {
      const nCode = Math.round((m.nd - 1) * 1000).toString().padStart(3, "0");
      const vCode = Math.round((m.vd ?? 50) * 10).toString().padStart(3, "0");
      glassStr = ` ${nCode}.${vCode}`;
    }

    lines.push(`S ${rStr} ${dStr}${glassStr}`);
    if (s.isStop) lines.push("  STO");

    const conic = convertConic(s.conic ?? 0, convention);
    const hasCoeffs = s.type !== "STANDARD" && Object.values(s.coeffs || {}).some((v) => Number.isFinite(v) && v !== 0);
    if (Math.abs(conic) > 1e-15 || hasCoeffs) {
      lines.push(s.type === "ODDASPH" ? "  ASP; Y; K 0" : "  ASP");
      if (Math.abs(conic) > 1e-15) lines.push(`  K ${fmt(conic)}`);
      const letters = { 4: "A", 6: "B", 8: "C", 10: "D", 12: "E", 14: "F", 16: "G", 18: "H", 20: "J" };
      for (const [p, val] of Object.entries(s.coeffs || {})) {
        if (!Number.isFinite(val) || val === 0) continue;
        const lbl = letters[Number(p)];
        if (lbl) lines.push(`  ${lbl} ${val.toExponential(10)}`);
      }
    }
    if (Number.isFinite(s.semiDiameter) && s.semiDiameter > 0) {
      lines.push(`  CIR ${fmt(s.semiDiameter)}`);
    }
  });

  lines.push("SI 0.0 0.0");
  lines.push("GO");
  return `${lines.join("\n")}\n`;
}
