/* ============================================================
   app.js  -  Sidebar, theming, routing, benchmark cards,
   and the play modal wiring.
   ============================================================ */
(function () {
  "use strict";

  var $ = function (sel, ctx) { return (ctx || document).querySelector(sel); };
  var $$ = function (sel, ctx) { return Array.prototype.slice.call((ctx || document).querySelectorAll(sel)); };

  // ---------------- Theme ----------------
  var root = document.documentElement;
  var themeToggle = $("#themeToggle");

  function applyTheme(t) {
    root.setAttribute("data-theme", t);
    try { localStorage.setItem("robdev-theme", t); } catch (e) {}
  }
  (function initTheme() {
    var saved;
    try { saved = localStorage.getItem("robdev-theme"); } catch (e) {}
    if (!saved) saved = "dark";
    applyTheme(saved);
  })();
  themeToggle.addEventListener("click", function () {
    var next = root.getAttribute("data-theme") === "dark" ? "light" : "dark";
    applyTheme(next);
  });

  // ---------------- Sidebar ----------------
  var sidebar = $("#sidebar");
  var collapseBtn = $("#collapseBtn");
  var mobileMenuBtn = $("#mobileMenuBtn");

  function setCollapsed(v) {
    sidebar.classList.toggle("is-collapsed", v);
    try { localStorage.setItem("robdev-collapsed", v ? "1" : "0"); } catch (e) {}
  }
  (function initCollapse() {
    var saved;
    try { saved = localStorage.getItem("robdev-collapsed"); } catch (e) {}
    if (saved === "1") sidebar.classList.add("is-collapsed");
  })();
  collapseBtn.addEventListener("click", function () {
    setCollapsed(!sidebar.classList.contains("is-collapsed"));
  });
  mobileMenuBtn.addEventListener("click", function () {
    sidebar.classList.toggle("is-open");
  });
  // close mobile drawer after navigating
  $$(".navitem").forEach(function (a) {
    a.addEventListener("click", function () { sidebar.classList.remove("is-open"); });
  });

  // ---------------- Routing ----------------
  var ROUTES = {
    home: { label: "Home", view: "view-home" },
    benchmarks: { label: "LLM Benchmarks", view: "view-benchmarks" },
    tools: { label: "Tools", view: "view-tools" },
    other: { label: "Other", view: "view-other" }
  };

  function route() {
    var key = (location.hash || "#home").replace("#", "");
    if (!ROUTES[key]) key = "home";
    var r = ROUTES[key];
    $$(".view").forEach(function (v) { v.hidden = true; });
    var view = document.getElementById(r.view);
    if (view) { view.hidden = false; }
    $$(".navitem").forEach(function (a) {
      a.classList.toggle("is-active", a.getAttribute("data-route") === key);
    });
    $("#crumbs").textContent = r.label;
    document.title = r.label + " — Rob's Development Demo Site";
    window.scrollTo(0, 0);
  }
  window.addEventListener("hashchange", route);

  // ---------------- Benchmarks ----------------
  var BENCHMARKS = [
    {
      variant: "gpt", title: "Pac-Man — GPT-class", env: "gpt-4o · Codex sandbox",
      desc: "Clone produced by a frontier model in a managed sandbox. 3 ghosts, balanced aggression.",
      file: "benchmarks/pacman/model_gpt.py"
    },
    {
      variant: "claude", title: "Pac-Man — Claude-class", env: "claude · uv environment",
      desc: "Clone produced by a frontier model under a uv-managed environment. 4 ghosts, high aggression.",
      file: "benchmarks/pacman/model_claude.py"
    },
    {
      variant: "oss", title: "Pac-Man — OSS-class", env: "local llama · pip environment",
      desc: "Clone produced by a local open-weights model. 2 ghosts, cautious movement.",
      file: "benchmarks/pacman/model_oss.py"
    }
  ];

  function buildCards() {
    var wrap = $("#benchmarkCards");
    if (!wrap) return;
    BENCHMARKS.forEach(function (b) {
      var card = document.createElement("div");
      card.className = "card";
      card.innerHTML =
        '<div class="card__preview">' +
          '<canvas width="260" height="162"></canvas>' +
          '<span class="card__badge">' + b.env + '</span>' +
        '</div>' +
        '<div class="card__body">' +
          '<div class="card__title">' + b.title + '</div>' +
          '<div class="card__meta">Python · pygame</div>' +
          '<div class="card__desc">' + b.desc + '</div>' +
          '<div class="card__actions">' +
            '<button class="play-btn" data-play="' + b.variant + '" data-title="' + b.title + '" data-env="' + b.env + '">' +
              '<svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor"><path d="M8 5v14l11-7z"></path></svg> Play' +
            '</button>' +
            '<a class="link-btn" href="' + b.file + '" download>Source</a>' +
          '</div>' +
        '</div>';
      wrap.appendChild(card);
      // draw static preview
      var cv = card.querySelector("canvas");
      if (window.PacMan) window.PacMan.renderStatic(cv, b.variant);
    });
  }

  // ---------------- Play modal ----------------
  var modal = $("#playModal");
  var canvas = $("#gameCanvas");
  var modalTitle = $("#modalTitle");
  var modalSub = $("#modalSub");
  var scoreEl = $("#gameScore");
  var livesEl = $("#gameLives");
  var statusEl = $("#gameStatus");
  var game = null;

  function openModal(variant, title, env) {
    modalTitle.textContent = title;
    modalSub.textContent = env + " · browser preview (Canvas) — Python/pygame source available below.";
    modal.hidden = false;
    document.body.style.overflow = "hidden";
    if (game) game.stop();
    game = window.PacMan.createGame(canvas, variant, {
      update: function (s) {
        scoreEl.textContent = s.score;
        livesEl.textContent = s.lives;
        statusEl.textContent = s.status;
      }
    });
    game.start();
  }

  function closeModal() {
    modal.hidden = true;
    document.body.style.overflow = "";
    if (game) { game.stop(); game = null; }
  }

  document.addEventListener("click", function (e) {
    var play = e.target.closest("[data-play]");
    if (play) {
      openModal(play.getAttribute("data-play"), play.getAttribute("data-title"), play.getAttribute("data-env"));
      return;
    }
    if (e.target.closest("[data-close]")) { closeModal(); }
  });

  document.addEventListener("keydown", function (e) {
    if (!modal.hidden) {
      if (e.key === "Escape") { closeModal(); return; }
    }
    if (game) {
      var map = {
        ArrowUp: "up", ArrowDown: "down", ArrowLeft: "left", ArrowRight: "right",
        w: "up", s: "down", a: "left", d: "right", W: "up", S: "down", A: "left", D: "right"
      };
      if (map[e.key]) { game.setDir(window.PacMan.DIRS ? window.PacMan.DIRS[map[e.key]] : dirOf(map[e.key])); e.preventDefault(); }
    }
  });

  // expose DIRS for keyboard handler
  if (window.PacMan && !window.PacMan.DIRS) {
    window.PacMan.DIRS = {
      up: { x: 0, y: -1 }, down: { x: 0, y: 1 }, left: { x: -1, y: 0 }, right: { x: 1, y: 0 }
    };
  }
  function dirOf(name) { return window.PacMan.DIRS[name]; }

  // ---------------- Boot ----------------
  buildCards();
  route();
})();
