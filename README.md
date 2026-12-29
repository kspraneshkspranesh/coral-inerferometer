# Coral Interferometer

A 2D underwater wave-interference puzzle game built with **HTML5 Canvas, CSS3, and Vanilla JavaScript**.

## Concept
Align coral reflectors, beam splitters, and phase shifters to guide bioluminescent wave beams through the reef. Combine waves constructively—or cancel out abyssal interference destructively—to awaken dormant Coral Resonator Nodes across **3 difficulty levels**:

| Level | Reef Zone | Mechanics | Par / Limit |
| :--- | :--- | :--- | :--- |
| **Easy** | Shallow Lagoon | Single-beam reflection & basic resonance | Par 2 moves |
| **Medium** | Twilight Reef | Beam splitting, phase shifting & dual-wave constructive interference | Par 4 moves |
| **Hard** | Abyssal Trench | Multi-emitter interference, `0×` destructive cancellation & move budget | Par 9 / Max 16 moves |

## Optical & Reef Components
- **Coral Emitter**: Fires a continuous bioluminescent wave beam with a fixed initial phase.
- **Coral Mirror (`/` / `\`)**: Reflects incoming beams by 90°.
- **Beam Splitter**: Splits incoming beams 50/50 (one straight, one reflected 90°).
- **Phase Shifter (`0`, `π/2`, `π`, `3π/2`)**: Delays passing waves by `+π/2` per step.
- **Resonator Node**: Target coral node. Match the required amplitude and phase (or `0×` for destructive cancellation).
- **Basalt Rock**: Solid obstacle that absorbs beams.
- **Abyssal Deadzone**: Hazard vortex—route beams around it or cancel them destructively.

## Controls
- **Click cell**: Select and rotate/phase-shift unlocked components
- **Arrow Keys / `WASD`**: Move grid selection cursor
- **`R` / `Enter` / `Space`**: Rotate or phase-shift selected cell
- **`Z`**: Undo last move
- **`H`**: Toggle level hint banner
- **`?` or `/`**: Toggle component guide modal
- **`M`**: Toggle procedural Web Audio SFX
- **`Esc`**: Pause / Resume

## Project Structure
```text
├── index.html
├── styles/
│   └── main.css
└── js/
    ├── main.js
    ├── audio/synth.js
    ├── engine/
    │   ├── canvas.js
    │   ├── loop.js
    │   └── stateMachine.js
    ├── game/
    │   ├── beamEngine.js
    │   ├── controls.js
    │   ├── grid.js
    │   ├── hazards.js
    │   ├── interference.js
    │   ├── levels.js
    │   ├── progress.js
    │   └── resonator.js
    ├── render/
    │   ├── backdrop.js
    │   ├── beamRenderer.js
    │   ├── gridRenderer.js
    │   ├── oscilloscope.js
    │   └── particles.js
    └── ui/screens.js
```

## Running Locally
Serve the project folder with any static HTTP server (required for ES modules):

```bash
npx serve .
# or
python -m http.server 8000
```
