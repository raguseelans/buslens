// Axis maths shared by the charts.
import { fmtNum } from "../util.js";

export function niceScale(minv, maxv) {
  const lo0 = Math.min(0, minv),
    hi0 = Math.max(0, maxv);
  const raw = (hi0 - lo0) / 4 || 1;
  const mag = Math.pow(10, Math.floor(Math.log(raw) / Math.LN10));
  const norm = raw / mag;
  const step = (norm <= 1 ? 1 : norm <= 2 ? 2 : norm <= 5 ? 5 : 10) * mag;
  return { lo: Math.floor(lo0 / step) * step, hi: Math.ceil(hi0 / step) * step, step };
}

export function wrapLabel(text, max) {
  const lines = [];
  let cur = "";
  String(text)
    .split(" ")
    .forEach((w) => {
      if (cur && (cur + " " + w).length > max) {
        lines.push(cur);
        cur = w;
      } else cur = cur ? cur + " " + w : w;
    });
  if (cur) lines.push(cur);
  return lines;
}

// Left margin for the value labels. Wide drawings keep a fixed margin; the phone drawing sizes it to the longest
// tick label (for example "$400bn") so the labels are never cut off.
export function axisMargin(sc, unit, compact, wide, narrow) {
  if (!compact) return wide;
  let longest = 0;
  for (let t = sc.lo; t <= sc.hi + sc.step / 2; t += sc.step)
    longest = Math.max(longest, fmtNum(Math.round(t / sc.step) * sc.step, unit).length);
  return Math.max(narrow, Math.ceil(longest * 6.4) + 14);
}
