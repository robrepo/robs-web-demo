/* ============================================================
   pacman.js  -  Browser-runnable Pac-Man used as a benchmark
   preview. Neutral monochrome palette (no hues) to match the
   site's clean aesthetic. Exposes window.PacMan.
   ============================================================ */
(function () {
  "use strict";

  var RAW = [
    "###################",
    "#........#........#",
    "#.##.###.#.###.##.#",
    "#.................#",
    "#.##.#.#####.#.##.#",
    "#....#...#...#....#",
    "####.###.#.###.####",
    "#......#.#.#......#",
    "#.####.#.#.#.####.#",
    "#......#...#......#",
    "####.#.#####.#.####",
    "#....#.#.#.#.#....#",
    "#.##.#.#.#.#.#.##.#",
    "#........#........#",
    "#.##.###.#.###.##.#",
    "#..#.....#.....#..#",
    "##.#.#.#####.#.#.##",
    "#....#...#...#....#",
    "#.######.#.######.#",
    "#.................#",
    "###################"
  ];

  var ROWS = RAW.length;
  var COLS = RAW[0].length;
  var TILE = 30;

  // Variant tuning per "model".
  var VARIANTS = {
    gpt:    { ghosts: 3, speed: 2, aggro: 0.85, shade: "#cfcfd4", name: "GPT-class" },
    claude: { ghosts: 4, speed: 2, aggro: 0.95, shade: "#a8a8b0", name: "Claude-class" },
    oss:    { ghosts: 2, speed: 2, aggro: 0.6,  shade: "#888890", name: "OSS-class" }
  };

  var PAC_START = { r: 19, c: 9 };
  var GHOST_STARTS = [
    { r: 9, c: 7 }, { r: 9, c: 8 }, { r: 9, c: 9 }, { r: 9, c: 10 }
  ];

  function isWall(r, c) {
    if (r < 0 || r >= ROWS || c < 0 || c >= COLS) return true;
    return RAW[r][c] === "#";
  }

  // Build the dot grid from the maze definition.
  function buildDots() {
    var dots = [];
    for (var r = 0; r < ROWS; r++) {
      var row = [];
      for (var c = 0; c < COLS; c++) {
        var ch = RAW[r][c];
        if (ch === ".") row.push(1);
        else row.push(0);
      }
      dots.push(row);
    }
    // clear pacman + ghost start tiles
    dots[PAC_START.r][PAC_START.c] = 0;
    for (var i = 0; i < GHOST_STARTS.length; i++) {
      dots[GHOST_STARTS[i].r][GHOST_STARTS[i].c] = 0;
    }
    return dots;
  }

  function tileCenter(r, c) {
    return { x: c * TILE + TILE / 2, y: r * TILE + TILE / 2 };
  }

  function atCenter(e) {
    return (e.x - TILE / 2) % TILE === 0 && (e.y - TILE / 2) % TILE === 0;
  }

  var DIRS = {
    up: { x: 0, y: -1 }, down: { x: 0, y: 1 },
    left: { x: -1, y: 0 }, right: { x: 1, y: 0 },
    none: { x: 0, y: 0 }
  };

  // ---------- Drawing ----------
  function drawMaze(ctx, tile, palette) {
    for (var r = 0; r < ROWS; r++) {
      for (var c = 0; c < COLS; c++) {
        if (RAW[r][c] === "#") {
          ctx.fillStyle = palette.wall;
          roundRect(ctx, c * tile + 1, r * tile + 1, tile - 2, tile - 2, tile * 0.22);
          ctx.fill();
        }
      }
    }
  }

  function drawDots(ctx, dots, tile, palette) {
    for (var r = 0; r < ROWS; r++) {
      for (var c = 0; c < COLS; c++) {
        if (dots[r][c]) {
          ctx.fillStyle = palette.dot;
          ctx.beginPath();
          ctx.arc(c * tile + tile / 2, r * tile + tile / 2, Math.max(1.5, tile * 0.08), 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
  }

  function drawPac(ctx, e, tile, palette, mouth) {
    var rad = tile * 0.42;
    var ang = Math.PI / 4 * (0.4 + 0.6 * mouth);
    var dir = e.dir;
    var base = 0;
    if (dir.x === 1) base = 0;
    else if (dir.x === -1) base = Math.PI;
    else if (dir.y === -1) base = -Math.PI / 2;
    else if (dir.y === 1) base = Math.PI / 2;
    else base = 0;
    ctx.fillStyle = palette.pac;
    ctx.beginPath();
    ctx.moveTo(e.x, e.y);
    ctx.arc(e.x, e.y, rad, base + ang, base - ang + Math.PI * 2);
    ctx.closePath();
    ctx.fill();
  }

  function drawGhost(ctx, g, tile, palette, fright) {
    var rad = tile * 0.4;
    ctx.fillStyle = fright ? palette.fright : g.color;
    ctx.beginPath();
    ctx.arc(g.x, g.y - rad * 0.1, rad, Math.PI, 0);
    ctx.lineTo(g.x + rad, g.y + rad * 0.7);
    // wavy skirt
    var feet = 3;
    for (var i = 0; i < feet; i++) {
      var fx = g.x + rad - (2 * rad) * ((i + 0.5) / feet);
      ctx.lineTo(fx, g.y + rad * 0.45);
      ctx.lineTo(g.x + rad - (2 * rad) * ((i + 1) / feet), g.y + rad * 0.7);
    }
    ctx.closePath();
    ctx.fill();
    // eyes
    ctx.fillStyle = fright ? "#000" : "#0c0c0e";
    var ex = rad * 0.35;
    ctx.beginPath();
    ctx.arc(g.x - ex, g.y - rad * 0.15, rad * 0.18, 0, Math.PI * 2);
    ctx.arc(g.x + ex, g.y - rad * 0.15, rad * 0.18, 0, Math.PI * 2);
    ctx.fill();
  }

  function roundRect(ctx, x, y, w, h, r) {
    r = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  var PALETTE = {
    bg: "#000000",
    wall: "#24242a",
    dot: "#b9b9c0",
    pac: "#f5f5f7",
    fright: "#5a5a61"
  };

  // ---------- Game ----------
  function createGame(canvas, variantKey, cb) {
    var v = VARIANTS[variantKey] || VARIANTS.gpt;
    canvas.width = COLS * TILE;
    canvas.height = ROWS * TILE;
    var ctx = canvas.getContext("2d");

    var dots = buildDots();
    var totalDots = 0;
    for (var r = 0; r < ROWS; r++) for (var c = 0; c < COLS; c++) totalDots += dots[r][c];

    var pac, ghosts, score, lives, state, raf, mouth, frightTimer;

    function resetPositions() {
      var p = tileCenter(PAC_START.r, PAC_START.c);
      pac = { x: p.x, y: p.y, dir: DIRS.none, want: DIRS.none, speed: 3, atCenter: true, tx: p.x, ty: p.y };
      ghosts = [];
      for (var i = 0; i < v.ghosts; i++) {
        var s = tileCenter(GHOST_STARTS[i].r, GHOST_STARTS[i].c);
        ghosts.push({
          x: s.x, y: s.y, dir: DIRS.up, speed: v.speed, color: v.shade,
          atCenter: true, tx: s.x, ty: s.y, fright: false
        });
      }
    }

    function start() {
      dots = buildDots();
      score = 0; lives = 3; state = "play"; mouth = 0; frightTimer = 0;
      resetPositions();
      emit();
      if (raf) cancelAnimationFrame(raf);
      loop();
    }

    function stop() {
      if (raf) cancelAnimationFrame(raf);
      raf = null;
      state = "idle";
    }

    function emit() {
      if (cb && cb.update) cb.update({ score: score, lives: lives, status: statusText() });
    }
    function statusText() {
      if (state === "win") return "You cleared the maze!";
      if (state === "dead") return "Game over";
      if (frightTimer > 0) return "Ghosts frightened!";
      return "";
    }

    function moveEntity(e) {
      if (e.atCenter) {
        var c = (e.x - TILE / 2) / TILE;
        var r = (e.y - TILE / 2) / TILE;
        if (e.want && !isWall(r + e.want.y, c + e.want.x)) e.dir = e.want;
        if (e.dir && isWall(r + e.dir.y, c + e.dir.x)) e.dir = DIRS.none;
        e.tx = e.x + e.dir.x * TILE;
        e.ty = e.y + e.dir.y * TILE;
      }
      if (e.dir.x === 0 && e.dir.y === 0) { e.atCenter = true; return; }
      // step toward target
      var step = e.speed;
      if (e.tx > e.x) e.x = Math.min(e.tx, e.x + step);
      else if (e.tx < e.x) e.x = Math.max(e.tx, e.x - step);
      if (e.ty > e.y) e.y = Math.min(e.ty, e.y + step);
      else if (e.ty < e.y) e.y = Math.max(e.ty, e.y - step);
      e.atCenter = (e.x === e.tx && e.y === e.ty);
    }

    function ghostDecide(g) {
      var c = (g.x - TILE / 2) / TILE;
      var r = (g.y - TILE / 2) / TILE;
      var options = [];
      var back = { x: -g.dir.x, y: -g.dir.y };
      var dirs = [DIRS.up, DIRS.down, DIRS.left, DIRS.right];
      for (var i = 0; i < dirs.length; i++) {
        var d = dirs[i];
        if (d.x === back.x && d.y === back.y) continue;
        if (!isWall(r + d.y, c + d.x)) options.push(d);
      }
      if (options.length === 0) { g.dir = back; return; }
      if (g.fright) {
        g.dir = options[Math.floor(Math.random() * options.length)];
        return;
      }
      // chase: pick option minimizing distance to pacman, weighted by aggro
      var best = options[0], bestDist = Infinity;
      for (var j = 0; j < options.length; j++) {
        var nr = r + options[j].y, nc = c + options[j].x;
        var dist = (nr - (pac.y - TILE / 2) / TILE) * (nr - (pac.y - TILE / 2) / TILE) +
                   (nc - (pac.x - TILE / 2) / TILE) * (nc - (pac.x - TILE / 2) / TILE);
        var noise = Math.random() * (1 - v.aggro) * 50;
        if (dist + noise < bestDist) { bestDist = dist + noise; best = options[j]; }
      }
      g.dir = best;
    }

    function eatDots() {
      var c = Math.round((pac.x - TILE / 2) / TILE);
      var r = Math.round((pac.y - TILE / 2) / TILE);
      if (r >= 0 && r < ROWS && c >= 0 && c < COLS && dots[r][c]) {
        dots[r][c] = 0;
        score += 10;
        totalDots--;
        if (totalDots <= 0) { state = "win"; }
      }
    }

    function checkGhosts() {
      for (var i = 0; i < ghosts.length; i++) {
        var g = ghosts[i];
        var dx = g.x - pac.x, dy = g.y - pac.y;
        if (dx * dx + dy * dy < (TILE * 0.6) * (TILE * 0.6)) {
          if (g.fright) {
            g.fright = false;
            var s = tileCenter(GHOST_STARTS[i].r, GHOST_STARTS[i].c);
            g.x = s.x; g.y = s.y; g.atCenter = true; g.tx = s.x; g.ty = s.y;
            score += 50;
          } else {
            lives--;
            if (lives <= 0) { state = "dead"; }
            else { resetPositions(); }
            return;
          }
        }
      }
    }

    function loop() {
      if (state === "idle") return;
      if (state === "win" || state === "dead") { draw(); emit(); return; }

      moveEntity(pac);
      eatDots();
      for (var i = 0; i < ghosts.length; i++) {
        var g = ghosts[i];
        if (g.atCenter) ghostDecide(g);
        moveEntity(g);
      }
      checkGhosts();

      if (frightTimer > 0) {
        frightTimer--;
        if (frightTimer === 0) for (var k = 0; k < ghosts.length; k++) ghosts[k].fright = false;
      }

      mouth += 0.15;
      draw();
      emit();
      if (state === "play" || state === "win" || state === "dead") {
        raf = requestAnimationFrame(loop);
      }
    }

    function draw() {
      ctx.fillStyle = PALETTE.bg;
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      drawMaze(ctx, TILE, PALETTE);
      drawDots(ctx, dots, TILE, PALETTE);
      drawPac(ctx, pac, TILE, PALETTE, (Math.sin(mouth) + 1) / 2);
      for (var i = 0; i < ghosts.length; i++) drawGhost(ctx, ghosts[i], TILE, PALETTE, ghosts[i].fright);
      // overlay for end states
      if (state === "win" || state === "dead") {
        ctx.fillStyle = "rgba(0,0,0,0.55)";
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.fillStyle = "#f5f5f7";
        ctx.font = "bold 34px -apple-system, Segoe UI, Roboto, sans-serif";
        ctx.textAlign = "center";
        ctx.fillText(state === "win" ? "CLEARED" : "GAME OVER", canvas.width / 2, canvas.height / 2 - 6);
        ctx.font = "15px -apple-system, Segoe UI, Roboto, sans-serif";
        ctx.fillStyle = "#b9b9c0";
        ctx.fillText("Press Play to run again", canvas.width / 2, canvas.height / 2 + 24);
        ctx.textAlign = "start";
      }
    }

    return {
      start: start,
      stop: stop,
      setDir: function (d) { if (pac) pac.want = d; },
      restart: start
    };
  }

  // ---------- Static preview (for cards) ----------
  function renderStatic(canvas, variantKey) {
    var v = VARIANTS[variantKey] || VARIANTS.gpt;
    var w = canvas.width, h = canvas.height;
    var tile = Math.floor(Math.min(w / COLS, h / ROWS));
    var offX = (w - tile * COLS) / 2;
    var offY = (h - tile * ROWS) / 2;
    var ctx = canvas.getContext("2d");
    ctx.fillStyle = "#0a0a0c";
    ctx.fillRect(0, 0, w, h);

    ctx.save();
    ctx.translate(offX, offY);
    // maze
    for (var r = 0; r < ROWS; r++) {
      for (var c = 0; c < COLS; c++) {
        if (RAW[r][c] === "#") {
          ctx.fillStyle = "#2c2c33";
          roundRect(ctx, c * tile + 1, r * tile + 1, tile - 2, tile - 2, tile * 0.2);
          ctx.fill();
        } else if (RAW[r][c] === ".") {
          ctx.fillStyle = "#7d7d85";
          ctx.beginPath();
          ctx.arc(c * tile + tile / 2, r * tile + tile / 2, Math.max(1, tile * 0.09), 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
    // pacman
    var p = tileCenter(PAC_START.r, PAC_START.c);
    ctx.fillStyle = "#f5f5f7";
    ctx.beginPath();
    ctx.moveTo(p.x, p.y);
    ctx.arc(p.x, p.y, tile * 0.42, 0.3, Math.PI * 2 - 0.3);
    ctx.closePath();
    ctx.fill();
    // ghosts
    for (var i = 0; i < v.ghosts; i++) {
      var s = tileCenter(GHOST_STARTS[i].r, GHOST_STARTS[i].c);
      ctx.fillStyle = v.shade;
      ctx.beginPath();
      ctx.arc(s.x, s.y - tile * 0.04, tile * 0.4, Math.PI, 0);
      ctx.lineTo(s.x + tile * 0.4, s.y + tile * 0.28);
      ctx.lineTo(s.x, s.y + tile * 0.12);
      ctx.lineTo(s.x - tile * 0.4, s.y + tile * 0.28);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  window.PacMan = { createGame: createGame, renderStatic: renderStatic, VARIANTS: VARIANTS };
})();
