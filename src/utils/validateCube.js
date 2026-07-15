import { COLORS } from "../data/cubeData"

export function getColorCounts(cube) {
  const counts = {}

  COLORS.forEach((color) => {
    counts[color.name] = 0
  })

  Object.values(cube)
    .flat()
    .forEach((color) => {
      if (counts[color] !== undefined) {
        counts[color] += 1
      }
    })

  return counts
}

export function validateCube(cube) {
  const errors = []
  const counts = getColorCounts(cube)

  Object.entries(counts).forEach(([color, count]) => {
    if (count !== 9) {
      errors.push(`${color} has ${count}/9 stickers`)
    }
  })

  return {
    isValid: errors.length === 0,
    errors,
    counts,
  }
}