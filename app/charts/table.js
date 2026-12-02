// The numbers behind a chart, as a real table (also the accessible alternative to the picture) and a CSV file.
import { esc, fmtNum, moneyDecimals } from "../util.js";

const ISO = /^\d{4}-\d{2}-\d{2}$/;
const csvCell = (v) =>
  /[",\n]/.test(String(v)) ? `"${String(v).replace(/"/g, '""')}"` : String(v);
const slug = (t) =>
  String(t || "chart")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 60) || "chart";

function build(title, headers, rows, cur) {
  const csv = [headers, ...rows.map((r) => r.map((c) => c.raw))]
    .map((r) => r.map(csvCell).join(","))
    .join("\n");
  return (
    `<details class="chartdata no-print"><summary>${esc(cur.label("view_data"))}</summary>` +
    `<div class="tablewrap"><table><caption class="vh">${esc(title || "")}</caption><thead><tr>` +
    headers.map((h) => `<th scope="col">${esc(h)}</th>`).join("") +
    "</tr></thead><tbody>" +
    rows
      .map(
        (r) =>
          "<tr>" +
          r
            .map((c, i) =>
              i === 0 ? `<th scope="row">${esc(c.text)}</th>` : `<td>${esc(c.text)}</td>`,
            )
            .join("") +
          "</tr>",
      )
      .join("") +
    "</tbody></table></div>" +
    `<a class="linkbtn" download="${esc(slug(title))}.csv" href="data:text/csv;charset=utf-8,${encodeURIComponent(csv)}">${esc(cur.label("download_csv"))}</a></details>`
  );
}

export function trendData(t, series, cur) {
  const unit = t.unit || "";
  const labels = [];
  series.forEach((s) => s.points.forEach((p) => labels.includes(p[0]) || labels.push(p[0])));
  const nice = (l) => l;
  const headers = [cur.label("col_period"), ...series.map((s) => s.name || cur.label("col_value"))];
  const rows = labels.map((l) => [
    { raw: nice(l), text: ISO.test(l) ? l : l },
    ...series.map((s) => {
      const p = s.points.find((x) => x[0] === l);
      return p ? { raw: p[1], text: fmtNum(p[1], unit) } : { raw: "", text: "" };
    }),
  ]);
  return build(t.title, headers, rows, cur);
}

export function barData(c, cur) {
  const unit = c.unit || "",
    dp = moneyDecimals(c.values, unit);
  const rows = c.labels.map((l, i) => [
    { raw: l, text: l },
    { raw: c.values[i], text: fmtNum(c.values[i], unit, dp) },
  ]);
  return build(c.title, [cur.label("col_item"), cur.label("col_value")], rows, cur);
}
