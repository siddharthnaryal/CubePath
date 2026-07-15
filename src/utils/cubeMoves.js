function cloneCube(cube) {
  return {
    U: [...cube.U],
    R: [...cube.R],
    F: [...cube.F],
    D: [...cube.D],
    L: [...cube.L],
    B: [...cube.B],
  }
}

function rotateFaceClockwise(face) {
  return [
    face[6],
    face[3],
    face[0],
    face[7],
    face[4],
    face[1],
    face[8],
    face[5],
    face[2],
  ]
}

function applyClockwiseMove(cube, face) {
  const next = cloneCube(cube)

  if (face === "U") {
    next.U = rotateFaceClockwise(cube.U)

    const temp = [cube.F[0], cube.F[1], cube.F[2]]

    next.F[0] = cube.R[0]
    next.F[1] = cube.R[1]
    next.F[2] = cube.R[2]

    next.R[0] = cube.B[0]
    next.R[1] = cube.B[1]
    next.R[2] = cube.B[2]

    next.B[0] = cube.L[0]
    next.B[1] = cube.L[1]
    next.B[2] = cube.L[2]

    next.L[0] = temp[0]
    next.L[1] = temp[1]
    next.L[2] = temp[2]
  }

  if (face === "D") {
    next.D = rotateFaceClockwise(cube.D)

    const temp = [cube.F[6], cube.F[7], cube.F[8]]

    next.F[6] = cube.L[6]
    next.F[7] = cube.L[7]
    next.F[8] = cube.L[8]

    next.L[6] = cube.B[6]
    next.L[7] = cube.B[7]
    next.L[8] = cube.B[8]

    next.B[6] = cube.R[6]
    next.B[7] = cube.R[7]
    next.B[8] = cube.R[8]

    next.R[6] = temp[0]
    next.R[7] = temp[1]
    next.R[8] = temp[2]
  }

  if (face === "F") {
    next.F = rotateFaceClockwise(cube.F)

    const temp = [cube.U[6], cube.U[7], cube.U[8]]

    next.U[6] = cube.L[8]
    next.U[7] = cube.L[5]
    next.U[8] = cube.L[2]

    next.L[2] = cube.D[0]
    next.L[5] = cube.D[1]
    next.L[8] = cube.D[2]

    next.D[0] = cube.R[6]
    next.D[1] = cube.R[3]
    next.D[2] = cube.R[0]

    next.R[0] = temp[0]
    next.R[3] = temp[1]
    next.R[6] = temp[2]
  }

  if (face === "B") {
    next.B = rotateFaceClockwise(cube.B)

    const temp = [cube.U[0], cube.U[1], cube.U[2]]

    next.U[0] = cube.R[2]
    next.U[1] = cube.R[5]
    next.U[2] = cube.R[8]

    next.R[2] = cube.D[8]
    next.R[5] = cube.D[7]
    next.R[8] = cube.D[6]

    next.D[6] = cube.L[0]
    next.D[7] = cube.L[3]
    next.D[8] = cube.L[6]

    next.L[0] = temp[2]
    next.L[3] = temp[1]
    next.L[6] = temp[0]
  }

  if (face === "R") {
    next.R = rotateFaceClockwise(cube.R)

    const temp = [cube.U[2], cube.U[5], cube.U[8]]

    next.U[2] = cube.F[2]
    next.U[5] = cube.F[5]
    next.U[8] = cube.F[8]

    next.F[2] = cube.D[2]
    next.F[5] = cube.D[5]
    next.F[8] = cube.D[8]

    next.D[2] = cube.B[6]
    next.D[5] = cube.B[3]
    next.D[8] = cube.B[0]

    next.B[0] = temp[2]
    next.B[3] = temp[1]
    next.B[6] = temp[0]
  }

  if (face === "L") {
    next.L = rotateFaceClockwise(cube.L)

    const temp = [cube.U[0], cube.U[3], cube.U[6]]

    next.U[0] = cube.B[8]
    next.U[3] = cube.B[5]
    next.U[6] = cube.B[2]

    next.B[2] = cube.D[6]
    next.B[5] = cube.D[3]
    next.B[8] = cube.D[0]

    next.D[0] = cube.F[0]
    next.D[3] = cube.F[3]
    next.D[6] = cube.F[6]

    next.F[0] = temp[0]
    next.F[3] = temp[1]
    next.F[6] = temp[2]
  }

  return next
}

export function applyMove(cube, move) {
  const face = move[0]
  const modifier = move.slice(1)

  let turns = 1

  if (modifier === "'") {
    turns = 3
  }

  if (modifier === "2") {
    turns = 2
  }

  let result = cloneCube(cube)

  for (let i = 0; i < turns; i++) {
    result = applyClockwiseMove(result, face)
  }

  return result
}

export function getCubeAfterMoves(startCube, moves, moveCount) {
  let result = cloneCube(startCube)

  for (let i = 0; i < moveCount; i++) {
    result = applyMove(result, moves[i])
  }

  return result
}

export function isCubeSolved(cube) {
  if (!cube) return false
  const faces = ["U", "R", "F", "D", "L", "B"]
  return faces.every((faceKey) => {
    const stickers = cube[faceKey]
    if (!stickers || stickers.length !== 9) return false
    const firstColor = stickers[0]
    return stickers.every((color) => color === firstColor)
  })
}

export function trimExtraMoves(startCube, moves) {
  if (!startCube || !moves || moves.length === 0) return moves
  let current = cloneCube(startCube)
  for (let i = 0; i < moves.length; i++) {
    current = applyMove(current, moves[i])
    if (isCubeSolved(current)) {
      return moves.slice(0, i + 1)
    }
  }
  return moves
}