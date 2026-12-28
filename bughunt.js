// A small web version of the bug hunts in INT++. The rounds come from the game.
{
  const say = (en, fr) => (document.documentElement.lang === "fr" ? fr : en);   // fr.html uses the same scripts
  const rounds = [
    {
      symptom: say("water_all() forgets the first of the five pots", "water_all() oublie le premier des cinq pots"),
      bug: 4,
      why: say("Arrays start at 0, so i = 1 skips the first pot.", "Les tableaux commencent à 0, donc i = 1 saute le premier pot."),
      code: ["void\twater_all(int *pots)", "{", "\tint\ti;", "", "\ti = 1;", "\twhile (i < 5)", "\t{", "\t\twater(&pots[i]);", "\t\ti++;", "\t}", "}"],
    },
    {
      symptom: say("The worse you tap, the more \"PERFECT\"", "Plus on tape mal, plus c’est « PERFECT »"),
      bug: 2,
      why: say("The comparison is the wrong way round: a perfect tap is only a few milliseconds off.", "La comparaison est à l’envers : une frappe parfaite n’a que quelques millisecondes d’écart."),
      code: ["char\t*judge(int ms_off)", "{", "\tif (ms_off > 5)", "\t\treturn (\"PERFECT\");", "\treturn (\"MISS\");", "}"],
    },
    {
      symptom: say("Every night he gets one day MORE", "Chaque nuit, il gagne un jour de PLUS"),
      bug: 3,
      why: say("days_left++ adds a day. It should be days_left--.", "days_left++ ajoute un jour. Il faut écrire days_left--."),
      code: ["int\tnext_day(int days_left)", "{", "\tif (days_left > 0)", "\t\tdays_left++;", "\treturn (days_left);", "}"],
    },
  ];

  const $ = (id) => document.getElementById(id);
  const list = $("code"), answer = $("answer"), next = $("next"), score = $("score");
  let round = 0, misses = 0;

  const show = () => {
    const r = rounds[round];
    $("symptom").textContent = r.symptom;
    answer.textContent = say("Click the line you think is wrong.", "Cliquez sur la ligne qui vous semble fausse.");
    score.textContent = say(`Bug ${round + 1} of ${rounds.length}`, `Bug ${round + 1} sur ${rounds.length}`);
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
      answer.textContent = say("That line is fine. Try another one.", "Cette ligne est correcte. Essayez-en une autre.");
      return;
    }
    button.className = "hit";
    list.querySelectorAll("button").forEach((b) => (b.disabled = true));
    answer.textContent = r.why;
    const last = round === rounds.length - 1;
    if (last) score.textContent = misses
      ? say(`All bugs found, with ${misses} wrong ${misses === 1 ? "guess" : "guesses"}.`, `Tous les bugs trouvés, avec ${misses} ${misses === 1 ? "erreur" : "erreurs"}.`)
      : say("All bugs found, without one wrong guess!", "Tous les bugs trouvés, sans une seule erreur !");
    next.textContent = last ? say("Play again", "Rejouer") : say("Next bug", "Bug suivant");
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
