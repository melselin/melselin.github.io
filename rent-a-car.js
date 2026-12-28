/* The two demos on the rent-a-car page. They follow the rules of the real API (RentalService.java). */
(() => {
  const fr = document.documentElement.lang === "fr";
  const say = (en, french) => (fr ? french : en);
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const $ = (s, r = document) => r.querySelector(s);
  const make = (tag, props = {}, ...kids) => { const el = Object.assign(document.createElement(tag), props); el.append(...kids); return el; };

  /* ---- The booking desk ---- */
  (() => {
    const box = $("#counter"), fleet = $(".fleet", box), days = $(".days", box), msg = $(".say", box);
    const sent = $(".sent", box), back = $(".back", box), cancel = $("[data-cancel]", box);
    const money = (n) => new Intl.NumberFormat(fr ? "fr-FR" : "en-GB", { style: "currency", currency: "EUR" }).format(n);
    // Prices in cents, days counted from today.
    const cars = [
      { id: 1, brand: "Fiat", model: "Egea", price: 3200, taken: [[3, 5], [11, 12]] },
      { id: 2, brand: "Renault", model: "Clio", price: 3550, taken: [[1, 2], [8, 10]] },
      { id: 3, brand: "Toyota", model: "Yaris", price: 4100, taken: [[6, 9]] },
      { id: 4, brand: "Volkswagen", model: "Golf", price: 4800, taken: [[2, 4], [7, 7], [13, 14]] },
    ];
    let car = cars[1], first = 0, mine = [], nextId = 41;
    const date = (n) => { const d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() + n); return d; };
    const iso = (n) => { const d = date(n), two = (x) => String(x).padStart(2, "0"); return `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}`; };
    const words = (n) => date(n).toLocaleDateString(fr ? "fr-FR" : "en-GB", { weekday: "long", day: "numeric", month: "long" });
    const own = () => mine.filter((r) => r.car === car);
    const meets = ([a, b], from, to) => a <= to && b >= from;

    const answer = (request, status, body) => {
      const name = { 200: "200 OK", 201: "201 Created", 204: "204 No Content", 400: "400 Bad Request", 409: "409 Conflict" }[status];
      sent.textContent = request;
      back.className = "back" + (status >= 400 ? " bad" : "");
      back.replaceChildren(make("b", { textContent: name }), body ? JSON.stringify(body, null, 2) : "");
    };
    const problem = (title, status, detail) => ({ type: "about:blank", title, status, detail, instance: "/api/rentals" });

    const draw = () => {
      [...days.children].forEach((b, i) => {
        const n = i + 1, isMine = own().some((r) => meets([r.from, r.to], n, n)), isTaken = car.taken.some((t) => meets(t, n, n));
        b.className = first === n ? "first" : isMine ? "mine" : isTaken ? "taken" : "";
        const state = first === n ? say("first day", "premier jour") : isMine ? say("yours", "à vous") : isTaken ? say("taken", "pris") : say("free", "libre");
        b.setAttribute("aria-label", `${words(n)}, ${state}`);
      });
      cancel.hidden = !own().length;
    };

    const book = (from, to) => {
      const request = `POST /api/rentals { "carId": ${car.id}, "startDate": "${iso(from)}", "endDate": "${iso(to)}" }`;
      if (to < from) {
        answer(request, 400, problem("Bad Request", 400, "The rental cannot end before it starts."));
        msg.textContent = say("The last day comes before the first one, so the API refuses.", "Le dernier jour vient avant le premier, alors l’API refuse.");
      } else if (car.taken.some((t) => meets(t, from, to)) || own().some((r) => meets([r.from, r.to], from, to))) {
        answer(request, 409, problem("Conflict", 409, "This car is already taken on some of these days."));
        msg.textContent = say("Some of these days are taken, so the API refuses. Try other days, or another car.", "Certains de ces jours sont pris, alors l’API refuse. Essayez d’autres jours, ou une autre voiture.");
      } else {
        const length = to - from + 1, total = (length * car.price) / 100, id = nextId++;
        mine.push({ id, car, from, to });
        answer(request, 201, { id, carId: car.id, car: car.model, customerId: 7, employeeId: null, startDate: iso(from), endDate: iso(to), days: length, dailyPrice: car.price / 100, totalPrice: total, cancelled: false });
        msg.textContent = length === 1
          ? say(`The ${car.model} is yours for one day: ${money(total)}.`, `La ${car.model} est à vous pour un jour\u00a0: ${money(total)}.`)
          : say(`The ${car.model} is yours for ${length} days: ${money(total)}.`, `La ${car.model} est à vous pour ${length} jours\u00a0: ${money(total)}.`);
      }
    };

    const start = () => say(`The ${car.model} costs ${money(car.price / 100)} a day. Click your first day.`, `La ${car.model} coûte ${money(car.price / 100)} par jour. Cliquez sur le premier jour.`);
    const show = () => {
      const booked = [...car.taken, ...own().map((r) => [r.from, r.to])].sort((a, b) => a[0] - b[0]);
      answer(`GET /api/cars/${car.id}/booked`, 200, booked.map(([a, b]) => ({ startDate: iso(a), endDate: iso(b) })));
      first = 0; msg.textContent = start(); draw();
    };
    cars.forEach((c) => {
      const input = make("input", { type: "radio", name: "car", checked: c === car });
      input.addEventListener("change", () => { car = c; show(); });
      fleet.append(make("label", {}, input, make("b", { textContent: c.model }), c.brand));
    });
    for (let n = 1; n <= 14; n++) {
      const b = make("button", { type: "button" }, date(n).toLocaleDateString(fr ? "fr-FR" : "en-GB", { weekday: "short" }), make("b", { textContent: date(n).getDate() }));
      b.addEventListener("click", () => {
        if (!first) { first = n; msg.textContent = say(`From ${words(n)}. Now click your last day. It can be the same one.`, `À partir du ${words(n)}. Cliquez maintenant sur le dernier jour. Cela peut être le même.`); }
        else { const from = first; first = 0; book(from, n); }
        draw();
      });
      days.append(b);
    }
    cancel.addEventListener("click", () => {
      const r = own().at(-1); mine = mine.filter((x) => x !== r);
      answer(`DELETE /api/rentals/${r.id}`, 204);
      msg.textContent = say("Cancelled. The days are free again.", "Annulé. Les jours sont de nouveau libres.");
      first = 0; draw(); (cancel.hidden ? days.children[r.from - 1] : cancel).focus();
    });
    show();
  })();

  /* ---- Two people, one car: the same two requests, without and with a lock on the car's row ---- */
  (() => {
    const box = $("#track"), lanes = [...box.querySelectorAll("ol")], msg = $(".say", box);
    const looks = say("Looks at the dates: free", "Regarde les dates\u00a0: libre"), saves = say("Saves the rental", "Enregistre la location"), gets = say("201, the car is yours", "201, la voiture est à vous");
    // [lane, row, kind, text]
    const plans = [
      { steps: [[0, 1, "", looks], [1, 1, "", looks], [0, 2, "", saves], [1, 2, "", saves], [0, 3, "ok", gets], [1, 3, "ok", gets]],
        end: say("Both have an answer that says yes, and there is only one car.", "Tous les deux ont reçu un oui, et il n’y a qu’une voiture.") },
      { steps: [[0, 1, "", say("Locks the car, looks: free", "Verrouille la voiture, regarde\u00a0: libre")], [1, 1, "wait", say("Waits for the lock…", "Attend le verrou…")], [0, 2, "", say("Saves, opens the lock", "Enregistre, ouvre le verrou")], [0, 3, "ok", gets], [1, 3, "", say("Locks the car, looks: taken", "Verrouille la voiture, regarde\u00a0: pris")], [1, 4, "bad", say("409, already taken", "409, déjà prise")]],
        end: say("Anna gets the car. Ben knows it at once and can choose another one.", "Anna obtient la voiture. Ben le sait tout de suite et peut en choisir une autre.") },
    ];
    let job = 0;
    box.querySelectorAll("[data-run]").forEach((b) => b.addEventListener("click", () => {
      clearTimeout(job); lanes.forEach((l) => l.replaceChildren());
      const { steps, end } = plans[b.dataset.run]; let i = 0;
      msg.textContent = say("Both click at the same moment…", "Les deux cliquent au même moment…");
      const step = () => {
        const s = steps[i++]; if (!s) { msg.textContent = end; return; }
        const [lane, row, kind, text] = s, li = make("li", { className: kind, textContent: text }); li.style.gridRow = row;
        lanes[lane].append(li);
        if (calm) step(); else job = setTimeout(step, 700);
      };
      step();
    }));
  })();
})();
