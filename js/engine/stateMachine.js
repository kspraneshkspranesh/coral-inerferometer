/**
 * Game state constants and finite state machine for Coral Interferometer.
 */
export const GAME_STATES = Object.freeze({
  MENU: "MENU",
  LEVEL_SELECT: "LEVEL_SELECT",
  PLAYING: "PLAYING",
  PAUSED: "PAUSED",
  VICTORY: "VICTORY",
  GAME_OVER: "GAME_OVER",
});

export class StateMachine {
  /**
   * @param {string} [initialState]
   */
  constructor(initialState = GAME_STATES.MENU) {
    this.current = initialState;
    this.previous = null;
    this.payload = { difficulty: "easy" };
    /** @type {Set<(next: string, prev: string | null, payload: object) => void>} */
    this._listeners = new Set();
  }

  /**
   * @param {string} nextState
   * @param {object} [payload]
   */
  transition(nextState, payload = {}) {
    if (!Object.values(GAME_STATES).includes(nextState)) {
      throw new Error(`Invalid game state: ${nextState}`);
    }
    this.previous = this.current;
    this.current = nextState;
    this.payload = { ...this.payload, ...payload };

    for (const listener of this._listeners) {
      listener(this.current, this.previous, this.payload);
    }
  }

  /**
   * @param {(next: string, prev: string | null, payload: object) => void} listener
   * @returns {() => void} Unsubscribe function
   */
  subscribe(listener) {
    this._listeners.add(listener);
    return () => this._listeners.delete(listener);
  }
}
