import { emphasise, esc } from "../util.js";
import { theoryForChain } from "../theory-match.js";
import { attachPopovers } from "../popover.js";
import { diagramHtml, mountDiagrams } from "../diagrams/index.js";

// One step of the chain of reasoning, all of it on screen, with the course theory in it marked. A step with a
// headline shows it above the text.
function stepHtml(text, spans, title, n, dgs, cur) {
  let html = "",
    at = 0;
  spans.forEach((s) => {
    html +=
      emphasise(esc(text.slice(at, s.start))) +
      `<span class="theory" role="button" tabindex="0" aria-expanded="false" data-ref="${s.ref}">${esc(text.slice(s.start, s.end))}</span>`;
    at = s.end;
  });
  return (
    `<li class="step" id="step-${n}" tabindex="-1">` +
    (title ? `<p class="stitle">${esc(title)}</p>` : "") +
    `<p>${html + emphasise(esc(text.slice(at)))}</p>` +
    dgs
      .map(
        (i) =>
          `<button type="button" class="seedg" data-dg="${i}">${esc(cur.label("dg_see_diagram"))}</button>`,
      )
      .join("") +
    "</li>"
  );
}

// The headlines strung together: the whole argument at a glance, each one a link to its step.
function mapHtml(titles, cur) {
  return (
    `<nav class="argmap" aria-labelledby="argmap-h"><p class="am-h" id="argmap-h">${esc(cur.label("map_heading"))}</p><ol>` +
    titles
      .map(
        (t, i) =>
          `<li><button type="button" class="am-step" data-step="${i + 1}"><span class="n">${i + 1}</span>${esc(t)}</button></li>`,
      )
      .join("") +
    "</ol></nav>"
  );
}

// The article's diagrams, in a panel of their own: each with its caption and a link to the step it belongs to.
function panelHtml(items, titles, cur) {
  return (
    `<div class="dgpanel" role="group" aria-labelledby="dgp-h"><h4 id="dgp-h">${esc(cur.label("dg_panel_heading"))}</h4><div class="dggrid">` +
    items
      .map(
        (it, i) =>
          `<div class="dgitem" id="dg-${i}" tabindex="-1">${it.html}<p class="dgcaption">${esc(it.caption)}</p>` +
          `<button type="button" class="dglink" data-step="${it.step}">${esc(
            titles && titles[it.step - 1]
              ? cur.label("dg_for_step", { n: it.step, title: titles[it.step - 1] })
              : cur.label("dg_for_step_plain", { n: it.step }),
          )}</button></div>`,
      )
      .join("") +
    "</div></div>"
  );
}

export default {
  id: "theory",
  fold: true,
  foldMeta: (art, ctx) =>
    ctx.cur.label("fold_steps", { n: ((art.theory || {}).chain || []).length }),
  navKey: "nav_theory",
  render(art, ctx) {
    const L = (k) => esc(ctx.cur.label(k));
    const t = art.theory;
    if (!t) return "";
    const { steps, refs } = theoryForChain(art);
    // which steps use each concept, shown on its tile
    const usedIn = (ci) => {
      const n = steps.flatMap((spans, i) =>
        spans.some((x) => refs[x.ref].concept === ci) ? [i + 1] : [],
      );
      return n.length
        ? ctx.cur.label(n.length === 1 ? "tile_step_one" : "tile_steps", { n: n.join(", ") })
        : "";
    };
    let html = "";
    if ((t.concepts || []).length) {
      html +=
        `<h3>${L("concepts_heading")}</h3><ul class="tiles">` +
        t.concepts
          .map((c, ci) => {
            const u = usedIn(ci);
            return `<li>${esc(c)}${u ? ` <span class="sn">${esc(u)}</span>` : ""}</li>`;
          })
          .join("") +
        "</ul>";
    }
    if ((t.chain || []).length) {
      const any = steps.some((spans) => spans.length);
      const titles =
        Array.isArray(t.chain_titles) && t.chain_titles.length === t.chain.length
          ? t.chain_titles
          : null;
      const items = (Array.isArray(t.diagrams) ? t.diagrams : [])
        .map((d) => ({ ...d, html: diagramHtml(d.scenario, ctx.cur) }))
        .filter((d) => d.html && d.step >= 1 && d.step <= t.chain.length);
      const dgsFor = (n) => items.flatMap((d, i) => (d.step === n ? [i] : []));
      html +=
        `<h3>${L("chain_heading")}</h3>` +
        (titles ? mapHtml(titles, ctx.cur) : "") +
        (items.length ? panelHtml(items, titles, ctx.cur) : "") +
        (any
          ? `<p class="legend2"><span class="theory key" aria-hidden="true">${L("legend_theory")}</span><b class="num">${L("legend_facts")}</b></p>`
          : "") +
        `<ol class="chain flow">${t.chain.map((text, i) => stepHtml(text, steps[i], titles && titles[i], i + 1, dgsFor(i + 1), ctx.cur)).join("")}</ol>`;
    }
    if ((t.evaluation || []).length) {
      html +=
        `<h3 style="margin-top:1.4rem">${L("evaluation_heading")}</h3><div class="evals">` +
        t.evaluation
          .map((e) => `<div class="eval"><b>${esc(e.label)}</b>${emphasise(esc(e.text))}</div>`)
          .join("") +
        "</div>";
    }
    return html ? `<section id="sec-theory"><h2>${L("theory_heading")}</h2>${html}</section>` : "";
  },

  // The map's chips jump to their step; tap a highlighted word for its definition or the concept it belongs to.
  mount(root, art, ctx) {
    root.querySelectorAll("#sec-theory .am-step").forEach((b) => {
      b.onclick = () => {
        const step = root.querySelector(`#step-${b.dataset.step}`);
        if (!step) return;
        step.scrollIntoView({ block: "start" });
        step.focus({ preventScroll: true });
      };
    });
    const goto = (el) => {
      if (!el) return;
      el.scrollIntoView({ block: "start" });
      el.focus({ preventScroll: true });
    };
    root.querySelectorAll("#sec-theory .dglink").forEach((b) => {
      b.onclick = () => goto(root.querySelector(`#step-${b.dataset.step}`));
    });
    root.querySelectorAll("#sec-theory .seedg").forEach((b) => {
      b.onclick = () => goto(root.querySelector(`#dg-${b.dataset.dg}`));
    });
    mountDiagrams(root, ctx.cur);
    const { refs } = theoryForChain(art);
    attachPopovers(
      root,
      [...root.querySelectorAll("#sec-theory .theory:not(.key)")],
      (btn) => {
        const p = refs[+btn.dataset.ref];
        return {
          title: p.label,
          body: p.definition || ctx.cur.label("theory_concept_of", { concept: p.whole || p.label }),
        };
      },
      ctx.cur.label("gloss_close"),
      "glosspop-theory",
    );
  },
};
