// main.js - Skrip Interaktif Portfolio Bachtiar Nugraha
// Fitur: Monochrome Pure Theme Toggle, Lantai Perspektif, Potret Partikel,
//        Scroll Reveal "Tersusun dari Acak" (Scattered Assembly & Cipher Decode),
//        Protected Hover Scramble (Icon-Preserving), Typewriter, dan Copy Utility.

(function () {
  'use strict';

  const root = document.documentElement;
  const reducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  let isReducedMotion = reducedMotionQuery.matches;
  const motionToggle = document.getElementById('motion-toggle');
  let motionPaused = isReducedMotion;
  let revealObserver = null;
  let dividerObserver = null;
  let revealItems = [];
  let dividerItems = [];
  let typewriterTimer = null;
  let resumeTypewriter = null;

  // Himpunan glif ASCII murni tanpa karakter em-dash (mematuhi R-02 & anti-jitter)
  const GLYPHS = 'ABCDEFGHJKLMNOPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz0123456789!<>_[]{}*^?#';

  function onResize(el, callback) {
    if (!('ResizeObserver' in window)) {
      window.addEventListener('resize', callback, { passive: true });
      return;
    }
    let timer = null;
    new ResizeObserver(function () {
      clearTimeout(timer);
      timer = setTimeout(callback, 120);
    }).observe(el);
  }

  function onVisible(el, callback) {
    if (!('IntersectionObserver' in window)) return;
    new IntersectionObserver(function (entries) {
      callback(entries[entries.length - 1].isIntersecting);
    }).observe(el);
  }

  // ==========================================================================
  // 0. Lantai Perspektif: grid yang membentang ke cakrawala, khusus hero.
  //    Maju pelan saat animasi aktif dan mengikuti scroll. Saat dijeda atau
  //    reduced motion, lantai tetap tampil sebagai gambar diam.
  // ==========================================================================
  function createPerspectiveFloor() {
    const canvas = document.getElementById('bg-canvas');
    const ctx = canvas && canvas.getContext('2d');
    const hero = canvas && canvas.parentElement;
    if (!canvas || !ctx) return null;

    const HORIZON = 0.56;
    const DEPTH = 20;
    const LANES = 34;
    const DRIFT = 0.00022;        // baris grid per ms
    const SCROLL_DRIFT = 0.0022;  // baris grid per px scroll
    const PULSE_COUNT = 7;

    let W = 0;
    let H = 0;
    let cell = 0;
    let offset = 0;
    let lastScroll = window.scrollY;
    let lastTime = 0;
    let frameId = null;
    let rgb = '250, 250, 250';
    let onScreen = true;
    const pulses = [];

    function makePulse(z) {
      const reach = Math.max(4, Math.ceil(W / 2 / cell) * 3);
      return {
        lane: Math.round((Math.random() * 2 - 1) * reach),
        z: z,
        speed: 0.0022 + Math.random() * 0.0028
      };
    }

    function project(lane, z) {
      const horizonY = H * HORIZON;
      return { x: W / 2 + (lane * cell) / z, y: horizonY + (H - horizonY) / z };
    }

    function draw() {
      const horizonY = H * HORIZON;
      ctx.clearRect(0, 0, W, H);

      const fade = ctx.createLinearGradient(0, horizonY, 0, H);
      fade.addColorStop(0, 'rgba(' + rgb + ', 0)');
      fade.addColorStop(0.12, 'rgba(' + rgb + ', 0.16)');
      fade.addColorStop(1, 'rgba(' + rgb + ', 0.42)');
      ctx.strokeStyle = fade;
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let lane = -LANES; lane <= LANES; lane++) {
        const near = project(lane, 1);
        const far = project(lane, DEPTH);
        ctx.moveTo(far.x, far.y);
        ctx.lineTo(near.x, near.y);
      }
      const frac = offset - Math.floor(offset);
      for (let i = 1; i <= DEPTH; i++) {
        const y = project(0, i + 1 - frac).y;
        ctx.moveTo(0, y);
        ctx.lineTo(W, y);
      }
      ctx.stroke();

      pulses.forEach(function (p) {
        const head = project(p.lane, Math.max(p.z, 0.6));
        const tail = project(p.lane, p.z + 1.6);
        const trail = ctx.createLinearGradient(tail.x, tail.y, head.x, head.y);
        trail.addColorStop(0, 'rgba(' + rgb + ', 0)');
        trail.addColorStop(1, 'rgba(' + rgb + ', ' + Math.min(1, 5 / p.z) + ')');
        ctx.strokeStyle = trail;
        ctx.lineWidth = Math.min(2, 0.8 + 2 / p.z);
        ctx.beginPath();
        ctx.moveTo(tail.x, tail.y);
        ctx.lineTo(head.x, head.y);
        ctx.stroke();
      });
    }

    function resizeCanvas() {
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      W = hero.clientWidth;
      H = Math.min(hero.clientHeight, window.innerHeight);
      canvas.style.height = H + 'px';
      cell = Math.max(W / 7, 130);
      canvas.width = Math.round(W * dpr);
      canvas.height = Math.round(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      draw();
    }

    function render(timestamp) {
      frameId = null;
      if (motionPaused || isReducedMotion || document.hidden || !onScreen) return;
      const dt = Math.min(timestamp - lastTime, 50);
      lastTime = timestamp;

      const scroll = window.scrollY;
      offset += dt * DRIFT + (scroll - lastScroll) * SCROLL_DRIFT;
      lastScroll = scroll;

      pulses.forEach(function (p, i) {
        p.z -= dt * p.speed;
        if (p.z < 0.6) pulses[i] = makePulse(DEPTH + Math.random() * 10);
      });

      draw();
      frameId = window.requestAnimationFrame(render);
    }

    function start() {
      if (frameId === null && onScreen && !motionPaused && !isReducedMotion && !document.hidden) {
        lastTime = performance.now();
        lastScroll = window.scrollY;
        frameId = window.requestAnimationFrame(render);
      }
    }

    function pause() {
      if (frameId !== null) {
        window.cancelAnimationFrame(frameId);
        frameId = null;
      }
    }

    function updateColor() {
      rgb = root.getAttribute('data-theme') === 'light' ? '9, 9, 11' : '250, 250, 250';
      draw();
    }

    resizeCanvas();
    for (let i = 0; i < PULSE_COUNT; i++) pulses.push(makePulse(2 + Math.random() * DEPTH));

    onResize(hero, resizeCanvas);
    onVisible(hero, function (visible) {
      onScreen = visible;
      if (visible) start();
      else pause();
    });

    document.addEventListener('visibilitychange', function () {
      if (document.hidden) pause();
      else start();
    });

    return { start, pause, updateColor };
  }

  const neonBackground = createPerspectiveFloor();

  // ==========================================================================
  // 0a. Latar per Seksi: tiap gambar mengikuti isi seksinya.
  //     tentang: pengurutan (olimpiade informatika), tech: jalur sirkuit,
  //     proyek: cabang Git, galeri: garis konstruksi desain,
  //     riwayat: lingkar tahun, kontak: gelombang sinyal.
  //     Hanya seksi yang terlihat yang digambar ulang.
  // ==========================================================================
  function createSectionScenes() {
    const TAU = Math.PI * 2;

    // Acak berbenih agar susunan tetap sama setiap kali ukuran berubah
    function seeded(seed) {
      return function () {
        seed = (seed * 16807) % 2147483647;
        return seed / 2147483647;
      };
    }

    function sortingScene() {
      const COUNT = 40;
      let bars = [];
      let cursor = 0;
      let sortedTo = 0;
      let wait = 0;
      let clock = 0;

      function shuffle() {
        const values = Array.from({ length: COUNT }, function (_, i) { return i + 1; });
        for (let i = COUNT - 1; i > 0; i--) {
          const j = Math.floor(Math.random() * (i + 1));
          [values[i], values[j]] = [values[j], values[i]];
        }
        const old = bars;
        bars = values.map(function (value, i) {
          const same = old.find(function (b) { return b.value === value; });
          return { value: value, x: same ? same.x : i };
        });
        sortedTo = 1;
        cursor = 1;
      }

      // Satu langkah insertion sort
      function step() {
        if (sortedTo >= COUNT) {
          wait = 2600;
          sortedTo = 0;
          return;
        }
        if (cursor > 0 && bars[cursor - 1].value > bars[cursor].value) {
          [bars[cursor - 1], bars[cursor]] = [bars[cursor], bars[cursor - 1]];
          cursor--;
        } else {
          sortedTo++;
          cursor = sortedTo;
        }
      }

      shuffle();
      for (let i = 0; i < 160; i++) step();
      bars.forEach(function (b, i) { b.x = i; });

      return function (ctx, w, h, dt, time, ink) {
        if (wait > 0) {
          wait -= dt;
          if (wait <= 0) shuffle();
        } else {
          clock += dt;
          while (clock > 55 && wait <= 0) {
            clock -= 55;
            step();
          }
        }
        const left = w * 0.4;
        const slot = (w - left) / COUNT;
        const settle = 1 - Math.pow(0.985, dt);
        bars.forEach(function (b, i) {
          b.x += (i - b.x) * settle;
          const barHeight = (b.value / COUNT) * h * 0.8;
          ctx.fillStyle = ink(i === cursor && wait <= 0 ? 0.95 : 0.3);
          ctx.fillRect(left + b.x * slot, h - barHeight, slot * 0.6, barHeight);
        });
      };
    }

    function circuitScene() {
      let traces = [];
      let key = '';

      function build(w, h) {
        const rand = seeded(77);
        const rows = Math.max(10, Math.round(h / 34));
        traces = Array.from({ length: rows }, function (_, i) {
          const y = ((i + 0.5) / rows) * h;
          const x1 = w * (0.72 + rand() * 0.16);
          const x2 = x1 - 30 - rand() * w * 0.12;
          const bend = (rand() < 0.5 ? -1 : 1) * (1 + Math.floor(rand() * 2)) * 17;
          const points = [[w, y], [x1, y], [x1 - Math.abs(bend), y + bend], [x2 - Math.abs(bend), y + bend]];
          let length = 0;
          const marks = points.map(function (p, n) {
            if (n) length += Math.hypot(p[0] - points[n - 1][0], p[1] - points[n - 1][1]);
            return length;
          });
          return { points: points, marks: marks, length: length, phase: rand(), speed: 0.05 + rand() * 0.06 };
        });
      }

      function at(trace, d) {
        for (let n = 1; n < trace.points.length; n++) {
          if (d <= trace.marks[n]) {
            const k = (d - trace.marks[n - 1]) / (trace.marks[n] - trace.marks[n - 1]);
            const a = trace.points[n - 1];
            const b = trace.points[n];
            return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];
          }
        }
        return trace.points[trace.points.length - 1];
      }

      return function (ctx, w, h, dt, time, ink) {
        if (key !== w + 'x' + h) {
          key = w + 'x' + h;
          build(w, h);
        }
        ctx.lineWidth = 1;
        traces.forEach(function (trace) {
          ctx.strokeStyle = ink(0.42);
          ctx.beginPath();
          trace.points.forEach(function (p) { ctx.lineTo(p[0], p[1]); });
          ctx.stroke();
          const end = trace.points[3];
          ctx.beginPath();
          ctx.arc(end[0] - 4, end[1], 4, 0, TAU);
          ctx.stroke();

          const run = trace.length * 2.2;
          const head = (time * trace.speed + trace.phase * run) % run;
          for (let n = 0; n < 12; n++) {
            const d = head - n * 5;
            if (d < 0 || d > trace.length) continue;
            const p = at(trace, d);
            ctx.fillStyle = ink(1 - n / 12);
            ctx.fillRect(p[0] - 1.5, p[1] - 1.5, 3, 3);
          }
        });
      };
    }

    // Satu jalur utama bercabang ke setiap proyek. Posisi ujung cabang dibaca
    // dari baris proyek, jadi tetap menempel saat detail dibuka atau ditutup.
    function branchScene() {
      const rand = seeded(31);
      const branches = [];

      function branchState(i) {
        if (!branches[i]) {
          const commits = [];
          for (let d = 60 + rand() * 50; d < 6000; d += 58 + rand() * 90) commits.push(d);
          branches[i] = { commits: commits, glow: 0, head: rand() * 700 };
        }
        return branches[i];
      }

      // Ubah titik sudut menjadi garis rapat bersudut lengkung, lengkap dengan jaraknya
      function trace(corners, radius) {
        const out = [{ x: corners[0][0], y: corners[0][1], d: 0 }];
        function add(x, y) {
          const last = out[out.length - 1];
          out.push({ x: x, y: y, d: last.d + Math.hypot(x - last.x, y - last.y) });
        }
        for (let n = 1; n < corners.length - 1; n++) {
          const a = corners[n - 1];
          const b = corners[n];
          const c = corners[n + 1];
          const ab = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
          const bc = Math.hypot(c[0] - b[0], c[1] - b[1]) || 1;
          const r = Math.min(radius, ab / 2, bc / 2);
          const p = [b[0] + ((a[0] - b[0]) / ab) * r, b[1] + ((a[1] - b[1]) / ab) * r];
          const q = [b[0] + ((c[0] - b[0]) / bc) * r, b[1] + ((c[1] - b[1]) / bc) * r];
          for (let k = 0; k <= 6; k++) {
            const t = k / 6;
            const u = 1 - t;
            add(u * u * p[0] + 2 * u * t * b[0] + t * t * q[0], u * u * p[1] + 2 * u * t * b[1] + t * t * q[1]);
          }
        }
        add(corners[corners.length - 1][0], corners[corners.length - 1][1]);
        return out;
      }

      function pointAt(path, d) {
        for (let n = 1; n < path.length; n++) {
          if (d <= path[n].d) {
            const a = path[n - 1];
            const b = path[n];
            const k = (d - a.d) / (b.d - a.d || 1);
            return { x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k };
          }
        }
        return path[path.length - 1];
      }

      function dot(ctx, x, y, r) {
        ctx.beginPath();
        ctx.arc(x, y, r, 0, TAU);
        ctx.fill();
      }

      return function (ctx, w, h, dt, time, ink, section) {
        const items = Array.from(section.querySelectorAll('.project-item'));
        if (!items.length) return;
        const origin = section.getBoundingClientRect();
        const wide = w > 768;
        const targets = items.map(function (item) {
          const badge = item.querySelector('.project-badges-group').getBoundingClientRect();
          return { x: badge.left - origin.left, y: badge.top + badge.height / 2 - origin.top };
        });
        const listTop = items[0].getBoundingClientRect().top - origin.top;

        const count = items.length;
        const gap = wide ? 22 : 11;
        const laneRight = wide
          ? Math.min.apply(null, targets.map(function (t) { return t.x; })) - 40
          : w - 26;
        const top = wide ? 64 : 40;
        const bottom = Math.max(top + 30, listTop - (wide ? 64 : 40));
        const trunkY = (top + bottom) / 2;

        // Beri tahu CSS batas kiri jalur agar judul dan deskripsi tidak tertimpa
        const list = items[0].parentElement;
        const limit = wide
          ? Math.round(laneRight - (count - 1) * gap - 24 - (list.getBoundingClientRect().left - origin.left)) + 'px'
          : 'none';
        if (list.style.getPropertyValue('--branch-limit') !== limit) list.style.setProperty('--branch-limit', limit);

        items.forEach(function (item, i) {
          const state = branchState(i);
          const active = item.matches(':hover, :focus-within') || item.classList.contains('is-expanded');
          const goal = active ? 1 : 0;
          state.glow = dt ? state.glow + (goal - state.glow) * Math.min(1, dt * 0.008) : goal;

          // Cabang teratas menuju proyek pertama agar jalurnya tidak bersilangan
          const laneY = count > 1 ? top + ((bottom - top) * i) / (count - 1) : trunkY;
          const laneX = laneRight - i * gap;
          const outer = Math.abs(i - (count - 1) / 2) / Math.max(1, (count - 1) / 2);
          const split = w * ((wide ? 0.5 : 0.7) - outer * 0.06);
          const path = trace([
            [w * (wide ? 0.3 : 0.5), trunkY],
            [split, trunkY],
            [split + Math.abs(laneY - trunkY), laneY],
            [laneX, laneY]
          ].concat(wide
            ? [[laneX, targets[i].y], [targets[i].x - 18, targets[i].y]]
            : [[laneX, listTop]] // di HP teks selebar layar, jadi jalur berhenti di garis atas daftar
          ), wide ? 20 : 10);
          const length = path[path.length - 1].d;

          ctx.lineWidth = 1.5 + state.glow * 0.5;
          ctx.strokeStyle = ink(0.3 + state.glow * 0.4);
          ctx.beginPath();
          path.forEach(function (p) { ctx.lineTo(p.x, p.y); });
          ctx.stroke();

          // Kiriman bergerak dari jalur utama ke proyek
          const run = length + 260;
          state.head = (state.head + dt * (0.11 + state.glow * 0.1)) % run;
          for (let n = 0; n < 26; n++) {
            const d = state.head - n * 4;
            if (d < 0 || d > length) continue;
            const p = pointAt(path, d);
            ctx.fillStyle = ink(1 - n / 26);
            dot(ctx, p.x, p.y, 2.4 - n * 0.05);
          }

          // Titik commit menyala sesaat ketika dilewati
          state.commits.forEach(function (d) {
            if (d > length - 24) return;
            const p = pointAt(path, d);
            const passed = state.head - d;
            const flare = passed > 0 && passed < 150 ? 1 - passed / 150 : 0;
            ctx.fillStyle = ink(Math.min(1, 0.45 + state.glow * 0.35 + flare));
            dot(ctx, p.x, p.y, 3.2 + flare * 2.4);
          });

          if (wide) {
            const end = path[path.length - 1];
            ctx.strokeStyle = ink(0.5 + state.glow * 0.5);
            ctx.beginPath();
            ctx.arc(end.x + 6, end.y, 6, 0, TAU);
            ctx.stroke();
            ctx.fillStyle = ink(state.glow);
            dot(ctx, end.x + 6, end.y, 3);
          }
        });
      };
    }

    function draftingScene() {
      return function (ctx, w, h, dt, time, ink) {
        const cx = w * 0.8;
        const cy = Math.min(h * 0.32, 330);
        const r = Math.min(w * 0.3, 300);
        ctx.lineWidth = 1;
        ctx.strokeStyle = ink(0.28);
        ctx.beginPath();
        [-1, -0.5, 0, 0.5, 1].forEach(function (k) {
          ctx.moveTo(cx + r * k, 0);
          ctx.lineTo(cx + r * k, h);
          ctx.moveTo(0, cy + r * k);
          ctx.lineTo(w, cy + r * k);
        });
        ctx.stroke();
        ctx.strokeStyle = ink(0.45);
        [1, 0.618, 0.382].forEach(function (k) {
          ctx.beginPath();
          ctx.arc(cx, cy, r * k, 0, TAU);
          ctx.stroke();
        });

        // Kurva pena dengan gagang yang berputar pelan
        const a = time * 0.00025;
        const start = [cx - r, cy];
        const end = [cx + r, cy];
        const h1 = [start[0] + Math.cos(a) * r * 0.8, start[1] + Math.sin(a) * r * 0.8];
        const h2 = [end[0] - Math.cos(a * 1.3) * r * 0.8, end[1] - Math.sin(a * 1.3) * r * 0.8];
        ctx.strokeStyle = ink(0.95);
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(start[0], start[1]);
        ctx.bezierCurveTo(h1[0], h1[1], h2[0], h2[1], end[0], end[1]);
        ctx.stroke();
        ctx.lineWidth = 1;
        ctx.strokeStyle = ink(0.6);
        ctx.fillStyle = ink(0.95);
        [[start, h1], [end, h2]].forEach(function (pair) {
          ctx.beginPath();
          ctx.moveTo(pair[0][0], pair[0][1]);
          ctx.lineTo(pair[1][0], pair[1][1]);
          ctx.stroke();
          ctx.fillRect(pair[0][0] - 4, pair[0][1] - 4, 8, 8);
          ctx.beginPath();
          ctx.arc(pair[1][0], pair[1][1], 4, 0, TAU);
          ctx.fill();
        });
      };
    }

    function ringsScene() {
      const rand = seeded(19);
      const rings = Array.from({ length: 26 }, function () {
        return { start: rand() * TAU, sweep: 2.2 + rand() * 3.4, speed: (rand() - 0.5) * 0.00016, tone: 0.2 + rand() * 0.5 };
      });
      return function (ctx, w, h, dt, time, ink) {
        const reach = Math.max(420, Math.min(w * 0.62, 900));
        rings.forEach(function (ring, i) {
          const from = ring.start + time * ring.speed;
          ctx.strokeStyle = ink(ring.tone);
          ctx.lineWidth = i % 5 === 0 ? 2 : 1;
          ctx.beginPath();
          ctx.arc(w * 0.94, h * 0.08, ((i + 1) / rings.length) * reach, from, from + ring.sweep);
          ctx.stroke();
        });
      };
    }

    function signalScene() {
      return function (ctx, w, h, dt, time, ink) {
        const left = w * 0.36;
        const span = w - left;
        const rows = 17;
        ctx.lineWidth = 1;
        for (let row = 0; row < rows; row++) {
          const k = row / (rows - 1) - 0.5;
          ctx.strokeStyle = ink(0.75 - Math.abs(k) * 1.1);
          ctx.beginPath();
          for (let x = 0; x <= span; x += 6) {
            const u = x / span;
            const envelope = Math.pow(Math.sin(Math.PI * Math.min(1, u * 1.02)), 2);
            const wave = Math.sin(u * 13 - time * 0.0011 + row * 0.24) * 0.65 + Math.sin(u * 29 - time * 0.0017) * 0.35;
            ctx.lineTo(left + x, h * 0.5 + k * h * 0.5 + wave * envelope * h * 0.2);
          }
          ctx.stroke();
        }
      };
    }

    const scenes = [
      ['tentang', sortingScene],
      ['tech', circuitScene],
      ['proyek', branchScene],
      ['galeri', draftingScene],
      ['pengalaman-pendidikan', ringsScene],
      ['kontak', signalScene]
    ].map(function (entry) {
      const section = document.getElementById(entry[0]);
      if (!section) return null;
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');
      if (!ctx) return null;
      canvas.className = 'section-scene';
      canvas.setAttribute('aria-hidden', 'true');
      section.prepend(canvas);
      return { section: section, canvas: canvas, ctx: ctx, paint: entry[1](), w: 0, h: 0, visible: false };
    }).filter(Boolean);

    let rgb = '250, 250, 250';
    let frameId = null;
    let lastTime = 0;
    let elapsed = 6000;

    function ink(alpha) {
      return 'rgba(' + rgb + ', ' + Math.max(0, alpha) + ')';
    }

    function drawScene(scene, dt) {
      if (!scene.w || !scene.h) return;
      scene.ctx.clearRect(0, 0, scene.w, scene.h);
      scene.paint(scene.ctx, scene.w, scene.h, dt, elapsed, ink, scene.section);
    }

    function resizeScene(scene) {
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      scene.w = scene.section.clientWidth;
      scene.h = scene.section.clientHeight;
      scene.canvas.width = Math.round(scene.w * dpr);
      scene.canvas.height = Math.round(scene.h * dpr);
      scene.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      drawScene(scene, 0);
    }

    function canRun() {
      return !motionPaused && !isReducedMotion && !document.hidden && scenes.some(function (s) { return s.visible; });
    }

    function render(timestamp) {
      frameId = null;
      if (!canRun()) return;
      const dt = Math.min(timestamp - lastTime, 50);
      lastTime = timestamp;
      elapsed += dt;
      scenes.forEach(function (scene) {
        if (!scene.visible) return;
        // Tinggi berubah selama detail proyek membuka: ikuti tiap frame agar tidak gepeng
        if (scene.section.clientHeight !== scene.h) resizeScene(scene);
        drawScene(scene, dt);
      });
      frameId = window.requestAnimationFrame(render);
    }

    function start() {
      if (frameId !== null || !canRun()) return;
      lastTime = performance.now();
      frameId = window.requestAnimationFrame(render);
    }

    function pause() {
      if (frameId === null) return;
      window.cancelAnimationFrame(frameId);
      frameId = null;
    }

    function updateColor() {
      rgb = root.getAttribute('data-theme') === 'light' ? '9, 9, 11' : '250, 250, 250';
      scenes.forEach(function (scene) { drawScene(scene, 0); });
    }

    scenes.forEach(function (scene) {
      resizeScene(scene);
      onResize(scene.section, function () { resizeScene(scene); });
      onVisible(scene.section, function (visible) {
        scene.visible = visible;
        start();
      });
    });
    document.addEventListener('visibilitychange', start);

    return { start, pause, updateColor };
  }

  // ==========================================================================
  // 0b. Potret Partikel
  //     Foto dibaca sebagai titik-titik terang-gelap. Titik terbang menyusun
  //     wajah, lalu foto asli mengambil alih. Setelah itu, area di sekitar
  //     kursor atau sentuhan terurai kembali menjadi titik.
  // ==========================================================================
  function createParticlePortrait() {
    const wrap = document.querySelector('.hud-image-wrapper');
    const img = wrap && wrap.querySelector('img');
    if (!wrap || !img) return null;

    const BLEED = 0.35;      // ruang ekstra di luar foto untuk titik yang terbang
    const LEVELS = 14;       // jumlah tingkat abu-abu, agar fillStyle jarang berganti
    const TRAVEL = 1250;
    const STAGGER = 750;
    const HANDOFF = TRAVEL + STAGGER;
    const FADE = 650;

    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;
    canvas.className = 'portrait-canvas';
    canvas.setAttribute('aria-hidden', 'true');

    let size = 0;
    let grid = 0;
    let buckets = [];
    let fine = [];           // titik rapat berwarna untuk area kursor
    let fineGrid = 0;
    let frameId = null;
    let introStart = null;
    let introDone = false;
    const pointer = { x: 0, y: 0, tx: 0, ty: 0, inside: false, strength: 0 };

    function resize() {
      size = wrap.clientWidth;
      const full = size * (1 + BLEED * 2);
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      canvas.width = canvas.height = Math.round(full * dpr);
      canvas.style.width = canvas.style.height = full + 'px';
      canvas.style.left = canvas.style.top = -size * BLEED + 'px';
      ctx.setTransform(dpr, 0, 0, dpr, size * BLEED * dpr, size * BLEED * dpr);
    }

    function sample() {
      grid = size < 340 ? 88 : 116;
      const off = document.createElement('canvas');
      off.width = off.height = grid;
      const offCtx = off.getContext('2d', { willReadFrequently: true });
      offCtx.drawImage(img, 0, 0, grid, grid);
      const data = offCtx.getImageData(0, 0, grid, grid).data;

      buckets = Array.from({ length: LEVELS }, function () { return []; });
      for (let row = 0; row < grid; row++) {
        for (let col = 0; col < grid; col++) {
          const i = (row * grid + col) * 4;
          const lum = (data[i] * 0.299 + data[i + 1] * 0.587 + data[i + 2] * 0.114) / 255;
          const angle = Math.random() * Math.PI * 2;
          const radius = 0.35 + Math.random() * 0.5;
          buckets[Math.min(LEVELS - 1, Math.floor(lum * LEVELS))].push({
            // koordinat 0..1 relatif terhadap foto
            x: (col + 0.5) / grid,
            y: (row + 0.5) / grid,
            sx: 0.5 + Math.cos(angle) * radius,
            sy: 0.5 + Math.sin(angle) * radius,
            curl: (Math.random() - 0.5) * 0.35,
            // tersusun dari tengah wajah ke arah tepi
            delay: Math.min(1, Math.hypot(col / grid - 0.5, row / grid - 0.4) * 1.1 + Math.random() * 0.25) * STAGGER,
            seed: Math.random() * Math.PI * 2
          });
        }
      }
    }

    // Warna dicampur 25% abu-abu, sama dengan filter foto saat di-hover
    function sampleFine() {
      fineGrid = size < 340 ? 110 : 150;
      const off = document.createElement('canvas');
      off.width = off.height = fineGrid;
      const offCtx = off.getContext('2d', { willReadFrequently: true });
      offCtx.imageSmoothingQuality = 'high';
      offCtx.drawImage(img, 0, 0, fineGrid, fineGrid);
      const data = offCtx.getImageData(0, 0, fineGrid, fineGrid).data;
      fine = [];
      for (let i = 0; i < data.length; i += 4) {
        const n = i / 4;
        const gray = data[i] * 0.299 + data[i + 1] * 0.587 + data[i + 2] * 0.114;
        const mix = [0, 1, 2].map(function (c) { return Math.round(data[i + c] * 0.75 + gray * 0.25); });
        fine.push({
          x: (n % fineGrid + 0.5) / fineGrid,
          y: (Math.floor(n / fineGrid) + 0.5) / fineGrid,
          color: 'rgb(' + mix.join(',') + ')',
          seed: Math.random() * Math.PI * 2
        });
      }
    }

    function eachBucket(paint) {
      const light = root.getAttribute('data-theme') === 'light';
      const cell = size / grid;
      buckets.forEach(function (points, level) {
        const lum = (level + 0.5) / LEVELS;
        const gray = Math.round(lum * 255);
        ctx.fillStyle = 'rgb(' + gray + ',' + gray + ',' + gray + ')';
        const dot = cell * (0.35 + 0.75 * (light ? 1 - lum : lum));
        for (let i = 0; i < points.length; i++) paint(points[i], dot);
      });
    }

    function clear() {
      const edge = size * BLEED;
      ctx.clearRect(-edge, -edge, size + edge * 2, size + edge * 2);
    }

    function drawIntro(elapsed) {
      clear();
      const fadeOut = 1 - Math.max(0, elapsed - HANDOFF) / FADE;
      ctx.globalAlpha = Math.max(0, Math.min(1, elapsed / 350, fadeOut));
      eachBucket(function (p, dot) {
        const t = Math.max(0, Math.min(1, (elapsed - p.delay) / TRAVEL));
        const left = Math.pow(1 - t, 4);
        const bend = Math.sin(Math.PI * left) * p.curl;
        const dx = p.sx - p.x;
        const dy = p.sy - p.y;
        const x = (p.x + dx * left - dy * bend) * size;
        const y = (p.y + dy * left + dx * bend) * size;
        ctx.fillRect(x - dot / 2, y - dot / 2, dot, dot);
      });
      ctx.globalAlpha = 1;
    }

    function drawPointer(time) {
      clear();
      const radius = size * 0.27 * pointer.strength;
      if (radius < 1) return;
      const cell = size / fineGrid;
      for (let i = 0; i < fine.length; i++) {
        const p = fine[i];
        const dx = p.x * size - pointer.x;
        const dy = p.y * size - pointer.y;
        const dist = Math.hypot(dx, dy);
        if (dist >= radius) continue;
        const pull = 1 - dist / radius;
        // Nol di pusat dan tepi: titik merenggang tanpa melubangi wajah
        const push = pull * (1 - pull) * size * 0.07;
        const nx = dist > 0.01 ? dx / dist : 0;
        const ny = dist > 0.01 ? dy / dist : 0;
        const drift = Math.min(1, pull * 2.5) * cell * 0.22;
        const x = p.x * size + nx * push + Math.cos(time * 0.002 + p.seed) * drift;
        const y = p.y * size + ny * push + Math.sin(time * 0.002 + p.seed) * drift;
        // Hampir rapat: celah tipis memberi kesan titik, wajah tetap terbaca
        const d = cell * (1.08 + 0.04 * Math.min(1, pull * 2.5));
        ctx.fillStyle = p.color;
        ctx.fillRect(x - d / 2, y - d / 2, d, d);
      }
    }

    function setMask() {
      const radius = size * 0.27 * pointer.strength;
      const mask = radius < 1
        ? ''
        : 'radial-gradient(circle ' + radius + 'px at ' + pointer.x + 'px ' + pointer.y + 'px, transparent 96%, #000 100%)';
      img.style.webkitMaskImage = mask;
      img.style.maskImage = mask;
    }

    function render(time) {
      frameId = null;
      if (motionPaused || isReducedMotion) return;

      if (!introDone) {
        if (introStart === null) introStart = time;
        const elapsed = time - introStart;
        if (elapsed >= HANDOFF) wrap.classList.remove('is-assembling');
        if (elapsed >= HANDOFF + FADE) {
          introDone = true;
          clear();
        } else {
          drawIntro(elapsed);
        }
        requestFrame();
        return;
      }

      pointer.x += (pointer.tx - pointer.x) * 0.22;
      pointer.y += (pointer.ty - pointer.y) * 0.22;
      pointer.strength += ((pointer.inside ? 1 : 0) - pointer.strength) * 0.12;
      if (!pointer.inside && pointer.strength < 0.02) pointer.strength = 0;
      setMask();
      drawPointer(time);
      // Berhenti total saat tidak ada interaksi agar hemat baterai
      if (pointer.inside || pointer.strength > 0) requestFrame();
    }

    function requestFrame() {
      if (frameId === null) frameId = window.requestAnimationFrame(render);
    }

    // Tampilkan foto asli apa adanya: dipakai saat dijeda atau bila gagal
    function settle() {
      if (frameId !== null) {
        window.cancelAnimationFrame(frameId);
        frameId = null;
      }
      introDone = true;
      pointer.inside = false;
      pointer.strength = 0;
      wrap.classList.remove('is-assembling');
      setMask();
      clear();
    }

    function follow(e) {
      if (motionPaused || isReducedMotion || !buckets.length) return;
      const rect = wrap.getBoundingClientRect();
      pointer.tx = e.clientX - rect.left;
      pointer.ty = e.clientY - rect.top;
      if (pointer.strength === 0) {
        pointer.x = pointer.tx;
        pointer.y = pointer.ty;
      }
      pointer.inside = true;
      requestFrame();
    }

    function release() {
      pointer.inside = false;
    }

    function begin() {
      try {
        resize();
        sample();
        sampleFine();
      } catch (_) {
        // Piksel tidak bisa dibaca (mis. halaman dibuka lewat file://)
        buckets = [];
        settle();
        return;
      }
      wrap.appendChild(canvas);
      if (introDone || motionPaused || isReducedMotion) settle();
      else requestFrame();
    }

    if (!motionPaused) wrap.classList.add('is-assembling');
    if (img.complete && img.naturalWidth) {
      begin();
    } else {
      img.addEventListener('load', begin, { once: true });
      img.addEventListener('error', settle, { once: true });
    }

    wrap.addEventListener('pointerenter', follow);
    wrap.addEventListener('pointermove', follow);
    wrap.addEventListener('pointerleave', release);
    wrap.addEventListener('pointercancel', release);

    window.addEventListener('resize', function () {
      if (buckets.length && wrap.clientWidth !== size) resize();
    }, { passive: true });

    return { settle };
  }

  const portrait = createParticlePortrait();
  let sectionScenes = null;

  // ==========================================================================
  // Section Content Typewriter Animation on Scroll (Anti-CLS Ghost Technique)
  // Menampilkan animasi mengetik pada isi setiap section saat pertama kali muncul.
  // Menggunakan teknik ghost text (visibleSpan + ghostSpan) agar tinggi wadah dan
  // pembungkusan baris terkunci 100% sejak frame 0 (CLS = 0).
  // ==========================================================================
  const activeTwTimers = [];
  const typewriteItems = [];
  let twObserver = null;

  function stopAllSectionTypewriters() {
    while (activeTwTimers.length > 0) {
      const timer = activeTwTimers.pop();
      clearInterval(timer);
      clearTimeout(timer);
    }
    typewriteItems.forEach(function (el) {
      const fullText = el.getAttribute('data-tw-text') || el.textContent.trim();
      if (fullText) {
        el.textContent = fullText;
        el.dataset.twDone = 'true';
        el.dataset.twRunning = 'false';
      }
    });
  }

  function typewriteElement(el, delay) {
    if (isReducedMotion || motionPaused) {
      const fullText = el.getAttribute('data-tw-text') || el.textContent.trim();
      el.textContent = fullText;
      el.dataset.twDone = 'true';
      return;
    }
    if (el.dataset.twDone === 'true' || el.dataset.twRunning === 'true') return;
    el.dataset.twRunning = 'true';

    const fullText = el.getAttribute('data-tw-text') || el.textContent.trim();
    if (!el.getAttribute('data-tw-text')) {
      el.setAttribute('data-tw-text', fullText);
    }

    let visibleSpan = el.querySelector('.tw-visible');
    let cursorSpan = el.querySelector('.tw-cursor');
    let ghostSpan = el.querySelector('.tw-ghost');

    if (!visibleSpan || !ghostSpan) {
      visibleSpan = document.createElement('span');
      visibleSpan.className = 'tw-visible';

      cursorSpan = document.createElement('span');
      cursorSpan.className = 'tw-cursor';
      cursorSpan.setAttribute('aria-hidden', 'true');
      cursorSpan.textContent = '';

      ghostSpan = document.createElement('span');
      ghostSpan.className = 'tw-ghost';
      ghostSpan.setAttribute('aria-hidden', 'true');
      ghostSpan.textContent = fullText;

      el.replaceChildren(visibleSpan, cursorSpan, ghostSpan);
    }

    function runTyping() {
      if (cursorSpan) {
        cursorSpan.textContent = '_';
      }

      if (motionPaused || isReducedMotion) {
        el.textContent = fullText;
        el.dataset.twDone = 'true';
        el.dataset.twRunning = 'false';
        return;
      }

      let charIndex = 0;
      const totalChars = fullText.length;
      // Langkah karakter dinamis agar irama pengetikan cepat dan nyaman dibaca (~1.2 - 1.8s)
      const step = totalChars > 220 ? 3 : (totalChars > 110 ? 2 : 1);
      const intervalMs = 20;

      const timer = setInterval(function () {
        if (motionPaused || isReducedMotion) {
          clearInterval(timer);
          const tIdx = activeTwTimers.indexOf(timer);
          if (tIdx !== -1) activeTwTimers.splice(tIdx, 1);
          el.textContent = fullText;
          el.dataset.twDone = 'true';
          el.dataset.twRunning = 'false';
          return;
        }

        charIndex += step;
        if (charIndex >= totalChars) {
          clearInterval(timer);
          const tIdx = activeTwTimers.indexOf(timer);
          if (tIdx !== -1) activeTwTimers.splice(tIdx, 1);

          visibleSpan.textContent = fullText;
          ghostSpan.textContent = '';
          el.dataset.twDone = 'true';
          el.dataset.twRunning = 'false';

          setTimeout(function () {
            if (cursorSpan && cursorSpan.parentNode) {
              cursorSpan.classList.add('tw-fade-out');
              setTimeout(function () {
                if (cursorSpan && cursorSpan.parentNode) {
                  cursorSpan.remove();
                }
              }, 400);
            }
          }, 650);
          return;
        }

        visibleSpan.textContent = fullText.slice(0, charIndex);
        ghostSpan.textContent = fullText.slice(charIndex);
      }, intervalMs);

      activeTwTimers.push(timer);
    }

    if (delay && delay > 0) {
      const waitTimer = setTimeout(runTyping, delay);
      activeTwTimers.push(waitTimer);
    } else {
      runTyping();
    }
  }

  function setupTypewriterOnScroll() {
    // Dipanggil ulang setiap data JSON selesai dimuat: hanya proses elemen baru,
    // karena teks yang sedang diketik tidak boleh dibaca ulang.
    const rawItems = Array.from(document.querySelectorAll('.typewrite-on-scroll:not([data-tw-text])'));
    if (rawItems.length === 0) return;

    rawItems.forEach(function (el) {
      typewriteItems.push(el);
      const fullText = el.textContent.trim();
      el.setAttribute('data-tw-text', fullText);
      if (!el.hasAttribute('aria-label')) {
        el.setAttribute('aria-label', fullText);
      }

      if (isReducedMotion || motionPaused) {
        el.dataset.twDone = 'true';
        return;
      }

      const visibleSpan = document.createElement('span');
      visibleSpan.className = 'tw-visible';

      const cursorSpan = document.createElement('span');
      cursorSpan.className = 'tw-cursor';
      cursorSpan.setAttribute('aria-hidden', 'true');
      cursorSpan.textContent = '';

      const ghostSpan = document.createElement('span');
      ghostSpan.className = 'tw-ghost';
      ghostSpan.setAttribute('aria-hidden', 'true');
      ghostSpan.textContent = fullText;

      el.replaceChildren(visibleSpan, cursorSpan, ghostSpan);
    });

    if (isReducedMotion || motionPaused || !('IntersectionObserver' in window)) return;

    if (!twObserver) twObserver = new IntersectionObserver(
      function (entries) {
        if (!twObserver) return;
        entries.forEach(function (entry) {
          if (!entry.isIntersecting) return;
          const target = entry.target;
          twObserver.unobserve(target);

          const startDelay = 120;
          typewriteElement(target, startDelay);
        });
      },
      { rootMargin: '0px 0px -4% 0px', threshold: 0.08 }
    );

    rawItems.forEach(function (item) {
      const parentProject = item.closest('.project-item');
      if (parentProject && !parentProject.classList.contains('is-expanded')) {
        return;
      }
      twObserver.observe(item);
    });
  }

  // ==========================================================================
  // Motion Pause Toggle Utility
  // ==========================================================================
  function setMotionPaused(paused) {
    motionPaused = paused;
    document.body.classList.toggle('motion-paused', paused);

    if (motionToggle) {
      motionToggle.setAttribute('aria-pressed', String(paused));
      motionToggle.setAttribute('aria-label', paused ? 'Lanjutkan animasi' : 'Jeda animasi');
      motionToggle.title = paused ? 'Lanjutkan animasi latar dan efek bergerak' : 'Jeda animasi latar dan efek bergerak';
    }

    if (paused) {
      if (typewriterTimer !== null) {
        window.clearTimeout(typewriterTimer);
        typewriterTimer = null;
      }
      stopAllSectionTypewriters();
      if (twObserver) {
        twObserver.disconnect();
        twObserver = null;
      }
      if (revealObserver) {
        revealObserver.disconnect();
        revealObserver = null;
        revealItems.forEach(function (item) {
          item.classList.remove('is-pending');
          item.classList.add('is-visible');
          item.style.removeProperty('--reveal-delay');
        });
      }
      if (dividerObserver) {
        dividerObserver.disconnect();
        dividerObserver = null;
        dividerItems.forEach(function (item) {
          item.classList.remove('is-pending');
          item.classList.remove('is-visible');
          item.classList.add('is-settled');
        });
      }
      if (neonBackground) neonBackground.pause();
      if (portrait) portrait.settle();
      if (sectionScenes) sectionScenes.pause();
    } else {
      if (resumeTypewriter) {
        typewriterTimer = window.setTimeout(resumeTypewriter, 0);
      }
      if (neonBackground) neonBackground.start();
      if (sectionScenes) sectionScenes.start();
    }
  }

  if (motionToggle) {
    motionToggle.addEventListener('click', function () {
      setMotionPaused(!motionPaused);
    });
  }

  // ==========================================================================
  // Cipher Decode Helper for Scroll Reveal ("Tersusun dari Karakter Acak")
  // ==========================================================================
  function decodeTextOnScroll(el) {
    if (isReducedMotion || motionPaused) return;
    if (el.dataset.scrambleDecoded === 'true') return;
    el.dataset.scrambleDecoded = 'true';

    const original = el.getAttribute('data-original-text') || el.textContent.trim();
    if (!el.getAttribute('data-original-text')) {
      el.setAttribute('data-original-text', original);
    }

    let iteration = 0;
    const totalIterations = Math.min(original.length * 1.6, 28);

    const timer = setInterval(function () {
      el.textContent = original
        .split('')
        .map(function (char, index) {
          if (char === ' ' || char === '\n' || char === '&' || char === '/') return char;
          if (index < (iteration / totalIterations) * original.length) {
            return original[index];
          }
          return GLYPHS[Math.floor(Math.random() * GLYPHS.length)];
        })
        .join('');

      iteration++;
      if (iteration >= totalIterations) {
        clearInterval(timer);
        el.textContent = original;
      }
    }, 28);
  }

  // ==========================================================================
  // Scroll Reveal: Konten Tersusun dari Keadaan Acak (Scattered Assembly)
  // Setiap elemen menunggu di posisi acak (offset x, y, rotasi, blur, dan skala)
  // lalu saat di-scroll menyatu secara mulus ke posisi aslinya.
  // ==========================================================================
  function setupScrollReveal() {
    if (isReducedMotion || !('IntersectionObserver' in window)) return;

    const selectors = [
      '.content-section > *',
      '.project-item',
      '.resume-item'
    ];

    const seen = new Set();
    revealItems = [];
    selectors.forEach(function (sel) {
      document.querySelectorAll(sel).forEach(function (el) {
        if (!seen.has(el)) {
          seen.add(el);
          revealItems.push(el);
        }
      });
    });

    // Vektor acak terarah agar elemen tersusun dari arah dan sudut yang beragam
    const xOffsets = [-32, 28, -22, 34, -18, 26, -30, 20];
    const yOffsets = [30, 44, 34, 48, 28, 40, 46, 32];
    const rotOffsets = [-2.2, 1.8, -1.4, 2.4, -1.8, 1.5, -2.5, 1.2];
    const blurOffsets = [4, 6, 5, 7, 4, 6, 5, 7];
    const scaleOffsets = [0.94, 0.96, 0.95, 0.97, 0.94, 0.96, 0.95, 0.97];

    revealItems.forEach(function (item, index) {
      const rx = xOffsets[index % xOffsets.length];
      const ry = yOffsets[index % yOffsets.length];
      const rRot = rotOffsets[index % rotOffsets.length];
      const rBlur = blurOffsets[index % blurOffsets.length];
      const rScale = scaleOffsets[index % scaleOffsets.length];

      item.style.setProperty('--rnd-x', rx + 'px');
      item.style.setProperty('--rnd-y', ry + 'px');
      item.style.setProperty('--rnd-rot', rRot + 'deg');
      item.style.setProperty('--rnd-blur', rBlur + 'px');
      item.style.setProperty('--rnd-scale', rScale);

      item.classList.add('reveal-on-scroll', 'is-pending');
    });

    revealObserver = new IntersectionObserver(
      function (entries) {
        if (!revealObserver) return;
        entries.filter(function (e) { return e.isIntersecting; })
          .forEach(function (entry, index) {
            const target = entry.target;
            target.style.setProperty('--reveal-delay', Math.min(index, 4) * 80 + 'ms');
            target.classList.remove('is-pending');
            target.classList.add('is-visible');

            // Jika elemen merupakan label atau heading, jalankan efek penyusunan karakter dari acak
            if (target.classList.contains('section-heading') || target.classList.contains('stream-column-heading') || target.classList.contains('tech-group-title')) {
              decodeTextOnScroll(target);
            } else {
              // Jika memiliki anak label/heading di dalamnya, jalankan juga
              const childHeading = target.querySelector('.section-heading, .stream-column-heading, .tech-group-title');
              if (childHeading) decodeTextOnScroll(childHeading);
            }

            revealObserver.unobserve(target);
          });
      },
      { rootMargin: '0px 0px -6% 0px', threshold: 0.06 }
    );

    revealItems.forEach(function (item) {
      revealObserver.observe(item);
    });
  }

  function setupDividerReveal() {
    if (isReducedMotion || !('IntersectionObserver' in window)) return;

    dividerItems = Array.from(document.querySelectorAll('.neon-divider'));
    dividerItems.forEach(function (item) {
      item.classList.add('is-pending');
    });

    dividerObserver = new IntersectionObserver(
      function (entries) {
        if (!dividerObserver) return;
        entries.forEach(function (entry) {
          if (!entry.isIntersecting) return;
          entry.target.classList.remove('is-pending');
          entry.target.classList.add('is-visible');
          dividerObserver.unobserve(entry.target);
        });
      },
      { rootMargin: '0px 0px -8% 0px', threshold: 0.08 }
    );

    dividerItems.forEach(function (item) {
      dividerObserver.observe(item);
    });
  }

  setupScrollReveal();
  setupDividerReveal();
  setupTypewriterOnScroll();
  // Setelah scroll reveal, supaya kanvas latar tidak ikut dianimasikan masuk
  sectionScenes = createSectionScenes();
  setMotionPaused(motionPaused);

  function handleReducedMotionChange(event) {
    isReducedMotion = event.matches;
    if (event.matches) setMotionPaused(true);
  }

  if (typeof reducedMotionQuery.addEventListener === 'function') {
    reducedMotionQuery.addEventListener('change', handleReducedMotionChange);
  } else {
    reducedMotionQuery.addListener(handleReducedMotionChange);
  }

  // ==========================================================================
  // 1. Theme Management (Monochrome Dark / Light Mode)
  // ==========================================================================
  const themeToggle = document.getElementById('theme-toggle');
  const themeIconSun = document.getElementById('theme-icon-sun');
  const themeIconMoon = document.getElementById('theme-icon-moon');
  const themeColorMeta = document.querySelector('meta[name="theme-color"]');

  function getPreferredTheme() {
    const saved = localStorage.getItem('theme');
    if (saved === 'light' || saved === 'dark') return saved;
    return window.matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark';
  }

  function applyTheme(theme) {
    if (theme === 'light') {
      root.setAttribute('data-theme', 'light');
      if (themeColorMeta) themeColorMeta.setAttribute('content', '#ffffff');
      if (themeToggle) themeToggle.setAttribute('aria-label', 'Beralih ke mode gelap');
      if (themeIconSun && themeIconMoon) {
        themeIconSun.style.display = 'none';
        themeIconMoon.style.display = 'block';
      }
    } else {
      root.removeAttribute('data-theme');
      if (themeColorMeta) themeColorMeta.setAttribute('content', '#09090b');
      if (themeToggle) themeToggle.setAttribute('aria-label', 'Beralih ke mode terang');
      if (themeIconSun && themeIconMoon) {
        themeIconSun.style.display = 'block';
        themeIconMoon.style.display = 'none';
      }
    }
    if (neonBackground) neonBackground.updateColor();
    if (sectionScenes) sectionScenes.updateColor();
  }

  const currentTheme = getPreferredTheme();
  applyTheme(currentTheme);

  if (themeToggle) {
    themeToggle.addEventListener('click', function () {
      const active = root.getAttribute('data-theme') === 'light' ? 'light' : 'dark';
      const target = active === 'light' ? 'dark' : 'light';
      localStorage.setItem('theme', target);
      applyTheme(target);
    });
  }

  // ==========================================================================
  // 2. Layout-Safe Random Letters Scramble Animation on Hover
  //    DIPERBAIKI: Menjaga elemen SVG agar tidak pernah hilang atau tertimpa
  //    oleh textContent saat tombol di-hover.
  // ==========================================================================
  function scrambleElement(el) {
    if (isReducedMotion || motionPaused) return;

    // Proteksi: Jika elemen yang dikirim adalah tombol atau link yang membungkus SVG,
    // arahkan secara spesifik ke elemen teks (.pill-label atau .brand-name)
    let target = el;
    if (el.querySelector('svg')) {
      const innerLabel = el.querySelector('.pill-label') || el.querySelector('.scramble-hover');
      if (innerLabel) {
        target = innerLabel;
      } else {
        return; // Jangan pernah mengubah elemen yang memiliki SVG tanpa pembungkus teks
      }
    }

    if (target.dataset.scrambling === 'true') return;

    const originalText = target.getAttribute('data-original-text') || target.textContent.trim();
    if (!target.getAttribute('data-original-text')) {
      target.setAttribute('data-original-text', originalText);
    }

    const rect = target.getBoundingClientRect();
    const originalInlineDisplay = target.style.display;
    const computedDisplay = window.getComputedStyle(target).display;

    if (computedDisplay === 'inline') target.style.display = 'inline-block';
    target.style.width = Math.ceil(rect.width) + 'px';
    target.style.textAlign = 'center';
    target.dataset.scrambling = 'true';

    let iteration = 0;
    const totalIterations = originalText.length * 2.2;

    const interval = setInterval(function () {
      target.textContent = originalText
        .split('')
        .map(function (char, index) {
          if (char === ' ' || char === '\n') return char;
          if (index < iteration / 2.2) return originalText[index];
          return GLYPHS[Math.floor(Math.random() * GLYPHS.length)];
        })
        .join('');

      iteration += 1;

      if (iteration >= totalIterations) {
        clearInterval(interval);
        target.textContent = originalText;
        target.dataset.scrambling = 'false';
        target.style.width = '';
        target.style.textAlign = '';
        target.style.display = originalInlineDisplay;
      }
    }, 28);
  }

  // Pasang listener pada semua elemen berkelas .scramble-hover
  document.querySelectorAll('.scramble-hover').forEach(function (item) {
    item.addEventListener('mouseenter', function () {
      scrambleElement(item);
    });
  });

  // Pasang listener juga pada parent .contact-pill agar hover di area icon atau padding
  // tetap memicu scramble teks dengan aman tanpa merusak SVG
  document.querySelectorAll('.contact-pill').forEach(function (pill) {
    pill.addEventListener('mouseenter', function () {
      const label = pill.querySelector('.pill-label') || pill.querySelector('.scramble-hover');
      if (label) {
        scrambleElement(label);
      }
    });
  });

  // ==========================================================================
  // 3. Typewriter Animation for Hero Subtitle
  // ==========================================================================
  const typewriterElement = document.getElementById('typewriter-text');
  if (typewriterElement && !isReducedMotion) {
    const roles = [
      'Mahasiswa S1 Ilmu Komputer',
      'Software Developer',
      'Problem Solver & Algoritma',
      'AI & Machine Learning Enthusiast'
    ];
    let roleIndex = 0;
    let charIndex = 0;
    let isDeleting = false;
    const typingSpeed = 85;
    const deletingSpeed = 40;
    const holdDelay = 1800;

    function typeStep() {
      if (motionPaused) return;
      const currentRole = roles[roleIndex];

      if (isDeleting) {
        charIndex--;
        typewriterElement.textContent = currentRole.substring(0, charIndex);
      } else {
        charIndex++;
        typewriterElement.textContent = currentRole.substring(0, charIndex);
      }

      let timeout = isDeleting ? deletingSpeed : typingSpeed;
      if (!isDeleting && charIndex === currentRole.length) {
        timeout = holdDelay;
        isDeleting = true;
      } else if (isDeleting && charIndex === 0) {
        isDeleting = false;
        roleIndex = (roleIndex + 1) % roles.length;
        timeout = 350;
      }

      typewriterTimer = window.setTimeout(typeStep, timeout);
    }

    resumeTypewriter = typeStep;
    typewriterTimer = window.setTimeout(typeStep, 500);
  } else if (typewriterElement) {
    typewriterElement.textContent = 'Mahasiswa S1 Ilmu Komputer · Software Developer';
  }

  // ==========================================================================
  // 4. Mobile Navigation Menu Toggle
  // ==========================================================================
  const menuToggle = document.getElementById('menu-toggle');
  const siteNav = document.getElementById('site-nav');

  if (menuToggle && siteNav) {
    menuToggle.addEventListener('click', function () {
      const isExpanded = menuToggle.getAttribute('aria-expanded') === 'true';
      menuToggle.setAttribute('aria-expanded', !isExpanded);
      siteNav.classList.toggle('nav-open', !isExpanded);
      document.body.classList.toggle('menu-active', !isExpanded);
    });

    siteNav.querySelectorAll('a').forEach(function (link) {
      link.addEventListener('click', function () {
        if (siteNav.classList.contains('nav-open')) {
          menuToggle.setAttribute('aria-expanded', 'false');
          siteNav.classList.remove('nav-open');
          document.body.classList.remove('menu-active');
        }
      });
    });

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && siteNav.classList.contains('nav-open')) {
        menuToggle.setAttribute('aria-expanded', 'false');
        siteNav.classList.remove('nav-open');
        document.body.classList.remove('menu-active');
        menuToggle.focus();
      }
    });
  }

  // ==========================================================================
  // 5. Copy to Clipboard with Text Feedback (Icon Preserving)
  // ==========================================================================
  function setupCopyButton(btnId) {
    const btn = document.getElementById(btnId);
    if (!btn) return;

    btn.addEventListener('click', function () {
      const textToCopy = btn.getAttribute('data-copy') || 'bachtiar.nugraha.245@gmail.com';

      navigator.clipboard.writeText(textToCopy).then(
        function () { showFeedback(btn, 'Tersalin!'); },
        function () {
          const ta = document.createElement('textarea');
          ta.value = textToCopy;
          ta.style.position = 'fixed';
          ta.style.opacity = '0';
          document.body.appendChild(ta);
          ta.select();
          try {
            document.execCommand('copy');
            showFeedback(btn, 'Tersalin!');
          } catch (_) {
            showFeedback(btn, 'Gagal');
          }
          document.body.removeChild(ta);
        }
      );
    });
  }

  function showFeedback(btn, message) {
    const labelEl = btn.querySelector('.pill-label') || btn;
    const original = labelEl.getAttribute('data-original-text') || labelEl.textContent.trim();
    if (!labelEl.getAttribute('data-original-text')) {
      labelEl.setAttribute('data-original-text', original);
    }

    labelEl.textContent = message;
    btn.classList.add('copy-success');

    setTimeout(function () {
      labelEl.textContent = original;
      btn.classList.remove('copy-success');
    }, 2200);
  }

  setupCopyButton('copy-email-hero');
  setupCopyButton('copy-email-contact');

  // ==========================================================================
  // 6. Active Navigation Indicator via IntersectionObserver
  // ==========================================================================
  const sections = document.querySelectorAll('section[id]');
  const navItems = document.querySelectorAll('.nav-link');
  const telemetryNodes = document.querySelectorAll('.telemetry-node');

  if ('IntersectionObserver' in window && sections.length > 0) {
    const navObserver = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            const id = entry.target.getAttribute('id');
            navItems.forEach(function (item) {
              const href = item.getAttribute('href');
              if (href === '#' + id) {
                item.classList.add('active');
                item.setAttribute('aria-current', 'page');
              } else {
                item.classList.remove('active');
                item.removeAttribute('aria-current');
              }
            });
            telemetryNodes.forEach(function (node) {
              const href = node.getAttribute('href');
              if (href === '#' + id) {
                node.classList.add('active');
              } else {
                node.classList.remove('active');
              }
            });
          }
        });
      },
      { rootMargin: '-20% 0px -70% 0px', threshold: 0 }
    );
    sections.forEach(function (sec) { navObserver.observe(sec); });
  }

  // ==========================================================================
  // 7. Futuristic HUD Scroll Telemetry (Replaces Traditional Scrollbar)
  // ==========================================================================
  const telemetryRail = document.getElementById('telemetry-rail');
  const telemetryReticle = document.getElementById('telemetry-reticle');
  const telemetryReadout = document.getElementById('telemetry-readout-val');

  function updateScrollTelemetry() {
    const scrollY = window.pageYOffset || document.documentElement.scrollTop;
    const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
    const progress = maxScroll > 0 ? Math.min(Math.max(scrollY / maxScroll, 0), 1) : 0;

    if (telemetryReticle && telemetryRail) {
      const railHeight = telemetryRail.clientHeight;
      const topPx = progress * railHeight;
      telemetryReticle.style.top = topPx + 'px';
    }

    updateResumeTimeline();

    if (telemetryReadout) {
      const pct = Math.round(progress * 100);
      telemetryReadout.textContent = (pct < 10 ? '00' : pct < 100 ? '0' : '') + pct + '%';
    }
  }

  // Garis waktu riwayat terisi sampai garis baca (65% tinggi layar)
  function updateResumeTimeline() {
    const readLine = window.innerHeight * 0.65;
    document.querySelectorAll('.resume-list').forEach(function (list) {
      const rect = list.getBoundingClientRect();
      if (!rect.height) return;
      const fill = isReducedMotion ? 1 : Math.min(1, Math.max(0, (readLine - rect.top) / rect.height));
      list.style.setProperty('--fill', fill.toFixed(3));
      Array.from(list.children).forEach(function (item) {
        item.classList.toggle('is-reached', fill > 0 && item.offsetTop <= fill * rect.height);
      });
    });
  }

  let telemetryTicking = false;
  function requestTelemetryUpdate() {
    if (!telemetryTicking) {
      window.requestAnimationFrame(function () {
        updateScrollTelemetry();
        telemetryTicking = false;
      });
      telemetryTicking = true;
    }
  }

  window.addEventListener('scroll', requestTelemetryUpdate, { passive: true });
  window.addEventListener('resize', requestTelemetryUpdate, { passive: true });
  updateScrollTelemetry();

  // Memungkinkan klik pada rail telemetry untuk lompat mulus ke posisi scroll
  if (telemetryRail) {
    telemetryRail.addEventListener('click', function (e) {
      if (e.target.closest('.telemetry-node')) return;
      const rect = telemetryRail.getBoundingClientRect();
      const clickY = e.clientY - rect.top;
      const ratio = Math.min(Math.max(clickY / rect.height, 0), 1);
      const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
      window.scrollTo({
        top: ratio * maxScroll,
        behavior: 'smooth'
      });
    });
  }

  // ==========================================================================
  // 8. Photo Card Hover Greeting Message Controller
  // ==========================================================================
  const greetingTextEl = document.getElementById('hud-greeting-text');
  const hudFrame = document.querySelector('.hud-frame');

  function updateGreetingMessage() {
    if (!greetingTextEl) return;
    const hour = new Date().getHours();
    let timeGreeting = 'Selamat datang';
    if (hour >= 4 && hour < 11) {
      timeGreeting = 'Selamat pagi';
    } else if (hour >= 11 && hour < 15) {
      timeGreeting = 'Selamat siang';
    } else if (hour >= 15 && hour < 18) {
      timeGreeting = 'Selamat sore';
    } else {
      timeGreeting = 'Selamat malam';
    }

    greetingTextEl.textContent = `Halo, ${timeGreeting.toLowerCase()}! Senang Anda mampir ke portfolio saya. Semoga harimu menyenangkan dan mari terhubung untuk sekedar berkomunikasi ataupun berkolaborasi.`;
  }

  updateGreetingMessage();

  // Dukungan sentuhan untuk perangkat mobile/layar sentuh
  if (hudFrame) {
    hudFrame.addEventListener('click', function (e) {
      if (e.target.closest('a') || e.target.closest('button')) return;
      hudFrame.classList.toggle('greeting-active');
    });
  }

  // ==========================================================================
  // 9. Project Accordion / Details Toggle Controller
  //    Default menampilkan detail proyek paling atas, menyembunyikan detail
  //    proyek lainnya dengan tombol toggle interaktif.
  // ==========================================================================
  function setupProjectToggles() {
    const projectItems = document.querySelectorAll('.project-item');

    projectItems.forEach(function (item) {
      const toggleBtn = item.querySelector('.project-toggle');
      if (!toggleBtn) return;

      toggleBtn.addEventListener('click', function () {
        const expanded = item.classList.toggle('is-expanded');
        toggleBtn.setAttribute('aria-expanded', String(expanded));
        const descEl = item.querySelector('.typewrite-on-scroll');
        if (expanded && descEl && descEl.dataset.twDone !== 'true') {
          typewriteElement(descEl, 80);
        }
      });
    });
  }

  // ==========================================================================
  // 9. Tech Stack Loader: memuat daftar teknologi dari data/tech.json
  //    Tiap item berupa teks, atau { nama, tag } bila tag proyeknya berbeda nama.
  // ==========================================================================
  function loadTechStack() {
    const container = document.getElementById('tech-groups');
    if (!container) return Promise.resolve();

    function create(tag, className, text) {
      const el = document.createElement(tag);
      el.className = className;
      if (text) el.textContent = text;
      return el;
    }

    return fetch('data/tech.json')
      .then(function (res) {
        if (!res.ok) throw new Error('HTTP ' + res.status);
        return res.json();
      })
      .then(function (data) {
        container.replaceChildren.apply(container, data.grup.map(function (group) {
          const wrap = create('div', 'tech-group-item');
          const list = create('div', 'tech-badges-list');
          group.item.forEach(function (item) {
            const name = typeof item === 'string' ? item : item.nama;
            const badge = create('span', 'tech-badge', name);
            badge.setAttribute('data-match', item.tag || name);
            list.appendChild(badge);
          });
          wrap.append(create('span', 'tech-group-title', group.judul), list);
          return wrap;
        }));
      })
      .catch(function (err) {
        console.warn('[tech-loader] Gagal memuat data/tech.json:', err.message);
      });
  }

  const techReady = loadTechStack();

  // ==========================================================================
  // 9a. Peta Teknologi ke Proyek
  //     Badge dengan data-match dicocokkan ke tag/bahasa di data/projects.json.
  //     Menyorot salah satu sisi menyalakan pasangannya dan menarik garisnya.
  // ==========================================================================
  function setupTechMap(projects) {
    const map = document.getElementById('tech-map');
    const panel = document.getElementById('tech-projects');
    const list = document.getElementById('tech-projects-list');
    const svg = document.getElementById('tech-links');
    if (!map || !panel || !list || !svg) return;

    const projectNodes = projects.map(function (project) {
      const li = document.createElement('li');
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'tech-project-btn';
      btn.textContent = project.judul;
      btn.addEventListener('click', function () {
        const card = document.getElementById(project.id);
        if (!card) return;
        const toggle = card.querySelector('.project-toggle');
        if (!card.classList.contains('is-expanded')) toggle.click();
        toggle.focus({ preventScroll: true });
        card.scrollIntoView({ behavior: isReducedMotion ? 'auto' : 'smooth', block: 'start' });
      });
      li.appendChild(btn);
      list.appendChild(li);
      return btn;
    });

    const links = [];
    map.querySelectorAll('.tech-badge[data-match]').forEach(function (badge) {
      const match = badge.getAttribute('data-match').toLowerCase();
      const hits = projects.reduce(function (acc, project, i) {
        const terms = (project.tags || []).concat(project.bahasa || []);
        if (terms.some(function (t) { return t.toLowerCase() === match; })) acc.push(i);
        return acc;
      }, []);
      if (!hits.length) return;

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = badge.className;
      btn.textContent = badge.textContent;
      btn.setAttribute('aria-label', badge.textContent + ', dipakai di ' +
        hits.map(function (i) { return projects[i].judul; }).join(' dan '));
      badge.replaceWith(btn);
      hits.forEach(function (i) { links.push({ badge: btn, project: projectNodes[i] }); });
    });
    if (!links.length) return;
    panel.hidden = false;

    function highlight(node) {
      const active = links.filter(function (l) { return l.badge === node || l.project === node; });
      const lit = new Set([node]);
      active.forEach(function (l) { lit.add(l.badge); lit.add(l.project); });

      map.classList.toggle('has-focus', active.length > 0);
      map.querySelectorAll('.tech-badge, .tech-project-btn').forEach(function (el) {
        el.classList.toggle('is-lit', active.length > 0 && lit.has(el));
      });

      const origin = map.getBoundingClientRect();
      svg.replaceChildren.apply(svg, active.map(function (l) {
        const a = l.badge.getBoundingClientRect();
        const b = l.project.getBoundingClientRect();
        const x1 = a.right - origin.left;
        const y1 = a.top + a.height / 2 - origin.top;
        const x2 = b.left - origin.left - 10;
        const y2 = b.top + b.height / 2 - origin.top;
        const mid = x1 + (x2 - x1) * 0.6;
        const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
        path.setAttribute('pathLength', '1');
        path.setAttribute('d', 'M' + x1 + ' ' + y1 + ' C' + mid + ' ' + y1 + ' ' + mid + ' ' + y2 + ' ' + x2 + ' ' + y2);
        return path;
      }));
    }

    function reset() {
      highlight(null);
    }

    new Set(links.flatMap(function (l) { return [l.badge, l.project]; })).forEach(function (node) {
      node.addEventListener('pointerenter', function (e) {
        if (e.pointerType !== 'touch') highlight(node);
      });
      node.addEventListener('pointerleave', function (e) {
        if (e.pointerType !== 'touch') reset();
      });
      node.addEventListener('focus', function () { highlight(node); });
      node.addEventListener('blur', reset);
      node.addEventListener('click', function () { highlight(node); });
    });
  }

  // ==========================================================================
  // 9b. Projects Data Loader: Memuat Repositori Pinned dari data/projects.json
  //     Menghasilkan kartu proyek dinamis, tombol toggle SVG, dan integrasi GitHub telemetry.
  // ==========================================================================
  function setupProjectsLoader() {
    const projectList = document.getElementById('project-list');
    if (!projectList) return;

    function escapeHtml(str) {
      if (!str) return '';
      return String(str)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');
    }

    function buildProjectCard(item, index) {
      const isExpanded = index === 0;
      const cardNum = index + 1;
      const tagsHtml = Array.isArray(item.tags)
        ? item.tags.map(function (t) {
            return '<span class="meta-pill">' + escapeHtml(t) + '</span>';
          }).join('')
        : '';

      const stars = typeof item.stars === 'number' ? item.stars : 0;
      const forks = typeof item.forks === 'number' ? item.forks : 0;
      const forkDisplay = forks > 0 ? 'inline-flex' : 'none';

      return (
        '<article class="project-item' + (isExpanded ? ' is-expanded' : '') + '" id="' + escapeHtml(item.id || 'project-card-' + cardNum) + '">' +
          '<div class="project-item-header">' +
            '<h3 class="project-item-title">' +
              '<button ' +
                'type="button" ' +
                'class="project-toggle" ' +
                'aria-expanded="' + isExpanded + '" ' +
                'aria-controls="project-detail-' + cardNum + '"' +
              '>' +
                '<span>' + escapeHtml(item.judul) + '</span>' +
                '<svg class="toggle-icon" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75">' +
                  '<polyline points="6 9 12 15 18 9"></polyline>' +
                '</svg>' +
              '</button>' +
            '</h3>' +
              '<div class="project-badges-group">' +
                '<span class="project-badge-tag">' + escapeHtml(item.kategori) + '</span>' +
                '<a ' +
                  'href="' + escapeHtml(item.url) + '/stargazers" ' +
                  'target="_blank" ' +
                  'rel="noopener noreferrer" ' +
                  'class="project-github-pill" ' +
                  'data-repo="' + escapeHtml(item.repo) + '" ' +
                  'aria-label="' + stars + ' bintang di GitHub" ' +
                  'title="Bintang GitHub: ' + escapeHtml(item.repo) + '"' +
                '>' +
                  '<span class="gh-pill-item gh-pill-star">' +
                    '<svg class="gh-icon star-icon" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' +
                      '<polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"></polygon>' +
                    '</svg>' +
                    '<span class="gh-count star-count">' + stars + '</span>' +
                  '</span>' +
                  '<span class="gh-pill-item gh-pill-fork" style="display: ' + forkDisplay + ';">' +
                    '<svg class="gh-icon fork-icon" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' +
                      '<line x1="6" y1="3" x2="6" y2="15"></line>' +
                      '<circle cx="18" cy="6" r="3"></circle>' +
                      '<circle cx="6" cy="18" r="3"></circle>' +
                      '<path d="M18 9a9 9 0 0 1-9 9"></path>' +
                    '</svg>' +
                    '<span class="gh-count fork-count">' + forks + '</span>' +
                  '</span>' +
                '</a>' +
              '</div>' +
          '</div>' +
          '<div class="project-item-details" id="project-detail-' + cardNum + '">' +
            '<div class="project-item-details-inner">' +
              '<p class="project-item-desc typewrite-on-scroll">' +
                escapeHtml(item.deskripsi) +
              '</p>' +
              '<div class="project-item-meta">' +
                tagsHtml +
              '</div>' +
              '<div class="project-item-actions">' +
                '<a class="contact-pill" href="' + escapeHtml(item.url) + '" target="_blank" rel="noopener noreferrer" ' +
                  'aria-label="Buka kode ' + escapeHtml(item.judul) + ' di GitHub">Buka di GitHub</a>' +
              '</div>' +
            '</div>' +
          '</div>' +
        '</article>'
      );
    }

    fetch('data/projects.json')
      .then(function (res) {
        if (!res.ok) throw new Error('HTTP ' + res.status);
        return res.json();
      })
      .then(function (data) {
        if (!Array.isArray(data.proyek) || data.proyek.length === 0) return;
        projectList.innerHTML = data.proyek.map(buildProjectCard).join('');

        // Pasang listener accordion pada kartu yang baru di-render
        setupProjectToggles();
        // Garis ke proyek butuh kedua data: tunggu tech stack selesai dimuat
        techReady.then(function () { setupTechMap(data.proyek); });

        // Daftarkan elemen typewriter baru ke observer
        if (typeof setupTypewriterOnScroll === 'function') {
          setupTypewriterOnScroll();
        }

        // Sinkronkan bintang live dengan GitHub API
        if (typeof setupGitHubStarsSync === 'function') {
          setupGitHubStarsSync();
        }
      })
      .catch(function (err) {
        console.warn('[projects-loader] Gagal memuat data/projects.json:', err.message);
      });
  }

  setupProjectsLoader();

  // ==========================================================================
  // 10. CV Download Placeholder Controller
  // TODO: Ketika file fisik CV (PDF) sudah selesai disusun, hubungkan tombol
  //       ini langsung ke berkas PDF (misal: "dokumen/cv-bachtiar-nugraha.pdf")
  //       atau jadikan tag <a> dengan atribut download="CV-Bachtiar-Nugraha.pdf".
  // ==========================================================================
  function setupFloatingCV() {
    const cvBtn = document.getElementById('floating-cv-btn');
    const toast = document.getElementById('floating-cv-toast');
    if (!cvBtn || !toast) return;

    let toastTimer = null;

    cvBtn.addEventListener('click', function () {
      if (toastTimer) {
        clearTimeout(toastTimer);
      }

      toast.classList.add('is-active');
      cvBtn.setAttribute('aria-expanded', 'true');

      toastTimer = setTimeout(function () {
        toast.classList.remove('is-active');
        cvBtn.setAttribute('aria-expanded', 'false');
        toastTimer = null;
      }, 3400);
    });

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && toast.classList.contains('is-active')) {
        toast.classList.remove('is-active');
        cvBtn.setAttribute('aria-expanded', 'false');
        if (toastTimer) {
          clearTimeout(toastTimer);
          toastTimer = null;
        }
      }
    });
  }

  setupFloatingCV();

  // ==========================================================================
  // 11. GitHub Repository Telemetry & Stars Sync
  // Mengintegrasikan data bintang (stars) dan repositori langsung dari GitHub API
  // secara real-time dengan caching sessionStorage (15 menit) untuk efisiensi kuota.
  // ==========================================================================
  function setupGitHubStarsSync() {
    const GITHUB_USERNAME = 'BachtiarNugrahaAjalah';
    const CACHE_KEY = 'gh_repos_cache_' + GITHUB_USERNAME;
    const CACHE_TTL = 15 * 60 * 1000; // 15 menit

    function applyRepoData(repoMap, totalRepos, totalStars) {
      document.querySelectorAll('.project-github-pill[data-repo]').forEach(function (pill) {
        const fullRepo = pill.getAttribute('data-repo') || '';
        const repoName = fullRepo.split('/')[1] || fullRepo;
        const normalized = repoName.toLowerCase();

        const data = repoMap[normalized];
        if (data) {
          const starCountEl = pill.querySelector('.star-count');
          if (starCountEl) {
            starCountEl.textContent = String(data.stars);
          }
          pill.setAttribute('aria-label', `${data.stars} bintang di GitHub`);

          const forkPill = pill.querySelector('.gh-pill-fork');
          const forkCountEl = pill.querySelector('.fork-count');
          if (forkPill && forkCountEl) {
            forkCountEl.textContent = String(data.forks);
            forkPill.style.display = data.forks > 0 ? 'inline-flex' : 'none';
          }
        }
      });

    }

    function fetchFromGitHub() {
      const url = `https://api.github.com/users/${GITHUB_USERNAME}/repos?per_page=100&sort=updated`;
      fetch(url)
        .then(function (res) {
          if (!res.ok) throw new Error('HTTP ' + res.status);
          return res.json();
        })
        .then(function (repos) {
          if (!Array.isArray(repos)) return;
          const repoMap = {};
          let totalStars = 0;

          repos.forEach(function (r) {
            const stars = typeof r.stargazers_count === 'number' ? r.stargazers_count : 0;
            const forks = typeof r.forks_count === 'number' ? r.forks_count : 0;
            totalStars += stars;
            repoMap[r.name.toLowerCase()] = {
              stars: stars,
              forks: forks,
              url: r.html_url
            };
          });

          const cachePayload = {
            timestamp: Date.now(),
            totalRepos: repos.length,
            totalStars: totalStars,
            repoMap: repoMap
          };

          try {
            sessionStorage.setItem(CACHE_KEY, JSON.stringify(cachePayload));
          } catch (_) {
            // Abaikan jika storage privat penuh
          }

          applyRepoData(repoMap, repos.length, totalStars);
        })
        .catch(function (_) {
          // Gagal menghubungi GitHub: angka dari data/projects.json tetap tampil
        });
    }

    // Cek cache terlebih dahulu
    try {
      const cached = sessionStorage.getItem(CACHE_KEY);
      if (cached) {
        const parsed = JSON.parse(cached);
        if (Date.now() - parsed.timestamp < CACHE_TTL && parsed.repoMap) {
          applyRepoData(parsed.repoMap, parsed.totalRepos || 4, parsed.totalStars || 0);
          return;
        }
      }
    } catch (_) {
      // Abaikan error parsing cache
    }

    // Jika cache kosong atau usang, lakukan fetch
    fetchFromGitHub();
  }

  // ==========================================================================
  // 12. Resume Data Loader: Pengalaman & Pendidikan dari data/resume.json
  // Memisahkan data konten dari markup tampilan agar mudah diperbarui.
  // ==========================================================================
  function setupResumeLoader() {
    const expList = document.getElementById('resume-experience-list');
    const eduList = document.getElementById('resume-education-list');
    if (!expList && !eduList) return;

    function escapeHtml(str) {
      return String(str)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');
    }

    function buildExperienceItem(item) {
      return (
        '<article class="resume-item" id="' + escapeHtml(item.id) + '">' +
          '<div class="resume-header">' +
            '<h4 class="resume-role">' + escapeHtml(item.jabatan) + '</h4>' +
            '<span class="resume-period">' + escapeHtml(item.periode) + '</span>' +
          '</div>' +
          '<p class="resume-place">' + escapeHtml(item.tempat) + '</p>' +
          '<p class="resume-desc typewrite-on-scroll">' + escapeHtml(item.deskripsi) + '</p>' +
        '</article>'
      );
    }

    function buildEducationItem(item) {
      var gpaTag = item.prestasi
        ? '<div class="education-gpa-tag"><span>' + escapeHtml(item.prestasi) + '</span></div>'
        : '';
      return (
        '<article class="resume-item" id="' + escapeHtml(item.id) + '">' +
          '<div class="resume-header">' +
            '<h4 class="resume-role">' + escapeHtml(item.jenjang) + '</h4>' +
            '<span class="resume-period">' + escapeHtml(item.periode) + '</span>' +
          '</div>' +
          '<p class="resume-place">' + escapeHtml(item.tempat) + '</p>' +
          '<p class="resume-desc typewrite-on-scroll">' + escapeHtml(item.deskripsi) + '</p>' +
          gpaTag +
        '</article>'
      );
    }

    function renderResume(data) {
      if (expList && Array.isArray(data.pengalaman)) {
        expList.innerHTML = data.pengalaman.map(buildExperienceItem).join('');
      }
      if (eduList && Array.isArray(data.pendidikan)) {
        eduList.innerHTML = data.pendidikan.map(buildEducationItem).join('');
      }
      // Daftarkan elemen typewriter baru ke observer
      setupTypewriterOnScroll();
      updateResumeTimeline();
    }

    fetch('data/resume.json')
      .then(function (res) {
        if (!res.ok) throw new Error('HTTP ' + res.status);
        return res.json();
      })
      .then(renderResume)
      .catch(function (err) {
        // Gagal memuat JSON: biarkan kontainer kosong, tidak crash
        console.warn('[resume-loader] Gagal memuat data/resume.json:', err.message);
      });
  }

  setupResumeLoader();

  // ==========================================================================
  // 13. Gallery Data Loader: Memuat Karya Desain Grafis dari data/gallery.json
  // Menampilkan aset format WebP dan hyperlink opsional platform (Figma, dsb.)
  // ==========================================================================
  function setupGalleryLoader() {
    const galleryGrid = document.getElementById('gallery-grid');
    if (!galleryGrid) return;

    const lightbox = document.getElementById('gallery-lightbox');
    const lightboxImg = document.getElementById('lightbox-img');
    const lightboxTitle = document.getElementById('lightbox-title');
    const lightboxBadge = document.getElementById('lightbox-badge');
    const lightboxDesc = document.getElementById('lightbox-desc');
    const lightboxActions = document.getElementById('lightbox-actions');
    const lightboxCloseBtn = document.getElementById('lightbox-close-btn');
    const lightboxBackdrop = document.getElementById('lightbox-backdrop');

    let lastFocusedElement = null;

    function escapeHtml(str) {
      if (!str) return '';
      return String(str)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');
    }

    function getPlatformIcon(platform) {
      const p = (platform || '').toLowerCase();
      if (p.includes('figma')) {
        return (
          '<svg aria-hidden="true" viewBox="0 0 24 24" fill="currentColor">' +
            '<path d="M8 24c2.2 0 4-1.8 4-4v-4H8c-2.2 0-4 1.8-4 4s1.8 4 4 4z"/>' +
            '<path d="M4 12c0-2.2 1.8-4 4-4h4v8H8c-2.2 0-4-1.8-4-4z"/>' +
            '<path d="M4 4c0-2.2 1.8-4 4-4h4v8H8c-2.2 0-4-1.8-4-4z"/>' +
            '<path d="M12 0h4c2.2 0 4 1.8 4 4s-1.8 4-4 4h-4V0z"/>' +
            '<path d="M20 12c0 2.2-1.8 4-4 4s-4-1.8-4-4 1.8-4 4-4 4 1.8 4 4z"/>' +
          '</svg>'
        );
      }
      return (
        '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' +
          '<path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"></path>' +
          '<polyline points="15 3 21 3 21 9"></polyline>' +
          '<line x1="10" y1="14" x2="21" y2="3"></line>' +
        '</svg>'
      );
    }

    function openLightbox(item) {
      if (!lightbox) return;
      lastFocusedElement = document.activeElement;

      const webpPath = 'assets/gallery/webp/' + escapeHtml(item.file);
      if (lightboxImg) {
        lightboxImg.src = webpPath;
        lightboxImg.alt = 'Pratinjau karya ' + escapeHtml(item.judul);
      }
      if (lightboxTitle) lightboxTitle.textContent = item.judul || '';
      if (lightboxBadge) {
        lightboxBadge.textContent = '// ' + (item.kategori || 'DESAIN GRAFIS').toUpperCase();
      }
      if (lightboxDesc) lightboxDesc.textContent = item.deskripsi || '';

      if (lightboxActions) {
        if (item.platform_url) {
          const platformName = item.platform || 'Platform Desain';
          lightboxActions.innerHTML =
            '<a href="' + escapeHtml(item.platform_url) + '" target="_blank" rel="noopener noreferrer" class="gallery-platform-link" aria-label="Buka ' + escapeHtml(item.judul) + ' di ' + escapeHtml(platformName) + '">' +
              getPlatformIcon(item.platform) +
              '<span>Buka di ' + escapeHtml(platformName) + ' &rarr;</span>' +
            '</a>';
        } else {
          lightboxActions.innerHTML = '<span class="gallery-internal-badge">ARSIP DESAIN INTERNAL</span>';
        }
      }

      lightbox.removeAttribute('hidden');
      document.body.style.overflow = 'hidden';
      if (lightboxCloseBtn) lightboxCloseBtn.focus();
    }

    function closeLightbox() {
      if (!lightbox || lightbox.hasAttribute('hidden')) return;
      lightbox.setAttribute('hidden', '');
      document.body.style.overflow = '';
      if (lastFocusedElement && typeof lastFocusedElement.focus === 'function') {
        lastFocusedElement.focus();
      }
    }

    if (lightboxCloseBtn) {
      lightboxCloseBtn.addEventListener('click', closeLightbox);
    }
    if (lightboxBackdrop) {
      lightboxBackdrop.addEventListener('click', closeLightbox);
    }

    window.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && lightbox && !lightbox.hasAttribute('hidden')) {
        closeLightbox();
      }
    });

    function buildGalleryCard(item) {
      const webpPath = 'assets/gallery/webp/' + escapeHtml(item.file);
      const tagsHtml = Array.isArray(item.tags)
        ? item.tags.map(function (t) {
            return '<span class="meta-pill">' + escapeHtml(t) + '</span>';
          }).join('')
        : '';

      let linkHtml = '';
      if (item.platform_url) {
        const platformName = item.platform || 'Platform Desain';
        linkHtml =
          '<a href="' + escapeHtml(item.platform_url) + '" target="_blank" rel="noopener noreferrer" class="gallery-platform-link" aria-label="Buka desain ' + escapeHtml(item.judul) + ' di ' + escapeHtml(platformName) + '">' +
            getPlatformIcon(item.platform) +
            '<span>Lihat di ' + escapeHtml(platformName) + ' &rarr;</span>' +
          '</a>';
      } else {
        linkHtml = '<span class="gallery-internal-badge">DESAIN ASLI</span>';
      }

      return (
        '<article class="gallery-card" id="' + escapeHtml(item.id) + '">' +
          '<div class="gallery-media-wrap">' +
            '<picture>' +
              '<source srcset="' + webpPath + '" type="image/webp">' +
              '<img src="' + webpPath + '" alt="' + escapeHtml(item.judul) + '" class="gallery-img" loading="lazy" width="800" height="500">' +
            '</picture>' +
            '<button type="button" id="zoom-btn-' + escapeHtml(item.id) + '" class="gallery-zoom-trigger" aria-label="Perbesar gambar ' + escapeHtml(item.judul) + '">' +
              '<span class="gallery-zoom-hint">' +
                '<svg aria-hidden="true" viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' +
                  '<circle cx="11" cy="11" r="8"></circle>' +
                  '<line x1="21" y1="21" x2="16.65" y2="16.65"></line>' +
                  '<line x1="11" y1="8" x2="11" y2="14"></line>' +
                  '<line x1="8" y1="11" x2="14" y2="11"></line>' +
                '</svg>' +
                'PERBESAR WEBP' +
              '</span>' +
            '</button>' +
          '</div>' +
          '<div class="gallery-body">' +
            '<div class="gallery-meta-row">' +
              '<span class="gallery-cat-badge">' + escapeHtml(item.kategori || 'Desain Grafis') + '</span>' +
              '<span class="gallery-year">' + escapeHtml(item.tahun || '2025') + '</span>' +
            '</div>' +
            '<h3 class="gallery-title">' + escapeHtml(item.judul) + '</h3>' +
            '<p class="gallery-desc">' + escapeHtml(item.deskripsi) + '</p>' +
            '<div class="gallery-tags-list">' + tagsHtml + '</div>' +
            '<div class="gallery-actions-row">' +
              linkHtml +
            '</div>' +
          '</div>' +
        '</article>'
      );
    }

    fetch('data/gallery.json')
      .then(function (res) {
        if (!res.ok) throw new Error('HTTP ' + res.status);
        return res.json();
      })
      .then(function (data) {
        if (!Array.isArray(data.galeri) || data.galeri.length === 0) return;
        galleryGrid.innerHTML = data.galeri.map(buildGalleryCard).join('');

        // Pasang event listener untuk membuka lightbox pada masing-masing card
        data.galeri.forEach(function (item) {
          const btn = document.getElementById('zoom-btn-' + item.id);
          if (btn) {
            btn.addEventListener('click', function () {
              openLightbox(item);
            });
          }
        });
      })
      .catch(function (err) {
        console.warn('[gallery-loader] Gagal memuat data/gallery.json:', err.message);
      });
  }

  setupGalleryLoader();

  // Start canvas after all setup
  if (neonBackground && !motionPaused) neonBackground.start();
})();
