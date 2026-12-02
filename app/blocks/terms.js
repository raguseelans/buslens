import { esc } from "../util.js";

const csvCell = (v) => `"${String(v).replace(/"/g, '""')}"`;

export default {
  id: "terms",
  navKey: "nav_terms",
  fold: true, // starts closed on a phone
  render(art, ctx) {
    const terms = [...(art.key_terms || [])].sort((a, b) =>
      a.term.localeCompare(b.term, "en-GB", { sensitivity: "base" }),
    );
    if (!terms.length) return "";
    const cur = ctx.cur;
    const csv = terms.map((t) => csvCell(t.term) + "," + csvCell(t.definition)).join("\n");
    return (
      `<section id="sec-terms"><h2>${esc(cur.label("terms_heading"))}</h2><dl class="terms">` +
      terms.map((t) => `<div><dt>${esc(t.term)}</dt><dd>${esc(t.definition)}</dd></div>`).join("") +
      "</dl>" +
      // A card for each term, one at a time; press the card to turn it over.
      `<details class="flash no-print"><summary>${esc(cur.label("flashcards"))}</summary>` +
      '<button type="button" class="card" aria-live="off"><span class="cardtext"></span></button>' +
      '<div class="cardnav"><button type="button" class="btn cprev"></button><span class="ccount" role="status"></span><button type="button" class="btn cnext"></button></div>' +
      `<a class="linkbtn" download="key-terms.csv" href="data:text/csv;charset=utf-8,${encodeURIComponent(csv)}">${esc(cur.label("download_anki"))}</a>` +
      "</details></section>"
    );
  },

  mount(root, art, ctx) {
    const box = root.querySelector(".flash");
    if (!box) return;
    const cur = ctx.cur;
    const terms = [...(art.key_terms || [])].sort((a, b) =>
      a.term.localeCompare(b.term, "en-GB", { sensitivity: "base" }),
    );
    const card = box.querySelector(".card"),
      text = box.querySelector(".cardtext"),
      count = box.querySelector(".ccount"),
      prev = box.querySelector(".cprev"),
      next = box.querySelector(".cnext");
    prev.textContent = cur.label("card_prev");
    next.textContent = cur.label("card_next");
    let i = 0,
      back = false;
    const paint = () => {
      const t = terms[i];
      text.textContent = back ? t.definition : t.term;
      card.classList.toggle("back", back);
      card.setAttribute("aria-label", cur.label(back ? "card_term" : "card_show"));
      count.textContent = cur.label("card_counter", { n: i + 1, total: terms.length });
    };
    card.onclick = () => {
      back = !back;
      paint();
    };
    prev.onclick = () => {
      i = (i + terms.length - 1) % terms.length;
      back = false;
      paint();
    };
    next.onclick = () => {
      i = (i + 1) % terms.length;
      back = false;
      paint();
    };
    paint();
  },
};
