// Figures section: trend chart, bar chart, headline figures, share bar, list of rates, context points.
import { esc, has, safeUrl } from "../util.js";
import { barChart, barTakeaway } from "../charts/bar.js";
import { trendChart, trendLegend, trendSeries, trendTakeaway } from "../charts/trend.js";
import { barData, trendData } from "../charts/table.js";
import { shareBlock, barsBlock, pointsBlock } from "../charts/parts.js";

// Each chart is drawn twice, a wide version and a phone version; CSS shows one (see .chart-wrap in style.css).
// Drawing for the real width keeps the text readable, so the chart never has to scroll sideways.
const takeaway = (text) => (text ? `<p class="chart-takeaway">${esc(text)}</p>` : "");
const both = (draw) =>
  `<div class="chart-wrap"><div class="chart-wide">${draw(false)}</div><div class="chart-narrow">${draw(true)}</div></div>`;

function sourceLinks(t) {
  const links = (t.sources || [])
    .filter((s) => safeUrl(s.url))
    .map(
      (s) => `<a href="${esc(s.url)}" target="_blank" rel="noopener noreferrer">${esc(s.name)}</a>`,
    );
  return links.length ? " Data: " + links.join(", ") + "." : "";
}

export default {
  fold: true,
  foldMeta: (art, ctx) => ctx.cur.label("fold_charts"),
  id: "data",
  navKey: "nav_data",
  render(art, ctx) {
    const v = art.visuals;
    if (!v) return "";
    let html = "";
    const t = v.trend,
      series = t ? trendSeries(t) : [];
    if (series.length) {
      html +=
        `<div class="panel" style="margin-bottom:1rem">${has(t.title) ? `<h3>${esc(t.title)}</h3>` : ""}${takeaway(trendTakeaway(t, series, ctx.cur))}` +
        trendLegend(series) +
        both((compact) => trendChart(t, series, compact)) +
        (has(t.caption) ? `<p class="chart-caption">${esc(t.caption)}${sourceLinks(t)}</p>` : "") +
        trendData(t, series, ctx.cur) +
        "</div>";
    }
    const c = v.chart;
    if (
      c &&
      Array.isArray(c.values) &&
      c.values.length &&
      c.values.length === (c.labels || []).length
    ) {
      html +=
        `<div class="panel">${has(c.title) ? `<h3>${esc(c.title)}</h3>` : ""}${takeaway(barTakeaway(c, ctx.cur))}${both((compact) => barChart(c, compact))}` +
        (has(c.caption) ? `<p class="chart-caption">${esc(c.caption)}</p>` : "") +
        barData(c, ctx.cur) +
        "</div>";
    }
    const facts = (v.facts || []).filter((f) => has(f.value));
    if (facts.length)
      html +=
        '<div class="facts">' +
        facts
          .map((f) => `<div class="fact"><b>${esc(f.value)}</b><span>${esc(f.label)}</span></div>`)
          .join("") +
        "</div>";
    if (v.share) html += shareBlock(v.share);
    if (v.bars) html += barsBlock(v.bars);
    html += pointsBlock(v);
    return html
      ? `<section id="sec-data"><h2>${esc(v.title || ctx.cur.label("data_title_default"))}</h2>${html}</section>`
      : "";
  },
};
