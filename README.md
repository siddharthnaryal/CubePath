# CubePath

CubePath is a full-stack, interactive 3D Rubik's Cube solver that helps users scan their scrambled cube using a camera, or manually paint it with an interactive color palette. It then computes an optimal step-by-step 3D animated solution timeline using a high-performance custom solver.

It is designed for beginners and speedcubers alike who want to visualize, learn, and step through the precise moves needed to solve any valid scrambled Rubik's Cube.

---

## Project Overview

Solving a Rubik's Cube can be daunting when looking at algorithms in 2D text sheets.

CubePath solves this problem by combining full-stack state validation with a state-of-the-art interactive 3D WebGL simulator. Users can scan each face sequentially with their webcam or paint the layout manually on a virtual 3D canvas. The backend runs an optimized, double-engine solver that computes highly efficient solution pathways, feeding them back into an interactive timeline where moves can be stepped through manually or auto-played in 3D.

---

## Features

### Core Features

- **Interactive 3D Input**: Rotate, align, and view a live 3D preview of the cube as you input colors.
- **Dual Input Modes**: Seamlessly switch between Camera Scan and Manual Paint interfaces.
- **Webcam Scan & Capture**: Sequentially capture each of the 6 cube faces with real-time feedback, guided by a handy outer-box Capture button.
- **Interactive Painting Palette**: Paint stickers manually using the exact standard color palette (White, Red, Green, Blue, Orange, Yellow).
- **One-Click Solve**: Solve any valid scrambled cube structure instantly.

### Smart Solver Engine

- **Local-First Solver Execution**: Computes the optimal step-by-step solution sequence entirely in the user's browser, enabling full functionality offline or without a backend connection.
- **Optimal Bidirectional BFS**: Instantly calculates the absolute shortest solution path for cubes up to 7 moves away from a solved state.
- **Kociemba's Two-Phase Algorithm**: A robust fallback solver that handles complex scrambles, returning solutions in seconds.
- **Strict Configuration Validation**: Checks state validity before processing, ensuring correct centers, matching corner combinations, and correct edge parity.
- **Step-by-Step Move Visualizer**: Demonstrates moves like `U`, `R'`, `F2`, `D`, `L`, `B` directly on a live-rendered 3D interactive model.

### UI & UX

- **Aesthetic Cyberpunk Dark Theme**: A high-contrast charcoal canvas accented with neon-cyan glows.
- **Symmetric Desktop Grid**: Keeps the editing controls on the left, and the live 3D preview on the right.
- **Move Timeline Control Panel**: Interactive playback buttons (Previous, Next, Auto Move, Play/Pause) to study the algorithm at your own pace.
- **Responsive & Centered Focus**: Maintains structured card sizes and spacious visual paddings.

---

## Tech Stack

| Layer | Technology | Description |
|---|---|---|
| **Frontend** | React, Vite | Ultra-fast declarative UI rendering & asset building |
| **Styling** | Tailwind CSS v4 | High-performance, declarative utility class styling |
| **3D Rendering** | Three.js, React Three Fiber, Drei | Interactive, smooth WebGL canvas for Rubik's Cube models |
| **Backend** | Node.js, Express.js | Core API service and initial bidirectional search engine |
| **Solver Engines** | `rubik-solver` (Kociemba Two-Phase), `@biohuns/min2phase` | Advanced combinatorial search packages for optimal solver execution |

---

## Project Structure

```txt
cubepath/
├── src/
│   ├── components/
│   │   ├── CameraScanner.jsx    # Camera input & sequentially scanning face guides
│   │   ├── ColorPalette.jsx     # Paint palette for manual sticker inputs
│   │   ├── Cube3DInput.jsx      # High-fidelity 3D interactive preview canvas
│   │   ├── ManualInput.jsx      # Holds the paint container and 3D preview cards
│   │   └── SolutionPanel.jsx    # Playback timeline and moves animation sequencer
│   │
│   ├── data/
│   │   └── cubeData.js          # Predefined standards, face colors, and static configuration maps
│   │
│   ├── utils/
│   │   ├── cubeMoves.js         # Math and matrices for 3D faces transitions
│   │   ├── solver.js            # Frontend solver APIs & transition adaptors
│   │   └── validateCube.js      # Verifies parity and correctness before solving
│   │
│   ├── App.jsx                  # Main interface routing & mode selection
│   ├── index.css                # Global Tailwind CSS variables & styles
│   └── main.jsx                 # Client entry point
│
├── public/                      # Static assets, vector icons, & webmanifests
├── server.js                    # Full-stack Express server containing Optimal BFS Solver
├── vite.config.js               # Bundling configuration & alias maps for the SPA compiler
├── package.json                 # Project scripts, entry points, and dependencies
├── package-lock.json            # Exact version lockfile for deterministic installs
└── README.md                    # Product documentation
```

---

## Installation and Setup

### Prerequisites

Make sure you have the following installed:

- Node.js (v18 or higher recommended)
- npm (v9 or higher)

---

### 1. Clone the Repository

```bash
git clone https://github.com/siddharthnaryal/cubepath.git
cd cubepath
```

---

### 2. Install Dependencies

Install the required node modules for both the frontend and the backend solver:

```bash
npm install
```

---

### 3. Run Development Server

Start the full-stack development environment:

```bash
npm run dev
```

The application is now running and can be accessed at:
- Frontend & API Proxy: `http://localhost:3000`

---

### 4. Build for Production

To compile and bundle the application into production-ready static assets:

```bash
npm run build
```

---

## API Routes

The backend server exposes the following endpoint to process solving algorithms:

| Method | Route | Description |
|---|---|---|
| **POST** | `/api/solve` | Accepts a 54-character cube facelet string, validates it, and returns the solution moves. |

---

## Main Interface Sections

### 1. Control Hub
Select your input mechanism (**Camera Scan** or **Manual Input**), trigger a reset, or launch the solver engine.

### 2. Paint Grid / Scan Preview
- In **Manual Mode**, presents an interactive, flat face mapping where you can select colors and paint individual stickers.
- In **Camera Mode**, mounts the camera viewport with scanning helpers to guide you through face angles.

### 3. Live 3D Preview
A high-fidelity interactive canvas showing your exact current state in 3D. Features **Rotate Left** and **Rotate Right** actions to view the cube from all sides.

### 4. Playback Timeline (Solution Panel)
Once you press **Solve Cube**, this panel animates the solved cube step-by-step. You can click previous/next buttons or toggle **Auto Move** to see the solution unfold in real time.

---

## How It Works

1. **State Definition**: The state is stored in a 54-character string representing the faces: `U` (Up), `R` (Right), `F` (Front), `D` (Down), `L` (Left), and `B` (Back).
2. **State Capture**: The user enters the state either via sequential webcam capture or manual paint layout.
3. **Double-Engine Solver Processing**:
   - The frontend first validates the physical configuration of the stickers client-side.
   - It performs the solve process **locally in the browser** (offline-first) using the embedded `rubik-solver` engine to generate the step-by-step solution sequence instantly with 0ms network latency.
   - If the local client-side solver encounters an environment issue, it gracefully falls back to the full-stack backend Express `/api/solve` endpoint to generate the solution.
4. **Interactive Walkthrough**: The solution sequence is mapped to the 3D model, allowing the user to easily follow the moves with real-world feedback.

---

## Example Use Cases

- **Learn to Solve**: Step through solutions slowly to understand corner orientations and edge placement.
- **Fast Webcam Input**: Skip manual color picking by holding the cube in front of your camera.
- **Algorithm Verification**: Check if your custom algorithm produces the correct state on a virtual cube.
- **Optimized Moves**: Find the absolute shortest path for near-solved patterns.

---

## Screenshots

### Camera Scanner Before

![Camera Scanner Before](./screenshots/cameraInputBefore.png)

### Camera Scanner After

![Camera Scanner After](./screenshots/cameraInputAfter.png)

### Manual Input Before

![Manual Input Before](./screenshots/manualInputBefore.png)

### Manual Input After

![Manual Input After](./screenshots/manualInputAfter.png)
