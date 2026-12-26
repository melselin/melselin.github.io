// The lift, the cinema's remote, the clips, and small web copies of two 42 projects.
{
  const $ = (id) => document.getElementById(id);
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;

  // ---- the lift's panel shows the floor you are on
  const keys = [...document.querySelectorAll(".keys a")];
  const stops = keys.map((a) => document.querySelector(a.hash));
  let now = -1;
  const ride = () => {
    const mid = innerHeight / 2;
    let i = stops.findLastIndex((s) => s.getBoundingClientRect().top <= mid);
    if (scrollY + innerHeight >= document.documentElement.scrollHeight - 4) i = stops.length - 1;
    i = Math.max(0, i);
    if (i === now) return;
    now = i;
    keys.forEach((a, k) => (k === i ? a.setAttribute("aria-current", "true") : a.removeAttribute("aria-current")));
    $("led").textContent = keys[i].querySelector("span").textContent;
  };
  addEventListener("scroll", ride, { passive: true });
  addEventListener("resize", ride);
  ride();

  // ---- "Take the lift down": a slow ride that stops at every floor, rings, waits, and goes on.
  // Touching the page stops the lift, so nobody is carried away from what they are reading.
  {
    const box = $("tour"), say = $("tourSay"), bar = $("tourBar"), goBtn = $("tourGo"), soundBtn = $("tourSound"), cabin = document.querySelector(".cabin");
    const WAIT = 5, SPEED = 600;
    let state = "off", to = 0, from = 0, span = 1, t = 0, last = 0, ctx = null, sound = true;
    const goal = (i) => Math.min(Math.round(stops[i].getBoundingClientRect().top + scrollY), document.documentElement.scrollHeight - innerHeight);
    const name = (i) => keys[i].querySelector("b").textContent + "  " + keys[i].querySelector("span").textContent;

    // the arrival tune: four small bells and a low one, a step deeper on every floor down
    const ring = (i) => {
      if (!sound || !ctx) return;
      const scale = [0, 2, 4, 7, 9], low = i === stops.length - 1;
      const pitch = (n) => 392 * 2 ** ((scale[((n % 5) + 5) % 5] + 12 * Math.floor(n / 5)) / 12);
      const tune = low ? [[4, 0], [2, 0.16], [1, 0.32], [0, 0.5], [2, 0.5], [5, 0.72]] : [[5, 0], [3, 0.16], [4, 0.32], [2, 0.52], [-3, 0.52]];
      for (const [n, at] of tune) {
        const f = pitch(n + 3 - i), start = ctx.currentTime + 0.03 + at, long = at > 0.4 ? 1.5 : 0.8;
        for (const [k, loud] of [[1, 0.11], [4, 0.018]]) {
          const o = ctx.createOscillator(), v = ctx.createGain();
          o.type = k === 1 ? "triangle" : "sine"; o.frequency.value = f * k;
          v.gain.setValueAtTime(0, start); v.gain.linearRampToValueAtTime(loud, start + 0.008); v.gain.exponentialRampToValueAtTime(0.0001, start + long / k ** 0.5);
          o.connect(v).connect(ctx.destination); o.start(start); o.stop(start + long + 0.05);
        }
      }
      box.dataset.rang = i;
    };
    const show = (s) => {
      state = s; box.dataset.state = s; box.hidden = s === "off";
      goBtn.textContent = s === "stopped" ? "Go on" : "Stop";
      if (s === "ride") say.textContent = "Going to " + name(to);
      if (s === "wait") say.textContent = "Next stop: " + name(to + 1);
      if (s === "stopped") say.textContent = "The lift is waiting";
      if (s !== "wait") bar.style.width = "0";
    };
    const leave = () => {
      to = stops.findIndex((s, i) => goal(i) > scrollY + 8);
      if (to < 0) return show("off");
      from = scrollY; t = 0; span = Math.max(2.5, Math.min(9, (goal(to) - from) / SPEED));
      show("ride"); last = performance.now(); requestAnimationFrame(tick);
    };
    const tick = (at) => {
      if (state !== "ride" && state !== "wait") return;
      t += Math.min(0.1, Math.max(0, at - last) / 1000); last = at;
      if (state === "ride") {
        // a lift starts softly, keeps its speed, and brakes softly
        const k = Math.min(1, t / span), e = 0.2, v = 1 / (1 - e);
        const way = k < e ? (v * k * k) / (2 * e) : k > 1 - e ? 1 - (v * (1 - k) ** 2) / (2 * e) : v * (k - e / 2);
        scrollTo({ top: from + (goal(to) - from) * way, behavior: "instant" });
        if (k === 1) {
          ring(to); t = 0;
          cabin.animate([{ transform: "none" }, { transform: "translateY(5px)" }, { transform: "none" }], { duration: 260 });
          if (to === stops.length - 1) return show("off");
          show("wait");
        }
      } else {
        bar.style.width = Math.min(100, (t / WAIT) * 100) + "%";
        if (t >= WAIT) return leave();
      }
      requestAnimationFrame(tick);
    };
    const halt = () => { if (state === "ride" || state === "wait") show("stopped"); };
    $("ride").addEventListener("click", (e) => {
      if (calm) return;   // no moving page for visitors who asked for less motion: the link jumps to the first floor
      e.preventDefault();
      try { ctx ??= new AudioContext(); ctx.resume(); } catch {}
      leave(); goBtn.focus({ preventScroll: true });
    });
    goBtn.addEventListener("click", () => (state === "stopped" ? leave() : halt()));
    soundBtn.addEventListener("click", () => { sound = !sound; soundBtn.textContent = sound ? "Sound on" : "Sound off"; soundBtn.setAttribute("aria-pressed", sound); });
    $("tourOut").addEventListener("click", () => show("off"));
    const outside = (e) => { if (!box.contains(e.target)) halt(); };
    addEventListener("wheel", halt, { passive: true });
    addEventListener("touchstart", outside, { passive: true });
    addEventListener("mousedown", outside);
    addEventListener("keydown", (e) => {
      if (e.key === "Escape") return halt();
      if (["ArrowUp", "ArrowDown", "PageUp", "PageDown", "Home", "End"].includes(e.key) || (e.key === " " && !box.contains(e.target))) halt();
    });
  }

  // ---- the silent clip plays while it is on the screen, unless the visitor has paused it
  const film = $("film"), still = $("still");
  if (!calm) {
    film.addEventListener("pause", () => { film.stopped = !film.away; film.away = false; });
    film.addEventListener("play", () => { film.stopped = false; });
    new IntersectionObserver(([e]) => {
      if (e.isIntersecting) { if (!film.stopped && !film.hidden) film.play().catch(() => {}); }
      else if (!film.paused) { film.away = true; film.pause(); }
    }, { threshold: 0.5 }).observe(film);
  }
  const remote = [...document.querySelectorAll(".remote button")];
  for (const b of remote) b.addEventListener("click", () => {
    remote.forEach((o) => o.setAttribute("aria-pressed", o === b));
    $("cap").textContent = b.dataset.cap;
    const name = b.dataset.film;
    film.hidden = !name;
    still.hidden = !!name;
    if (!name) { film.away = true; film.pause(); return; }
    film.poster = `img/debait-${name}.webp`;
    film.src = `video/debait-${name}.mp4`;
    if (!calm) film.play().catch(() => {});
  });

  // ---- cub3D: one ray per column walks through the grid until it meets a wall
  {
    const map = ["1111111111111", "1000001000001", "1011101011101", "1010000000101", "1010111110101", "1000100010001", "1110101011101", "1000001000001", "1011111011101", "1000000000001", "1111111111111"];
    const cv = $("maze"), g = cv.getContext("2d"), W = cv.width, H = cv.height;
    const me = { x: 1.5, y: 1.5, a: 0.3 }, held = new Set();
    const wall = (x, y) => map[Math.floor(y)]?.[Math.floor(x)] !== "0";
    const tex = new Image();
    let seen = false, touched = false, last = 0;
    const draw = () => {
      g.imageSmoothingEnabled = false;
      g.fillStyle = "#2a2f4a"; g.fillRect(0, 0, W, H / 2);
      g.fillStyle = "#8a6a4c"; g.fillRect(0, H / 2, W, H / 2);
      for (let c = 0; c < W; c++) {
        const k = (2 * c) / W - 1, dx = Math.cos(me.a) - Math.sin(me.a) * 0.75 * k, dy = Math.sin(me.a) + Math.cos(me.a) * 0.75 * k;
        const ddx = Math.abs(1 / dx), ddy = Math.abs(1 / dy);
        let mx = Math.floor(me.x), my = Math.floor(me.y), side = 0;
        let sx = (dx < 0 ? me.x - mx : mx + 1 - me.x) * ddx, sy = (dy < 0 ? me.y - my : my + 1 - me.y) * ddy;
        do {
          if (sx < sy) { sx += ddx; mx += Math.sign(dx); side = 0; }
          else { sy += ddy; my += Math.sign(dy); side = 1; }
        } while (map[my][mx] === "0");
        const far = Math.max(0.05, side ? sy - ddy : sx - ddx), h = H / far;
        const hit = side ? me.x + far * dx : me.y + far * dy;
        if (tex.naturalWidth) g.drawImage(tex, Math.floor((hit - Math.floor(hit)) * 64), 0, 1, 64, c, (H - h) / 2, 1, h);
        g.fillStyle = `rgba(20,16,40,${Math.min(0.78, far / 9 + (side ? 0.22 : 0))})`;
        g.fillRect(c, Math.floor((H - h) / 2), 1, Math.ceil(h) + 1);
      }
      map.forEach((r, y) => [...r].forEach((v, x) => { g.fillStyle = v === "1" ? "#12303f" : "#c5d2dc"; g.fillRect(6 + x * 4, 6 + y * 4, 4, 4); }));
      g.fillStyle = "#ff6a13"; g.fillRect(4 + me.x * 4, 4 + me.y * 4, 4, 4);
      g.fillRect(5 + (me.x + Math.cos(me.a) * 0.9) * 4, 5 + (me.y + Math.sin(me.a) * 0.9) * 4, 2, 2);
    };
    const step = (t) => {
      if (!seen) return;
      const s = Math.min(0.05, (t - last) / 1000); last = t;
      const turn = held.has("ArrowRight") - held.has("ArrowLeft"), go = held.has("ArrowUp") - held.has("ArrowDown");
      if (turn || go) touched = true;
      me.a += turn * 2.4 * s + (touched || calm ? 0 : 0.25 * s);
      const nx = Math.cos(me.a) * go * 2.2 * s, ny = Math.sin(me.a) * go * 2.2 * s, pad = 0.2;
      if (!wall(me.x + nx + Math.sign(nx) * pad, me.y)) me.x += nx;
      if (!wall(me.x, me.y + ny + Math.sign(ny) * pad)) me.y += ny;
      draw();
      requestAnimationFrame(step);
    };
    tex.onload = draw;
    tex.src = "img/px/planks.png";
    new IntersectionObserver(([e]) => { const was = seen; seen = e.isIntersecting; if (seen && !was) requestAnimationFrame((t) => { last = t; step(t); }); }).observe(cv);
    cv.addEventListener("keydown", (e) => { if (e.key.startsWith("Arrow")) { e.preventDefault(); held.add(e.key); } });
    cv.addEventListener("keyup", (e) => held.delete(e.key));
    cv.addEventListener("blur", () => held.clear());
    for (const b of document.querySelectorAll(".pad button")) {
      b.addEventListener("pointerdown", () => held.add(b.dataset.k));
      for (const off of ["pointerup", "pointerleave", "pointercancel"]) b.addEventListener(off, () => held.delete(b.dataset.k));
      b.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); held.add(b.dataset.k); } });
      b.addEventListener("keyup", () => held.delete(b.dataset.k));
      b.addEventListener("blur", () => held.delete(b.dataset.k));
      b.addEventListener("contextmenu", (e) => e.preventDefault());
    }
  }

  // ---- minishell: words, quotes, variables and pipes, on a pretend disk
  {
    const disk = { "/home/guest": ["duck.txt", "projects"], "/home/guest/projects": ["cub3D", "debait", "int++", "webserv"] };
    const files = { "/home/guest/duck.txt": "Explain your code to the duck.\nThe duck already knows." };
    const env = { USER: "guest", HOME: "/home/guest", PWD: "/home/guest", SHELL: "minishell" };
    const out = $("out"), cmd = $("cmd"), past = [];
    let at = 0, code = 0;
    const path = (p = env.HOME) => {
      const to = [];
      for (const s of (p.startsWith("/") ? p : env.PWD + "/" + p).split("/")) { if (s === "..") to.pop(); else if (s && s !== ".") to.push(s); }
      return "/" + to.join("/");
    };
    // cut a line into words; quotes keep words together, and single quotes keep $ as it is
    const words = (line) => {
      const list = [[]];
      let w = null, q = "";
      for (let i = 0; i < line.length; i++) {
        const c = line[i];
        if (q ? c === q : c === "'" || c === '"') { q = q ? "" : c; w ??= ""; }
        else if (c === "$" && q !== "'" && /[\w?]/.test(line[i + 1] || "")) {
          const n = line.slice(i + 1).match(/^(\?|\w+)/)[0];
          w = (w ?? "") + (n === "?" ? code : Object.hasOwn(env, n) ? env[n] : ""); i += n.length;
        }
        else if (!q && /\s/.test(c)) { if (w !== null) list.at(-1).push(w); w = null; }
        else if (!q && c === "|") { if (w !== null) list.at(-1).push(w); w = null; list.push([]); }
        else w = (w ?? "") + c;
      }
      if (w !== null) list.at(-1).push(w);
      return q ? null : list;
    };
    const fail = (t) => { code = 1; return "minishell: " + t; };
    const run = {
      help: () => "echo  cd  pwd  ls  cat  env  export  unset  wc  clear  exit  nya\nPipes, quotes and $VARIABLES work too:  echo \"hi $USER\" | wc",
      echo: (a) => (a[0] === "-n" ? a.slice(1) : a).join(" "),
      pwd: () => env.PWD,
      cd: ([p]) => { const d = path(p); if (!disk[d]) return fail(`cd: ${p}: No such directory`); env.PWD = d; return ""; },
      ls: ([p]) => { const d = path(p ?? "."); return disk[d] ? disk[d].join("  ") : fail(`ls: ${p}: No such directory`); },
      cat: ([p], given) => (p ? files[path(p)] ?? fail(`cat: ${p}: No such file`) : given),
      env: () => Object.entries(env).map((e) => e.join("=")).join("\n"),
      export: (a) => { for (const x of a) { const m = x.match(/^([A-Za-z_]\w*)=(.*)$/s); if (!m) return fail(`export: '${x}': write it as NAME=value`); env[m[1]] = m[2]; } return ""; },
      unset: (a) => { for (const n of a) if (n !== "PWD" && n !== "HOME") delete env[n]; return ""; },
      wc: (a, given) => { const t = a[0] ? files[path(a[0])] : given; return t === undefined ? fail(`wc: ${a[0]}: No such file`) : `${t ? t.split("\n").length : 0} lines  ${t.split(/\s+/).filter(Boolean).length} words  ${t.length} letters`; },
      nya: () => "Meow",
      exit: () => "There is no exit. The lift is on the left.",
    };
    const enter = () => {
      const line = cmd.value;
      out.append(`${$("ps").textContent} ${line}\n`);
      cmd.value = "";
      if (line.trim()) { past.push(line); at = past.length; }
      if (line.trim() === "clear") { out.textContent = ""; return; }
      const list = words(line);
      let text = "";
      if (!list) text = fail("a quote is still open");
      else if (list.length > 1 && list.some((l) => !l.length)) text = fail("syntax error near '|'");
      else for (const [name, ...args] of list) {
        if (name === undefined) break;
        code = 0;
        if (Object.hasOwn(run, name)) text = run[name](args, text) ?? "";
        else { text = `minishell: ${name}: command not found`; code = 127; }
      }
      if (text) out.append(text + "\n");
      $("ps").textContent = env.PWD.replace(env.HOME, "~") + " $";
      while (out.textContent.length > 4000) out.textContent = out.textContent.slice(-3000);
    };
    cmd.addEventListener("keydown", (e) => {
      if (e.key === "Enter") enter();
      else if (e.key === "ArrowUp" || e.key === "ArrowDown") {
        e.preventDefault();
        at = Math.min(past.length, Math.max(0, at + (e.key === "ArrowUp" ? -1 : 1)));
        cmd.value = past[at] ?? "";
      }
    });
    $("shell").addEventListener("click", () => { if (!String(getSelection())) cmd.focus({ preventScroll: true }); });
  }
}
