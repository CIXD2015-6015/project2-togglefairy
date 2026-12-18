/* ==========================================================
   varbatim — shared UI toggles for every page
   ========================================================== */

// script.js is loaded (without defer) at the end of <body>, so the page's
// elements already exist: run right away, before the first paint, instead
// of waiting for DOMContentLoaded. (Falls back to waiting if ever loaded
// from <head>.)
function varbatimInit() {

  /* ---------- Ambient background shapes (every page) ----------
     Exact shapes from Figma (page Direction2, nodes 127:651–127:665):
     two asterisks, a capsule, a half-ring arc, two rounded triangles
     and a dot. ~15 copies are scattered in a fixed layer behind the
     game card; style.css colors them in low-contrast charcoal and
     drifts each one with its own @keyframes timing.                */
  const SHAPES = {
    asterisk: ["0 0 451 455", '<path d="M266.875 451.846L211.199 313.582L47.1163 422.72L17.1798 379.228L155.437 268.326L0 237.067L9.12743 191.685L175.594 225.162L98.6915 34.1862L253.325 0L279.849 168.529L383.26 85.5763L435.627 164.307L305.008 251.187L450.355 280.417L441.229 325.799L300.134 297.425L324.897 454.774L266.875 451.846Z"/>'],
    star: ["0 0 345 359", '<path d="M209.103 82.5146L268.939 14.4111L299.603 40.5L216.474 154.09L344.812 171.459L340.078 206.438L209.103 188.711V359H148.103V247.517L88.2666 329.28L34.1035 281.691L125.712 177.425L0 160.412L4.73438 125.434L148.103 144.836V0H209.103V82.5146Z"/>'],
    capsule: ["0 0 149 314", '<rect width="149" height="314" rx="74.5"/>'],
    arc: ["0 0 383 192", '<path d="M191.5 191.5C140.711 191.5 92.0021 171.324 56.0889 135.411C20.1757 99.4979 0 50.7889 0 0L77.4453 0C77.4453 30.2492 89.4621 57.8517 110.852 79.2412C132.241 100.631 161.252 112.647 191.501 112.647C221.75 112.647 250.761 100.631 272.15 79.2412C293.54 57.8517 305.555 30.2492 305.555 0L383 0C383 50.789 362.824 99.4979 326.911 135.411C290.998 171.324 242.289 191.5 191.5 191.5Z"/>'],
    triangle: ["0 0 204 181", '<path d="M88.1271 3.74561C90.5043 -0.780669 96.7742 -1.31445 99.8823 2.74485L202.184 136.355C205.384 140.534 203.001 146.616 197.814 147.509L8.20229 180.14C2.48404 181.124 -1.88008 175.123 0.817829 169.986L88.1271 3.74561Z"/>'],
    wedge: ["0 0 137 89", '<path d="M54.7188 1.4986C57.5663 -0.741763 61.6529 -0.438907 64.1391 2.19674L134.169 76.4362C139.021 81.5795 134.057 89.8532 127.235 87.9928L5.16115 54.6999C-0.386582 53.1868 -1.84467 46.0007 2.67463 42.4451L54.7188 1.4986Z"/>'],
    dot: ["0 0 73 73", '<circle cx="36.5" cy="36.5" r="36.5"/>'],
  };
  // [shape, left %, top %, width px, start rotation deg, shade 1-3]
  const SCATTER = [
    ["asterisk",  4,  8, 190, -12, 2], ["capsule",  22, 70,  90,  35, 1],
    ["dot",      14, 42,  34,   0, 3], ["arc",      70,  4, 220, 180, 1],
    ["triangle", 86, 30, 130,  14, 2], ["star",     88, 72, 170,  20, 3],
    ["wedge",    60, 86, 110, -18, 2], ["dot",      78, 52,  26,   0, 2],
    ["arc",      -4, 82, 200,  25, 3], ["capsule",  94,  6,  70, -40, 3],
    ["wedge",    38,  2,  96,  70, 1], ["star",     44, 88, 120,  -8, 1],
    ["triangle",  2, 56, 100, -30, 1], ["dot",      52, 14,  22,   0, 3],
    ["asterisk", 66, 64, 140,  40, 1], ["dot",      30, 30,  18,   0, 2],
  ];
  // One shared clock per browser tab: every page offsets the drift by the
  // time since the first page opened, so shapes carry on where they were
  // on the previous screen instead of jumping back to their start.
  let bgAnimEpoch = Number(sessionStorage.getItem("bgAnimEpoch"));
  if (!bgAnimEpoch) {
    bgAnimEpoch = Date.now();
    sessionStorage.setItem("bgAnimEpoch", String(bgAnimEpoch));
  }
  const bgElapsed = (Date.now() - bgAnimEpoch) / 1000;

  const layer = document.createElement("div");
  layer.className = "bg-shapes";
  layer.setAttribute("aria-hidden", "true");
  SCATTER.forEach(([name, x, y, w, rot, shade], i) => {
    const [box, body] = SHAPES[name];
    const el = document.createElement("span");
    el.className = `bg-shape bg-shape--${shade} bg-shape--drift-${i % 3}`;
    el.style.cssText = `left:${x}%;top:${y}%;width:${w}px;--rot:${rot}deg;` +
      `--dur:${18 + ((i * 7) % 17)}s;--delay:${(-((i * 5.3) % 30) - bgElapsed).toFixed(2)}s;`;
    el.innerHTML = `<svg viewBox="${box}" fill="currentColor">${body}</svg>`;
    layer.append(el);
  });
  document.body.prepend(layer);

  const NICKNAME_KEY = "varbatim-nickname";

  /* ---------- Lobby progression (create-game.html) ----------
     The default settings count as saved, so the lobby is ready as soon
     as Player 2 joins (simulated after data-join-delay ms, 1500).
     Ready = Player 2 in the lobby AND no unconfirmed setting changes.
     Picking a different setting turns Start Game off until Confirm
     Changes saves it.                                                 */
  function updateLobby() {
    const startGame = document.querySelector("[data-start-game]");
    if (!startGame) return;

    const p2In = [...document.querySelectorAll("[data-joins-next]")].some((p) => !p.hidden);
    const settingsDirty = Boolean(document.querySelector("[data-confirm-scope].is-dirty"));
    const ready = p2In && !settingsDirty;

    const players = document.querySelectorAll(".player-list .player-user:not([hidden])").length;
    const counter = document.querySelector("[data-player-count]");
    const total = Number(counter && counter.dataset.capacity) ||
      document.querySelectorAll(".player-list .player-user").length;
    if (counter) counter.textContent = `(${players}/${total})`;

    startGame.classList.toggle("is-disabled", !ready);
    startGame.setAttribute("aria-disabled", String(!ready));
    if (ready) startGame.removeAttribute("tabindex");
    else startGame.setAttribute("tabindex", "-1");
  }


  /* ---------- Game settings (create-game -> rounds) ----------
     Saved when "Confirm Changes" locks the settings, e.g.
     { duration: 30, tokenSystem: "IBM Carbon", guides: "On" }        */
  const SETTINGS_KEY = "varbatim-settings";

  function readSettings() {
    try { return JSON.parse(localStorage.getItem(SETTINGS_KEY)) || {}; }
    catch { return {}; }
  }

  function saveSettings(scope) {
    const settings = {};
    scope.querySelectorAll("[data-setting]").forEach((group) => {
      const picked = group.querySelector(".pill.is-selected");
      if (!picked) return;
      const value = picked.dataset.value || picked.textContent.trim();
      settings[group.dataset.setting] = group.dataset.setting === "duration" ? Number(value) : value;
    });
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  }

  /* ---------- Confirm buttons ----------
     Two modes, set with data-confirm-mode on the button:
     - "lock" (default, create-game settings): Confirm locks the scope,
       unselected pills get .is-disabled, label flips to data-label-change.
       Clicking again unlocks.
     - "choice" (round pages): Confirm saves the pick (label data-label-done)
       and starts the ready/auto-advance flow; pills stay clickable. Picking a
       different pill flips the button to data-label-change so the
       player can confirm the new pick in one click.                    */
  function confirmParts(scope) {
    const button = scope.querySelector("[data-confirm]");
    if (!button) return {};
    return {
      button,
      mode: button.dataset.confirmMode || "lock",
      next: scope.querySelector("[data-next]"),
      labels: {
        confirm: button.dataset.labelConfirm || "Confirm Choice",
        done: button.dataset.labelDone || "Choice Confirmed",
        change: button.dataset.labelChange || "Change Choice",
      },
    };
  }

  /* ---------- Simulated lock-in (round pages) ----------
     Confirm -> Player 1 gets a ready badge and the footer says
     "Waiting for other players...". After data-sim-delay ms (2000)
     Player 2 locks in, the status reads "Everyone is ready!" and
     ~1.5s later the page moves to data-next-url. Changing the pick
     cancels the wait (and the move).                                  */
  function setReady(n, ready) {
    const card = document.querySelector(`.player-list [data-player="${n}"]`);
    if (!card) return;
    card.classList.toggle("is-ready", ready);
    const badge = card.querySelector("[data-ready-badge]");
    if (badge) badge.hidden = !ready;
  }

  function setStatus(scope, message, isReady = false) {
    const status = scope.querySelector("[data-round-status]");
    if (!status) return;
    status.textContent = message || "";
    status.hidden = !message;
    status.classList.toggle("is-ready", isReady);
  }

  function startReady(scope) {
    const delay = Number(scope.dataset.simDelay) || 2000;
    setReady(1, true);

    const everyoneReady = () => {
      setReady(2, true);
      setStatus(scope, "Everyone is ready!", true);
      goNextSoon(scope);
    };

    // Player 2 already locked in earlier: no need to wait again
    const p2 = document.querySelector('.player-list [data-player="2"]');
    if (p2 && p2.classList.contains("is-ready")) { everyoneReady(); return; }

    setStatus(scope, "Waiting for other players...");
    clearTimeout(scope.readyTimer);
    scope.readyTimer = setTimeout(everyoneReady, delay);
  }

  function resetReady(scope) {
    clearTimeout(scope.readyTimer);
    clearTimeout(scope.navTimer);                 // changed pick: don't leave yet
    setReady(1, false);
    setStatus(scope, "");
  }

  // "Everyone is ready!" stays up ~1.5s, then the next round opens
  function goNextSoon(scope) {
    const url = scope.dataset.nextUrl;
    if (!url) return;
    clearTimeout(scope.navTimer);
    scope.navTimer = setTimeout(() => { window.location.href = url; }, 1500);
  }

  /* ---------- Saved round picks ----------
     A scope with data-save-key stores its confirmed pick, e.g.
     varbatim-adjective   -> {"value":"Soft"}
     varbatim-base-color  -> {"value":"Blue","hex":"#2a6fee"}
     varbatim-hue         -> {"value":"#2A3F8C","hex":"#2A3F8C"}       */
  function readPick(key) {
    try { return JSON.parse(localStorage.getItem(key)) || {}; }
    catch { return {}; }
  }

  function saveChoice(scope) {
    if (scope.querySelector("[data-token-input]")) { saveToken(scope); return; }
    if (scope.hasAttribute("data-semantic")) { saveSemantic(scope); return; }
    const key = scope.dataset.saveKey;
    const pill = scope.querySelector("[data-single-select] .pill.is-selected");
    if (!pill) return;
    if (!key) { saveChain(scope, pill); return; }
    localStorage.setItem(key, JSON.stringify(pickOf(pill)));
    saveChain(scope, pill);
  }

  /* ---------- Token Telephone chains ----------
     Two chains pass between the players, so nobody builds on their own
     pick in the very next round:
       Chain A: adjective by Player 1 -> base color by Player 2 -> hue by Player 1
       Chain B: adjective by Player 2 -> base color by Player 1 -> hue by Player 2
     Each step is its own localStorage key with a JSON value, e.g.
       chainA_adj   {"value":"Bold","by":1}
       chainB_adj   {"value":"Cozy","by":2}
       chainB_color {"value":"Mint","hex":"#4fd1a1","by":1}
       chainA_color {"value":"Lavender","hex":"#b48cf2","by":2}
       chainA_hue   {"value":"#6B4FC8","hex":"#6B4FC8","by":1}
       chainB_hue   {"value":"#2FA37A","hex":"#2FA37A","by":2}
       chainB_token {"value":"mint-600","hex":"#2FA37A","mode":"Tailwind","by":1}
       chainA_token {"value":"lavender-500","hex":"#6B4FC8","mode":"Tailwind","by":2}
     results.html can play both chains back from these keys.           */
  const randomItem = (list) => list[Math.floor(Math.random() * list.length)];

  function saveStep(key, pick, by) {
    localStorage.setItem(key, JSON.stringify({ ...pick, by }));
  }

  function pickOf(pill) {
    const pick = { value: pill.dataset.value || pill.textContent.trim() };
    if (pill.dataset.hex) pick.hex = pill.dataset.hex;
    return pick;
  }

  // Player 2's simulated pick: keep the earlier one if it still differs
  // from Player 1's, else a random other option (the "Taken" one first).
  function simulatedPick(group, mine, prevKey) {
    const prev = readPick(prevKey);
    const pills = [...group.querySelectorAll(".pill")];
    const valueOf = (p) => p.dataset.value || p.textContent.trim();
    // Round 2: Player 2's color is the one they mark "Taken"
    const taken = group.querySelector(".pill.is-taken") ||
      pills.find((p) => group.dataset.takenValue && valueOf(p) === group.dataset.takenValue && valueOf(p) !== mine.value);
    if (taken) return pickOf(taken);
    if (prev.value && prev.value !== mine.value &&
        pills.some((p) => (p.dataset.value || p.textContent.trim()) === prev.value)) {
      return { value: prev.value, ...(prev.hex && { hex: prev.hex }) };
    }
    const others = pills.filter((p) => (p.dataset.value || p.textContent.trim()) !== mine.value);
    return pickOf(randomItem(others));
  }

  function saveChain(scope, pill) {
    const step = scope.dataset.chainStep;
    if (!step) return;
    const group = pill.closest("[data-single-select]");
    const mine = pickOf(pill);

    if (step === "adj") {                       // Round 1
      saveStep("chainA_adj", mine, 1);
      saveStep("chainB_adj", simulatedPick(group, mine, "chainB_adj"), 2);
    } else if (step === "color") {              // Round 2 (Player 1 works on Chain B)
      saveStep("chainB_color", mine, 1);
      const theirs = simulatedPick(group, mine, "chainA_color");
      saveStep("chainA_color", theirs, 2);
      group.dataset.simValue = theirs.value;     // "Taken" badge goes on this one
    } else if (step === "hue") {                // Round 3 (Player 1 works on Chain A)
      saveStep("chainA_hue", mine, 1);
      const bBase = readPick("chainB_color").hex || "#4fd1a1";
      const hex = randomItem(swatchHexes(bBase, 5, 7));
      saveStep("chainB_hue", { value: hex, hex }, 2);
    }
  }

  // Fill earlier picks into the page: data-fill names the localStorage key,
  // e.g. <span data-fill="chainB_adj">Soft</span>.
  // data-fill="phrase" data-chain="A" shows "[adjective] [base color]".
  document.querySelectorAll("[data-fill]").forEach((el) => {
    if (el.dataset.fill === "phrase") {
      const chain = el.dataset.chain || "A";
      const [defAdj = "soft", defColor = "blue"] = el.textContent.trim().split(" ");
      const adj = readPick(`chain${chain}_adj`).value || defAdj;
      const color = readPick(`chain${chain}_color`).value || defColor;
      el.textContent = `${adj} ${color}`.toLowerCase();
      return;
    }
    const saved = readPick(el.dataset.fill).value;
    if (saved) el.textContent = saved;                 // otherwise keep the default text
  });

  /* ---------- Hue swatches (Round 3) ----------
     Builds a data-cols x data-rows grid inside [data-swatch-grid] from
     the Round 2 base color: each column nudges the hue a little,
     each row goes from a light tint down to a dark shade.            */
  function hexToHsl(hex) {
    const n = parseInt(hex.replace("#", ""), 16);
    const r = (n >> 16 & 255) / 255, g = (n >> 8 & 255) / 255, b = (n & 255) / 255;
    const max = Math.max(r, g, b), min = Math.min(r, g, b), d = max - min;
    let h = 0;
    if (d) {
      if (max === r) h = ((g - b) / d) % 6;
      else if (max === g) h = (b - r) / d + 2;
      else h = (r - g) / d + 4;
    }
    const l = (max + min) / 2;
    const s = d ? d / (1 - Math.abs(2 * l - 1)) : 0;
    return [(h * 60 + 360) % 360, s * 100, l * 100];
  }

  function hslToHex(h, s, l) {
    s /= 100; l /= 100;
    const k = (n) => (n + h / 30) % 12;
    const a = s * Math.min(l, 1 - l);
    const f = (n) => l - a * Math.max(-1, Math.min(k(n) - 3, 9 - k(n), 1));
    return "#" + [f(0), f(8), f(4)]
      .map((v) => Math.round(v * 255).toString(16).padStart(2, "0"))
      .join("").toUpperCase();
  }

  // Tints -> shades (rows) with small hue steps (columns) around a base color
  function swatchHexes(baseHex, cols, rows) {
    const [h, s] = hexToHsl(baseHex);
    const sat = Math.min(Math.max(s, 45), 90);
    const list = [];
    for (let r = 0; r < rows; r++) {
      const light = 90 - (r * (90 - 22)) / (rows - 1);
      for (let c = 0; c < cols; c++) {
        const hue = (h + (c - (cols - 1) / 2) * 12 + 360) % 360;
        const tone = sat - Math.abs(c - (cols - 1) / 2) * 6;        // edges a bit greyer
        list.push(hslToHex(hue, tone, light));
      }
    }
    return list;
  }

  document.querySelectorAll("[data-swatch-grid]").forEach((grid) => {
    const chain = grid.dataset.chain || "A";
    const base = readPick(`chain${chain}_color`).hex || grid.dataset.baseHex || "#2a6fee";
    const cols = Number(grid.dataset.cols) || 5;
    const rows = Number(grid.dataset.rows) || 7;
    grid.style.setProperty("--swatch-cols", cols);

    swatchHexes(base, cols, rows).forEach((hex) => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "pill swatch";
      b.dataset.value = hex;
      b.dataset.hex = hex;
      b.style.background = hex;
      b.setAttribute("aria-label", hex);
      b.setAttribute("aria-pressed", "false");
      grid.append(b);
    });
  });

  // Fill-in-the-blank phrase (Round 2): "retro ___" -> "retro blue"
  function updatePreview(scope) {
    const pill = scope.querySelector("[data-single-select] .pill.is-selected");
    if (!pill) return;

    // Round 3 Polaroid: big color block + live #HEX
    const block = scope.querySelector("[data-preview-color]");
    const hexLabel = scope.querySelector("[data-preview-hex]");
    if (block && pill.dataset.hex) block.style.background = pill.dataset.hex;
    if (hexLabel && pill.dataset.hex) {
      hexLabel.textContent = pill.dataset.hex.toUpperCase();
      hexLabel.classList.add("is-filled");
      hexLabel.removeAttribute("aria-label");
    }

    const preview = scope.querySelector("[data-preview]");
    if (!preview) return;
    const blank = preview.querySelector("[data-preview-blank]");
    if (!blank) return;
    blank.textContent = (pill.dataset.value || pill.textContent.trim()).toLowerCase();
    blank.removeAttribute("aria-label");
    preview.classList.add("is-filled");
  }

  /* ---------- Simulated "Taken" option (Round 2) ----------
     After data-taken-delay ms, Player 2 takes data-taken-value. If the
     player has that one selected, Player 2 takes another free option. */
  document.querySelectorAll("[data-taken-value]").forEach((group) => {
    const delay = Number(group.dataset.takenDelay) || 3500;
    setTimeout(() => {
      const free = [...group.querySelectorAll(".pill:not(.is-selected):not(.is-taken)")];
      if (!free.length) return;
      const pill = free.find((p) => p.dataset.value === group.dataset.takenValue) ||
                   free.find((p) => p.dataset.value === group.dataset.simValue) || free[0];
      pill.classList.add("is-taken", "is-disabled");
      pill.disabled = true;
      pill.setAttribute("aria-disabled", "true");
      const tag = document.createElement("span");
      tag.className = "taken-tag";
      tag.textContent = "Taken";
      pill.append(tag);
    }, delay);
  });

  // Called whenever a pill in the scope changes
  function pickChanged(scope) {
    updatePreview(scope);
    const { button, mode, labels } = confirmParts(scope);
    if (!button) return;
    if (mode === "dirty") { markDirty(scope); return; }
    button.disabled = false;
    if (mode === "choice" && scope.classList.contains("is-confirmed")) {
      scope.classList.remove("is-confirmed");
      button.classList.remove("is-done");
      button.textContent = labels.change;           // "Confirm Change"
      resetReady(scope);                            // P1 un-ready, hide status + Next
    }
  }

  /* ---------- Primary token (Round 4) ----------
     Player 1 types "[color name]-[scale value]" for Chain B's hue.
     The scale value must fit the token system saved on create-game:
       Tailwind: 50, 100 ... 900, 950      Carbon: 10, 20 ... 100
     A valid token turns Confirm on; editing after confirming flips it
     to "Confirm Change". Player 2 (simulated) names Chain A's hue.   */
  const SCALES = {
    Tailwind: [50, 100, 200, 300, 400, 500, 600, 700, 800, 900, 950],
    Carbon: [10, 20, 30, 40, 50, 60, 70, 80, 90, 100],
  };
  const TOKEN_PATTERN = /^([a-z]+(?:-[a-z]+)*)-(\d+)$/;

  // Round 5 dropdown options per token system (used by the mode pill tip too)
  const SEMANTIC = {
    Carbon: {
      first: "Category", second: "Role", placeholder: "[category]-[role]",
      categories: ["background", "layer", "text", "icon", "badge", "border"],
      roles: ["primary", "secondary", "interactive", "danger", "success"],
      tip: "Carbon semantic tokens read [category]-[role], e.g. background-primary or text-danger.",
      hints: {
        primary: "The main color for the most important thing.",
        secondary: "A supporting color for less important things.",
        interactive: "Shows something you can click or tap.",
        danger: "Warns about errors or risky actions.",
        success: "Shows that something went right.",
      },
    },
    Tailwind: {
      first: "Property", second: "Intent", placeholder: "[property]-[intent]",
      categories: ["bg", "surface", "text", "icon", "icon-bg", "border"],
      roles: ["primary", "secondary", "success", "danger", "warning", "disabled"],   // Figma Tailwind_RoleDropdown
      tip: "Tailwind semantic tokens read [property]-[intent], e.g. bg-primary or text-danger.",
      hints: {
        primary: "The main brand color (like a button or link).",
        secondary: "A supporting color for less important things.",
        success: "Shows that something went right.",
        danger: "Warns about errors or risky actions.",
        warning: "Asks for attention before something goes wrong.",
        disabled: "Shows something you can't use right now.",
      },
    },
  };

  function tokenMode() {
    return /tailwind/i.test(readSettings().tokenSystem || "") ? "Tailwind" : "Carbon";
  }

  // "Mint Green " -> "mint-green"
  const slug = (text) => String(text || "").trim().toLowerCase().replace(/[\s_]+/g, "-");

  // Scale step that fits a color's lightness (light -> small number)
  function scaleFor(hex, mode) {
    const steps = SCALES[mode];
    const light = hex ? hexToHsl(hex)[2] : 50;
    const t = Math.min(Math.max((95 - light) / 80, 0), 1);
    return steps[Math.round(t * (steps.length - 1))];
  }

  function chainHex(chain, fallback) {
    return readPick(`chain${chain}_hue`).hex || fallback;
  }

  // Polaroid filled from an earlier round: <figure data-chain-hue="B">
  document.querySelectorAll("[data-chain-hue]").forEach((fig) => {
    const hex = chainHex(fig.dataset.chainHue, fig.dataset.baseHex || "#2FA37A").toUpperCase();
    const block = fig.querySelector("[data-preview-color]");
    const label = fig.querySelector("[data-preview-hex]");
    if (block) block.style.background = hex;
    if (label) { label.textContent = hex; label.classList.add("is-filled"); }
  });

  // In-game guides: saved as "On"/"Off" (shown as Enabled/Disabled); on by default
  const guidesOn = () => !/^(off|disabled)$/i.test(readSettings().guides || "On");

  // Mode pill: "Tailwind" or "Carbon". With guides on, hovering it shows the scale.
  document.querySelectorAll("[data-mode-badge]").forEach((el) => {
    const mode = tokenMode();
    const name = el.querySelector("[data-mode-name]");
    if (name) name.textContent = mode;
    const tip = el.querySelector("[data-mode-tip]");
    if (!tip) return;
    if (!guidesOn()) { tip.remove(); return; }          // hard mode: no tooltip
    const steps = SCALES[mode];
    tip.textContent = el.dataset.modeTipKind === "semantic"
      ? SEMANTIC[mode].tip                               // Round 5: naming pattern
      : `${mode} accepts: ${steps.join(", ")} (${steps[0]} is lightest, ${steps[steps.length - 1]} is darkest).`;
    el.classList.add("has-tip");
    el.tabIndex = 0;
    el.setAttribute("aria-describedby", tip.id);
  });

  function tokenParts(scope) {
    const input = scope.querySelector("[data-token-input]");
    const chain = scope.dataset.tokenChain || "B";
    const fig = scope.querySelector("[data-chain-hue]");
    const hex = chainHex(chain, (fig && fig.dataset.baseHex) || "#2FA37A").toUpperCase();
    const mode = tokenMode();
    const colorName = slug(readPick(`chain${chain}_color`).value) || "mint";
    return { input, hint: scope.querySelector("[data-token-hint]"), chain, hex, mode, colorName };
  }

  // Returns the clean token, or "" with the hint explaining what's wrong
  function checkToken(scope, showErrors = true) {
    const { input, hint, mode, hex, colorName } = tokenParts(scope);
    const value = slug(input.value);
    let error = "";
    let token = "";

    // Hint stays empty unless something is wrong. In-game guides on: point
    // to the mode pill's scale tooltip; off: a short note only.
    if (value) {
      const match = value.match(TOKEN_PATTERN);
      if (match && SCALES[mode].includes(Number(match[2]))) token = value;
      else error = guidesOn()
        ? `Invalid format. ${window.innerWidth <= 768 ? "Tap on" : "Hover over"} ${mode} to see the scale guide`
        : "Invalid token name or scale value";
    }

    const bad = Boolean(error) && showErrors;
    input.classList.toggle("is-invalid", bad);
    input.setAttribute("aria-invalid", String(bad));
    if (hint) {
      hint.textContent = bad ? error : "";
      hint.classList.toggle("is-error", bad);
    }
    return token;
  }

  function saveToken(scope) {
    const { input, chain, hex, mode } = tokenParts(scope);
    const token = checkToken(scope);
    if (!token) return;
    input.value = token;
    const pick = { value: token, hex, mode };
    if (scope.dataset.saveKey) localStorage.setItem(scope.dataset.saveKey, JSON.stringify(pick));
    if (scope.dataset.chainStep !== "token") return;

    // Player 1 names this chain; Player 2 (simulated) names the other one
    saveStep(`chain${chain}_token`, pick, 1);
    const other = chain === "B" ? "A" : "B";
    const otherHex = chainHex(other, "#6B4FC8").toUpperCase();
    const otherName = slug(readPick(`chain${other}_color`).value) || "lavender";
    saveStep(`chain${other}_token`,
      { value: `${otherName}-${scaleFor(otherHex, mode)}`, hex: otherHex, mode }, 2);
  }

  // Time ran out with no valid token: fill in one that fits the color
  function autoToken(scope) {
    const { input, hex, mode, colorName } = tokenParts(scope);
    if (!checkToken(scope, false)) input.value = `${colorName}-${scaleFor(hex, mode)}`;
    checkToken(scope);
  }

  document.querySelectorAll("[data-confirm-scope]").forEach((scope) => {
    const input = scope.querySelector("[data-token-input]");
    if (!input) return;
    checkToken(scope);

    input.addEventListener("input", () => {
      if (scope.classList.contains("is-locked")) return;
      const token = checkToken(scope, false);          // no red while still typing a valid shape
      const { button, labels } = confirmParts(scope);
      if (scope.classList.contains("is-confirmed")) {
        scope.classList.remove("is-confirmed");
        button.classList.remove("is-done");
        button.textContent = labels.change;            // "Confirm Change"
        resetReady(scope);
      }
      button.disabled = !token;
    });

    // Leaving the field (or pressing Enter) shows what's wrong, if anything
    input.addEventListener("blur", () => {
      const token = checkToken(scope);
      if (token) input.value = token;
    });
    input.addEventListener("keydown", (event) => {
      if (event.key !== "Enter") return;
      event.preventDefault();
      const token = checkToken(scope);
      const { button } = confirmParts(scope);
      if (token && !button.disabled) button.click();
    });
  });


  /* ---------- Semantic token (Round 5) ----------
     Player 1 gets Chain A's primary token (named by Player 2 in Round 4),
     paints one part of the sample "Completed!" card with its #HEX and
     builds a semantic name from two dropdowns:
       Carbon:   Category-Role      e.g. background-primary
       Tailwind: Property-Intent    e.g. bg-primary
     Card and first dropdown stay in sync both ways. Saves
       varbatim-semantic-token / chainA_semantic (Player 1) and a
       simulated chainB_semantic (Player 2), e.g.
       {"value":"background-primary","element":"Card_Background",
        "category":"background","role":"primary","primary":"lavender-60",
        "hex":"#6B4FC8","mode":"Carbon","by":1}                       */
  // Card region <-> first-dropdown option (same position in both systems).
  // Icon = checkmark stroke, Icon_Fill = circle behind it (badge / icon-bg).
  // Card_Border has no click area: picking "border" paints the card's stroke.
  const SLOT_REGION = ["Card_Background", "Text_bg", "Text", "Icon", "Icon_Fill", "Card_Border"];
  const REGION_SLOT = Object.fromEntries(SLOT_REGION.map((r, i) => [r, i]));

  // Chain A's primary token from Round 4 (fallback when opened directly)
  function incomingToken(chain) {
    const saved = readPick(`chain${chain}_token`);
    const hex = (saved.hex || chainHex(chain, "#6B4FC8")).toUpperCase();
    return { value: saved.value || "lavender-60", hex };
  }

  function semanticParts(scope) {
    const mode = tokenMode();
    const first = scope.querySelector('[data-dropdown="first"]');
    const second = scope.querySelector('[data-dropdown="second"]');
    return {
      mode, conf: SEMANTIC[mode], first, second,
      card: scope.querySelector("[data-ui-card]"),
      preview: scope.querySelector("[data-semantic-preview]"),
      hint: scope.querySelector("[data-semantic-hint]"),
      token: incomingToken(scope.dataset.tokenChain || "A"),
    };
  }

  const dropValue = (dd) => dd.dataset.value || "";

  function setDropdown(dd, value, fallbackLabel) {
    dd.dataset.value = value || "";
    dd.classList.toggle("has-value", Boolean(value));
    dd.querySelector("[data-dropdown-value]").textContent = value || fallbackLabel;
    dd.querySelectorAll(".dropdown-option").forEach((o) =>
      o.setAttribute("aria-selected", String(o.dataset.value === value)));
  }

  function closeDropdowns(except) {
    document.querySelectorAll(".dropdown.is-open").forEach((dd) => {
      if (dd === except) return;
      dd.classList.remove("is-open");
      dd.querySelector("[data-dropdown-toggle]").setAttribute("aria-expanded", "false");
      dd.querySelector("[data-dropdown-menu]").hidden = true;
    });
  }

  // Re-draw card highlight, labels, preview pill and hint from current state
  function renderSemantic(scope) {
    const { conf, first, second, card, preview, hint } = semanticParts(scope);
    const cat = dropValue(first);
    const role = dropValue(second);
    setDropdown(first, cat, conf.first);
    setDropdown(second, role, conf.second);
    second.querySelector("[data-dropdown-toggle]").disabled = !cat;

    if (card.dataset.target) card.setAttribute("aria-description", `${card.dataset.target} colored`);
    preview.textContent = cat && role ? `${cat}-${role}` : `${cat || conf.placeholder.split("-")[0]}-${role || conf.placeholder.split("-")[1]}`;
    preview.classList.toggle("is-filled", Boolean(cat && role));
    if (hint) hint.textContent = guidesOn() && role ? conf.hints[role] : "";
  }

  // Any change after confirming flips the button to "Confirm Change"
  function semanticChanged(scope) {
    renderSemantic(scope);
    const { first, second } = semanticParts(scope);
    const { button, labels } = confirmParts(scope);
    if (scope.classList.contains("is-confirmed")) {
      scope.classList.remove("is-confirmed");
      button.classList.remove("is-done");
      button.textContent = labels.change;
      resetReady(scope);
    }
    button.disabled = !(dropValue(first) && dropValue(second));
  }

  function pickRegion(scope, region) {
    const { conf, first, card } = semanticParts(scope);
    card.dataset.target = region;
    first.dataset.value = conf.categories[REGION_SLOT[region]];
    semanticChanged(scope);
  }

  function pickCategory(scope, value) {
    const { conf, first, card } = semanticParts(scope);
    card.dataset.target = SLOT_REGION[conf.categories.indexOf(value)];
    first.dataset.value = value;
    semanticChanged(scope);
  }

  function saveSemantic(scope) {
    const { mode, conf, first, second, card, token } = semanticParts(scope);
    const category = dropValue(first);
    const role = dropValue(second);
    if (!category || !role) return;
    const pick = {
      value: `${category}-${role}`, element: card.dataset.target, category, role,
      primary: token.value, hex: token.hex, mode,
    };
    if (scope.dataset.saveKey) localStorage.setItem(scope.dataset.saveKey, JSON.stringify(pick));
    if (scope.dataset.chainStep !== "semantic") return;

    // Player 1 works on this chain; Player 2 (simulated) places the other one
    const chain = scope.dataset.tokenChain || "A";
    const other = chain === "A" ? "B" : "A";
    saveStep(`chain${chain}_semantic`, pick, 1);
    const theirs = incomingToken(other);
    const slot = Math.floor(Math.random() * conf.categories.length);
    const theirRole = randomItem(conf.roles);
    saveStep(`chain${other}_semantic`, {
      value: `${conf.categories[slot]}-${theirRole}`, element: SLOT_REGION[slot],
      category: conf.categories[slot], role: theirRole,
      primary: theirs.value, hex: theirs.hex, mode,
    }, 2);
  }

  // Time ran out: fill whatever is missing at random
  function autoSemantic(scope) {
    const { conf, first, second, card } = semanticParts(scope);
    if (!dropValue(first)) {
      const slot = card.dataset.target ? REGION_SLOT[card.dataset.target] : Math.floor(Math.random() * conf.categories.length);
      if (!card.dataset.target) card.dataset.target = SLOT_REGION[slot];
      first.dataset.value = conf.categories[slot];
    }
    if (!dropValue(second)) second.dataset.value = randomItem(conf.roles);
    renderSemantic(scope);
  }

  document.querySelectorAll("[data-confirm-scope][data-semantic]").forEach((scope) => {
    const { conf, first, second, card, token } = semanticParts(scope);

    // Incoming token name + color everywhere on the page
    scope.querySelectorAll("[data-primary-token]").forEach((el) => { el.textContent = token.value; });
    const swatch = scope.querySelector("[data-token-swatch]");
    if (swatch) swatch.style.background = token.hex;
    card.style.setProperty("--token-hex", token.hex);

    // Build the two option lists for this token system
    [[first, conf.categories, pickCategory], [second, conf.roles, (s, v) => {
      second.dataset.value = v; semanticChanged(s);
    }]].forEach(([dd, options, onPick]) => {
      const menu = dd.querySelector("[data-dropdown-menu]");
      const toggle = dd.querySelector("[data-dropdown-toggle]");
      options.forEach((value) => {
        const li = document.createElement("li");
        const b = document.createElement("button");
        b.type = "button";
        b.className = "dropdown-option";
        b.role = "option";
        b.dataset.value = value;
        b.textContent = value;
        b.setAttribute("aria-selected", "false");
        b.addEventListener("click", () => {
          if (scope.classList.contains("is-locked")) return;
          closeDropdowns();
          toggle.focus();
          onPick(scope, value);
        });
        li.append(b);
        menu.append(li);
      });

      toggle.addEventListener("click", () => {
        if (scope.classList.contains("is-locked") || toggle.disabled) return;
        const open = !dd.classList.contains("is-open");
        closeDropdowns(dd);
        dd.classList.toggle("is-open", open);
        toggle.setAttribute("aria-expanded", String(open));
        menu.hidden = !open;
        if (!open) return;
        (menu.querySelector('[aria-selected="true"]') || menu.querySelector(".dropdown-option")).focus();
      });

      // Arrow keys move through options, Escape closes
      dd.addEventListener("keydown", (event) => {
        const items = [...menu.querySelectorAll(".dropdown-option")];
        const i = items.indexOf(document.activeElement);
        if (event.key === "Escape" && dd.classList.contains("is-open")) { closeDropdowns(); toggle.focus(); }
        else if (i > -1 && (event.key === "ArrowDown" || event.key === "ArrowUp")) {
          event.preventDefault();
          items[(i + (event.key === "ArrowDown" ? 1 : items.length - 1)) % items.length].focus();
        }
      });
    });

    // Click a region of the sample card (innermost wins: Text over Text_bg)
    card.addEventListener("click", (event) => {
      if (scope.classList.contains("is-locked")) return;
      const region = event.target.closest("[data-region]");
      if (region) pickRegion(scope, region.dataset.region);
    });

    renderSemantic(scope);
  });

  // Click anywhere else closes an open dropdown
  document.addEventListener("click", (event) => {
    if (!event.target.closest(".dropdown")) closeDropdowns();
  });

  /* ---------- Option pills: single-select per group ---------- */
  document.querySelectorAll("[data-single-select]").forEach((group) => {
    group.addEventListener("click", (event) => {
      const pill = event.target.closest(".pill");
      if (!pill || pill.classList.contains("is-disabled")) return;
      if (group.closest(".is-locked")) return;
      if (pill.classList.contains("is-selected")) return;

      group.querySelectorAll(".pill").forEach((p) => {
        const isPicked = p === pill;
        p.classList.toggle("is-selected", isPicked);
        p.setAttribute("aria-pressed", String(isPicked));
      });

      const scope = group.closest("[data-confirm-scope]");
      if (scope) pickChanged(scope);
    });
  });

  document.querySelectorAll("[data-confirm-scope]").forEach((scope) => {
    const { button, mode, next, labels } = confirmParts(scope);
    if (!button) return;

    button.addEventListener("click", () => {
      if (mode === "choice") {
        scope.classList.add("is-confirmed");
        button.classList.add("is-done");
        button.textContent = labels.done;            // "Choice Confirmed"
        button.disabled = true;
        saveChoice(scope);
        startReady(scope);                           // wait for Player 2, then Next
        return;
      }

      // "dirty" mode (create-game settings): save, then back to muted
      if (mode === "dirty") {
        saveSettings(scope);
        scope.savedSettings = norm(readSettings());   // new baseline
        markDirty(scope);
        return;
      }

      // "lock" mode (kept for reference; no page uses it now)
      const locked = scope.classList.toggle("is-locked");
      button.textContent = locked ? labels.change : labels.confirm;
      scope.querySelectorAll("[data-single-select] .pill").forEach((p) => {
        const off = locked && !p.classList.contains("is-selected");
        p.classList.toggle("is-disabled", off);
        p.setAttribute("aria-disabled", String(off));
      });
      if (locked && scope.querySelector("[data-setting]")) saveSettings(scope);
      if (next) next.hidden = !locked;
      updateLobby();
    });
  });

  /* ---------- Nickname -> Player 1 (saved in localStorage) ----------
     Any element with [data-player1-name] on any page shows the saved
     nickname, so round-1.html ... round-5.html pick it up too.       */
  const savedName = localStorage.getItem(NICKNAME_KEY);

  function showPlayer1(name) {
    document.querySelectorAll("[data-player1-name]").forEach((el) => {
      el.textContent = name;
      el.title = name;                 // full name on hover if it gets "…"
    });
  }
  if (savedName) showPlayer1(savedName);

  /* Save nickname (index join form + create-game), dirty-state logic:
     muted/disabled while the field is empty or matches the saved name;
     solid charcoal as soon as a different name is typed; muted again
     ("Saved!") right after saving.                                   */
  let hasTriggeredP2 = false; // one-time guard: Player 2 joins only once
  function scheduleJoin() {
    const waiting = [...document.querySelectorAll("[data-joins-next]")].filter((p) => p.hidden);
    if (!waiting.length || hasTriggeredP2) return;
    hasTriggeredP2 = true;
    setTimeout(() => {
      waiting.forEach((p) => { p.hidden = false; p.classList.add("is-joining"); });
      updateLobby();
    }, Number(waiting[0].dataset.joinDelay) || 900);
  }

  function saveNickname(input, save) {
    const name = input.value.trim();
    if (!name) return;
    localStorage.setItem(NICKNAME_KEY, name);
    showPlayer1(name);
    if (save) { save.textContent = "Saved!"; save.disabled = true; }
    updateLobby();
  }

  document.querySelectorAll("[data-nickname-form]").forEach((nickForm) => {
    const input = nickForm.querySelector("[data-nickname-input]");
    const save = nickForm.querySelector("[data-nickname-save]");
    if (savedName) input.value = savedName;
    save.disabled = true;

    input.addEventListener("input", () => {
      const name = input.value.trim();
      save.textContent = "Save nickname";
      save.disabled = name === "" || name === localStorage.getItem(NICKNAME_KEY);
    });

    // Click "Save nickname" or press Enter in the field
    save.addEventListener("click", (event) => {
      event.preventDefault();
      saveNickname(input, save);
    });
    input.addEventListener("keydown", (event) => {
      if (event.key !== "Enter") return;
      event.preventDefault();
      if (!save.disabled) saveNickname(input, save);
    });
    if (nickForm.tagName === "FORM") nickForm.addEventListener("submit", (e) => e.preventDefault());
  });


  /* ---------- Game settings: dirty state (create-game) ----------
     Saved settings (or the defaults, saved on first visit) are restored
     on load and Confirm Changes stays muted. Picking anything different
     lights Confirm Changes up and pauses Start Game; confirming (or
     clicking back to the saved values) clears it.                    */
  function currentSettings(scope) {
    const out = {};
    scope.querySelectorAll("[data-setting]").forEach((group) => {
      const picked = group.querySelector(".pill.is-selected");
      if (picked) out[group.dataset.setting] = picked.dataset.value || picked.textContent.trim();
    });
    return out;
  }

  // Compare picks against the last confirmed snapshot (kept on the scope,
  // set on load and on Confirm Changes), as trimmed strings
  const norm = (o) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, String(v).trim()]));
  function markDirty(scope) {
    if (!scope.savedSettings) scope.savedSettings = norm(readSettings());
    const saved = scope.savedSettings;
    const now = norm(currentSettings(scope));
    const dirty = Object.keys(now).some((k) => saved[k] !== now[k]);
    scope.classList.toggle("is-dirty", dirty);
    const { button } = confirmParts(scope);
    if (button) button.disabled = !dirty;
    updateLobby();
  }

  document.querySelectorAll('[data-confirm-scope] [data-confirm-mode="dirty"]').forEach((button) => {
    const scope = button.closest("[data-confirm-scope]");
    const saved = readSettings();
    // Restore saved picks; first visit: save the defaults as they are
    scope.querySelectorAll("[data-setting]").forEach((group) => {
      const want = saved[group.dataset.setting];
      if (want === undefined) return;
      const pill = [...group.querySelectorAll(".pill")].find((p) =>
        String(p.dataset.value || p.textContent.trim()) === String(want));
      if (!pill) return;
      group.querySelectorAll(".pill").forEach((p) => {
        p.classList.toggle("is-selected", p === pill);
        p.setAttribute("aria-pressed", String(p === pill));
      });
    });
    if (Object.keys(saved).length === 0) saveSettings(scope);
    // Baseline = what's on screen now (restored or defaults), saved as-is
    saveSettings(scope);
    scope.savedSettings = norm(readSettings());
    markDirty(scope);

    // Any setting pill click re-checks right after the selection moves
    scope.querySelectorAll("[data-setting]").forEach((group) =>
      group.addEventListener("click", () => setTimeout(() => markDirty(scope), 0)));
  });

  // Player 2 joins 900ms after the user's first REAL click on a Game
  // Settings pill or Save nickname. Nothing triggers it on page load.
  function onSetupClick(e) {
    if (!e.isTrusted) return;
    scheduleJoin();
  }
  // "Copy Lobby URL" -> "URL copied!" (dark) for 2s, then back. No real URL.
  document.querySelectorAll("[data-copy-url]").forEach((btn) => {
    const label = btn.textContent;
    let t = null;
    btn.addEventListener("click", () => {
      btn.textContent = "URL copied!";
      btn.classList.add("is-copied");
      clearTimeout(t);
      t = setTimeout(() => {
        btn.textContent = label;
        btn.classList.remove("is-copied");
      }, 2000);
    });
  });

  if (document.querySelector("[data-joins-next]")) {
    document.querySelectorAll("[data-setting] .pill, [data-nickname-save]").forEach((el) => {
      el.addEventListener("click", onSetupClick);
    });
  }

  updateLobby();

  /* ---------- index.html views: How to Play / Create Game / Join Game ----------
     The Create Game and Join Game tabs swap views in place (no page load,
     URL kept in sync with history.replaceState). Join Lobby turns the
     Create Game view into the guest lobby: host listed first, host's
     preset settings locked, host "starts" after 3.5s.                 */
  const views = document.querySelectorAll("[data-view]");
  const viewTabs = document.querySelectorAll("[data-view-tab]");
  const lobby = document.querySelector(".player-list");
  if (views.length && lobby) {
    const HOST = { duration: 30, tokenSystem: "Tailwind", guides: "On" };
    const host = lobby.querySelector("[data-joins-next]");
    const you = lobby.querySelector("[data-player1-name]").closest("li");
    const start = document.querySelector("[data-start-game]");
    const title = document.querySelector(".lobby-header .title-large");
    const scope = document.querySelector(".settings[data-confirm-scope]");
    const joinForm = document.querySelector("[data-join-form]");
    const nick = joinForm.querySelector("[data-join-nickname]");
    const code = joinForm.querySelector("[data-join-code]");
    const go = joinForm.querySelector("[data-join-submit]");
    const waiting = document.createElement("p");
    waiting.className = "pill waiting-pill";
    waiting.setAttribute("role", "status");
    waiting.textContent = "Waiting for host to start...";
    waiting.hidden = true;
    start.after(waiting);
    let launch = null;

    /* "Match starting in... 3 -> 2 -> 1" modal, then Round 1.
       0.3s dissolve in (opacity + scale 0.96 -> 1), one tick per second
       with a small pop on each number. beforeGo runs just before leaving. */
    const countdown = document.querySelector("[data-countdown]");
    const countNum = countdown && countdown.querySelector("[data-countdown-number]");
    let counting = false;
    const openCountdown = (beforeGo) => {
      if (!countdown || counting) return;
      counting = true;
      let n = 3;
      countNum.textContent = n;
      countdown.hidden = false;
      void countdown.offsetWidth;                 // let the dissolve start from 0
      countdown.classList.add("is-open");
      const tick = setInterval(() => {
        n -= 1;
        if (n >= 1) {
          countNum.textContent = n;
          countNum.classList.remove("is-tick"); void countNum.offsetWidth; countNum.classList.add("is-tick");
          return;
        }
        clearInterval(tick);
        if (beforeGo) beforeGo();
        location.href = "round-1.html";
      }, 1000);
    };

    // Host: Start Game opens the countdown instead of jumping straight in
    start.addEventListener("click", (e) => {
      e.preventDefault();
      if (start.classList.contains("is-disabled")) return;
      openCountdown();
    });

    const setPills = (values, locked) => {
      document.querySelectorAll("[data-setting]").forEach((g) => {
        g.querySelectorAll(".pill").forEach((p) => {
          if (values) p.classList.toggle("is-selected", p.dataset.value === String(values[g.dataset.setting]));
          p.disabled = locked;
        });
      });
    };

    // Show one view + mark its tab (instant swap, card stays fully opaque)
    const showView = (name, tab, url) => {
      views.forEach((v) => {
        const on = v.dataset.view === name;
        v.hidden = !on;
      });
      viewTabs.forEach((t) => {
        if (t.dataset.viewTab === tab) t.setAttribute("aria-current", "page");
        else t.removeAttribute("aria-current");
      });
      if (url) history.replaceState(null, "", url);
    };

    const setGuest = (guest, roomCode) => {
      document.body.classList.toggle("is-guest", guest);
      title.textContent = roomCode || "BlueGreenToken";
      start.hidden = guest;
      waiting.hidden = !guest;
      clearTimeout(launch);
      if (guest) {
        host.hidden = false;
        hasTriggeredP2 = true;                     // host is already here
        lobby.prepend(host);
        setPills(HOST, true);
        scope.classList.remove("is-dirty");
        // ~2s in the lobby, then the host "starts": same countdown as Start Game
        launch = setTimeout(() => openCountdown(() => {
          localStorage.setItem(SETTINGS_KEY, JSON.stringify(HOST));
        }), 2000);
      } else {
        you.after(host);                           // you (host) first again
        const saved = readSettings();
        setPills(Object.keys(saved).length ? saved : null, false);
        markDirty(scope);
      }
      updateLobby();
    };

    const openCreate = () => {
      if (document.body.classList.contains("is-guest")) setGuest(false);
      showView("create", "create", "index.html?tab=create");
    };
    // Join Game always opens a fresh entry form (and leaves any guest lobby)
    const openJoin = () => {
      if (document.body.classList.contains("is-guest")) setGuest(false);
      nick.value = "";
      code.value = "BlueGreenToken";
      checkJoin();
      showView("join", "join", "index.html?tab=join");
    };
    const openGuest = (roomCode) => {
      setGuest(true, roomCode);
      showView("create", "join", `index.html?mode=join&code=${encodeURIComponent(roomCode)}`);
    };

    // Join Lobby: on once both fields have text
    const checkJoin = () => { go.disabled = !(nick.value.trim() && code.value.trim()); };
    joinForm.addEventListener("input", checkJoin);
    joinForm.querySelector("[data-sample-code]").addEventListener("click", (e) => {
      code.value = e.currentTarget.dataset.sampleCode; checkJoin();
    });
    joinForm.addEventListener("submit", (e) => {
      e.preventDefault();
      if (go.disabled) return;
      localStorage.setItem(NICKNAME_KEY, nick.value.trim());
      showPlayer1(nick.value.trim());
      openGuest(code.value.trim());
    });

    viewTabs.forEach((t) => t.addEventListener("click", (e) => {
      e.preventDefault();
      if (t.dataset.viewTab === "create") openCreate(); else openJoin();
    }));

    // Starting view from the URL (create-game.html redirects here too)
    const params = new URLSearchParams(location.search);
    if (params.get("mode") === "join") openGuest(params.get("code") || "BlueGreenToken");
    else if (params.get("tab") === "create") showView("create", "create");
    else if (params.get("tab") === "join" || location.hash === "#join-view") openJoin();
    else checkJoin();
  }

  /* ---------- End-of-round helpers (used by the timer) ---------- */
  function lockRound(scope) {
    if (scope.classList.contains("is-locked")) return;
    scope.classList.add("is-locked");
    scope.querySelectorAll("[data-single-select] .pill").forEach((p) => {
      const off = !p.classList.contains("is-selected");
      p.classList.toggle("is-disabled", off);
      p.setAttribute("aria-disabled", String(off));
    });
    const { button } = confirmParts(scope);
    if (button) button.disabled = true;
    const input = scope.querySelector("[data-token-input]");
    if (input) input.readOnly = true;                 // Round 4: no more typing
    if (scope.hasAttribute("data-semantic")) closeDropdowns();   // Round 5: dropdowns frozen
  }

  function finishRound(scope) {
    lockRound(scope);
    if (scope.querySelector("[data-token-input]")) autoToken(scope);
    if (scope.hasAttribute("data-semantic")) autoSemantic(scope);
    const group = scope.querySelector("[data-single-select]");
    if (group && !group.querySelector(".pill.is-selected")) {
      const options = [...group.querySelectorAll(".pill:not(.is-taken)")];
      const pick = options[Math.floor(Math.random() * options.length)];
      pick.classList.add("is-selected");
      pick.classList.remove("is-disabled");
      pick.setAttribute("aria-pressed", "true");
      pick.setAttribute("aria-disabled", "false");
      updatePreview(scope);
    }

    const { button, mode, labels } = confirmParts(scope);
    if (button && mode === "choice") {
      scope.classList.add("is-confirmed");
      button.classList.add("is-done");
      button.textContent = labels.done;
      button.disabled = true;
    }
    saveChoice(scope);
    clearTimeout(scope.readyTimer);
    setReady(1, true);
    setReady(2, true);
    setStatus(scope, "Everyone is ready!", true);
    goNextSoon(scope);
  }

  /* ---------- Round timer ([data-timer]) ----------
     Length: the Round Duration saved on create-game.html, or
     data-seconds (30) when the page is opened directly.
     The pie fills counter-clockwise from 12 o'clock (--elapsed,
     smoothed by a CSS transition).
     3 seconds left: every chip locks and Confirm Change is disabled.
     0 seconds: a random chip is picked if none is selected, the pick is
     confirmed, everyone is ready and the next round opens.            */
  document.querySelectorAll("[data-timer]").forEach((dial) => {
    const text = dial.querySelector("[data-timer-text]");
    const saved = readSettings().duration;
    const total = (dial.hasAttribute("data-use-settings") && saved) || Number(dial.dataset.seconds) || 30;
    let left = total;

    const show = () => {
      const elapsed = 1 - left / total;
      text.textContent = String(left);                 // plain seconds: 30 ... 0
      dial.style.setProperty("--elapsed", String(elapsed));
      dial.classList.toggle("is-past-half", elapsed > 0.5);   // white -> #282828 digits
    };
    show();

    const scope = document.querySelector("[data-confirm-scope]");
    const LOCK_AT = 3;                                  // final seconds: no switching

    const tick = setInterval(() => {
      left -= 1;
      show();
      if (scope && left <= LOCK_AT && left > 0) lockRound(scope);
      if (left > 0) return;

      clearInterval(tick);
      dial.classList.add("is-done");
      if (scope) finishRound(scope);
    }, 1000);
  });

  /* ---------- Final reveal (results.html) ----------
     Plays both chains back from localStorage:
       Chain A (left)  = started by Player 1: chainA_adj, chainA_color,
                         chainA_hue, chainA_token, chainA_semantic
       Chain B (right) = started by Player 2: chainB_* keys
     Timeline (Figma annotations on Results_* frames):
       Stage 1  Adjectives -> Color: Polaroids float for 4s, then glide up
       Stage 2  #HEX -> line -> primary token -> line -> semantic token;
                each step lights up (0.2s pop) after the line above fills
                (0.4s); hold 4s, then glide up
       Stage 3  semantic token above the "Completed!" card painted on the
                Round 5 element; float 3s, then Play Again / Leave Game
                fade in (0.3s). Replay restarts from Stage 1.            */
  const reveal = document.querySelector("[data-reveal]");
  if (reveal) {
    const FALLBACK = {
      A: { adj: "bold", color: "lavender", hex: "#6B4FC8", token: "lavender-60", semantic: "background-primary", element: "Card_Background" },
      B: { adj: "cozy", color: "mint", hex: "#2FA37A", token: "mint-60", semantic: "text-success", element: "Text" },
    };
    const chainData = (c) => {
      const f = FALLBACK[c];
      const tok = readPick(`chain${c}_token`);
      const sem = readPick(`chain${c}_semantic`);
      const hex = (readPick(`chain${c}_hue`).hex || tok.hex || sem.hex || f.hex).toUpperCase();
      return {
        phrase: `${readPick(`chain${c}_adj`).value || f.adj} ${readPick(`chain${c}_color`).value || f.color}`.toLowerCase(),
        hex,
        token: tok.value || f.token,
        semantic: sem.value || f.semantic,
        element: sem.element || f.element,
        finalHex: (sem.hex || tok.hex || hex).toUpperCase(),
      };
    };

    // Fill every column of every stage
    reveal.querySelectorAll("[data-chain-col]").forEach((col) => {
      const d = chainData(col.dataset.chainCol);
      col.querySelectorAll("[data-r]").forEach((el) => {
        const key = el.dataset.r;
        if (key === "swatch") el.style.background = d.hex;
        else if (key === "card") {
          el.dataset.target = d.element;
          el.style.setProperty("--token-hex", d.finalHex);
        } else el.textContent = d[key];
      });
    });

    const sub = reveal.querySelector("[data-reveal-sub]");
    const stages = [...reveal.querySelectorAll("[data-reveal-stage]")];
    const endButtons = reveal.querySelectorAll("[data-reveal-end]");
    let timers = [];
    const at = (ms, fn) => timers.push(setTimeout(fn, ms));

    const showStage = (n) => stages.forEach((s, i) => {
      const k = i + 1;
      s.classList.toggle("is-active", k === n);
      s.classList.toggle("is-past", k < n);         // glides up and out
      s.setAttribute("aria-hidden", String(k !== n));
    });

    // Clean hand-off, no double exposure: the current stage slides/fades
    // out (0.25s) and only then does the next one slide/fade in (0.25s)
    const OUT = 250;
    const goTo = (n, onIn) => {
      stages.forEach((s) => {
        if (s.classList.contains("is-active")) {
          s.classList.remove("is-active");
          s.classList.add("is-past");
          s.setAttribute("aria-hidden", "true");
        }
      });
      at(OUT, () => { showStage(n); if (onIn) onIn(); });
    };

    const setEnd = (on) => endButtons.forEach((b) => {
      b.classList.toggle("is-shown", on);
      if (on) b.removeAttribute("tabindex"); else b.setAttribute("tabindex", "-1");
      b.setAttribute("aria-hidden", String(!on));
    });

    // Phones (<= 768px, Samara 2026-12-17, Figma Results 256:669): one chain at
    // a time in an upward "elevator": Chain A stage 1 -> 2 -> 3, then Chain B
    // rises from below and plays the same 3 steps; buttons only at the very end.
    const phoneMQ = window.matchMedia("(max-width: 768px)");
    const isPhone = () => window.innerWidth <= 768;
    const M_OUT = 300;                                // 0.3s exit, then 0.3s entry
    const snapBelow = () => {
      stages.forEach((s) => s.classList.add("no-transition"));
      showStage(0);
      void reveal.offsetWidth;
      stages.forEach((s) => s.classList.remove("no-transition"));
    };
    const mGoTo = (n, onIn) => {
      stages.forEach((s) => {
        if (s.classList.contains("is-active")) {
          s.classList.remove("is-active");
          s.classList.add("is-past");
          s.setAttribute("aria-hidden", "true");
        }
      });
      at(M_OUT, () => { showStage(n); if (onIn) onIn(); });
    };
    // Plays one chain starting at t0; returns when its UI card has had its moment
    const mChain = (c, t0) => {
      at(t0, () => {
        reveal.dataset.mChain = c;
        sub.textContent = "Adjectives → Color";
        snapBelow();
      });
      at(t0 + 30, () => showStage(1));
      const S2 = t0 + 4000;
      at(S2, () => mGoTo(2, () => { sub.textContent = "Primary & semantic tokens"; }));
      const STEP = 400;
      const first = S2 + 2 * M_OUT + 100;
      [1, 2, 3, 4, 5].forEach((n, i) => at(first + i * STEP, () =>
        reveal.querySelectorAll(`[data-chain-col="${c}"] .token-chain [data-step="${n}"]`).forEach((el) =>
          el.classList.add(n % 2 ? "is-lit" : "is-filled"))));
      const S3 = first + 4 * STEP + 200 + 3000;
      at(S3, () => mGoTo(3));
      return S3 + M_OUT + 3000;                       // UI card on screen for 3s
    };
    function playPhone() {
      const endA = mChain("A", 0);
      // Chain A's UI card glides up and out, then Chain B rises from the bottom
      at(endA, () => mGoTo(0));
      const endB = mChain("B", endA + M_OUT);
      at(endB - 1500, () => setEnd(true));            // 1.5s after Chain B's card lands
    }

    function play() {
      timers.forEach(clearTimeout);
      timers = [];
      setEnd(false);
      delete reveal.dataset.mChain;
      if (isPhone()) {
        reveal.querySelectorAll(".token-chain [data-step]").forEach((s) => s.classList.remove("is-lit", "is-filled"));
        snapBelow();
        playPhone();
        return;
      }
      reveal.querySelectorAll(".token-chain [data-step]").forEach((s) => s.classList.remove("is-lit", "is-filled"));
      // Snap everything back below the stage without animating, then start
      stages.forEach((s) => s.classList.add("no-transition"));
      showStage(0);
      void reveal.offsetWidth;
      stages.forEach((s) => s.classList.remove("no-transition"));

      sub.textContent = "Adjectives → Color";
      at(30, () => showStage(1));

      // Stage 2 after 4s on Stage 1 (Samara: more time to take it in)
      const S2 = 4000;
      at(S2, () => goTo(2, () => { sub.textContent = "Primary & semantic tokens"; }));
      const STEP = 400;                               // previous step shows 0.4s first
      const first = S2 + 2 * OUT + 100;               // after the hand-off
      [1, 2, 3, 4, 5].forEach((n, i) => at(first + i * STEP, () =>
        reveal.querySelectorAll(`.token-chain [data-step="${n}"]`).forEach((el) =>
          el.classList.add(n % 2 ? "is-lit" : "is-filled"))));
      const allLit = first + 4 * STEP + 200;          // last pop finished

      // Stage 3 after a 4s hold on the finished chain; buttons after 3s of floating
      const S3 = allLit + 4000;
      at(S3, () => goTo(3));
      at(S3 + 2 * OUT + 3000, () => setEnd(true));     // Play Again, Leave Game, Replay
    }

    reveal.querySelector("[data-reveal-replay]").addEventListener("click", play);
    // Crossing the 768px line restarts the right timeline (desktop or phone)
    phoneMQ.addEventListener("change", play);
    play();
  }

  /* ---------- How to Play carousel (index) ----------
     6 cards in a loop. The center card is .is-active (plays its demo),
     its two neighbours are .is-side (click to bring to center), the
     rest wait off-stage. --off = position relative to the center.   */
  const htp = document.querySelector("[data-htp]");
  if (htp) {
    const cards = [...htp.querySelectorAll("[data-htp-card]")];
    const dots = [...htp.querySelectorAll("[data-htp-dot]")];
    const n = cards.length;
    let current = 0;

    const render = () => {
      cards.forEach((card, i) => {
        let off = (((i - current) % n) + n) % n;
        if (off > n / 2) off -= n;            // -2 .. 3 for six cards
        card.style.setProperty("--off", off);
        card.classList.toggle("is-active", off === 0);
        card.classList.toggle("is-side", Math.abs(off) === 1);
        card.setAttribute("aria-hidden", off === 0 ? "false" : "true");
        if (Math.abs(off) === 1) {
          card.tabIndex = 0;
          card.setAttribute("role", "button");
          card.setAttribute("aria-label", (off < 0 ? "Previous step: " : "Next step: ") + "step " + (i + 1) + " of " + n);
        } else {
          card.removeAttribute("tabindex");
          card.removeAttribute("role");
          card.setAttribute("aria-label", "Step " + (i + 1) + " of " + n);
        }
      });
      dots.forEach((dot, i) => {
        if (i === current) dot.setAttribute("aria-current", "true");
        else dot.removeAttribute("aria-current");
      });
    };
    const go = (i) => { current = ((i % n) + n) % n; render(); };

    cards.forEach((card, i) => {
      card.addEventListener("click", () => { if (card.classList.contains("is-side")) go(i); });
      card.addEventListener("keydown", (e) => {
        if ((e.key === "Enter" || e.key === " ") && card.classList.contains("is-side")) {
          e.preventDefault();
          go(i);
          htp.focus();
        }
      });
    });
    dots.forEach((dot, i) => dot.addEventListener("click", () => go(i)));
    // Touch swipe on the cards (phones): left = next, right = previous
    const track = htp.querySelector(".htp-track");
    let tx = 0, ty = 0, swiping = false;
    track.addEventListener("touchstart", (e) => {
      const t = e.changedTouches[0];
      tx = t.clientX; ty = t.clientY; swiping = true;
    }, { passive: true });
    track.addEventListener("touchend", (e) => {
      if (!swiping) return;
      swiping = false;
      const t = e.changedTouches[0];
      const dx = t.clientX - tx, dy = t.clientY - ty;
      if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) go(current + (dx < 0 ? 1 : -1));
    }, { passive: true });
    htp.addEventListener("keydown", (e) => {
      if (e.key === "ArrowRight") { e.preventDefault(); go(current + 1); }
      if (e.key === "ArrowLeft") { e.preventDefault(); go(current - 1); }
    });
    // Left / right anywhere on the Home view (not while typing) also turns it
    document.addEventListener("keydown", (e) => {
      if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey) return;
      if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
      if (!htp.offsetParent || htp.contains(e.target)) return;      // hidden, or handled above
      if (e.target.closest && e.target.closest("input, textarea, select, [contenteditable], [data-single-select], .dropdown")) return;
      e.preventDefault();
      go(current + (e.key === "ArrowRight" ? 1 : -1));
    });
    render();
  }

  /* ---------- Phone lobby (max-width 768px, Figma Create_Lobby / Join_Lobby) ----------
     Moves the nickname row, the settings card, the lobby card and the
     Start Game footer into [data-m-lobby]: a 2-card switcher (Game
     Settings / Lobby) driven by swipe or the 2 dots. Every node goes
     back to its desktop spot when the window is wider than 768px.     */
  const mLobby = document.querySelector("[data-m-lobby]");
  if (mLobby) {
    const mq = window.matchMedia("(max-width: 768px)");
    const view = document.getElementById("create-view");
    const mTop = mLobby.querySelector("[data-m-top]");
    const mTrack = mLobby.querySelector("[data-m-track]");
    const mSlider = mLobby.querySelector("[data-m-slider]");
    const mTitle = mLobby.querySelector("[data-m-title]");
    const mDots = [...mLobby.querySelectorAll("[data-m-dot]")];
    const mCta = mLobby.querySelector("[data-m-cta]");
    const mCount = mLobby.querySelector("[data-m-count]");
    const settingsCard = view.querySelector(".settings[data-confirm-scope]");
    const lobbyCard = view.querySelector(".panel-col.lobby");
    const footer = view.querySelector(".lobby-footer");
    const counter = view.querySelector("[data-player-count]");
    const players = view.querySelector(".player-list");
    const moves = [
      [view.querySelector('label[for="host-nickname"]'), mTop],
      [view.querySelector("[data-nickname-form]"), mTop],
      [settingsCard, mTrack],
      [lobbyCard, mTrack],
      [footer, mCta, "prepend"],
    ];
    const marks = new Map();
    const slides = [settingsCard, lobbyCard];
    const TITLES = ["Game Settings", "Lobby"];
    let active = false;
    let slide = 0;

    const setSlide = (i) => {
      slide = i;
      mTrack.style.setProperty("--i", i);
      mTitle.textContent = TITLES[i];
      mDots.forEach((d, j) => {
        if (j === i) d.setAttribute("aria-current", "true");
        else d.removeAttribute("aria-current");
      });
      slides.forEach((el, j) => { el.inert = active && j !== i; });
    };

    const waitingText = () => {
      const w = view.querySelector(".waiting-pill");
      if (!w) return;
      if (!w.dataset.desktopText) w.dataset.desktopText = w.textContent;
      w.textContent = active ? "Waiting for lobby host" : w.dataset.desktopText;
    };

    const apply = (on) => {
      if (on === active) return;
      active = on;
      if (on) {
        moves.forEach(([node, dest, how]) => {
          const mark = document.createComment("m-lobby");
          node.before(mark);
          marks.set(node, mark);
          if (how === "prepend") dest.prepend(node); else dest.append(node);
        });
        if (document.body.classList.contains("is-guest")) slide = 1;
      } else {
        moves.forEach(([node]) => { marks.get(node).replaceWith(node); });
        marks.clear();
      }
      view.classList.toggle("is-mobile-lobby", on);
      mLobby.hidden = !on;
      waitingText();
      setSlide(slide);
    };

    mDots.forEach((d, i) => d.addEventListener("click", () => setSlide(i)));
    // Keyboard: left / right on the dots or the card switches the slide
    mSlider.setAttribute("aria-label", "Game Settings and Lobby cards");
    mSlider.tabIndex = 0;
    const mArrow = (e) => {
      if (e.defaultPrevented || (e.key !== "ArrowLeft" && e.key !== "ArrowRight")) return;
      if (e.target.closest("input, textarea, [data-single-select]")) return;
      e.preventDefault();
      const to = e.key === "ArrowRight" ? 1 : 0;
      setSlide(to);
      if (mDots.includes(e.target)) mDots[to].focus();
    };
    mDots.forEach((d) => d.addEventListener("keydown", mArrow));
    mSlider.addEventListener("keydown", mArrow);

    // Horizontal swipe on the card (ignores mostly-vertical drags)
    let sx = 0, sy = 0, tracking = false;
    mSlider.addEventListener("touchstart", (e) => {
      const t = e.changedTouches[0];
      sx = t.clientX; sy = t.clientY; tracking = true;
    }, { passive: true });
    mSlider.addEventListener("touchend", (e) => {
      if (!tracking) return;
      tracking = false;
      const t = e.changedTouches[0];
      const dx = t.clientX - sx, dy = t.clientY - sy;
      if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) setSlide(dx < 0 ? 1 : 0);
    }, { passive: true });

    // "(2/4)" -> "2/4 players in lobby"
    const syncCount = () => {
      const m = (counter.textContent || "").match(/(\d+)\s*\/\s*(\d+)/);
      if (m) mCount.textContent = `${m[1]}/${m[2]} players in lobby`;
    };
    new MutationObserver(syncCount).observe(counter, { childList: true, characterData: true, subtree: true });
    syncCount();

    // Player 2 joins -> slide over to the Lobby card
    const visiblePlayers = () => players.querySelectorAll(".player-user:not([hidden])").length;
    let seen = visiblePlayers();
    new MutationObserver(() => {
      const n = visiblePlayers();
      if (active && n > seen && n >= 2) setSlide(1);
      seen = n;
    }).observe(players, { childList: true, subtree: true, attributes: true, attributeFilter: ["hidden"] });

    // Leaving the guest lobby starts back on Game Settings
    let wasGuest = document.body.classList.contains("is-guest");
    new MutationObserver(() => {
      const guest = document.body.classList.contains("is-guest");
      if (guest !== wasGuest) {
        if (active) setSlide(guest ? 1 : 0);
        waitingText();
        wasGuest = guest;
      }
    }).observe(document.body, { attributes: true, attributeFilter: ["class"] });

    mq.addEventListener("change", (e) => apply(e.matches));
    apply(mq.matches);
  }

  /* ---------- Phones: keep Round 5's live token pill on screen ----------
     When a dropdown pick changes the [property]-[intent] preview, scroll it
     just above the sticky Confirm footer (CSS scroll-margin-bottom).     */
  const semPreview = document.querySelector("[data-semantic-preview]");
  if (semPreview) {
    const phone = window.matchMedia("(max-width: 768px)");
    new MutationObserver(() => {
      if (phone.matches) semPreview.scrollIntoView({ block: "nearest", behavior: "smooth" });
    }).observe(semPreview, { childList: true, characterData: true, subtree: true });
  }

  /* ---------- Phone round layout (Figma Round01-Round05, max-width 768px) ----------
     Footer gets a "1/2 Players Ready" line (hidden on desktop by CSS).
     The #HEX label doubles as a pill with a swatch (--pill-hex).
     On phones only: Round 3 shows the #HEX pill above the swatch grid;
     Round 4 shows the #HEX pill on top and the phrase inside the
     Polaroid. Nodes go back to their desktop spots above 768px.        */
  const roundStage = document.querySelector(".round-grid [data-confirm-scope]");
  if (roundStage && document.querySelector("[data-timer]")) {
    const footerBar = roundStage.querySelector(".stage-footer");
    const cards = [...document.querySelectorAll(".player-list .player-user")];
    if (footerBar && cards.length) {
      const readyLine = document.createElement("p");
      readyLine.className = "m-ready";
      readyLine.setAttribute("aria-hidden", "true");
      footerBar.append(readyLine);
      const syncReady = () => {
        const n = cards.filter((c) => c.classList.contains("is-ready")).length;
        readyLine.textContent = `${n}/${cards.length} Players Ready`;
      };
      cards.forEach((c) => new MutationObserver(syncReady).observe(c, { attributes: true, attributeFilter: ["class"] }));
      syncReady();
    }

    const hexLabel = roundStage.querySelector("[data-preview-hex]");
    if (hexLabel) {
      const syncHex = () => {
        const t = hexLabel.textContent.trim();
        hexLabel.style.setProperty("--pill-hex", /^#[0-9a-f]{6}$/i.test(t) ? t : "#e5e7eb");
      };
      new MutationObserver(syncHex).observe(hexLabel, { childList: true, characterData: true, subtree: true });
      syncHex();
    }

    const moves = [];
    const swatches = roundStage.querySelector(".hue-layout [data-swatch-grid]");
    const tokenLayout = roundStage.querySelector(".token-layout");
    if (hexLabel && swatches) moves.push([hexLabel, (n) => swatches.before(n)]);
    if (hexLabel && tokenLayout) {
      const phrase = tokenLayout.querySelector(".chain-pill");
      const fig = hexLabel.closest("figure");
      moves.push([hexLabel, (n) => tokenLayout.prepend(n)]);
      if (phrase && fig) moves.push([phrase, (n) => fig.append(n)]);
    }
    /* Round 5 on phones (Figma Round05_1 / Round05_2): the dropdown card
       shows one step at a time with a square -> (Next) / <- (Back) button
       beside it. The guide pill stays in the stage (CSS centers it under
       the stepper, same spot as Round 4).                              */
    const semCard = roundStage.querySelector(".semantic-card");
    if (semCard) {
      const [f1, f2] = semCard.querySelectorAll(".semantic-field");
      const dd1 = f1.querySelector("[data-dropdown]");
      const mkBtn = (label, text) => {
        const b = document.createElement("button");
        b.type = "button";
        b.className = "m-step-btn";
        b.setAttribute("aria-label", label);
        b.textContent = text;
        return b;
      };
      const next = mkBtn("Next: pick the role", "\u2192");
      const back = mkBtn("Back: pick where it goes", "\u2190");
      f1.append(next);
      f2.append(back);
      const setStep = (n) => { semCard.dataset.mStep = String(n); };
      const syncNext = () => { next.disabled = !dd1.classList.contains("has-value"); };
      const focusStep = (f) => { const t = f.querySelector("[data-dropdown-toggle]"); if (t) t.focus(); };
      next.addEventListener("click", () => { if (!next.disabled) { setStep(2); focusStep(f2); } });
      back.addEventListener("click", () => { setStep(1); focusStep(f1); });
      new MutationObserver(syncNext).observe(dd1, { attributes: true, attributeFilter: ["class"] });
      setStep(1);
      syncNext();
    }

    if (moves.length) {
      const phone = window.matchMedia("(max-width: 768px)");
      const marks = new Map();
      const apply = (on) => {
        if (on) {
          moves.forEach(([node, put]) => {
            const mark = document.createComment("m-round");
            node.before(mark);
            marks.set(node, mark);
            put(node);
          });
        } else {
          moves.forEach(([node]) => { const m = marks.get(node); if (m) m.replaceWith(node); });
          marks.clear();
        }
      };
      phone.addEventListener("change", (e) => apply(e.matches));
      if (phone.matches) apply(true);
    }
  }

  /* ---------- Keyboard + accessibility (Samara 2026-12-17) ----------
     Same controls on desktop and phones. Nothing here changes how a
     screen looks; focus rings only show for keyboard focus.          */
  const isTyping = (el) => !!(el && el.closest && el.closest("input, textarea, select, [contenteditable]"));
  const visible = (el) => el.offsetParent !== null || getComputedStyle(el).position === "fixed";

  // Option grids (Rounds 1-3 + lobby settings): one Tab stop per group,
  // arrows move focus (2D by on-screen rows), Enter / Space picks.
  const usable = (group) => [...group.querySelectorAll(".pill")].filter((p) =>
    !p.disabled && !p.classList.contains("is-disabled") && !p.classList.contains("is-taken") && visible(p));
  const setTabStop = (group, keep) => {
    const items = usable(group);
    const stop = (keep && items.includes(keep)) ? keep
      : items.find((p) => p.classList.contains("is-selected")) || items[0];
    group.querySelectorAll(".pill").forEach((p) => { p.tabIndex = p === stop ? 0 : -1; });
  };
  document.querySelectorAll("[data-single-select]").forEach((group) => {
    setTabStop(group);
    group.addEventListener("focusin", (e) => { if (e.target.classList.contains("pill")) setTabStop(group, e.target); });
    group.addEventListener("click", () => setTabStop(group, document.activeElement));
    // Pills can turn "Taken" / locked later: keep a usable Tab stop
    new MutationObserver(() => {
      if (!group.contains(document.activeElement)) setTabStop(group);
    }).observe(group, { subtree: true, attributes: true, attributeFilter: ["class", "disabled"] });

    group.addEventListener("keydown", (e) => {
      const keys = ["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "Home", "End"];
      if (!keys.includes(e.key) || e.altKey || e.ctrlKey || e.metaKey) return;
      const items = usable(group);
      const from = items.indexOf(document.activeElement);
      if (from < 0) return;
      e.preventDefault();
      let to = from;
      if (e.key === "Home") to = 0;
      else if (e.key === "End") to = items.length - 1;
      else if (e.key === "ArrowRight") to = (from + 1) % items.length;
      else if (e.key === "ArrowLeft") to = (from - 1 + items.length) % items.length;
      else {
        // Up / down: nearest pill in the row above / below (5-col grid = +-5)
        const r = items[from].getBoundingClientRect();
        const cx = r.left + r.width / 2;
        const down = e.key === "ArrowDown";
        let best = null, bestRow = Infinity, bestDx = Infinity;
        items.forEach((p, i) => {
          const q = p.getBoundingClientRect();
          const dy = down ? q.top - r.bottom : r.top - q.bottom;
          if (dy < -2) return;                                  // not in that direction
          const row = Math.round(dy), dx = Math.abs(q.left + q.width / 2 - cx);
          if (row < bestRow - 2 || (Math.abs(row - bestRow) <= 2 && dx < bestDx)) { best = i; bestRow = row; bestDx = dx; }
        });
        if (best === null) to = (from + (down ? 1 : -1) + items.length) % items.length;   // one row: step
        else to = best;
      }
      items[to].focus();
    });
  });

  // Guide pill (Tailwind / Carbon): Enter / Space toggles the scale tip, Escape closes it
  document.querySelectorAll("[data-mode-badge].has-tip").forEach((badge) => {
    badge.setAttribute("role", "button");
    const sync = () => badge.setAttribute("aria-expanded", String(!badge.classList.contains("is-tip-closed")));
    badge.addEventListener("focus", () => { badge.classList.remove("is-tip-closed"); sync(); });
    badge.addEventListener("mouseenter", () => { badge.classList.remove("is-tip-closed"); sync(); });
    badge.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        e.stopPropagation();                                    // not "Confirm"
        badge.classList.toggle("is-tip-closed");
        sync();
      } else if (e.key === "Escape") {
        badge.classList.add("is-tip-closed");
        sync();
      }
    });
    sync();
  });

  // Round 5: every paintable part of the sample card is a keyboard button
  const REGION_NAMES = { Card_Background: "card background", Icon_Fill: "icon circle", Icon: "check mark", Text_bg: "label background", Text: "label text" };
  document.querySelectorAll("[data-ui-card]").forEach((card) => {
    const regions = [card, ...card.querySelectorAll("[data-region]")];
    regions.forEach((el) => {
      el.setAttribute("tabindex", "0");
      el.setAttribute("role", "button");
      el.setAttribute("aria-label", "Color the " + (REGION_NAMES[el.dataset.region] || el.dataset.region));
      if (el.tagName.toLowerCase() === "svg") el.removeAttribute("aria-hidden");
    });
    card.addEventListener("keydown", (e) => {
      const i = regions.indexOf(e.target);
      if (i < 0) return;
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        e.stopPropagation();
        // Same path as a click on that part (innermost region wins)
        e.target.dispatchEvent(new MouseEvent("click", { bubbles: true }));
      } else if (e.key === "ArrowDown" || e.key === "ArrowUp") {
        e.preventDefault();
        regions[(i + (e.key === "ArrowDown" ? 1 : regions.length - 1)) % regions.length].focus();
      }
    });
  });

  // Dropdowns: ArrowDown / ArrowUp on a closed toggle opens its menu
  document.querySelectorAll("[data-dropdown]").forEach((dd) => {
    const toggle = dd.querySelector("[data-dropdown-toggle]");
    if (!toggle) return;
    toggle.addEventListener("keydown", (e) => {
      if ((e.key === "ArrowDown" || e.key === "ArrowUp") && !dd.classList.contains("is-open")) {
        e.preventDefault();
        e.stopPropagation();                                    // the menu's own arrow handler skips this press
        toggle.click();
      }
    });
    // Tabbing out of an open menu closes it
    dd.addEventListener("focusout", (e) => {
      if (dd.classList.contains("is-open") && e.relatedTarget && !dd.contains(e.relatedTarget)) {
        closeDropdowns();
      }
    });
  });

  // Links styled as buttons (Results footer, Start Game): Space activates too
  document.querySelectorAll("a.pill").forEach((a) => {
    a.addEventListener("keydown", (e) => {
      if (e.key !== " ") return;
      e.preventDefault();
      if (a.getAttribute("aria-disabled") !== "true") a.click();
    });
  });

  // Round 4: start typing right away on desktop
  const tokenInput = document.querySelector("[data-token-input]");
  if (tokenInput && window.innerWidth > 768 && !tokenInput.readOnly) tokenInput.focus({ preventScroll: true });

  // Rounds: Enter anywhere confirms (or moves Round 5's phone stepper on)
  const roundScope = document.querySelector("[data-timer]") && document.querySelector("[data-confirm-scope]");
  if (roundScope) {
    document.addEventListener("keydown", (e) => {
      if (e.key !== "Enter" || e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey || e.repeat) return;
      if (document.querySelector(".dropdown.is-open")) return;
      const t = e.target;
      if (isTyping(t)) return;                                   // inputs handle their own Enter
      const pill = t.closest && t.closest("[data-single-select] .pill");
      // Enter on an unpicked pill picks it (native click); on the picked one it confirms
      if (pill && !pill.classList.contains("is-selected")) return;
      if (!pill && t.closest && t.closest("button, a, [role='button'], summary")) return;
      const semCard = roundScope.querySelector(".semantic-card");
      const stepNext = semCard && semCard.dataset.mStep === "1" && semCard.querySelector(".m-step-btn");
      if (stepNext && visible(stepNext) && !stepNext.disabled) {
        e.preventDefault();
        stepNext.click();
        return;
      }
      const { button } = confirmParts(roundScope);
      if (button && !button.disabled && !button.classList.contains("is-done")) {
        e.preventDefault();
        button.click();
      }
    });
  }

}
if (document.body && document.querySelector("main")) varbatimInit();
else document.addEventListener("DOMContentLoaded", varbatimInit);
