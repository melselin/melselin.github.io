// The lift, the cinema's remote, the clips, and small web copies of two 42 projects.
{
  const $ = (id) => document.getElementById(id);
  const say = (en, fr) => (document.documentElement.lang === "fr" ? fr : en);   // fr.html uses the same scripts
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const air = {};   // the sound of the building: one button in the lift turns all of it off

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
        if (!ctx) { ctx = new AudioContext(); out = ctx.createGain(); out.gain.value = sound ? 1 : 0; out.connect(ctx.destination); }
        ctx.resume();
      } catch {}
    };
    // old fluorescent lamps, buzzing at twice the speed of the mains
    let lamps = null;
    air.wake = wake;
    air.hum = (level) => {
      if (!level && lamps) { lamps.vol.gain.setTargetAtTime(0, ctx.currentTime, 0.05); for (const o of lamps.all) o.stop(ctx.currentTime + 0.4); lamps = null; }
      if (!level) return;
      if (!ctx) wake();
      if (!ctx) return;
      if (!lamps) {
        const vol = ctx.createGain(), thin = ctx.createBiquadFilter(), soft = ctx.createBiquadFilter();
        vol.gain.value = 0; thin.type = "highpass"; thin.frequency.value = 260; soft.type = "lowpass"; soft.frequency.value = 2600;
        thin.connect(soft).connect(vol).connect(out);
        const all = [["sawtooth", 100, thin], ["sawtooth", 100.6, thin], ["sine", 100, vol]].map(([type, f, to]) => { const o = ctx.createOscillator(); o.type = type; o.frequency.value = f; o.connect(to); o.start(); return o; });
        lamps = { vol, all };
      }
      lamps.vol.gain.setTargetAtTime(level * 0.035, ctx.currentTime, 0.02);
    };
    const door = (v) => { if (Math.abs(v - doors) > 0.01 || v === 0 || v === 1) { doors = v; cabin.style.setProperty("--door", v); } };

    const show = (s) => {
      state = s; panel.dataset.state = s;
      const moving = s === "ride" || s === "wait";
      stopBtn.title = moving ? say("Stop the lift", "Arrêter l’ascenseur") : s === "stopped" ? say("Go on down", "Continuer à descendre") : say("Ride the lift down, floor by floor", "Descendre en ascenseur, étage par étage");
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
      soundBtn.title = sound ? say("The sound is on. Turn it off", "Le son est activé. Le couper") : say("The sound is off. Turn it on", "Le son est coupé. L’activer");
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

  // ---- cub3D: one ray per column walks through the grid until it meets a wall or a door
  {
    const LOOK = {
      sky: "#2a2f4a", ground: "#5a738c", shade: true, mapBack: "#101820", mapFloor: "#c5d2dc", mapDoor: "#8d5a9e", mapWalker: "#ffd52e",
      pics: { north: "north", south: "south", east: "east", west: "west", door: "door", duck: "duck", duckNear: "duck-near", cat: "cat", yellow: "back-wall", exit: "back-door" },
      walkers: [{ x: 6.4, y: 3.2, walk: ["duck"], near: "duckNear" }, { x: 2.4, y: 1.9, walk: ["cat"], near: "cat" }, { x: 9.6, y: 7.6, walk: ["duck"], near: "duckNear" }],
    };
    // "F" is a wall that is not there: whoever walks into it falls into the Backrooms
    const school = ["1111111111111", "1000100000001", "1000100000001", "1000D00010001", "1000100000001", "11F1111D11111", "1000001000001", "1000001000001", "1000000010001", "1000001000001", "1111111111111"];
    // the Backrooms have no edge: the same rooms come back again and again, in every direction
    const yellow = ["0000100000000", "0000100111000", "0110000100000", "0100000000110", "0100111000010", "0000001000000", "0010001001100", "0010000000100", "0001D10000000", "0000000001110", "0000010001000"];
    let map = school, lost = false;
    const cv = $("maze"), g = cv.getContext("2d"), W = cv.width, H = cv.height, deep = new Float32Array(W);
    const me = { x: 1.6, y: 3.5, a: 0 }, held = new Set(), pics = {};
    const doors = new Map();
    map.forEach((r, y) => [...r].forEach((v, x) => { if (v === "D") doors.set(x + "," + y, { x, y, open: 0 }); }));
    const walkers = LOOK.walkers.map((w) => ({ ...w, a: 0, pic: w.walk[0] }));
    const turn = (v, n) => ((v % n) + n) % n;
    const at = (x, y) => (lost ? yellow[turn(Math.floor(y), yellow.length)][turn(Math.floor(x), yellow[0].length)] : map[Math.floor(y)]?.[Math.floor(x)] ?? "1");
    const shut = (x, y) => at(x, y) === "1" || (!lost && at(x, y) === "D" && doors.get(Math.floor(x) + "," + Math.floor(y)).open < 1);
    let seen = false, touched = false, last = 0, clock = 0, left = Object.keys(LOOK.pics).length;

    const hunter = { x: 0, y: 0, pic: "duck" }, hint = $("mazeHint"), help = hint.textContent;
    let fell = 99, words = [], glow = 1, buzz = 0;
    // the lamps fail in a pattern of 11 seconds: [from, to, light left]. Never more than two dips in a second, and never
    // for visitors who asked for less motion: fast flashes can make people ill.
    const faults = [[2.4, 2.55, 0.45], [3.1, 3.2, 0.6], [5.6, 7.3, 0.14], [9.2, 9.35, 0.4]];
    const flicker = (s) => {
      const now = fell % 11, bad = !calm && faults.find(([a, b]) => now > a && now < b), want = bad ? bad[2] : 1;
      glow += (want - glow) * Math.min(1, s * 22);
      const level = glow < 0.3 ? 0.12 : glow < 0.8 ? 1.7 : 1;
      if (level !== buzz) air.hum((buzz = level));
    };
    const quiet = () => { if (buzz) air.hum((buzz = 0)); };
    document.addEventListener("visibilitychange", () => { if (document.hidden) quiet(); });
    const fall = (down) => {
      lost = down; fell = 0; glow = 1;
      if (!down) quiet();
      if (down) { me.x = 2.5; me.y = 3.5; me.a = 0; hunter.x = 7.5; hunter.y = 3.5; words = say(["Welcome to the Backrooms.", "Look for the purple door."], ["Bienvenue dans les Backrooms.", "Cherchez la porte violette."]); }
      else { me.x = 1.6; me.y = 3.5; me.a = 0; words = say(["You found the way out.", "The duck says goodbye."], ["Vous avez trouvé la sortie.", "Le canard vous dit au revoir."]); }
      hint.textContent = down ? words.join(" ") : words[0] + " " + help;
    };
    // the duck is in there too: always somewhere near, always coming, never saying a word
    const follow = (s) => {
      let dx = me.x - hunter.x, dy = me.y - hunter.y, len = Math.hypot(dx, dy);
      if (len > 9 || at(hunter.x, hunter.y) !== "0") {
        for (let k = 0; k < 12; k++) { const a = me.a + 0.5 * k; hunter.x = me.x + Math.cos(a) * 7; hunter.y = me.y + Math.sin(a) * 7; if (at(hunter.x, hunter.y) === "0") break; }
        return;
      }
      hunter.pic = len < 1.5 ? "duckNear" : "duck";
      if (len < 1.3) return;
      const pace = glow < 0.5 ? 2.6 : 0.25;   // it hardly moves while you can see it, and runs when the light is gone
      dx = (dx / len) * pace * s; dy = (dy / len) * pace * s;
      if (at(hunter.x + dx, hunter.y) === "0") hunter.x += dx;
      if (at(hunter.x, hunter.y + dy) === "0") hunter.y += dy;
    };
    // carpet and ceiling lights, worked out on a small picture and drawn large
    const low = document.createElement("canvas"); low.width = 160; low.height = 90;
    const lg = low.getContext("2d"), px = lg.createImageData(160, 90);
    const tiles = (dirX, dirY, wide) => {
      for (let y = 0; y < 90; y++) {
        const up = y < 45, far = 45 / Math.max(0.5, Math.abs(y + 0.5 - 45)), dim = 1 / (1 + far * 0.2);
        for (let x = 0; x < 160; x++) {
          const k = (2 * x) / 160 - 1, wx = me.x + far * (dirX - dirY * wide * k), wy = me.y + far * (dirY + dirX * wide * k);
          const u = wx - Math.floor(wx), v = wy - Math.floor(wy), o = (y * 160 + x) * 4;
          let c = up ? [205, 192, 128] : [158, 138, 72];
          if (up && u > 0.2 && u < 0.8 && v > 0.32 && v < 0.68 && (Math.floor(wx) + Math.floor(wy)) % 2 === 0) c = turn(Math.floor(wx) * 5 + Math.floor(wy) * 3, 7) === 1 ? [112, 104, 74] : [255, 252, 226];   // some are dead
          else if (up && (u < 0.04 || v < 0.04)) c = [168, 154, 92];
          else if (!up && (Math.floor(wx * 8) * 7 + Math.floor(wy * 8) * 13) % 5 === 0) c = [148, 128, 64];
          px.data[o] = c[0] * dim; px.data[o + 1] = c[1] * dim; px.data[o + 2] = c[2] * dim; px.data[o + 3] = 255;
        }
      }
      lg.putImageData(px, 0, 0); g.drawImage(low, 0, 0, W, H);
    };
    const subtitle = () => {
      if (fell > 5) return;
      if (fell < 0.8 && !calm) { g.fillStyle = `rgba(208,188,97,${1 - fell / 0.8})`; g.fillRect(0, 0, W, H); }
      g.fillStyle = "#120c10"; g.fillRect(70, H - 98, W - 140, 82); g.strokeStyle = "#f4f6f8"; g.lineWidth = 4; g.strokeRect(76, H - 92, W - 152, 70);
      g.textAlign = "center"; g.font = '30px "Mouli Pixel",monospace';
      g.fillStyle = "#ffd52e"; g.fillText(words[0], W / 2, H - 62); g.fillStyle = "#f4f6f8"; g.fillText(words[1], W / 2, H - 32);
    };
    const draw = () => {
      const dirX = Math.cos(me.a), dirY = Math.sin(me.a), wide = 0.75;
      g.imageSmoothingEnabled = false;
      if (lost) tiles(dirX, dirY, wide);
      else { g.fillStyle = LOOK.sky; g.fillRect(0, 0, W, H / 2); g.fillStyle = LOOK.ground; g.fillRect(0, H / 2, W, H / 2); }
      for (let c = 0; c < W; c++) {
        const k = (2 * c) / W - 1, dx = dirX - dirY * wide * k, dy = dirY + dirX * wide * k;
        const ddx = Math.abs(1 / dx), ddy = Math.abs(1 / dy);
        let mx = Math.floor(me.x), my = Math.floor(me.y), side = 0, far = 0, hit = 0, name = "";
        let sx = (dx < 0 ? me.x - mx : mx + 1 - me.x) * ddx, sy = (dy < 0 ? me.y - my : my + 1 - me.y) * ddy;
        while (!name) {
          if (sx < sy) { sx += ddx; mx += Math.sign(dx); side = 0; }
          else { sy += ddy; my += Math.sign(dy); side = 1; }
          far = Math.max(0.05, side ? sy - ddy : sx - ddx);
          hit = side ? me.x + far * dx : me.y + far * dy;
          hit -= Math.floor(hit);
          const cell = at(mx, my);
          if (lost) { if (cell !== "0" || far > 24) name = cell === "D" ? "exit" : "yellow"; continue; }
          // a door slides into the wall: the ray passes where it is already open
          if (cell === "D" && hit > doors.get(mx + "," + my).open) name = "door";
          // now and then the false wall shows what is behind it
          else if (cell === "F" && clock % 4 > 3.2 && !calm) name = "yellow";
          else if (cell !== "0" && cell !== "D") name = side ? (dy > 0 ? "south" : "north") : dx > 0 ? "east" : "west";
        }
        const h = H / far, u = Math.min(63, Math.floor(hit * 64));
        const flip = side ? dy < 0 : dx < 0;
        g.drawImage(pics[name], flip ? 63 - u : u, 0, 1, 64, c, (H - h) / 2, 1, h);
        if (LOOK.shade) { g.fillStyle = lost ? `rgba(26,20,4,${Math.min(0.94, far / 11 + (side ? 0.12 : 0))})` : `rgba(20,16,40,${Math.min(0.6, far / 14 + (side ? 0.16 : 0))})`; g.fillRect(c, Math.floor((H - h) / 2), 1, Math.ceil(h) + 1); }
        deep[c] = far;
      }
      // the characters: always turned towards you, and hidden column by column behind the walls
      const seenBy = (lost ? [hunter] : walkers).map((w) => { const x = w.x - me.x, y = w.y - me.y; return { w, z: x * dirX + y * dirY, s: (y * dirX - x * dirY) / wide }; }).filter((v) => v.z > 0.2).sort((a, b) => b.z - a.z);
      for (const { w, z, s } of seenBy) {
        const pic = pics[w.pic], size = H / z, x0 = (W / 2) * (1 + s / z) - size / 2;
        for (let c = Math.max(0, Math.ceil(x0)); c < Math.min(W, x0 + size); c++) if (z < deep[c]) g.drawImage(pic, Math.floor(((c - x0) / size) * pic.width), 0, 1, pic.height, c, (H - size) / 2, 1, size);
      }
      if (lost && glow < 0.99) { g.fillStyle = `rgba(8,6,2,${(1 - glow) * 0.95})`; g.fillRect(0, 0, W, H); }
      if (LOOK.hands) g.drawImage(pics[LOOK.hands], 0, H - W, W, W);
      // the round map, with you in the middle
      const R = 60, cx = 74, cy = 74, cell = 12;
      g.save(); g.beginPath(); g.arc(cx, cy, R, 0, 7); g.fillStyle = lost ? "#8d7a33" : LOOK.mapBack; g.fill(); g.clip();
      if (lost) { g.fillStyle = "#d0bc61"; g.font = '80px "Mouli Pixel",monospace'; g.textAlign = "center"; g.fillText("?", cx + 2, cy + 28); }
      else map.forEach((r, y) => [...r].forEach((v, x) => { if (v !== "1") { g.fillStyle = v === "D" ? LOOK.mapDoor : LOOK.mapFloor; g.fillRect(cx + (x - me.x) * cell, cy + (y - me.y) * cell, cell + 0.5, cell + 0.5); } }));
      g.fillStyle = LOOK.mapWalker; if (!lost) for (const w of walkers) g.fillRect(cx + (w.x - me.x) * cell - 3, cy + (w.y - me.y) * cell - 3, 6, 6);
      if (!lost) { g.fillStyle = "#e0202c"; g.fillRect(cx - 4, cy - 4, 8, 8); g.fillRect(cx + dirX * 9 - 2, cy + dirY * 9 - 2, 4, 4); }
      g.restore(); g.beginPath(); g.arc(cx, cy, R, 0, 7); g.strokeStyle = "#fff"; g.lineWidth = 3; g.stroke();
      subtitle();
    };

    // speeds are the original's, which moves 60 times a second
    const live = (s) => {
      clock += s;
      fell += s;
      if (lost) { flicker(s); return follow(s); }
      for (const d of doors.values()) {
        const x = Math.abs(Math.floor(me.x) - d.x), y = Math.abs(Math.floor(me.y) - d.y);
        d.open = Math.max(0, Math.min(1, d.open + (x + y <= 1 ? 3 : -3) * s));
      }
      for (const w of walkers) {
        const dx = me.x - w.x, dy = me.y - w.y, len = Math.hypot(dx, dy);
        const go = (nx, ny) => { if ([[0.4, 0.4], [-0.4, -0.4], [0.4, -0.4], [-0.4, 0.4]].some(([a, b]) => at(nx + a, ny + b) !== "0")) return false; w.x = nx; w.y = ny; return true; };
        if (len < 1.5) { w.pic = w.near; continue; }
        if (!(len < 3 && go(w.x + (dx / len) * 1.8 * s, w.y + (dy / len) * 1.8 * s))) { w.a += 1.8 * s; go(w.x + Math.cos(w.a) * 1.2 * s, w.y + Math.sin(w.a) * 1.2 * s); }
        w.pic = w.walk[Math.floor(clock * 3) % w.walk.length];
      }
    };
    const step = (t) => {
      if (!seen) return;
      const s = Math.min(0.05, (t - last) / 1000); last = t;
      const turn = held.has("ArrowRight") - held.has("ArrowLeft"), go = held.has("ArrowUp") - held.has("ArrowDown");
      if (turn || go) touched = true;
      me.a += turn * 2.4 * s;
      if (!touched && !calm) me.a = Math.sin(clock * 0.5) * 0.5;
      const nx = Math.cos(me.a) * go * 2.4 * s, ny = Math.sin(me.a) * go * 2.4 * s, pad = 0.25;
      if (!shut(me.x + nx + Math.sign(nx) * pad, me.y)) me.x += nx;
      if (!shut(me.x, me.y + ny + Math.sign(ny) * pad)) me.y += ny;
      const here = at(me.x, me.y);
      if (!lost && here === "F") fall(true); else if (lost && here === "D") fall(false);
      if (!calm || touched) live(s);
      draw();
      requestAnimationFrame(step);
    };
    const watch = () => new IntersectionObserver(([e]) => { const was = seen; seen = e.isIntersecting; if (!seen) quiet(); if (seen && !was) requestAnimationFrame((t) => { last = t; step(t); }); }).observe(cv);
    for (const [n, src] of Object.entries(LOOK.pics)) { pics[n] = new Image(); pics[n].onload = () => { if (!--left) { draw(); watch(); } }; pics[n].src = "img/cub/" + src + ".png"; }
    cv.addEventListener("keydown", (e) => { if (e.key.startsWith("Arrow")) { e.preventDefault(); held.add(e.key); if (!e.repeat) air.wake(); } });
    cv.addEventListener("keyup", (e) => held.delete(e.key));
    cv.addEventListener("blur", () => held.clear());
    for (const b of document.querySelectorAll(".pad button")) {
      b.addEventListener("pointerdown", () => held.add(b.dataset.k));
      b.addEventListener("click", () => air.wake());   // phones allow sound only after a finished tap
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
    const files = { "/home/guest/duck.txt": say("Explain your code to the duck.\nThe duck already knows.", "Expliquez votre code au canard.\nLe canard sait déjà.") };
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
    const NO_DIR = say("No such directory", "Aucun dossier de ce nom"), NO_FILE = say("No such file", "Aucun fichier de ce nom");
    const run = {
      help: () => "echo  cd  pwd  ls  cat  env  export  unset  wc  clear  exit  nya\n" + say("Pipes, quotes and $VARIABLES work too:  echo \"hi $USER\" | wc", "Les pipes, les guillemets et les $VARIABLES marchent aussi :  echo \"salut $USER\" | wc"),
      echo: (a) => (a[0] === "-n" ? a.slice(1) : a).join(" "),
      pwd: () => env.PWD,
      cd: ([p]) => { const d = path(p); if (!disk[d]) return fail(`cd: ${p}: ${NO_DIR}`); env.PWD = d; return ""; },
      ls: ([p]) => { const d = path(p ?? "."); return disk[d] ? disk[d].join("  ") : fail(`ls: ${p}: ${NO_DIR}`); },
      cat: ([p], given) => (p ? files[path(p)] ?? fail(`cat: ${p}: ${NO_FILE}`) : given),
      env: () => Object.entries(env).map((e) => e.join("=")).join("\n"),
      export: (a) => { for (const x of a) { const m = x.match(/^([A-Za-z_]\w*)=(.*)$/s); if (!m) return fail(say(`export: '${x}': write it as NAME=value`, `export: '${x}': à écrire sous la forme NOM=valeur`)); env[m[1]] = m[2]; } return ""; },
      unset: (a) => { for (const n of a) if (n !== "PWD" && n !== "HOME") delete env[n]; return ""; },
      wc: (a, given) => { const t = a[0] ? files[path(a[0])] : given; return t === undefined ? fail(`wc: ${a[0]}: ${NO_FILE}`) : `${t ? t.split("\n").length : 0} ${say("lines", "lignes")}  ${t.split(/\s+/).filter(Boolean).length} ${say("words", "mots")}  ${t.length} ${say("letters", "lettres")}`; },
      nya: () => say("Meow", "Miaou"),
      exit: () => say("There is no exit. The lift is on the left.", "Il n’y a pas de sortie. L’ascenseur est à gauche."),
    };
    const enter = () => {
      const line = cmd.value;
      out.append(`${$("ps").textContent} ${line}\n`);
      cmd.value = "";
      if (line.trim()) { past.push(line); at = past.length; }
      if (line.trim() === "clear") { out.textContent = ""; return; }
      const list = words(line);
      let text = "";
      if (!list) text = fail(say("a quote is still open", "un guillemet est resté ouvert"));
      else if (list.length > 1 && list.some((l) => !l.length)) text = fail(say("syntax error near '|'", "erreur de syntaxe près de '|'"));
      else for (const [name, ...args] of list) {
        if (name === undefined) break;
        code = 0;
        if (Object.hasOwn(run, name)) text = run[name](args, text) ?? "";
        else { text = `minishell: ${name}: ${say("command not found", "commande introuvable")}`; code = 127; }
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
