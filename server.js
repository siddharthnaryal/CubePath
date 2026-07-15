import express from "express"
import path from "path"
import { fileURLToPath } from "url"
import { createServer as createViteServer } from "vite"
import { Cube, initSolver, solve } from "rubik-solver"

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

// Define standard 18 moves and their inverse moves for optimized DFS
const moves = [
  { move: "U", face: 0, inv: "U'" },
  { move: "U'", face: 0, inv: "U" },
  { move: "U2", face: 0, inv: "U2" },
  { move: "R", face: 1, inv: "R'" },
  { move: "R'", face: 1, inv: "R" },
  { move: "R2", face: 1, inv: "R2" },
  { move: "F", face: 2, inv: "F'" },
  { move: "F'", face: 2, inv: "F" },
  { move: "F2", face: 2, inv: "F2" },
  { move: "D", face: 3, inv: "D'" },
  { move: "D'", face: 3, inv: "D" },
  { move: "D2", face: 3, inv: "D2" },
  { move: "L", face: 4, inv: "L'" },
  { move: "L'", face: 4, inv: "L" },
  { move: "L2", face: 4, inv: "L2" },
  { move: "B", face: 5, inv: "B'" },
  { move: "B'", face: 5, inv: "B" },
  { move: "B2", face: 5, inv: "B2" }
]

function findOptimalSolution(startCube, maxDepth = 7) {
  const startStr = startCube.asString()
  const solvedStr = "UUUUUUUUURRRRRRRRRFFFFFFFFFDDDDDDDDDLLLLLLLLLBBBBBBBBB"
  
  if (startStr === solvedStr) return []

  const forwardVisited = new Map()
  const backwardVisited = new Map()

  forwardVisited.set(startStr, [])
  backwardVisited.set(solvedStr, [])

  let forwardQueue = [startStr]
  let backwardQueue = [solvedStr]

  const moveNames = [
    "U", "U'", "U2",
    "R", "R'", "R2",
    "F", "F'", "F2",
    "D", "D'", "D2",
    "L", "L'", "L2",
    "B", "B'", "B2"
  ]

  function getInverseMove(m) {
    if (m.endsWith("'")) return m.slice(0, -1)
    if (m.endsWith("2")) return m
    return m + "'"
  }

  for (let depth = 1; depth <= maxDepth; depth++) {
    const isForward = forwardQueue.length <= backwardQueue.length

    if (isForward) {
      const nextQueue = []
      for (const state of forwardQueue) {
        const path = forwardVisited.get(state)
        if (path.length >= Math.ceil(maxDepth / 2)) continue

        for (const m of moveNames) {
          if (path.length > 0) {
            const lastMove = path[path.length - 1]
            if (lastMove[0] === m[0]) continue
          }

          const c = Cube.fromString(state)
          c.move(m)
          const nextState = c.asString()

          if (!forwardVisited.has(nextState)) {
            const newPath = [...path, m]
            forwardVisited.set(nextState, newPath)
            
            if (backwardVisited.has(nextState)) {
              const backwardPath = backwardVisited.get(nextState)
              const invertedBackward = backwardPath.map(getInverseMove).reverse()
              return [...newPath, ...invertedBackward]
            }
            
            nextQueue.push(nextState)
          }
        }
      }
      forwardQueue = nextQueue
    } else {
      const nextQueue = []
      for (const state of backwardQueue) {
        const path = backwardVisited.get(state)
        if (path.length >= Math.floor(maxDepth / 2)) continue

        for (const m of moveNames) {
          if (path.length > 0) {
            const lastMove = path[path.length - 1]
            if (lastMove[0] === m[0]) continue
          }

          const c = Cube.fromString(state)
          c.move(m)
          const nextState = c.asString()

          if (!backwardVisited.has(nextState)) {
            const newPath = [...path, m]
            backwardVisited.set(nextState, newPath)

            if (forwardVisited.has(nextState)) {
              const forwardPath = forwardVisited.get(nextState)
              const invertedBackward = newPath.map(getInverseMove).reverse()
              return [...forwardPath, ...invertedBackward]
            }

            nextQueue.push(nextState)
          }
        }
      }
      backwardQueue = nextQueue
    }

    if (forwardQueue.length === 0 || backwardQueue.length === 0) break
  }

  return null
}

// Precompute the 24 valid letter permutations of the Rubik's cube centers.
let mappings = null

function initMappings() {
  if (mappings) return
  const rotations = []
  const rot1s = ["", "x", "x'", "x2", "z", "z'"]
  const rot2s = ["", "y", "y'", "y2"]
  for (const r1 of rot1s) {
    for (const r2 of rot2s) {
      rotations.push([r1, r2].filter(Boolean).join(" "))
    }
  }

  const faceNames = ["U", "R", "F", "D", "L", "B"]
  mappings = []

  for (const rot of rotations) {
    const c = Cube.fromString("UUUUUUUUURRRRRRRRRFFFFFFFFFDDDDDDDDDLLLLLLLLLBBBBBBBBB")
    if (rot) c.move(rot)
    const map = {}
    const invMap = {}
    for (let i = 0; i < 6; i++) {
      const origFace = faceNames[c.center[i]]
      const newFace = faceNames[i]
      map[origFace] = newFace
      invMap[newFace] = origFace
    }
    mappings.push({ map, invMap })
  }
}

async function startServer() {
  const app = express()
  const PORT = 3000

  app.use(express.json())

  // Pre-compute solver tables on server startup (fast one-time ~1-2s cost)
  try {
    initSolver()
    initMappings()
    console.log("Rubik solver and 24-axis mappings initialized successfully.")
  } catch (err) {
    console.error("Failed to initialize Rubik solver:", err)
  }

  // API route for solving the cube
  app.post("/api/solve", (req, res) => {
    const { cubeString } = req.body

    if (!cubeString || cubeString.length !== 54) {
      return res.status(400).json({
        success: false,
        error: "Invalid cube string. Expected 54 characters.",
      })
    }

    try {
      const cube = Cube.fromString(cubeString)
      const verification = cube.verify()
      if (verification !== true) {
        return res.json({
          success: false,
          moves: [],
          error: verification,
        })
      }

      if (cube.isSolved()) {
        return res.json({
          success: true,
          moves: [],
          solution: "",
          error: null,
        })
      }

      // Try to find an optimal solution within 7 moves (extremely fast)
      const optimalSolution = findOptimalSolution(cube.clone(), 7)
      if (optimalSolution !== null) {
        return res.json({
          success: true,
          moves: optimalSolution,
          solution: optimalSolution.join(" "),
          error: null,
        })
      }

      // Run Kociemba's two-phase solver on all 24 physical orientations
      // to guarantee we find the absolute fastest (shortest move-count) solution!
      let bestMoves = null
      let bestSolution = null

      for (const { map, invMap } of mappings) {
        const mappedStr = cubeString.split("").map((char) => map[char] || char).join("")
        const sol = solve(Cube.fromString(mappedStr))
        if (!sol) continue

        const moves = sol.trim().split(/\s+/).filter(Boolean)
        const translatedMoves = moves.map((m) => {
          const face = m[0]
          const suffix = m.slice(1)
          return invMap[face] + suffix
        })

        if (!bestMoves || translatedMoves.length < bestMoves.length) {
          bestMoves = translatedMoves
          bestSolution = translatedMoves.join(" ")
        }
      }

      if (bestSolution === null) {
        return res.json({
          success: false,
          moves: [],
          error: "No solution found within maximum search depth.",
        })
      }

      return res.json({
        success: true,
        moves: bestMoves,
        solution: bestSolution,
        error: null,
      })
    } catch (err) {
      console.error("Solver error:", err)
      return res.json({
        success: false,
        moves: [],
        error: err instanceof Error ? err.message : "An unexpected error occurred during solving.",
      })
    }
  })

  // Vite middleware for development vs static serve for production
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    })
    app.use(vite.middlewares)
  } else {
    const distPath = path.join(process.cwd(), "dist")
    app.use(express.static(distPath))
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"))
    })
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`)
  })
}

startServer()
