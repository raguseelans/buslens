// Small helpers with no knowledge of economics or the curriculum.

export function esc(s) {
  return String(s == null ? "" : s).replace(
    /[&<>"']/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c],
  );
}

export function safeUrl(u) {
  return /^https?:\/\//i.test(u || "") ? u : "";
}

// True for a non-empty list, a non-blank string, or any other present value.
export function has(v) {
  if (Array.isArray(v)) return v.length > 0;
  if (typeof v === "string") return v.trim() !== "";
  return v != null && v !== false;
}

export function fmtDate(iso) {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso || "");
  if (!m) return iso || "";
  return new Date(+m[1], +m[2] - 1, +m[3]).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

// 3.1 with unit "%" gives 3.1%, "$bn" gives $3.1bn, "" gives 3.1.
// `decimals` (optional) is a minimum number of decimal places, so a chart of money can show 6,237.60 beside 9,153.00.
export function fmtNum(v, unit, decimals) {
  unit = unit || "";
  const sign = v < 0 ? "−" : "";
  const n = Math.abs(v).toLocaleString("en-GB", {
    minimumFractionDigits: decimals || 0,
    maximumFractionDigits: Math.max(2, decimals || 0),
  });
  if (/^[£$€]/.test(unit)) return sign + unit.charAt(0) + n + unit.slice(1);
  return sign + n + unit;
}

// For a chart of money: 2 if any amount has pence (so all show pence), otherwise 0.
export function moneyDecimals(values, unit) {
  const money = /^[£$€]/.test(unit || "");
  return money && values.some((v) => Math.round(Math.abs(v) * 100) % 100 !== 0) ? 2 : 0;
}

export function plural(n, word) {
  return `${n} ${word}${n === 1 ? "" : "s"}`;
}

// Say something to screen readers without moving focus (the #status region sits in index.html).
export function announce(message) {
  const el = document.getElementById("status");
  if (!el) return;
  el.textContent = "";
  setTimeout(() => {
    el.textContent = message;
  }, 50);
}

// After a page change, put keyboard and screen-reader focus on the page heading (without scrolling).
export function focusHeading() {
  const h = document.querySelector("#app h1");
  if (!h) return;
  h.tabIndex = -1;
  h.focus({ preventScroll: true });
}

// Scroll to a section of the article and move focus to its heading, so the jump is also announced.
export function jumpToSection(id) {
  const el = document.getElementById(id);
  if (!el) return;
  const fold = el.querySelector(":scope > h2 > .foldbtn");
  if (fold && fold.getAttribute("aria-expanded") === "false") fold.click();
  el.scrollIntoView();
  const h = el.querySelector("h2");
  if (h) {
    h.tabIndex = -1;
    h.focus({ preventScroll: true });
  }
}

// Bolds the figures in a sentence (amounts and percentages) so a skimmer can follow the story by its numbers.
// Works on text that has already been escaped.
const FIGURE =
  /[£$€]\d[\d,]*(?:\.\d+)?(?:\s?(?:bn|m|k|billion|million|trillion))?|\d[\d,]*(?:\.\d+)?\s?%/g;
export function emphasise(escaped) {
  return escaped.replace(FIGURE, (m) => `<b class="num">${m}</b>`);
}

// Splits a long step into a lead (read first) and the rest (behind a tap). Nothing is removed: the two parts
// joined are the original text.
export function splitStep(text, longerThan = 30) {
  const words = String(text).trim().split(/\s+/);
  if (words.length <= longerThan) return { lead: words.join(" "), more: "" };
  let cut = 24;
  for (let i = longerThan - 1; i >= 13; i--) {
    if (/[,:;]$/.test(words[i])) {
      cut = i + 1;
      break;
    }
  }
  return { lead: words.slice(0, cut).join(" "), more: words.slice(cut).join(" ") };
}
