export function getSolvedCubeString() {
  return "UUUUUUUUURRRRRRRRRFFFFFFFFFDDDDDDDDDLLLLLLLLLBBBBBBBBB"
}

export function convertColorsToSolverString(cube) {
  const centerColorToFaceLetter = {
    [cube.U[4]]: "U",
    [cube.R[4]]: "R",
    [cube.F[4]]: "F",
    [cube.D[4]]: "D",
    [cube.L[4]]: "L",
    [cube.B[4]]: "B",
  }

  const faceOrder = ["U", "R", "F", "D", "L", "B"]

  return faceOrder
    .map((faceKey) =>
      cube[faceKey]
        .map((color) => centerColorToFaceLetter[color])
        .join("")
    )
    .join("")
}

export async function solveCube(cube) {
  const cubeString = convertColorsToSolverString(cube)
  const solvedCubeString = getSolvedCubeString()

  console.log("Cube string sent to backend:", cubeString)

  if (cubeString === solvedCubeString) {
    return {
      success: true,
      moves: [],
      cubeString,
      message: "Cube is already solved.",
      error: null,
    }
  }

  try {
    const response = await fetch("/api/solve", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ cubeString }),
    })

    const data = await response.json()

    if (!data.success) {
      return {
        success: false,
        moves: [],
        cubeString,
        message: null,
        error: data.error || "Solver failed.",
      }
    }

    return {
      success: true,
      moves: data.moves,
      cubeString,
      message: `Solution generated successfully: ${data.moves.length} moves.`,
      error: null,
    }
  } catch {
    return {
      success: false,
      moves: [],
      cubeString,
      message: null,
      error:
        "Could not connect to solver backend. Please check your internet connection.",
    }
  }
}

export function getMoveDescription(move) {
  const descriptions = {
    R: "Turn the right face clockwise.",
    "R'": "Turn the right face counter-clockwise.",
    R2: "Turn the right face twice.",

    L: "Turn the left face clockwise.",
    "L'": "Turn the left face counter-clockwise.",
    L2: "Turn the left face twice.",

    U: "Turn the upper face clockwise.",
    "U'": "Turn the upper face counter-clockwise.",
    U2: "Turn the upper face twice.",

    D: "Turn the down face clockwise.",
    "D'": "Turn the down face counter-clockwise.",
    D2: "Turn the down face twice.",

    F: "Turn the front face clockwise.",
    "F'": "Turn the front face counter-clockwise.",
    F2: "Turn the front face twice.",

    B: "Turn the back face clockwise.",
    "B'": "Turn the back face counter-clockwise.",
    B2: "Turn the back face twice.",
  }

  return descriptions[move] || "Perform this cube move."
}