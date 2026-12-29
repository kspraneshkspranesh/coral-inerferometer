import { GAME_STATES } from "../engine/stateMachine.js";
import { loadProgress } from "../game/progress.js";

const DIFFICULTY_META = [
  {
    id: "easy",
    title: "Easy",
    subtitle: "Shallow Lagoon",
    description: "Single-beam reflection and basic coral node resonance.",
    badgeClass: "badge-easy",
  },
  {
    id: "medium",
    title: "Medium",
    subtitle: "Twilight Reef",
    description: "Beam splitters and dual-wave phase alignment.",
    badgeClass: "badge-medium",
  },
  {
    id: "hard",
    title: "Hard",
    subtitle: "Abyssal Trench",
    description: "Multi-emitter interference, cancellation & move limits.",
    badgeClass: "badge-hard",
  },
];

/**
 * Manages DOM overlay screens for MENU, LEVEL_SELECT, PLAYING, PAUSED, and VICTORY.
 */
export class ScreenManager {
  /**
   * @param {HTMLElement} overlayEl
   * @param {import("../engine/stateMachine.js").StateMachine} stateMachine
   */
  constructor(overlayEl, stateMachine) {
    this.overlayEl = overlayEl;
    this.sm = stateMachine;

    this._render(this.sm.current, this.sm.payload);
    this.sm.subscribe((next, _prev, payload) => {
      this._render(next, payload);
    });
  }

  _render(state, payload) {
    this.overlayEl.innerHTML = "";
    this.overlayEl.classList.toggle("interactive", state !== GAME_STATES.PLAYING);

    if (state === GAME_STATES.MENU) {
      this.overlayEl.appendChild(this._buildMenu());
    } else if (state === GAME_STATES.LEVEL_SELECT) {
      this.overlayEl.appendChild(this._buildLevelSelect());
    } else if (state === GAME_STATES.PLAYING) {
      this.overlayEl.appendChild(this._buildPlayingHud(payload));
    } else if (state === GAME_STATES.PAUSED) {
      this.overlayEl.appendChild(this._buildPaused(payload));
    } else if (state === GAME_STATES.VICTORY) {
      this.overlayEl.appendChild(this._buildVictory(payload));
    } else if (state === GAME_STATES.GAME_OVER) {
      this.overlayEl.appendChild(this._buildGameOver(payload));
    }
  }

  _buildMenu() {
    const card = document.createElement("div");
    card.className = "screen-card fade-in";
    card.innerHTML = `
      <p class="eyebrow">Bioluminescent Wave Puzzle</p>
      <h2>Coral Interferometer</h2>
      <p class="subtitle">
        Align reef reflectors, splitters, and phase shifters to awaken dormant coral nodes.
      </p>
      <div class="btn-row">
        <button class="btn btn-primary" data-action="start">Play</button>
        <button class="btn btn-secondary" data-action="levels">Select Level</button>
      </div>
    `;
    card.querySelector('[data-action="start"]').addEventListener("click", () => {
      this.sm.transition(GAME_STATES.PLAYING, { difficulty: "easy" });
    });
    card.querySelector('[data-action="levels"]').addEventListener("click", () => {
      this.sm.transition(GAME_STATES.LEVEL_SELECT);
    });
    return card;
  }

  _buildLevelSelect() {
    const wrap = document.createElement("div");
    wrap.className = "screen-card screen-wide fade-in";
    const progress = loadProgress();
    const totalStars = ["easy", "medium", "hard"].reduce(
      (sum, id) => sum + (progress[id]?.bestStars || 0),
      0
    );

    const cardsHtml = DIFFICULTY_META.map((lvl) => {
      const rec = progress[lvl.id];
      const stars = rec?.bestStars || 0;
      const starStr = "★".repeat(stars) + "☆".repeat(3 - stars);
      const bestLine = rec
        ? `Best: ${rec.bestScore} · ${rec.bestMoves} moves`
        : "Not cleared yet";
      const clearedTag = rec?.completed
        ? `<span class="level-cleared">Cleared</span>`
        : "";

      return `
      <button class="level-card" data-difficulty="${lvl.id}">
        <div class="level-card-top">
          <span class="level-badge ${lvl.badgeClass}">${lvl.title}</span>
          ${clearedTag}
        </div>
        <strong>${lvl.subtitle}</strong>
        <span class="level-desc">${lvl.description}</span>
        <div class="level-meta">
          <span class="level-stars" aria-label="${stars} of 3 stars">${starStr}</span>
          <span class="level-best">${bestLine}</span>
        </div>
      </button>
    `;
    }).join("");

    wrap.innerHTML = `
      <p class="eyebrow">Choose Reef Depth · ★ ${totalStars} / 9</p>
      <h2>Select Difficulty</h2>
      <div class="level-grid">${cardsHtml}</div>
      <div class="btn-row">
        <button class="btn btn-secondary" data-action="back">Back to Menu</button>
      </div>
    `;

    wrap.querySelectorAll(".level-card").forEach((btn) => {
      btn.addEventListener("click", () => {
        this.sm.transition(GAME_STATES.PLAYING, {
          difficulty: btn.dataset.difficulty,
        });
      });
    });

    wrap.querySelector('[data-action="back"]').addEventListener("click", () => {
      this.sm.transition(GAME_STATES.MENU);
    });
    return wrap;
  }

  _buildPlayingHud(payload) {
    const hud = document.createElement("div");
    hud.className = "playing-hud";
    const diff = (payload.difficulty || "easy").toUpperCase();
    const moves = payload.moves ?? 0;
    const maxMoves = payload.maxMoves;
    const movesText = maxMoves ? `Moves: ${moves}/${maxMoves}` : `Moves: ${moves}`;
    const muteLabel = payload.muted ? "Sound: Off" : "Sound: On";
    const hintText = payload.hint || "Align optical nodes to energize all resonators.";

    hud.innerHTML = `
      <div class="hud-top-row">
        <div class="hud-badge">Level: ${diff} · <span id="hud-moves">${movesText}</span></div>
        <div class="hud-actions">
          <button class="btn btn-small" data-action="hint">Hint (H)</button>
          <button class="btn btn-small" data-action="guide">Guide (?)</button>
          <button class="btn btn-small" id="btn-mute" data-action="mute">${muteLabel}</button>
          <button class="btn btn-small" data-action="undo">Undo (Z)</button>
          <button class="btn btn-small" data-action="reset">Reset</button>
          <button class="btn btn-small" data-action="pause">Pause (Esc)</button>
        </div>
      </div>
      <div class="hint-banner hidden" id="hint-banner">
        <strong>Hint:</strong> ${hintText}
      </div>
      <div class="legend-modal hidden" id="legend-modal" role="dialog" aria-label="Component Guide">
        <div class="legend-card">
          <div class="legend-header">
            <h3>Reef Interferometer Guide</h3>
            <button class="btn btn-small" data-action="close-guide">Close</button>
          </div>
          <ul class="legend-list">
            <li><span class="leg-tag leg-cyan">Mirror</span> Reflects beams 90° (/ or \\). Click or press <strong>R</strong> to rotate.</li>
            <li><span class="leg-tag leg-gold">Splitter</span> Splits beam 50/50 straight and 90°.</li>
            <li><span class="leg-tag leg-violet">Shifter</span> Adds phase shift (0, π/2, π, 3π/2) to passing waves.</li>
            <li><span class="leg-tag leg-cyan">Resonator</span> Match required amplitude & phase (or <strong>0×</strong> cancellation).</li>
            <li><span class="leg-tag leg-coral">Deadzone</span> Abyssal vortex — cancel or route beams around it!</li>
          </ul>
        </div>
      </div>
    `;

    const toggleHint = () => {
      hud.querySelector("#hint-banner")?.classList.toggle("hidden");
    };
    const toggleGuide = () => {
      hud.querySelector("#legend-modal")?.classList.toggle("hidden");
    };

    hud.querySelector('[data-action="hint"]').addEventListener("click", toggleHint);
    hud.querySelector('[data-action="guide"]').addEventListener("click", toggleGuide);
    hud.querySelector('[data-action="close-guide"]').addEventListener("click", toggleGuide);
    hud.querySelector('[data-action="mute"]').addEventListener("click", () => {
      window.dispatchEvent(new CustomEvent("reef:toggleMute"));
    });
    hud.querySelector('[data-action="undo"]').addEventListener("click", () => {
      window.dispatchEvent(new CustomEvent("reef:undo"));
    });
    hud.querySelector('[data-action="reset"]').addEventListener("click", () => {
      window.dispatchEvent(new CustomEvent("reef:reset"));
    });
    hud.querySelector('[data-action="pause"]').addEventListener("click", () => {
      this.sm.transition(GAME_STATES.PAUSED);
    });

    if (this._onToggleHint) window.removeEventListener("reef:toggleHint", this._onToggleHint);
    if (this._onToggleGuide) window.removeEventListener("reef:toggleGuide", this._onToggleGuide);
    this._onToggleHint = toggleHint;
    this._onToggleGuide = toggleGuide;
    window.addEventListener("reef:toggleHint", toggleHint);
    window.addEventListener("reef:toggleGuide", toggleGuide);

    return hud;
  }

  _buildPaused(payload) {
    const card = document.createElement("div");
    card.className = "screen-card fade-in";
    const diff = (payload.difficulty || "easy").toUpperCase();
    card.innerHTML = `
      <p class="eyebrow">${diff} · Reef Calibration Paused</p>
      <h2>Paused</h2>
      <div class="btn-col">
        <button class="btn btn-primary" data-action="resume">Resume</button>
        <button class="btn btn-secondary" data-action="levels">Change Level</button>
        <button class="btn btn-secondary" data-action="menu">Main Menu</button>
      </div>
    `;
    card.querySelector('[data-action="resume"]').addEventListener("click", () => {
      this.sm.transition(GAME_STATES.PLAYING);
    });
    card.querySelector('[data-action="levels"]').addEventListener("click", () => {
      this.sm.transition(GAME_STATES.LEVEL_SELECT);
    });
    card.querySelector('[data-action="menu"]').addEventListener("click", () => {
      this.sm.transition(GAME_STATES.MENU);
    });
    return card;
  }

  _buildVictory(payload) {
    const card = document.createElement("div");
    card.className = "screen-card fade-in";
    const diff = (payload.difficulty || "easy").toUpperCase();
    const order = ["easy", "medium", "hard"];
    const idx = order.indexOf(payload.difficulty || "easy");
    const nextDiff = idx >= 0 && idx < order.length - 1 ? order[idx + 1] : null;
    const stars = payload.stars ?? 3;
    const starText = "★".repeat(stars) + "☆".repeat(Math.max(0, 3 - stars));
    const score = payload.score ?? 0;
    const moves = payload.moves ?? 0;
    const parMoves = payload.parMoves ?? "-";

    card.innerHTML = `
      <p class="eyebrow">${diff} · Harmonic Resonance Achieved</p>
      <h2>Reef Restored!</h2>
      <div class="star-row" aria-label="${stars} out of 3 stars">${starText}</div>
      <div class="score-stats">
        <span>Score: <strong>${score}</strong></span>
        <span>Moves: <strong>${moves}</strong> (Par ${parMoves})</span>
      </div>
      <div class="btn-row">
        ${
          nextDiff
            ? `<button class="btn btn-primary" data-action="next">Next: ${nextDiff.toUpperCase()}</button>`
            : ""
        }
        <button class="btn btn-secondary" data-action="replay">Replay</button>
        <button class="btn btn-secondary" data-action="levels">Levels</button>
      </div>
    `;

    card.querySelector('[data-action="next"]')?.addEventListener("click", () => {
      this.sm.transition(GAME_STATES.PLAYING, { difficulty: nextDiff });
    });
    card.querySelector('[data-action="replay"]').addEventListener("click", () => {
      this.sm.transition(GAME_STATES.PLAYING);
    });
    card.querySelector('[data-action="levels"]').addEventListener("click", () => {
      this.sm.transition(GAME_STATES.LEVEL_SELECT);
    });
    return card;
  }

  _buildGameOver(payload) {
    const card = document.createElement("div");
    card.className = "screen-card fade-in";
    const diff = (payload.difficulty || "hard").toUpperCase();
    card.innerHTML = `
      <p class="eyebrow">${diff} · Energy Depleted</p>
      <h2>Calibration Failed</h2>
      <p class="subtitle">You exceeded the move budget before stabilizing the reef.</p>
      <div class="btn-row">
        <button class="btn btn-primary" data-action="retry">Retry Level</button>
        <button class="btn btn-secondary" data-action="levels">Levels</button>
      </div>
    `;
    card.querySelector('[data-action="retry"]').addEventListener("click", () => {
      this.sm.transition(GAME_STATES.PLAYING);
    });
    card.querySelector('[data-action="levels"]').addEventListener("click", () => {
      this.sm.transition(GAME_STATES.LEVEL_SELECT);
    });
    return card;
  }
}
