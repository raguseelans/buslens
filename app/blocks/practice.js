// The practice section. Every label, mark total, skill name, answer-box size and marking-level table comes from the
// curriculum config (looked up by the question's kind, or by label key). No wording about marking is written in this file.
import { announce, esc, plural } from "../util.js";
import { loadProgress, saveProgress } from "../progress.js";

// A written answer unlocks the guide once it has this many words (or the student says they wrote it on paper).
const MIN_WORDS = 8;
const wordCount = (text) =>
  String(text || "")
    .trim()
    .split(/\s+/)
    .filter(Boolean).length;

const lines = (n) => `<div class="lines" aria-hidden="true">${"<i></i>".repeat(n)}</div>`;
const list = (items) => `<ul class="tight">${items.map((p) => `<li>${esc(p)}</li>`).join("")}</ul>`;

function mcqHtml(q, i, total, cur) {
  return (
    `<div class="q mcq" data-i="${i}" data-answer="${esc(q.answer_key)}" data-expl="${esc(q.explanation)}"${i ? " hidden" : ""}>` +
    `<div class="qlabel">${esc(cur.label("question_of", { n: i + 1, total }))} &middot; ${esc(cur.mcqType(q.type))}${pointTag(q, cur)}</div><div class="qtxt">${esc(q.prompt)}</div><div class="opts">` +
    q.options
      .map(
        (o) =>
          `<button type="button" class="opt" data-k="${esc(o.key)}" aria-disabled="false" aria-pressed="false"><span class="l">${esc(o.key)}</span><span class="otxt">${esc(o.text)}</span><span class="mk"></span></button>`,
      )
      .join("") +
    '</div><div class="explain" hidden></div><div class="mcqnav no-print">' +
    (i
      ? `<button type="button" class="btn prev">${esc(cur.label("prev_question"))}</button>`
      : "") +
    `<button type="button" class="btn primary check" disabled>${esc(cur.label("check_answer"))}</button>` +
    '<button type="button" class="btn primary next" hidden></button></div></div>'
  );
}

// Each point in the guide has a tick box, so a student can check their own answer against it.
function guideHtml(q, cur) {
  const rows = q.answer_guide.rows;
  let k = 0;
  const points = (items) =>
    `<ul class="tight">${items
      .map(
        (p) =>
          `<li><label class="tick"><input type="checkbox" data-sm="${esc(q.id)}" data-i="${k++}"><span>${esc(p)}</span></label></li>`,
      )
      .join("")}</ul>`;
  let html =
    `<h4>${esc(cur.label("answer_guide"))}</h4><p class="note no-print" style="margin:0 0 .6rem">${esc(cur.label("selfmark_hint"))}</p><div class="ao">` +
    rows
      .map(
        (r) =>
          `<b>${esc(cur.skill(r.skill).label)}${r.marks != null ? " &middot; " + marks(r.marks, cur) : ""}</b><span>${points(r.points)}</span>`,
      )
      .join("") +
    `</div><p class="selftotal no-print" data-st="${esc(q.id)}" data-total="${k}"></p>`;
  (q.answer_guide.notes || []).forEach((n) => {
    html += `<p class="note" style="margin:.8rem 0 0">${esc(n)}</p>`;
  });
  return html;
}

function levelsHtml(kind, cur) {
  const tables = kind.level_tables || [];
  if (!tables.length) return "";
  return (
    `<h4>${esc(cur.label("marking_levels"))}</h4>` +
    tables
      .map(
        (t) =>
          `<h5>${esc(cur.label("table_heading", { label: t.label, max: t.max }))}</h5><div class="levels">` +
          t.levels
            .map(
              (l) =>
                `<div class="level"><b>${esc(cur.label("level_heading", { level: l.level, min: l.marks[0], max: l.marks[1] }))}</b>${list(l.descriptors)}</div>`,
            )
            .join("") +
          `<div class="level"><b>${esc(cur.label("zero_marks"))}</b> ${esc(t.zero)}</div></div>`,
      )
      .join("")
  );
}

// After reading the guide a student can enter their own mark and pick the level their answer matches.
function selfScoreHtml(q, kind, cur) {
  const total = kind.total_marks;
  let html = `<div class="selfscore no-print"><label>${esc(cur.label("selfmark_mark"))} <input type="number" inputmode="numeric" min="0"${total != null ? ` max="${total}"` : ""} data-mark="${esc(q.id)}"> ${total != null ? "/ " + total : ""}</label>`;
  (kind.level_tables || []).forEach((t, ti) => {
    html +=
      `<fieldset class="levelpick"><legend>${esc(cur.label("level_pick"))} ${esc(cur.label("table_heading", { label: t.label, max: t.max }))}</legend>` +
      [0, ...t.levels.map((l) => l.level)]
        .map(
          (lv) =>
            `<label class="tick"><input type="radio" name="lvl-${esc(q.id)}-${ti}" data-lv="${esc(q.id)}" data-t="${ti}" value="${lv}"><span>${esc(lv === 0 ? cur.label("zero_marks") : cur.label("level_heading", { level: lv, min: t.levels.find((l) => l.level === lv).marks[0], max: t.levels.find((l) => l.level === lv).marks[1] }))}</span></label>`,
        )
        .join("") +
      "</fieldset>";
  });
  return html + "</div>";
}

function writtenHtml(q, cur) {
  const kind = cur.kind(q.kind);
  const big = kind.answer_size === "large";
  return (
    `<h3 style="margin-top:2rem">${esc(cur.label("written_heading", { label: kind.label, marks: marks(kind.total_marks, cur) }))}${pointTag(q, cur)}</h3>` +
    `<div class="q"><div class="qtxt">${esc(q.prompt)}</div>` +
    `<textarea class="attempt" data-for="${esc(q.id)}"${big ? ' style="min-height:13rem"' : ""} aria-label="${esc(cur.label("answer_input"))}" aria-describedby="hint-${esc(q.id)}"></textarea>${lines(big ? 16 : 8)}` +
    `<p class="hint no-print" id="hint-${esc(q.id)}" data-hint="${esc(q.id)}"></p>` +
    `<div class="revealrow no-print"><button type="button" class="btn reveal" data-target="ans-${esc(q.id)}" data-attempt="${esc(q.id)}">${esc(cur.label("reveal_show"))}</button>` +
    `<button type="button" class="btn paper" data-paper="${esc(q.id)}">${esc(cur.label("on_paper"))}</button></div>` +
    `<div class="answer" id="ans-${esc(q.id)}" hidden>${guideHtml(q, cur)}${levelsHtml(kind, cur)}${selfScoreHtml(q, kind, cur)}</div></div>`
  );
}

const marks = (n, cur) => plural(n, cur.label("mark"));

function pointTag(q, cur) {
  return q.point && cur.point(q.point)
    ? ` &middot; ${esc(cur.config.site.point_label)} ${esc(q.point)}`
    : "";
}

export default {
  id: "practice",
  navKey: "nav_practice",
  fold: true, // starts closed on a phone
  foldMeta: (art, ctx) => ctx.cur.label("fold_questions", { n: (art.questions || []).length }),

  render(art, ctx) {
    const qs = art.questions || [];
    if (!qs.length) return "";
    const cur = ctx.cur;
    const mcqs = qs.filter((q) => q.kind === "mcq");
    let html = "";
    if (mcqs.length) {
      const kind = cur.kind("mcq");
      html +=
        `<h3>${esc(cur.label("mcq_heading", { label: kind.label, marks: marks(kind.total_marks, cur) }))}</h3><div id="mcqs">` +
        `<ol class="mprog no-print" aria-hidden="true">${mcqs.map(() => "<li></li>").join("")}</ol>` +
        mcqs.map((q, i) => mcqHtml(q, i, mcqs.length, cur)).join("") +
        `<div class="q" id="mcqresult" hidden><div class="qtxt" id="mcqscore" tabindex="-1"></div>` +
        `<h4 class="rvhead">${esc(cur.label("mcq_review_heading"))}</h4><ul class="review" id="mcqreview"></ul>` +
        `<div class="mcqnav"><button type="button" class="btn primary" id="mcqmissed" hidden>${esc(cur.label("retry_missed"))}</button>` +
        `<button type="button" class="btn" id="mcqretry">${esc(cur.label("try_again"))}</button></div></div></div>`;
    }
    html += qs
      .filter((q) => q.kind !== "mcq")
      .map((q) => writtenHtml(q, cur))
      .join("");
    return `<section id="sec-practice"><h2>${esc(cur.label("practice_heading"))}</h2><p class="pprog no-print" id="pprog" hidden></p>${html}</section>`;
  },

  mount(root, art, ctx) {
    const cur = ctx.cur,
      teacher = ctx.isTeacher();
    // Saved on this device only, and never for a teacher (their article ids can include unpublished ones).
    const saved = teacher ? {} : loadProgress(art.id);
    const mem = {
      drafts: saved.drafts || {},
      ticks: saved.ticks || {},
      paper: saved.paper || {},
      marks: saved.marks || {},
      levels: saved.levels || {},
      mcqDone: !!saved.mcqDone,
    };
    let canSave = !teacher;
    const persist = () => {
      if (canSave) canSave = saveProgress(art.id, mem);
    };

    const written = [...root.querySelectorAll(".reveal")];
    const qs = [...root.querySelectorAll("#mcqs .mcq[data-i]")];
    const attempted = (id) => !!mem.paper[id] || wordCount(mem.drafts[id]) >= MIN_WORDS;
    const progress = root.querySelector("#pprog");
    const updateProgress = () => {
      if (!progress || teacher) return;
      const total = (qs.length ? 1 : 0) + written.length;
      const done =
        (qs.length && mem.mcqDone ? 1 : 0) +
        written.filter((b) => attempted(b.dataset.attempt)).length;
      progress.textContent =
        cur.label("practice_progress", { done, total }) +
        (canSave ? " · " + cur.label("saved_note") : "");
      progress.hidden = false;
    };

    // ---- Single-answer questions: one at a time, with a way back, a review at the end and a retry for misses.
    const picks = qs.map(() => null);
    let queue = null; // while retrying the missed ones: the question numbers still to answer
    const bar = [...root.querySelectorAll(".mprog li")];
    const result = root.querySelector("#mcqresult");
    const isRight = (n) => picks[n] === qs[n].dataset.answer;
    const nextIndex = (n) =>
      queue ? queue.find((i) => i > n) : n < qs.length - 1 ? n + 1 : undefined;

    const paint = (now) =>
      bar.forEach((li, n) => {
        li.className = picks[n] === null ? (n === now ? "now" : "") : isRight(n) ? "ok" : "no";
      });
    const refreshNav = (n) => {
      const next = qs[n].querySelector(".next");
      next.textContent = cur.label(nextIndex(n) === undefined ? "see_score" : "next_question");
      next.hidden = picks[n] === null;
      qs[n].querySelector(".check").hidden = picks[n] !== null;
    };
    const show = (n) => {
      qs.forEach((q, i) => {
        q.hidden = i !== n;
      });
      result.hidden = true;
      paint(n);
      refreshNav(n);
    };
    const chosen = qs.map(() => null); // the option selected but not yet checked
    const reset = (n) => {
      picks[n] = null;
      chosen[n] = null;
      const q = qs[n];
      q.querySelector(".check").disabled = true;
      q.querySelectorAll(".opt").forEach((o) => {
        o.setAttribute("aria-disabled", "false");
        o.setAttribute("aria-pressed", "false");
        o.classList.remove("sel");
        o.classList.remove("correct", "wrong");
        o.querySelector(".mk").textContent = "";
      });
      q.querySelector(".explain").hidden = true;
    };
    const finish = () => {
      qs.forEach((q) => {
        q.hidden = true;
      });
      const score = picks.filter((p, n) => p !== null && isRight(n)).length;
      const text = cur.label("score", { score, total: qs.length });
      const scoreEl = root.querySelector("#mcqscore");
      scoreEl.textContent = text;
      const optText = (n, k) => {
        const o = qs[n].querySelector(`.opt[data-k="${k}"]`);
        return o ? `${k} ${o.querySelector(".otxt").textContent}` : k;
      };
      const rv = root.querySelector("#mcqreview");
      rv.innerHTML = "";
      qs.forEach((q, n) => {
        const li = document.createElement("li");
        li.className = isRight(n) ? "ok" : "no";
        const head = document.createElement("b");
        head.textContent = cur.label(isRight(n) ? "mcq_right" : "mcq_wrong");
        const prompt = document.createElement("span");
        prompt.textContent = q.querySelector(".qtxt").textContent;
        const line = document.createElement("span");
        line.className = "rl";
        line.textContent = isRight(n)
          ? cur.label("mcq_review_right", { answer: optText(n, q.dataset.answer) })
          : cur.label("mcq_review_line", {
              yours: optText(n, picks[n]),
              answer: optText(n, q.dataset.answer),
            });
        li.append(head, prompt, line);
        rv.append(li);
      });
      root.querySelector("#mcqmissed").hidden = score === qs.length;
      paint(-1);
      result.hidden = false;
      mem.mcqDone = true;
      persist();
      updateProgress();
      scoreEl.focus({ preventScroll: true });
      announce(text);
    };

    qs.forEach((q, n) => {
      // Choosing an option only selects it; the check button commits it, so a stray tap does not count.
      q.querySelectorAll(".opt").forEach((b) => {
        b.onclick = () => {
          if (picks[n] !== null) return; // answered: the options stay focusable but do nothing
          chosen[n] = b.dataset.k;
          q.querySelectorAll(".opt").forEach((o) => {
            const on = o === b;
            o.classList.toggle("sel", on);
            o.setAttribute("aria-pressed", String(on));
          });
          q.querySelector(".check").disabled = false;
        };
      });
      q.querySelector(".check").onclick = () => {
        if (picks[n] !== null || chosen[n] === null) return;
        const pick = chosen[n],
          ans = q.dataset.answer;
        picks[n] = pick;
        q.querySelectorAll(".opt").forEach((o) => {
          o.setAttribute("aria-disabled", "true");
          o.classList.remove("sel");
          // Text as well as colour, so the result never depends on telling green from red.
          if (o.dataset.k === ans) {
            o.classList.add("correct");
            o.querySelector(".mk").textContent = cur.label("mcq_marker_correct");
          } else if (o.dataset.k === pick) {
            o.classList.add("wrong");
            o.querySelector(".mk").textContent = cur.label("mcq_marker_yours");
          }
        });
        const ex = q.querySelector(".explain");
        ex.textContent =
          (pick === ans ? cur.label("correct") : cur.label("incorrect", { answer: ans })) +
          q.dataset.expl;
        ex.hidden = false;
        announce(ex.textContent);
        paint(n);
        refreshNav(n);
        q.querySelector(".next").focus({ preventScroll: true });
      };
      q.querySelector(".next").onclick = () => {
        const nxt = nextIndex(n);
        if (nxt === undefined) finish();
        else show(nxt);
      };
      const prev = q.querySelector(".prev");
      if (prev) prev.onclick = () => show(n - 1);
    });
    const retry = root.querySelector("#mcqretry");
    if (retry)
      retry.onclick = () => {
        queue = null;
        qs.forEach((q, n) => reset(n));
        show(0);
      };
    const missed = root.querySelector("#mcqmissed");
    if (missed)
      missed.onclick = () => {
        queue = qs.map((q, n) => n).filter((n) => !isRight(n));
        queue.forEach(reset);
        show(queue[0]);
      };
    if (qs.length) show(0);

    // ---- Written questions: students unlock the answer guide by making an attempt. Teachers see it at once.
    written.forEach((btn) => {
      const id = btn.dataset.attempt;
      const box = root.querySelector(`textarea[data-for="${id}"]`);
      const hint = root.querySelector(`[data-hint="${id}"]`);
      const paper = root.querySelector(`[data-paper="${id}"]`);
      const target = root.querySelector("#" + btn.dataset.target);
      const showText = cur.label("reveal_show"),
        hideText = cur.label("reveal_hide");
      if (mem.drafts[id]) box.value = mem.drafts[id];
      let wasReady = false;
      const refresh = () => {
        const ready = teacher || attempted(id) || wordCount(box.value) >= MIN_WORDS;
        btn.disabled = !ready;
        paper.hidden = ready;
        hint.textContent = ready
          ? ""
          : cur.label("words_to_unlock", { n: wordCount(box.value), min: MIN_WORDS });
        if (ready && !wasReady && !teacher && target.hidden) announce(cur.label("ready_to_unlock"));
        wasReady = ready;
      };
      box.oninput = () => {
        mem.drafts[id] = box.value;
        persist();
        refresh();
        updateProgress();
      };
      paper.onclick = () => {
        mem.paper[id] = true;
        persist();
        refresh();
        updateProgress();
        btn.focus();
      };
      refresh();
      btn.onclick = () => {
        target.hidden = !target.hidden;
        btn.textContent = target.hidden ? showText : hideText;
      };

      // Self-marking: tick each point in the guide that the answer made.
      const boxes = [...target.querySelectorAll(`input[data-sm="${id}"]`)];
      const total = target.querySelector(`[data-st="${id}"]`);
      const ticked = new Set(mem.ticks[id] || []);
      const tally = (speak) => {
        const text = ticked.size
          ? cur.label("selfmark_total", { n: ticked.size, total: boxes.length })
          : "";
        total.textContent = text;
        if (speak && text) announce(text);
      };
      boxes.forEach((cb) => {
        cb.checked = ticked.has(+cb.dataset.i);
        cb.onchange = () => {
          if (cb.checked) ticked.add(+cb.dataset.i);
          else ticked.delete(+cb.dataset.i);
          mem.ticks[id] = [...ticked];
          persist();
          tally(true);
        };
      });
      tally(false);

      // Own mark and level, saved with the rest.
      const markBox = target.querySelector(`input[data-mark="${id}"]`);
      if (markBox) {
        if (mem.marks[id] != null) markBox.value = mem.marks[id];
        markBox.oninput = () => {
          mem.marks[id] = markBox.value;
          persist();
        };
      }
      mem.levels[id] = mem.levels[id] || {};
      target.querySelectorAll(`input[data-lv="${id}"]`).forEach((r) => {
        r.checked = String(mem.levels[id][r.dataset.t]) === r.value;
        r.onchange = () => {
          mem.levels[id][r.dataset.t] = r.value;
          persist();
        };
      });
    });
    updateProgress();
  },
};
