// A small web version of the bug hunts in INT++. The rounds come from the game.
{
  const rounds = [
    {
      symptom: "water_all() forgets the first of the five pots",
      bug: 4,
      why: "Arrays start at 0, so i = 1 skips the first pot.",
      code: ["void\twater_all(int *pots)", "{", "\tint\ti;", "", "\ti = 1;", "\twhile (i < 5)", "\t{", "\t\twater(&pots[i]);", "\t\ti++;", "\t}", "}"],
    },
    {
      symptom: "The worse you tap, the more \"PERFECT\"",
      bug: 2,
      why: "The comparison is the wrong way round: a perfect tap is only a few milliseconds off.",
      code: ["char\t*judge(int ms_off)", "{", "\tif (ms_off > 5)", "\t\treturn (\"PERFECT\");", "\treturn (\"MISS\");", "}"],
    },
    {
      symptom: "Every night he gets one day MORE",
      bug: 3,
      why: "days_left++ adds a day. It should be days_left--.",
      code: ["int\tnext_day(int days_left)", "{", "\tif (days_left > 0)", "\t\tdays_left++;", "\treturn (days_left);", "}"],
    },
  ];

  const $ = (id) => document.getElementById(id);
  const list = $("code"), answer = $("answer"), next = $("next"), score = $("score");
  let round = 0, misses = 0;

  const show = () => {
    const r = rounds[round];
    $("symptom").textContent = r.symptom;
    answer.textContent = "Click the line you think is wrong.";
    score.textContent = `Bug ${round + 1} of ${rounds.length}`;
    next.hidden = true;
    list.replaceChildren(...r.code.map((text, i) => {
      const li = document.createElement("li"), b = document.createElement("button");
      b.type = "button";
      b.textContent = text;
      b.dataset.n = i + 1;
      b.disabled = !/\w/.test(text); // braces and empty lines can't be the bug
      b.addEventListener("click", () => pick(b, i));
      li.append(b);
      return li;
    }));
  };

  const pick = (button, i) => {
    const r = rounds[round];
    if (i !== r.bug) {
      misses++;
      button.className = "bad";
      button.disabled = true;
      answer.textContent = "That line is fine. Try another one.";
      return;
    }
    button.className = "hit";
    list.querySelectorAll("button").forEach((b) => (b.disabled = true));
    answer.textContent = r.why;
    const last = round === rounds.length - 1;
    if (last) score.textContent = misses ? `All bugs found, with ${misses} wrong ${misses === 1 ? "guess" : "guesses"}.` : "All bugs found, without one wrong guess!";
    next.textContent = last ? "Play again" : "Next bug";
    next.hidden = false;
    next.focus({ preventScroll: true });
  };

  next.addEventListener("click", () => {
    round = (round + 1) % rounds.length;
    if (round === 0) misses = 0;
    show();
  });

  show();
}
