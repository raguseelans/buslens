import { emphasise, esc } from "../util.js";
import { attachPopovers } from "../popover.js";

const escRe = (t) => t.replace(/[\\.*+?^$|(){}[\]]/g, "\\$&");

// Ways a key term can appear in the text: in full, without a bracketed part, and the bracketed part alone ("CPI").
function variants(term) {
  const out = [term];
  const m = /^(.*?)\s*\(([^)]+)\)\s*$/.exec(term);
  if (m) out.push(m[1], m[2]);
  return out.filter((v) => v.length >= 3);
}

// Wraps the first mention of each key term in a button that opens its definition.
function glossary(paragraphs, terms) {
  const map = new Map(); // lower-case variant -> index of the term
  terms.forEach((t, i) =>
    variants(t.term).forEach((v) => map.has(v.toLowerCase()) || map.set(v.toLowerCase(), i)),
  );
  if (!map.size) return paragraphs.map((p) => emphasise(esc(p)));
  const keys = [...map.keys()].sort((a, b) => b.length - a.length);
  const re = new RegExp(
    "(?<![\\w])(" + keys.map((k) => escRe(esc(k))).join("|") + ")(?![\\w])",
    "gi",
  );
  const used = new Set();
  return paragraphs.map((p) =>
    emphasise(esc(p)).replace(re, (hit) => {
      const i = map.get(hit.toLowerCase().replace(/&#39;/g, "'"));
      if (i === undefined || used.has(i)) return hit;
      used.add(i);
      return `<span class="gloss" role="button" tabindex="0" data-gloss="${i}" aria-expanded="false">${hit}</span>`;
    }),
  );
}

const paragraphs = (list) => list.map((p) => `<p>${p}</p>`).join("");

export default {
  fold: true, // a heading you tap to open on a phone
  id: "summary",
  navKey: "nav_summary",
  render(art, ctx) {
    const body = (art.summary && art.summary.paragraphs) || [];
    const why = (art.why_it_matters && art.why_it_matters.paragraphs) || [];
    if (!body.length && !why.length) return "";
    const terms = art.key_terms || [];
    const marked = glossary([...body, ...why], terms);
    const b = marked.slice(0, body.length),
      w = marked.slice(body.length);
    return (
      `<section id="sec-summary"><h2>${esc(ctx.cur.label("summary_heading"))}</h2>${paragraphs(b)}` +
      (w.length
        ? `<h3 style="margin-top:1.6rem">${esc(ctx.cur.label("why_heading"))}</h3><div class="panel tint">${paragraphs(w)}</div>`
        : "") +
      "</section>"
    );
  },

  // One definition at a time, beside the word (shared with the theory highlights).
  mount(root, art, ctx) {
    const terms = art.key_terms || [];
    attachPopovers(
      root,
      [...root.querySelectorAll(".gloss")],
      (btn) => ({
        title: terms[+btn.dataset.gloss].term,
        body: terms[+btn.dataset.gloss].definition,
      }),
      ctx.cur.label("gloss_close"),
      "glosspop-summary",
    );
  },
};
