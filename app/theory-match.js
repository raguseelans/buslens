// Finds the course theory inside a piece of text: the article's key terms and the parts of its "concepts to bring
// in". It knows nothing about economics: it only matches the words the article's own data lists. Plurals and tenses
// are ignored ("shifts" matches "shift") and small gaps are allowed ("cost of production" matches "cost of
// production"), but it will miss a step that does not use the course words, and says nothing about that step.

const STOP = new Set([
  "a",
  "an",
  "the",
  "of",
  "in",
  "on",
  "for",
  "to",
  "and",
  "as",
  "by",
  "is",
  "are",
  "at",
  "its",
  "their",
  "with",
]);

function stem(word) {
  let w = word
    .toLowerCase()
    .replace(/\u2019/g, "'")
    .replace(/'s$/, "");
  for (const suf of ["ing", "ed", "es", "s"]) {
    if (w.length > 5 && w.endsWith(suf)) {
      w = w.slice(0, -suf.length);
      break;
    }
    if (suf === "s" && w.length > 3 && w.endsWith("s") && !w.endsWith("ss")) {
      w = w.slice(0, -1);
      break;
    }
  }
  // misallocation / misallocated, production / producing: bring word families to the same root
  if (w.length > 7 && w.endsWith("ation")) return w.slice(0, -5) + "at";
  if (w.length > 7 && w.endsWith("tion")) return w.slice(0, -4);
  return w;
}

const WORD = /[A-Za-z0-9£$%][A-Za-z0-9'’-]*/g;
const contentStems = (text) =>
  (String(text).match(WORD) || []).filter((w) => !STOP.has(w.toLowerCase())).map(stem);
const upFirst = (t) => t.charAt(0).toUpperCase() + t.slice(1);
const noArticle = (t) => t.trim().replace(/^(?:a|an|the)\s+/i, "");

// Every phrase worth looking for, each with what to show for it. The terms come first, so a phrase that is both a
// term and a concept shows the term (and its definition). Built the same way every time, so an index is stable.
export function buildPhrases(art) {
  const phrases = [],
    seen = new Map();
  const conceptOf = new Map(); // stem key -> concept number, for phrases that are one of the concepts
  const concepts = (art.theory && art.theory.concepts) || [];
  const fragments = (c) => c.split(/\s+(?:and|of|in|on|for|as|by)\s+|,\s*/);
  concepts.forEach((c, ci) => {
    conceptOf.set(contentStems(c).join(" "), ci);
    fragments(c).forEach((f) => {
      const k = contentStems(f);
      if (k.length >= 2 && !conceptOf.has(k.join(" "))) conceptOf.set(k.join(" "), ci);
    });
  });
  const add = (text, label, kind, extra) => {
    const key = contentStems(text);
    const id = key.join(" ");
    if (!key.length || seen.has(id)) return;
    seen.set(id, phrases.length);
    const concept = conceptOf.has(id) ? conceptOf.get(id) : null;
    phrases.push({ key, label, kind, concept, ...extra });
  };
  (art.key_terms || []).forEach((t) => {
    const m = /^(.*?)\s*\(([^)]+)\)\s*$/.exec(t.term);
    add(t.term, t.term, "term", { definition: t.definition });
    if (m) {
      add(m[1], t.term, "term", { definition: t.definition });
      add(m[2], t.term, "term", { definition: t.definition });
    }
  });
  concepts.forEach((c, ci) => {
    add(c, c, "concept", { concept: ci, whole: c });
    fragments(c).forEach((f) => {
      if (contentStems(f).length >= 2)
        add(f, upFirst(noArticle(f)), "concept", { concept: ci, whole: c });
    });
  });
  return phrases;
}

// The spans of `text` that are course theory: [{start, end, ref}] where ref indexes the phrases from buildPhrases.
// Only the first mention of each phrase is marked, so a step is not covered in highlighting.
export function findTheory(text, phrases) {
  const toks = [];
  for (const m of String(text).matchAll(WORD))
    toks.push({
      stem: stem(m[0]),
      start: m.index,
      end: m.index + m[0].length,
      stop: STOP.has(m[0].toLowerCase()),
    });
  const found = [];
  phrases.forEach((p, ref) => {
    const n = p.key.length;
    for (let i = 0; i < toks.length; i++) {
      if (toks[i].stop || toks[i].stem !== p.key[0]) continue;
      let j = i,
        k = 0,
        last = i;
      while (j < toks.length && k < n) {
        if (toks[j].stop) {
          j++;
          continue;
        }
        if (toks[j].stem !== p.key[k]) break;
        last = j;
        k++;
        j++;
        if (k < n && j - last > 3) break;
      }
      if (k === n) {
        found.push({ start: toks[i].start, end: toks[last].end, ref, long: n });
        break; // first mention only
      }
    }
  });
  // longest phrase wins where two overlap
  found.sort((a, b) => b.end - b.start - (a.end - a.start));
  const chosen = [];
  for (const s of found)
    if (chosen.every((c) => s.end <= c.start || s.start >= c.end)) chosen.push(s);
  return chosen.sort((a, b) => a.start - b.start);
}

// The course theory to show in each chain step, as {steps: [[{start, end, ref}]], refs: [{label, definition, whole,
// concept}]}. When the writer marked it (theory.chain_theory) those marks are used exactly; otherwise it is guessed
// from the key terms and concepts, which finds less.
export function theoryForChain(art) {
  const th = art.theory || {},
    chain = th.chain || [];
  if (Array.isArray(th.chain_theory)) {
    const terms = new Map((art.key_terms || []).map((t) => [t.term, t.definition])),
      refs = [];
    const steps = chain.map((text, i) => {
      const low = text.toLowerCase(),
        found = [];
      (th.chain_theory[i] || []).forEach((mk) => {
        const start = low.indexOf(mk.phrase.toLowerCase());
        if (start < 0) return;
        refs.push({
          label: mk.term || upFirst(noArticle(mk.phrase)),
          definition: mk.term ? terms.get(mk.term) : undefined,
          whole: mk.concept,
          concept: (th.concepts || []).indexOf(mk.concept),
        });
        found.push({ start, end: start + mk.phrase.length, ref: refs.length - 1 });
      });
      found.sort((a, b) => a.start - b.start);
      return found.filter((f, k) => k === 0 || f.start >= found[k - 1].end);
    });
    return { steps, refs };
  }
  const phrases = buildPhrases(art);
  return { steps: chain.map((text) => findTheory(text, phrases)), refs: phrases };
}
