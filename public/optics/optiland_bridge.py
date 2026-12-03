"""LensSystem -> Optiland 0.6.0. Shared by browser Python and native regression tests.

No optimization, image solve or inferred physical aperture is applied.
Only the primary wavelength and meridional pupil samples are traced.
"""
import json
import math
from importlib.metadata import version

import numpy as np
from optiland.optic import Optic
from optiland.materials import IdealMaterial, AbbeMaterial
from optiland.physical_apertures import RadialAperture


def number(value, label, infinite=False):
    try:
        result = float(value)
    except (TypeError, ValueError):
        raise ValueError(f"{label}: a numeric value is required") from None
    if math.isnan(result) or (not infinite and not math.isfinite(result)):
        raise ValueError(f"{label}: invalid value")
    return result


def scalar(value):
    result = float(np.asarray(value).ravel()[0])
    return result if math.isfinite(result) else None


def build_optic(system):
    surfaces = system.get("surfaces", [])
    if not 1 <= len(surfaces) <= 150:
        raise ValueError("Between 1 and 150 surfaces are required")
    distance = number(system.get("object", {}).get("distance", "Infinity"), "Object distance", True)
    if distance != math.inf:
        raise ValueError("This browser integration currently supports objects at infinity only")
    if any(s.get("thicknessVar") for s in surfaces):
        raise ValueError("Resolve zoom thickness variables before tracing")
    stop = [i for i, s in enumerate(surfaces) if s.get("isStop")]
    if len(stop) != 1:
        raise ValueError("Specify exactly one stop surface before tracing")
    lens = Optic(name="Patent prescription")
    lens.surfaces.add(index=0, thickness=math.inf)
    notes = []
    for i, s in enumerate(surfaces):
        label = f"Surface {s.get('id', i + 1)}"
        material = s.get("material", {})
        kind = material.get("kind", "AIR")
        if kind == "AIR":
            glass = IdealMaterial(1.0)
        elif kind == "MIRROR":
            glass = "mirror"
        elif kind in ("MODEL", "CATALOG"):
            nd = number(material.get("nd"), label + " nd")
            if nd <= 0:
                raise ValueError(label + ": nd must be positive")
            vd = material.get("vd")
            if vd is not None and number(vd, label + " Vd") > 0:
                glass = AbbeMaterial(nd, float(vd), model="buchdahl")
            else:
                glass = IdealMaterial(nd)
                notes.append(label + ": constant index used (Vd missing)")
        else:
            raise ValueError(label + ": unsupported material")
        radius = number(s.get("radius"), label + " radius", True)
        if radius == 0:
            raise ValueError(label + ": use Infinity for a plane, not R=0")
        conic = number(s.get("conic") or 0, label + " conic")
        convention = system.get("asphereConvention", "STANDARD")
        if convention not in ("STANDARD", "K_IS_KAPPA"):
            raise ValueError("Unsupported conic convention")
        if convention == "K_IS_KAPPA":
            conic -= 1
        stype = s.get("type", "STANDARD")
        if stype not in ("STANDARD", "EVENASPH", "ODDASPH"):
            raise ValueError(label + ": unsupported surface type")
        coeffs = {}
        for p, v in s.get("coeffs", {}).items():
            power = number(p, label + " coefficient power")
            if not power.is_integer() or not 1 <= power <= 30:
                raise ValueError(label + ": coefficient powers must be integers in [1, 30]")
            coeffs[int(power)] = number(v, label + " coefficient")
        if stype == "STANDARD" and any(coeffs.values()):
            raise ValueError(label + ": coefficients require an aspheric surface type")
        step = 2 if stype == "EVENASPH" else 1
        if any(p % step and v != 0 for p, v in coeffs.items()):
            raise ValueError(label + ": odd coefficients on an EVENASPH surface")
        kwargs = dict(index=i + 1, radius=radius,
                      thickness=number(s.get("thickness"), label + " thickness"),
                      conic=conic, material=glass, is_stop=i == stop[0])
        if stype != "STANDARD":
            kwargs.update(surface_type="even_asphere" if step == 2 else "odd_asphere",
                          coefficients=[coeffs.get(p, 0) for p in range(step, max(coeffs, default=step) + 1, step)])
        sd = s.get("semiDiameter")
        if sd is not None:
            sd = number(sd, label + " semi-diameter")
            if sd <= 0:
                raise ValueError(label + ": semi-diameter must be positive or blank")
            kwargs["aperture"] = RadialAperture(r_max=sd)
        lens.surfaces.add(**kwargs)
    lens.surfaces.add(index=len(surfaces) + 1)
    waves = system.get("wavelengths", {})
    values = waves.get("values") or [0.5875618]
    primary = waves.get("primary", 0)
    if not isinstance(primary, int) or not 0 <= primary < len(values):
        raise ValueError("Invalid primary wavelength index")
    wavelength = number(values[primary], "Primary wavelength")
    if not 0.38 <= wavelength <= 0.75:
        raise ValueError("This nd/Vd integration supports wavelengths from 0.38 to 0.75 micrometres")
    lens.wavelengths.add(value=wavelength, is_primary=True)
    field = system.get("fields", {})
    field_type = field.get("type", "ANGLE")
    if field_type not in ("ANGLE", "IMAGE_HEIGHT"):
        raise ValueError("Unsupported field definition")
    fields = sorted(set([0.0] + [abs(number(v, "Field")) for v in field.get("values", [0])]))
    if len(fields) > 12:
        raise ValueError("At most 12 fields are supported")
    if field_type == "ANGLE" and max(fields) >= 89:
        raise ValueError("Fields of 89 degrees or greater require a dedicated wide-angle model")
    lens.fields.set_type("angle" if field_type == "ANGLE" else "paraxial_image_height")
    for value in fields:
        lens.fields.add(y=value)
    aperture = system.get("aperture", {})
    value = aperture.get("value")
    atype = aperture.get("type", "FNO")
    if value is None and atype == "FNO":
        value = system.get("patentSpec", {}).get("fno")
    value = number(value, "EPD / F-number (no assumed F/4 in real tracing)")
    if value <= 0 or atype not in ("EPD", "FNO"):
        raise ValueError("Specify a positive EPD or F-number")
    # The schema uses f/EPD, not a working finite-conjugate F-number.
    epd = value if atype == "EPD" else abs(float(lens.paraxial.f2())) / value
    if not math.isfinite(epd) or epd <= 0:
        raise ValueError("Unable to derive a finite entrance pupil")
    lens.set_aperture("EPD", epd)
    return lens, fields, wavelength, notes


def trace_system(system):
    lens, fields, wavelength, notes = build_optic(system)
    surfaces = system["surfaces"]
    efl = scalar(lens.paraxial.f2())
    bfl = scalar(lens.paraxial.F2() + float(surfaces[-1]["thickness"]))
    # Accurate stop aiming, while intersections and refraction use real-ray physics.
    lens.ray_tracer.ray_generator.set_ray_aiming("iterative", max_iter=30, tol=1e-8)
    rays = []
    envelopes = [0.0] * len(surfaces)
    for field in fields:
        for pupil in np.linspace(-1, 1, 9):
            points = []
            failed_at = None
            reason = None
            for surf in lens.surfaces:
                surf.reset()
            try:
                with np.errstate(all="ignore"):
                    lens.trace_generic(0.0, field / max(fields) if max(fields) else 0.0,
                                       0.0, float(pupil), wavelength)
                for j, surf in enumerate(lens.surfaces):
                    if not np.size(surf.y):
                        failed_at, reason = j, "No intersection recorded"
                        break
                    y, z = scalar(surf.y), scalar(surf.z)
                    if y is None or z is None:
                        failed_at, reason = j, "Invalid intersection / total internal reflection"
                        break
                    points.append({"z": z, "y": y, "surfaceIndex": j - 1})
                    if scalar(surf.intensity) is None or scalar(surf.intensity) <= 0:
                        failed_at, reason = j, "Blocked aperture / invalid ray"
                        break
            except (ValueError, RuntimeError, FloatingPointError, np.linalg.LinAlgError) as exc:
                reason = str(exc)[:200]
                failed_at = -1
            rays.append({"field": field, "pupil": float(pupil), "points": points,
                         "failed": failed_at is not None, "failedAt": failed_at, "reason": reason})
            if failed_at is None:
                for point in points:
                    i = point["surfaceIndex"]
                    if 0 <= i < len(surfaces):
                        envelopes[i] = max(envelopes[i], abs(point["y"]))
    profiles = []
    for i, s in enumerate(surfaces):
        sd = s.get("semiDiameter")
        estimated = sd is None
        # An envelope is only a display extent, never an inferred mechanical edge.
        extent = float(sd) if sd is not None else envelopes[i] * 1.05
        surf = lens.surfaces[i + 1]
        z0 = scalar(surf.geometry.cs.z)
        ys = np.linspace(-extent, extent, 129)
        with np.errstate(all="ignore"):
            sag = np.asarray(surf.geometry.sag(np.zeros_like(ys), ys))
        points = [{"y": float(y), "z": z0 + float(z)} if math.isfinite(float(z)) else None
                  for y, z in zip(ys, np.broadcast_to(sag, ys.shape))]
        profiles.append({"id": s.get("id", str(i + 1)), "estimated": estimated,
                         "semiDia": extent, "rayEnvelope": envelopes[i], "vertexZ": z0,
                         "invalidSag": any(p is None for p in points), "points": points})
    return {"engine": "Optiland", "version": version("optiland"), "efl": efl, "bfl": bfl,
            "wavelength": wavelength, "epd": scalar(lens.paraxial.EPD()),
            "rays": rays, "profiles": profiles, "notes": notes,
            "imageZ": scalar(lens.surfaces[-1].geometry.cs.z),
            "failedRays": sum(r["failed"] for r in rays)}


def trace_json(payload):
    return json.dumps(trace_system(json.loads(payload)), allow_nan=False)
