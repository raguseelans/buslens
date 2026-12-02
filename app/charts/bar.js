// Bar chart: 2 to 6 figures, negative values allowed.
import { esc, fmtNum, moneyDecimals } from "../util.js";
import { axisMargin, niceScale, wrapLabel } from "./scale.js";

let count = 0;

// The highest and lowest bars in words, worked out from the figures.
export function barTakeaway(c, cur) {
  const vals = c.values;
  if (vals.length < 2) return "";
  const hi = vals.indexOf(Math.max(...vals)),
    lo = vals.indexOf(Math.min(...vals));
  if (hi === lo) return "";
  const unit = c.unit || "",
    dp = moneyDecimals(vals, unit);
  return cur.label("chart_bar_range", {
    high_label: c.labels[hi],
    high: fmtNum(vals[hi], unit, dp),
    low_label: c.labels[lo],
    low: fmtNum(vals[lo], unit, dp),
  });
}

export function barChart(c, compact = false) {
  const vals = c.values,
    n = vals.length,
    unit = c.unit || "",
    dp = moneyDecimals(vals, unit);
  // compact: a phone-sized drawing (320 units wide) so text stays readable without scrolling sideways
  const W = compact ? 320 : 720,
    R = compact ? 10 : 16,
    T = 30,
    sc = niceScale(Math.min(...vals), Math.max(...vals)),
    L = axisMargin(sc, unit, compact, 68, 46),
    pw = W - L - R,
    minChars = compact ? 6 : 9,
    charW = compact ? 6.2 : 7;
  const maxLines = Math.max(
    ...c.labels.map((l) => wrapLabel(l, Math.max(minChars, Math.floor(pw / n / charW))).length),
  );
  const B = 34 + maxLines * 15,
    H = 240 + B - 34,
    ph = H - T - B;
  const y = (v) => T + ((sc.hi - v) / (sc.hi - sc.lo)) * ph;
  const gid = "g" + ++count;
  let out = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc((c.title || "Bar chart") + ": " + c.labels.map((l, i) => l + " " + fmtNum(vals[i], unit, dp)).join("; "))}">`;
  out += `<defs><linearGradient id="${gid}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color:var(--accent)"/><stop offset="1" style="stop-color:var(--accent);stop-opacity:.45"/></linearGradient></defs>`;
  for (let t = sc.lo; t <= sc.hi + sc.step / 2; t += sc.step) {
    const v = Math.round(t / sc.step) * sc.step;
    out +=
      `<line class="${v === 0 ? "zl" : "gl"}" x1="${L}" x2="${W - R}" y1="${y(v)}" y2="${y(v)}"/>` +
      `<text class="axis" x="${L - 8}" y="${y(v) + 4}" text-anchor="end">${esc(fmtNum(v, unit))}</text>`;
  }
  const slot = pw / n,
    bw = Math.min(compact ? 64 : 96, slot * 0.58),
    maxChars = Math.max(minChars, Math.floor(slot / charW));
  vals.forEach((val, i) => {
    const x = L + slot * i + (slot - bw) / 2,
      y0 = y(0),
      y1 = y(val);
    const top = Math.min(y0, y1),
      h = Math.max(1, Math.abs(y0 - y1));
    const fill = val < 0 ? "var(--bad)" : `url(#${gid})`;
    out +=
      `<rect class="bar${val < 0 ? " neg" : ""}" x="${x}" y="${top}" width="${bw}" height="${h}" rx="3" style="fill:${fill};animation-delay:${i * 90}ms"/>` +
      `<text class="callout" x="${x + bw / 2}" y="${val < 0 ? top + h + 16 : top - 7}" text-anchor="middle">${esc(fmtNum(val, unit, dp))}</text>`;
    const cx = x + bw / 2;
    out +=
      `<text class="axis" x="${cx}" y="${T + ph + 24}" text-anchor="middle">` +
      wrapLabel(c.labels[i], maxChars)
        .map((ln, k) => `<tspan x="${cx}" dy="${k ? 15 : 0}">${esc(ln)}</tspan>`)
        .join("") +
      "</text>";
  });
  return out + "</svg>";
}
