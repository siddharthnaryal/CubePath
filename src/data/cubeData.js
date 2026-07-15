export const COLORS = [
  {
    name: "white",
    label: "White",
    className: "bg-white",
  },
  {
    name: "yellow",
    label: "Yellow",
    className: "bg-yellow-400",
  },
  {
    name: "red",
    label: "Red",
    className: "bg-red-500",
  },
  {
    name: "orange",
    label: "Orange",
    className: "bg-orange-500",
  },
  {
    name: "blue",
    label: "Blue",
    className: "bg-blue-500",
  },
  {
    name: "green",
    label: "Green",
    className: "bg-green-500",
  },
]

export const FACE_NAMES = [
  {
    key: "U",
    label: "Up",
    centerColor: "white",
  },
  {
    key: "R",
    label: "Right",
    centerColor: "red",
  },
  {
    key: "F",
    label: "Front",
    centerColor: "green",
  },
  {
    key: "D",
    label: "Down",
    centerColor: "yellow",
  },
  {
    key: "L",
    label: "Left",
    centerColor: "orange",
  },
  {
    key: "B",
    label: "Back",
    centerColor: "blue",
  },
]

export function createInitialCube() {
  const cube = {}

  FACE_NAMES.forEach((face) => {
    cube[face.key] = Array(9).fill(face.centerColor)
  })

  return cube
}