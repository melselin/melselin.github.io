// The lift, the cinema's remote, the clips, and small web copies of two 42 projects.
{
  const $ = (id) => document.getElementById(id);
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;

  // ---- the lift's panel shows the floor you are on
  const keys = [...document.querySelectorAll(".keys a")];
  const stops = keys.map((a) => document.querySelector(a.hash));
  let now = -1;
  const film = $("film"), still = $("still");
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

  // ---- "Take the lift down": a slow ride that rings on every floor and stops at every piece of it,
  // for as long as its text takes to read.
  // Where there is a screen it stops with the screen in the middle, and shows its channels one after the other.
  // The panel has a stop button and a sound button; a floor's button or touching the page stops the lift too.
  // The doors tell the time: they open on arrival, slide shut while you read, and once shut the lift leaves.
  {
    const stopBtn = $("liftStop"), soundBtn = $("liftSound"), panel = document.querySelector(".panel"), cabin = document.querySelector(".cabin");
    const trailer = document.querySelector("#int .film video"), channels = [...document.querySelectorAll(".remote button")];
    const SPEED = 350, WORDS = 5;   // pixels and words a second
    const high = (e) => e.getBoundingClientRect().top + scrollY, low = (e) => e.getBoundingClientRect().bottom + scrollY;
    const room = () => innerHeight - (getComputedStyle(panel).position === "fixed" ? panel.offsetHeight : 0);
    let sound = true, out = null, doors = 0;
    let state = "off", at = null, only = false, part = 0, from = 0, span = 1, t = 0, long = 5, slow = 0, last = 0, waiting = false, ctx = null;

    // the stops: a screen alone, or as many neighbours as fit into the window together.
    // A floor with a screen begins at the screen, right in the middle of the window.
    const plan = () => {
      const all = [], free = room();
      stops.forEach((s, floor) => {
        if (floor === 0 || floor === stops.length - 1) return all.push({ floor, boxes: [s], first: true });
        let open = null;
        for (const b of s.querySelectorAll(".in > *")) {
          if (!b.offsetHeight || b.matches(".no, .in, .hall")) continue;
          const kind = b.matches(".show") ? "film" : b.matches(".tv") ? "trailer" : "";
          if (kind) {
            while (all.at(-1).floor === floor) all.pop();
            all.push({ floor, kind, boxes: [b.querySelector(kind === "film" ? ".screen" : "video")] }); open = null; continue;
          }
          if (open && low(b) - high(open.boxes[0]) <= free - 24) { open.boxes.push(b); continue; }
          all.push(open = { floor, boxes: [b], first: !all.some((o) => o.floor === floor) });
        }
      });
      return all;
    };
    // where the page stands at a stop; a piece taller than the window is read from its top to its end
    const place = ({ floor, boxes, first }) => {
      const a = high(boxes[0]), b = low(boxes.at(-1)), free = room(), top = high(stops[floor]);
      const fit = (y) => Math.max(0, Math.min(Math.round(y), document.documentElement.scrollHeight - innerHeight));
      if (floor === stops.length - 1 || (first && b - top <= free)) return [fit(top), fit(top)];
      if (b - a <= free) return [fit(a - (free - (b - a)) / 2), fit(a - (free - (b - a)) / 2)];
      return [fit(a - 16), fit(b - free + 16)];
    };
    const next = () => plan().find((s) => place(s)[0] > scrollY + 8);

    // the arrival tune: four small bells and a low one, a step deeper on every floor down
    const bell = (n, at) => {
      if (!ctx || !sound) return;
      const scale = [0, 2, 4, 7, 9], f = 392 * 2 ** ((scale[((n % 5) + 5) % 5] + 12 * Math.floor(n / 5)) / 12);
      const start = ctx.currentTime + 0.03 + at, long = at > 0.4 ? 1.5 : 0.8;
      for (const [k, loud] of [[1, 0.27], [4, 0.045]]) {
        const o = ctx.createOscillator(), v = ctx.createGain();
        o.type = k === 1 ? "triangle" : "sine"; o.frequency.value = f * k;
        v.gain.setValueAtTime(0, start); v.gain.linearRampToValueAtTime(loud, start + 0.008); v.gain.exponentialRampToValueAtTime(0.0001, start + long / k ** 0.5);
        o.connect(v).connect(out); o.start(start); o.stop(start + long + 0.05);
      }
    };
    const ring = (i) => {
      const tune = i === stops.length - 1 ? [[4, 0], [2, 0.16], [1, 0.32], [0, 0.5], [2, 0.5], [5, 0.72]] : [[5, 0], [3, 0.16], [4, 0.32], [2, 0.52], [-3, 0.52]];
      for (const [n, at] of tune) bell(n + 3 - i, at);
      panel.dataset.rang = i;
    };
    const wake = () => {
      try {
        if (!ctx) { ctx = new AudioContext(); out = ctx.createGain(); out.connect(ctx.destination); }
        ctx.resume();
      } catch {}
    };
    const door = (v) => { if (Math.abs(v - doors) > 0.01 || v === 0 || v === 1) { doors = v; cabin.style.setProperty("--door", v); } };

    const show = (s) => {
      state = s; panel.dataset.state = s;
      const moving = s === "ride" || s === "wait";
      stopBtn.title = moving ? "Stop the lift" : s === "stopped" ? "Go on down" : "Ride the lift down, floor by floor";
      stopBtn.setAttribute("aria-label", stopBtn.title);
      door(s === "ride" ? 1 : 0);
    };
    // what a stop shows, and for how many seconds
    const clip = () => (at.kind === "trailer" ? trailer : at.kind === "film" && channels[part].dataset.film ? film : null);
    const dwell = () => {
      if (at.kind === "trailer") return 16;
      if (at.kind === "film") return !channels[part].dataset.film ? 7 : Number.isFinite(film.duration) ? Math.max(7, film.duration) : 12;
      const words = at.boxes.reduce((n, b) => n + (b.innerText.match(/\S+/g) || []).length, 0);
      return Math.max(4, 1.5 + words / WORDS);
    };
    const present = () => {
      t = 0; slow = 0;
      if (at.kind === "film") channels[part].click();
      if (at.kind === "trailer") {
        trailer.currentTime = 0; trailer.volume = 1; trailer.muted = !sound;
        setTimeout(() => { if (state === "wait" && clip() === trailer) trailer.play().catch(() => { trailer.muted = true; trailer.play().catch(() => {}); }); }, 600);
      }
      long = dwell();
    };
    const hush = () => { if (!trailer.paused) trailer.pause(); trailer.volume = 1; };
    const go = (stop, stay = false) => {
      const before = at?.floor;
      if (!stop) return show("off");
      hush();
      at = stop; only = stay; part = 0; from = scrollY; t = 0; waiting = false;
      at.rings = stay || at.floor !== before || state !== "wait";
      const way = Math.abs(place(at)[0] - from);
      span = stay ? Math.max(1, Math.min(3, way / 2000)) : Math.max(1.8, way / SPEED);
      show("ride"); last = performance.now(); requestAnimationFrame(tick);
    };
    const tick = (now) => {
      if (state !== "ride" && state !== "wait") return;
      const dt = Math.min(0.1, Math.max(0, now - last) / 1000), [y0, y1] = place(at); last = now;
      if (state === "ride") {
        // a lift starts softly, keeps its speed, and brakes softly
        t += dt;
        const k = Math.min(1, t / span), e = 0.2, v = 1 / (1 - e);
        const way = k < e ? (v * k * k) / (2 * e) : k > 1 - e ? 1 - (v * (1 - k) ** 2) / (2 * e) : v * (k - e / 2);
        scrollTo({ top: from + (y0 - from) * way, behavior: "instant" });
        if (k === 1) {
          ride();
          if (at.rings) {
            ring(at.floor);
            cabin.animate([{ transform: "none" }, { transform: "translateY(5px)" }, { transform: "none" }], { duration: 260 });
          }
          if (at.floor === stops.length - 1) return show("off");
          if (only) return show("stopped");
          show("wait"); present();
        }
      } else {
        const c = clip();
        if (c === film) long = dwell();
        if (c === film && c.readyState < 3 && slow < 5) slow += dt; else t += dt;   // a clip that is still loading does not lose its time
        if (c === trailer) trailer.volume = Math.max(0, Math.min(1, (long - t) / 1.5));
        // a tall piece: a moment at its top, then down at reading speed, and a moment at its end
        if (y1 > y0) scrollTo({ top: y0 + (y1 - y0) * Math.max(0, Math.min(1, (t - 2) / Math.max(1, long - 4))), behavior: "instant" });
        const gone = Math.min(1, t / long);
        door(at.kind === "film" ? (part + gone) / channels.length : gone);
        if (t >= long) {
          if (at.kind !== "film" || part === channels.length - 1) return go(next());
          part++; present();
        }
      }
      requestAnimationFrame(tick);
    };
    const halt = () => {
      if (state !== "ride" && state !== "wait") return;
      waiting = state === "wait"; hush(); show("stopped");
    };
    const on = () => {
      if (calm) { const s = next(); if (s) scrollTo({ top: place(s)[0] }); return; }
      wake(); bell(5, 0);
      const [y0, y1] = waiting ? place(at) : [0, 0];
      if (state === "stopped" && waiting && scrollY > y0 - 40 && scrollY < y1 + 40) {   // the same stop goes on where it was
        if (y1 > y0) t = 2 + Math.max(0, Math.min(1, (scrollY - y0) / (y1 - y0))) * Math.max(1, long - 4);
        show("wait"); if (clip() === trailer) trailer.play().catch(() => {});
        last = performance.now(); requestAnimationFrame(tick);
      } else go(next());
    };
    $("ride").addEventListener("click", (e) => { if (!calm) { e.preventDefault(); state = "off"; on(); stopBtn.focus({ preventScroll: true }); } });
    stopBtn.addEventListener("click", () => (state === "ride" || state === "wait" ? halt() : on()));
    soundBtn.addEventListener("click", () => {
      sound = !sound;
      panel.dataset.sound = sound ? "on" : "off";
      soundBtn.title = sound ? "The sound is on. Turn it off" : "The sound is off. Turn it on";
      soundBtn.setAttribute("aria-label", soundBtn.title);
      if (sound) wake();
      if (out) out.gain.value = sound ? 1 : 0;
      if (state === "wait" && at.kind === "trailer") trailer.muted = !sound;
      bell(5, 0);
    });
    keys.forEach((a, i) => a.addEventListener("click", (e) => {
      if (state !== "ride" && state !== "wait") {
        const s = plan().find((o) => o.floor === i);
        if (s.kind) { e.preventDefault(); history.pushState(null, "", a.hash); scrollTo({ top: place(s)[0] }); }   // floors with a screen: the screen in the middle
        return;
      }
      e.preventDefault();
      if (state === "wait" && i === at.floor) halt(); else go(plan().find((s) => s.floor === i), true);
    }));
    const outside = (e) => { if (!panel.contains(e.target)) halt(); };
    addEventListener("wheel", halt, { passive: true });
    addEventListener("touchstart", outside, { passive: true });
    addEventListener("mousedown", outside);
    addEventListener("keydown", (e) => {
      if (["Escape", "ArrowUp", "ArrowDown", "PageUp", "PageDown", "Home", "End"].includes(e.key) || (e.key === " " && !panel.contains(e.target))) halt();
    });
  }

  // ---- the silent clip plays while it is on the screen, unless the visitor has paused it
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
