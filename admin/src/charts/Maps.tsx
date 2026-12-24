import { useMemo, useState } from "react";
import { geoEqualEarth, geoMercator, geoPath, type GeoPermissibleObjects } from "d3-geo";
import { feature } from "topojson-client";
import type { Topology, GeometryCollection } from "topojson-specification";
import countries from "i18n-iso-countries";
import world from "world-atlas/countries-110m.json";
import tunisia from "../geo/tn-governorates.json";
import { fmt, useWidth } from "./charts";
import { countryName } from "./names";
import { useT } from "../i18n";

type GeoCollection = { features: { type: "Feature"; properties: { iso: string; name: string }; geometry: GeoPermissibleObjects }[] };

/** Seven sequential classes of one hue (more is darker), plus a neutral for none. */
const STEPS = 7;
const cls = (v: number, max: number) => (v <= 0 ? 0 : Math.min(STEPS, Math.max(1, Math.ceil((v / max) * STEPS))));

function Scale({ max }: { max: number }) {
  const { t } = useT("charts");
  return (
    <div className="scale" aria-hidden="true">
      <span>{t("none")}</span>
      <span className="steps"><i style={{ background: "var(--seq-0)" }} /></span>
      <span style={{ marginLeft: "0.5rem" }}>1</span>
      <span className="steps">{Array.from({ length: STEPS }, (_, i) => <i key={i} style={{ background: `var(--seq-${i + 1})` }} />)}</span>
      <span className="tnum">{fmt.format(max)} {t("scaleVisitors", { count: max })}</span>
    </div>
  );
}

type Shape = { id: string; name: string; d: string; value: number };

function MapSvg({ shapes, height, label, unit }: { shapes: Shape[]; height: number; label: string; unit: string }) {
  const { t } = useT("charts");
  const [ref, width] = useWidth<HTMLDivElement>();
  const [tip, setTip] = useState<{ x: number; y: number; s: Shape } | null>(null);
  const max = Math.max(1, ...shapes.map((s) => s.value));
  const show = (e: { clientX: number; clientY: number }, s: Shape) => {
    const r = ref.current!.getBoundingClientRect();
    setTip({ x: e.clientX - r.left, y: e.clientY - r.top, s });
  };
  return (
    <div className="map" ref={ref} style={{ position: "relative" }} onPointerLeave={() => setTip(null)}>
      <svg viewBox={`0 0 1000 ${height}`} width="100%" role="img" aria-label={label}>
        {shapes.map((s) => (
          <path
            key={s.id} d={s.d} style={{ fill: `var(--seq-${cls(s.value, max)})` }}
            tabIndex={s.value > 0 ? 0 : undefined}
            aria-label={s.value > 0 ? t("shape", { name: s.name, value: fmt.format(s.value), unit }) : undefined}
            onPointerMove={(e) => show(e, s)}
            onFocus={(e) => {
              const b = (e.target as SVGPathElement).getBoundingClientRect();
              show({ clientX: b.left + b.width / 2, clientY: b.top + b.height / 2 }, s);
            }}
            onBlur={() => setTip(null)}
          />
        ))}
      </svg>
      {tip && (
        <div className="tip" style={{ left: Math.min(tip.x + 12, Math.max(0, width - 170)), top: tip.y + 12 }} role="status">
          <div className="t">{tip.s.name}</div>
          <div className="r"><b>{fmt.format(tip.s.value)}</b> <span className="soft">{unit}</span></div>
        </div>
      )}
      <Scale max={max} />
    </div>
  );
}

/** Visitors by country. Equal Earth projection, so areas compare fairly. */
export function WorldMap({ rows }: { rows: { country: string; visitors: number }[] }) {
  const { t } = useT("charts");
  const shapes = useMemo(() => {
    const topo = world as unknown as Topology<{ countries: GeometryCollection<{ name: string }> }>;
    const fc = feature(topo, topo.objects.countries) as unknown as { features: { id: string; properties: { name: string }; geometry: GeoPermissibleObjects }[] };
    const land = fc.features.filter((f) => f.properties.name !== "Antarctica");
    const proj = geoEqualEarth().fitExtent([[4, 4], [996, 476]], { type: "FeatureCollection", features: land } as never);
    const path = geoPath(proj);
    const by = new Map(rows.map((r) => [r.country, r.visitors]));
    return land.map((f) => {
      const a2 = countries.numericToAlpha2(String(f.id)) ?? "";
      return { id: String(f.id ?? f.properties.name), name: a2 ? countryName(a2) : f.properties.name, d: path(f.geometry) ?? "", value: by.get(a2) ?? 0 };
    });
  }, [rows]);
  return <MapSvg shapes={shapes} height={480} label={t("worldLabel")} unit={t("unitVisitors")} />;
}

/** Visitors in Tunisia by governorate. */
export function TunisiaMap({ rows }: { rows: { region: string; visitors: number }[] }) {
  const { t } = useT("charts");
  const shapes = useMemo(() => {
    const fc = tunisia as unknown as GeoCollection;
    const proj = geoMercator().fitExtent([[10, 10], [990, 1390]], fc as never);
    const path = geoPath(proj);
    const by = new Map(rows.map((r) => [r.region, r.visitors]));
    return fc.features.map((f) => ({ id: f.properties.iso, name: f.properties.name, d: path(f.geometry) ?? "", value: by.get(f.properties.iso) ?? 0 }));
  }, [rows]);
  return <MapSvg shapes={shapes} height={1400} label={t("tunisiaLabel")} unit={t("unitVisitors")} />;
}
