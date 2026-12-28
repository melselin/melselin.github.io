/* The three small demos on the "42 projects in detail" page. Each follows the rules of my C version. */
(() => {
  const say = (en, fr) => (document.documentElement.lang === "fr" ? fr : en);
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const $ = (s, r = document) => r.querySelector(s);
  const PIX = '"Mouli Pixel", monospace';

  /* ---- Philosophers: everyone takes the left fork, then the right one; even numbers start 15 ms late ---- */
  (() => {
    const box = $("#table"), cv = $("canvas", box), g = cv.getContext("2d");
    const go = $("[data-go]", box), range = $("input", box), out = $("output", box), msg = $(".say", box);
    const N = 5, EAT = 200, SLEEP = 200, SLOW = 10;
    let ph, forks, now, dead, run = 0, last = 0;

    const reset = () => {
      now = 0; dead = 0;
      forks = Array.from({ length: N }, () => ({ by: 0, queue: [] }));
      ph = Array.from({ length: N }, (_, i) => ({ id: i + 1, state: "late", until: (i + 1) % 2 ? 0 : 15, meal: 0, eaten: 0, left: i, right: (i + 1) % N }));
    };
    const grab = (p, f) => {
      const k = forks[f];
      if (k.by === p.id) return true;
      if (!k.by && (!k.queue.length || k.queue[0] === p.id)) { k.by = p.id; k.queue.shift(); return true; }
      if (!k.queue.includes(p.id)) k.queue.push(p.id);
      return false;
    };
    const tick = (limit) => {
      now++;
      for (const p of ph) if (p.state === "eat" && now >= p.until) { forks[p.left].by = forks[p.right].by = 0; p.state = "sleep"; p.until = now + SLEEP; }
      for (const p of ph) {
        if ((p.state === "sleep" || p.state === "late") && now >= p.until) p.state = "wait";
        if (p.state === "wait" && grab(p, p.left) && grab(p, p.right)) { p.state = "eat"; p.meal = now; p.until = now + EAT; p.eaten++; }
      }
      for (const p of ph) if (now - p.meal >= limit) { dead = p.id; p.state = "dead"; return; }
    };

    const COL = { eat: "#3ef08a", sleep: "#5b8def", wait: "#ffb454", late: "#ffb454", dead: "#c42d34" };
    const NAME = { eat: say("eats", "mange"), sleep: say("sleeps", "dort"), wait: say("waits", "attend"), late: say("waits", "attend"), dead: say("starved", "mort") };
    const draw = () => {
      const limit = +range.value, cx = 320, cy = 200;
      g.fillStyle = "#0c1018"; g.fillRect(0, 0, 640, 400);
      g.fillStyle = "#6b3f28"; g.beginPath(); g.ellipse(cx, cy, 128, 84, 0, 0, 7); g.fill();
      g.fillStyle = "#8a5535"; g.beginPath(); g.ellipse(cx, cy - 6, 122, 78, 0, 0, 7); g.fill();
      g.textAlign = "center"; g.textBaseline = "middle";
      const at = (i, rx, ry) => { const a = -Math.PI / 2 + (i * 2 * Math.PI) / N; return [cx + rx * Math.cos(a), cy + ry * Math.sin(a)]; };
      forks.forEach((k, f) => {
        const p = k.by && ph[k.by - 1];
        const [x, y] = p ? at(k.by - 1 + (p.left === f ? -0.17 : 0.17), 138, 92) : at(f - 0.5, 88, 54);
        g.fillStyle = "#e8edf5"; g.fillRect(x - 2, y - 4, 4, 20);
        for (const d of [-6, -2, 2]) g.fillRect(x + d, y - 14, 3, 10);
        g.fillRect(x - 6, y - 6, 11, 4);
      });
      ph.forEach((p, i) => {
        const [x, y] = at(i, 212, 142);
        g.fillStyle = COL[p.state]; g.fillRect(x - 28, y - 28, 56, 56);
        g.fillStyle = "#1b1420"; g.font = "30px " + PIX; g.fillText(p.id, x, y + 2);
        const side = x < cx - 20 ? -1 : x > cx + 20 ? 1 : 0, tx = side ? x + side * 38 : x + 40, w = 66;
        g.textAlign = side < 0 ? "right" : "left"; g.fillStyle = "#fff"; g.font = "20px " + PIX; g.fillText(NAME[p.state], tx, y - 10);
        const bx = side < 0 ? tx - w : tx, full = p.state === "dead" ? 0 : Math.max(0, 1 - (now - p.meal) / limit);
        g.fillStyle = "#39435a"; g.fillRect(bx, y + 6, w, 8);
        g.fillStyle = full > 0.35 ? "#3ef08a" : "#ff6a13"; g.fillRect(bx, y + 6, Math.round(w * full), 8);
        g.textAlign = "center";
      });
      g.fillStyle = "#fff"; g.font = "20px " + PIX; g.fillText(Math.round(now) + " ms", cx, cy - 4);
    };
    const stop = (text) => { cancelAnimationFrame(run); run = 0; go.textContent = say("Start", "Lancer"); if (text) msg.textContent = text; };
    const END = 6000;
    const finish = () => {
      if (dead) stop(say(`Philosopher ${dead} starved after ${now} ms. Give them more time and start again.`, `Le philosophe ${dead} est mort de faim après ${now} ms. Donnez-leur plus de temps et relancez.`));
      else if (now >= END) stop(say(`Six seconds, ${ph.reduce((a, p) => a + p.eaten, 0)} meals, and everybody is alive.`, `Six secondes, ${ph.reduce((a, p) => a + p.eaten, 0)} repas, et tout le monde est en vie.`));
      else return false;
      return true;
    };
    const frame = (t) => {
      let n = Math.min(12, Math.floor((t - last) / SLOW));
      if (n > 0) last = t;
      while (n-- > 0 && !dead && now < END) tick(+range.value);
      draw();
      if (!finish()) run = requestAnimationFrame(frame);
    };
    go.addEventListener("click", () => {
      if (run) return stop(say("Stopped.", "Arrêté."));
      reset(); msg.textContent = say("The bar next to each philosopher shows how long they can still wait.", "La barre à côté de chaque philosophe montre combien de temps il peut encore attendre.");
      go.textContent = say("Stop", "Arrêter"); last = performance.now(); run = requestAnimationFrame(frame);
    });
    range.addEventListener("input", () => { out.textContent = range.value + " ms"; if (!run) { reset(); draw(); } });
    out.textContent = range.value + " ms"; reset();
    draw(); document.fonts?.load("20px " + PIX).then(draw);
  })();

  /* ---- push_swap: all but three to B, then always bring back the cheapest one ---- */
  (() => {
    const box = $("#stacks"), cv = $("canvas", box), g = cv.getContext("2d");
    const go = $("[data-go]", box), mix = $("[data-mix]", box), msg = $(".say", box);
    const N = 40;
    let start, a, b, run = 0;
    const OPS = {
      sa: (a) => a.splice(0, 2, a[1], a[0]), pa: (a, b) => a.unshift(b.shift()), pb: (a, b) => b.unshift(a.shift()),
      ra: (a) => a.push(a.shift()), rb: (a, b) => b.push(b.shift()), rr: (a, b) => { OPS.ra(a); OPS.rb(a, b); },
      rra: (a) => a.unshift(a.pop()), rrb: (a, b) => b.unshift(b.pop()), rrr: (a, b) => { OPS.rra(a); OPS.rrb(a, b); },
    };
    const solve = (from) => {
      const a = [...from], b = [], moves = [], op = (m) => { OPS[m](a, b); moves.push(m); };
      if (a.every((v, i) => !i || a[i - 1] < v)) return moves;
      while (a.length > 3) op("pb");
      const [x, y, z] = a;
      if (x > y && y < z && x < z) op("sa");
      else if (x > y && y > z) { op("sa"); op("rra"); }
      else if (x > y) op("ra");
      else if (y > z && x < z) { op("sa"); op("ra"); }
      else if (y > z) op("rra");
      const up = (i, n) => i <= n >> 1, cost = (i, n) => (up(i, n) ? i : n - i);
      const target = (v) => { let t = -1; a.forEach((w, i) => { if (w > v && (t < 0 || w < a[t])) t = i; }); return t < 0 ? a.indexOf(Math.min(...a)) : t; };
      while (b.length) {
        let best = null;
        b.forEach((v, i) => { const t = target(v), c = cost(i, b.length) + cost(t, a.length); if (!best || c < best.c) best = { c, v, w: a[t], ub: up(i, b.length), ua: up(t, a.length) }; });
        const { v, w, ua, ub } = best;
        if (ua === ub) while (b[0] !== v && a[0] !== w) op(ua ? "rr" : "rrr");
        while (b[0] !== v) op(ub ? "rb" : "rrb");
        while (a[0] !== w) op(ua ? "ra" : "rra");
        op("pa");
      }
      const first = up(a.indexOf(0), a.length); while (a[0] !== 0) op(first ? "ra" : "rra");
      return moves;
    };
    const draw = (move = "") => {
      g.fillStyle = "#0c1018"; g.fillRect(0, 0, 640, 320);
      g.fillStyle = "#39435a"; g.fillRect(318, 0, 4, 320);
      const bar = (s, x) => s.forEach((v, i) => { g.fillStyle = `hsl(${48 - (v / N) * 60} 90% ${64 - (v / N) * 18}%)`; g.fillRect(x, 24 + i * 7, 12 + v * 6.4, 5); });
      bar(a, 14); bar(b, 336);
      g.textBaseline = "alphabetic"; g.font = "20px " + PIX; g.fillStyle = "#fff"; g.textAlign = "right"; g.fillText("A", 306, 20); g.fillText("B", 628, 20);
      g.textAlign = "left"; g.fillStyle = "#ffd62e"; g.fillText(move, 14, 18);
    };
    const idle = () => { run = 0; go.disabled = false; };
    const shuffle = () => {
      cancelAnimationFrame(run); idle();
      start = Array.from({ length: N }, (_, i) => i);
      for (let i = N - 1; i; i--) { const j = Math.floor(Math.random() * (i + 1)); [start[i], start[j]] = [start[j], start[i]]; }
      a = [...start]; b = []; draw();
      msg.textContent = say(`${N} numbers in a random order. The longer the bar, the bigger the number.`, `${N} nombres dans le désordre. Plus la barre est longue, plus le nombre est grand.`);
    };
    go.addEventListener("click", () => {
      a = [...start]; b = [];
      const moves = solve(start); let i = 0, then = 0;
      const done = () => { idle(); draw(); msg.textContent = say(`Sorted in ${moves.length} moves.`, `Trié en ${moves.length} mouvements.`); };
      if (calm) { moves.forEach((m) => OPS[m](a, b)); return done(); }
      go.disabled = true;
      const frame = (t) => {
        if (t - then > 30) { then = t; const m = moves[i++]; if (!m) return done(); OPS[m](a, b); draw(m); msg.textContent = say(`Move ${i} of ${moves.length}: ${m}`, `Mouvement ${i} sur ${moves.length} : ${m}`); }
        run = requestAnimationFrame(frame);
      };
      msg.setAttribute("aria-live", "off"); run = requestAnimationFrame(frame);
    });
    mix.addEventListener("click", shuffle); shuffle(); document.fonts?.load("20px " + PIX).then(() => run || draw());
  })();

  /* ---- minitalk: eight signals for each byte, the highest bit first, and an answer after every one ---- */
  (() => {
    const box = $("#talk"), form = $("form", box), input = $("input", box), bits = $(".bits", box), out = $(".got output", box);
    let job = 0;
    const send = () => {
      clearTimeout(job); bits.replaceChildren(); out.textContent = "";
      const bytes = new TextEncoder().encode(input.value), got = [], cells = [];
      for (const byte of bytes) {
        const row = document.createElement("span"), name = document.createElement("em");
        for (let i = 7; i >= 0; i--) { const c = document.createElement("i"); row.append(c); cells.push({ c, bit: (byte >> i) & 1, name, last: !i, byte }); }
        row.append(name); bits.append(row);
      }
      const step = () => {
        const x = cells.shift(); if (!x) { out.textContent = new TextDecoder().decode(new Uint8Array(got)); return; }
        x.c.className = x.bit ? "o" : "z";
        if (x.last) { got.push(x.byte); if (x.byte < 128) x.name.textContent = String.fromCharCode(x.byte); }
        if (calm) step(); else job = setTimeout(step, 45);
      };
      step();
    };
    form.addEventListener("submit", (e) => { e.preventDefault(); send(); });
  })();
})();
