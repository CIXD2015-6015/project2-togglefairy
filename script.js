/* ==========================================================
   varbatim — shared UI toggles for every page
   ========================================================== */

document.addEventListener("DOMContentLoaded", () => {

  const NICKNAME_KEY = "varbatim-nickname";

  /* ---------- Lobby progression (create-game.html) ----------
     Ready = nickname saved AND settings confirmed.
     When ready: Player 2 joins, counter shows (2/4), Start Game turns on.
     If the host goes back to "Change Settings", Start Game turns off
     again (Player 2 stays in the lobby once they have joined).        */
  function updateLobby() {
    const startGame = document.querySelector("[data-start-game]");
    if (!startGame) return;

    const nicknameSaved = Boolean(localStorage.getItem(NICKNAME_KEY));
    const settingsConfirmed = Boolean(document.querySelector("[data-confirm-scope].is-locked"));
    const ready = nicknameSaved && settingsConfirmed;

    if (ready) {
      document.querySelectorAll("[data-joins-next]").forEach((p) => { p.hidden = false; });
    }

    const players = document.querySelectorAll(".player-list .player-user:not([hidden])").length;
    const total = document.querySelectorAll(".player-list .player-user").length;
    const counter = document.querySelector("[data-player-count]");
    if (counter) counter.textContent = `(${players}/${total})`;

    startGame.classList.toggle("is-disabled", !ready);
    startGame.setAttribute("aria-disabled", String(!ready));
    if (ready) startGame.removeAttribute("tabindex");
    else startGame.setAttribute("tabindex", "-1");
  }

  /* ---------- View toggle (index: How to Play card <-> Join form) ----------
     A button with data-tab="panel-id" shows that panel and hides the other
     [data-panel] sections. Clicking it again goes back to data-tab-back.   */
  const panels = document.querySelectorAll("[data-panel]");
  const tabs = document.querySelectorAll("[data-tab]");

  function showPanel(id) {
    panels.forEach((panel) => { panel.hidden = panel.id !== id; });
    tabs.forEach((tab) => {
      tab.setAttribute("aria-pressed", String(tab.dataset.tab === id));
    });
  }

  tabs.forEach((tab) => {
    tab.addEventListener("click", () => {
      const isOpen = !document.getElementById(tab.dataset.tab).hidden;
      showPanel(isOpen && tab.dataset.tabBack ? tab.dataset.tabBack : tab.dataset.tab);
    });
  });

  // Links like index.html#join-view open that panel directly
  const fromHash = location.hash && document.getElementById(location.hash.slice(1));
  if (fromHash && fromHash.hasAttribute("data-panel")) showPanel(fromHash.id);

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
    button.disabled = false;
    if (mode === "choice" && scope.classList.contains("is-confirmed")) {
      scope.classList.remove("is-confirmed");
      button.classList.remove("is-done");
      button.textContent = labels.change;           // "Confirm Change"
      resetReady(scope);                            // P1 un-ready, hide status + Next
    }
  }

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

      // "lock" mode (create-game settings)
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

  const nickForm = document.querySelector("[data-nickname-form]");
  if (nickForm) {
    const input = nickForm.querySelector("[data-nickname-input]");
    const save = nickForm.querySelector("[data-nickname-save]");
    if (savedName) input.value = savedName;

    // Button is only active when there is new, non-empty text to save
    input.addEventListener("input", () => {
      const name = input.value.trim();
      save.textContent = "Save nickname";
      save.disabled = name === "" || name === localStorage.getItem(NICKNAME_KEY);
    });

    // Click "Save nickname" or press Enter in the input
    nickForm.addEventListener("submit", (event) => {
      event.preventDefault();
      const name = input.value.trim();
      if (!name) return;
      localStorage.setItem(NICKNAME_KEY, name);
      showPlayer1(name);
      save.textContent = "Saved!";
      save.disabled = true;
      updateLobby();
    });
  }

  updateLobby();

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
  }

  function finishRound(scope) {
    lockRound(scope);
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

  /* ---------- How to Play dialog ---------- */
  const dialog = document.getElementById("how-to-play");
  if (dialog) {
    document.querySelectorAll("[data-open-help]").forEach((b) =>
      b.addEventListener("click", () => dialog.showModal())
    );
    document.querySelectorAll("[data-close-help]").forEach((b) =>
      b.addEventListener("click", () => dialog.close())
    );
  }
});
