import { useState } from "react"
import ColorPalette from "./ColorPalette"
import Cube3DInput from "./Cube3DInput"
import SolutionPanel from "./SolutionPanel"
import CameraScanner from "./CameraScanner"
import { createInitialCube } from "../data/cubeData"
import { validateCube } from "../utils/validateCube"
import { solveCube } from "../utils/solver"
import { trimExtraMoves } from "../utils/cubeMoves"

const FACE_LABELS = {
  white: "Up",
  yellow: "Down",
  green: "Front",
  blue: "Back",
  red: "Right",
  orange: "Left",
}

const COLOR_TO_FACE = {
  white: "U",
  yellow: "D",
  green: "F",
  blue: "B",
  red: "R",
  orange: "L",
}

function ManualInput() {
  const [mode, setMode] = useState("camera")
  const [selectedColor, setSelectedColor] = useState(null)

  // Manual Mode States
  const [manualCube, setManualCube] = useState(createInitialCube)
  const [manualHistory, setManualHistory] = useState([])
  const [manualSolution, setManualSolution] = useState(null)
  const [manualCurrentStep, setManualCurrentStep] = useState(0)
  const [manualIsSolving, setManualIsSolving] = useState(false)
  const [manualSolverError, setManualSolverError] = useState("")

  // Camera Mode States
  const [cameraCube, setCameraCube] = useState(createInitialCube)
  const [cameraHistory, setCameraHistory] = useState([])
  const [cameraScannedFaces, setCameraScannedFaces] = useState([])
  const [cameraSolution, setCameraSolution] = useState(null)
  const [cameraCurrentStep, setCameraCurrentStep] = useState(0)
  const [cameraIsSolving, setCameraIsSolving] = useState(false)
  const [cameraSolverError, setCameraSolverError] = useState("")
  const [cameraSelectedFace, setCameraSelectedFace] = useState("F")
  const [cameraTargetFace, setCameraTargetFace] = useState("F")
  const [focusedFace, setFocusedFace] = useState("F")
  const [manualTargetFace, setManualTargetFace] = useState(null)

  const isManual = mode === "manual"

  // Active getters based on mode
  const cube = isManual ? manualCube : cameraCube
  const cubeHistory = isManual ? manualHistory : cameraHistory
  const scannedFaces = isManual ? [] : cameraScannedFaces
  const solution = isManual ? manualSolution : cameraSolution
  const currentStep = isManual ? manualCurrentStep : cameraCurrentStep
  const isSolving = isManual ? manualIsSolving : cameraIsSolving
  const solverError = isManual ? manualSolverError : cameraSolverError

  // Active setters based on mode
  const setCube = isManual ? setManualCube : setCameraCube
  const setCubeHistory = isManual ? setManualHistory : setCameraHistory
  const setScannedFaces = isManual ? () => {} : setCameraScannedFaces
  const setSolution = isManual ? setManualSolution : setCameraSolution
  const setCurrentStep = isManual ? setManualCurrentStep : setCameraCurrentStep
  const setIsSolving = isManual ? setManualIsSolving : setCameraIsSolving
  const setSolverError = isManual ? setManualSolverError : setCameraSolverError

  const validation = validateCube(cube)

  const clearSolverMessages = () => {
    setSolverError("")
  }

  const handleStickerClick = (faceKey, stickerIndex) => {
    if (stickerIndex === 4) return
    if (!selectedColor) return

    setCube((prevCube) => {
      const oldColor = prevCube[faceKey][stickerIndex]

      if (oldColor === selectedColor) {
        return prevCube
      }

      setCubeHistory((prevHistory) => [...prevHistory, prevCube])

      return {
        ...prevCube,
        [faceKey]: prevCube[faceKey].map((color, index) =>
          index === stickerIndex ? selectedColor : color
        ),
      }
    })

    setSolution(null)
    setCurrentStep(0)
    clearSolverMessages()
  }

  const handleCameraFaceSelect = (faceKey, isAuto = false) => {
    setCameraSelectedFace(faceKey)
    if (!isAuto) {
      setFocusedFace(faceKey)
      setCameraTargetFace(faceKey)
    }
  }

  const handleFaceScanned = (faceKey, colors) => {
    setCube((prevCube) => {
      setCubeHistory((prevHistory) => [...prevHistory, prevCube])

      return {
        ...prevCube,
        [faceKey]: colors,
      }
    })

    setScannedFaces((prev) => {
      if (!prev.includes(faceKey)) {
        return [...prev, faceKey]
      }
      return prev
    })

    setFocusedFace(faceKey)
    setCameraTargetFace(faceKey)

    setSolution(null)
    setCurrentStep(0)
    clearSolverMessages()
  }

  const undoLastPaint = () => {
    if (cubeHistory.length === 0) return

    const previousCube = cubeHistory[cubeHistory.length - 1]

    setCube(previousCube)
    setCubeHistory((prevHistory) => prevHistory.slice(0, -1))
    setSolution(null)
    setCurrentStep(0)
    clearSolverMessages()
  }

  const resetCube = () => {
    setCube(createInitialCube())
    setCubeHistory([])
    setScannedFaces([])
    setSelectedColor(null)
    setSolution(null)
    setCurrentStep(0)
    setIsSolving(false)
    clearSolverMessages()
    setCameraSelectedFace("F")
    setFocusedFace("F")
    setCameraTargetFace("F")
  }

  const resetSolution = () => {
    setSolution(null)
    setCurrentStep(0)
    clearSolverMessages()
  }

  const rotateFace = (faceKey, direction) => {
    setCube((prevCube) => {
      setCubeHistory((prevHistory) => [...prevHistory, prevCube])

      const arr = prevCube[faceKey]
      let newArr
      if (direction === "clockwise" || direction === "right") {
        newArr = [
          arr[6], arr[3], arr[0],
          arr[7], arr[4], arr[1],
          arr[8], arr[5], arr[2]
        ]
      } else {
        newArr = [
          arr[2], arr[5], arr[8],
          arr[1], arr[4], arr[7],
          arr[0], arr[3], arr[6]
        ]
      }

      return {
        ...prevCube,
        [faceKey]: newArr,
      }
    })

    setSolution(null)
    setCurrentStep(0)
    clearSolverMessages()
  }

  const handleSolveClick = async () => {
    if (isSolving) return

    setSolution(null)
    setCurrentStep(0)
    setSolverError("")

    if (!validation.isValid) {
      const countStrings = Object.entries(validation.counts)
        .map(([color, count]) => `${color.charAt(0).toUpperCase() + color.slice(1)}: ${count}/9`)
        .join(", ")
      setSolverError(
        `Sticker color counts are incorrect. A valid Rubik's Cube must have exactly 9 stickers of each color. Currently, your cube has: ${countStrings}. Tip: You can switch to the 'Manual Input' tab to easily correct any incorrect stickers on the 3D preview, or rescan the incorrect faces.`
      )
      return
    }

    setIsSolving(true)

    try {
      const result = await solveCube(cube)

      if (!result.success) {
        setSolverError(
          result.error
            ? `Solver failed: ${result.error}. Ensure that your cube faces are aligned in the correct orientation (refer to the Face Orientation Guide) and that all sticker colors are scanned/painted correctly.`
            : "Could not solve this cube. Possible reasons: wrong face orientation, incorrect sticker colors, or physically impossible cube state."
        )
        return
      }

      const trimmedMoves = trimExtraMoves(cube, result.moves)

      if (trimmedMoves.length === 0) {
        setSolution(null)
        setCurrentStep(0)
        return
      }

      setSolution({
        ...result,
        moves: trimmedMoves,
      })
      setCurrentStep(0)
    } catch (error) {
      console.error(error)
      setSolverError("Solver crashed. Please check the cube input.")
    } finally {
      setIsSolving(false)
    }
  }

  const activeFocusedFace = focusedFace

  const rightSidebar = (captureButton = null) => (
    <section className="space-y-6 xl:sticky xl:top-6 w-full">
      {solution ? (
        <div className="flex flex-col gap-4">
          <SolutionPanel
            solution={solution}
            currentStep={currentStep}
            setCurrentStep={setCurrentStep}
            resetSolution={resetSolution}
            inputCube={cube}
            mode={mode}
          />
          {captureButton}
        </div>
      ) : mode === "manual" ? (
        <div className="bg-[#1f2937] border border-white/10 rounded-3xl p-6 min-h-150 flex items-center justify-center">
          <div className="text-center max-w-sm">
            <p className="text-cyan-400 font-semibold mb-2 text-sm">
              Live Solution Cube
            </p>

            <h3 className="text-3xl font-extrabold mb-3 text-white">
              Solve preview will appear here
            </h3>

            <p className="text-gray-400 text-sm leading-relaxed">
              Paint your cube on the left, then click Solve Cube. The
              step-by-step live cube will stay here on the right.
            </p>
          </div>
        </div>
      ) : (
        <div className="flex flex-col gap-4">
          <div className="bg-[#1f2937] border border-white/10 rounded-3xl p-6 flex flex-col gap-4">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <div className="text-start">
                <p className="text-cyan-400 font-semibold text-sm">
                  Live Solution Cube
                </p>

                <h3 className="text-2xl font-extrabold mt-1">
                  Live preview of your state
                </h3>
              </div>

              <div className="flex gap-2 shrink-0">
                <button
                  onClick={() => rotateFace(activeFocusedFace, "counter-clockwise")}
                  className="px-3.5 py-1.5 rounded-xl border border-white/20 bg-[#111827]/40 text-xs font-bold text-gray-200 hover:text-white hover:bg-white/10 hover:border-cyan-400 transition cursor-pointer flex items-center gap-1.5 shadow-md"
                >
                  Rotate Left ↺
                </button>
                <button
                  onClick={() => rotateFace(activeFocusedFace, "clockwise")}
                  className="px-3.5 py-1.5 rounded-xl border border-white/20 bg-[#111827]/40 text-xs font-bold text-gray-200 hover:text-white hover:bg-white/10 hover:border-cyan-400 transition cursor-pointer flex items-center gap-1.5 shadow-md"
                >
                  Rotate Right ↻
                </button>
              </div>
            </div>



            <Cube3DInput
              cube={cube}
              readOnly={true}
              heightClass="h-[400px]"
              scannedFaces={scannedFaces}
              targetFace={mode === "camera" ? cameraTargetFace : null}
              onClosestFaceChange={(f) => {
                setFocusedFace(f)
                if (mode === "camera") {
                  setCameraTargetFace(null)
                }
              }}
            />
          </div>

          {captureButton}
        </div>
      )}
    </section>
  )

  return (
    <section className="min-h-screen px-6 py-6">
      <div className="max-w-[1800px] mx-auto">
        <header className="mb-8 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div>
              <h1 className="text-3xl font-black tracking-tight">
                Cube<span className="text-cyan-400">Path</span>
              </h1>

              <p className="text-sm text-gray-400">
                3D Rubik&apos;s Cube Solver
              </p>
            </div>
          </div>
        </header>

        <div className="mb-6 flex flex-col xl:flex-row xl:items-end xl:justify-between gap-5">
          <div>
            <p className="text-cyan-400 font-semibold mb-2">
              {mode === "manual" ? "Manual Input Mode" : "Camera Scan Mode"}
            </p>

            <h2 className="text-4xl xl:text-5xl font-extrabold">
              {mode === "manual"
                ? "Paint Your Cube in 3D"
                : "Scan Your Cube Face"}
            </h2>

            <p className="text-gray-400 mt-3 max-w-4xl">
              {mode === "manual"
                ? "Select a color, rotate the cube, click stickers, and solve from your exact cube state."
                : "Choose a face, align it inside the scan box, and the detected colors will be added to your 3D cube."}
            </p>
          </div>

          <div className="flex flex-wrap gap-3">
            <button
              onClick={() => setMode("camera")}
              className={`px-5 py-3 rounded-xl font-semibold transition ${
                mode === "camera"
                  ? "bg-cyan-400 text-gray-950"
                  : "border border-white/20 hover:border-cyan-400 hover:text-cyan-400"
              }`}
            >
              Camera Scan
            </button>

            <button
              onClick={() => setMode("manual")}
              className={`px-5 py-3 rounded-xl font-semibold transition ${
                mode === "manual"
                  ? "bg-cyan-400 text-gray-950"
                  : "border border-white/20 hover:border-cyan-400 hover:text-cyan-400"
              }`}
            >
              Manual Input
            </button>

            <button
              onClick={resetCube}
              className="border border-white/20 px-5 py-3 rounded-xl hover:border-red-400 hover:text-red-400 transition"
            >
              Reset Cube
            </button>

            <button
              onClick={handleSolveClick}
              disabled={isSolving}
              className={`px-6 py-3 rounded-xl font-semibold transition ${
                !isSolving
                  ? "bg-cyan-400 text-gray-950 hover:bg-cyan-300"
                  : "bg-gray-700 text-gray-400 cursor-not-allowed"
              }`}
            >
              {isSolving ? "Solving..." : "Solve Cube"}
            </button>
          </div>
        </div>

        {solverError && (
          <div className="mb-5 rounded-2xl border border-red-400/30 bg-red-500/10 p-4">
            <h3 className="text-red-400 font-bold">Solver Error ❌</h3>
            <p className="text-gray-300 mt-1">{solverError}</p>
          </div>
        )}

        {mode === "camera" ? (
          <CameraScanner
            onBack={() => setMode("manual")}
            onFaceScanned={handleFaceScanned}
            scannedFaces={scannedFaces}
            rightSidebar={rightSidebar}
            selectedFace={cameraSelectedFace}
            setSelectedFace={handleCameraFaceSelect}
            validation={validation}
            setMode={setMode}
          />
        ) : (
          <div className="grid 2xl:grid-cols-[280px_1fr_1fr] xl:grid-cols-[260px_1fr_1fr] gap-6 items-start">
            <aside className="xl:sticky xl:top-6 space-y-5">
              <ColorPalette
                selectedColor={selectedColor}
                setSelectedColor={setSelectedColor}
              />

              <div className="bg-[#1f2937] border border-white/10 rounded-2xl p-5">
                <h3 className="text-lg font-bold mb-3">Color Count</h3>

                <div className="space-y-1.5 text-sm">
                  {Object.entries(validation.counts).map(([color, count]) => {
                    const label = FACE_LABELS[color] || ""
                    const faceLetter = COLOR_TO_FACE[color]
                    const isSelected = focusedFace === faceLetter
                    return (
                      <div
                        key={color}
                        onClick={() => {
                          setFocusedFace(faceLetter)
                          setManualTargetFace(faceLetter)
                        }}
                        className={`flex justify-between items-center p-2 rounded-xl border transition-all duration-200 cursor-pointer select-none ${
                          isSelected
                            ? "bg-cyan-500/10 border-cyan-400/40 text-cyan-400 shadow-sm font-semibold"
                            : "bg-transparent border-transparent text-gray-300 hover:bg-white/5 hover:border-white/10"
                        }`}
                      >
                        <div className="flex items-center gap-2">
                          <span
                            className="w-3 h-3 rounded-full border border-white/10 shadow-inner shrink-0"
                            style={{ backgroundColor: color }}
                          />
                          <span>
                            <span className="capitalize">{color}</span>
                            {label && (
                              <span className={isSelected ? "text-cyan-300/80 text-xs ml-1 font-normal" : "text-gray-400 text-xs ml-1 font-normal"}>
                                ({label} - {faceLetter})
                              </span>
                            )}
                          </span>
                        </div>

                        <span
                          className={
                            count === 9 ? "text-green-400 font-semibold" : "text-yellow-400 font-semibold"
                          }
                        >
                          {count}/9
                        </span>
                      </div>
                    )
                  })}
                </div>

                <div className="mt-4 pt-4 border-t border-white/10">
                  <p
                    className={`text-sm font-semibold ${
                      validation.isValid ? "text-green-400" : "text-red-400"
                    }`}
                  >
                    Status:{" "}
                    {validation.isValid ? "Ready to solve" : "Needs fixing"}
                  </p>
                </div>
              </div>

              <div className="bg-[#1f2937] border border-white/10 rounded-2xl p-5">
                <h3 className="text-cyan-400 font-bold text-lg">Controls</h3>

                <ul className="mt-3 space-y-2 text-sm text-gray-300">
                  <li>• Drag to rotate cube</li>
                  <li>• Scroll to zoom within limit</li>
                  <li>• Click sticker to paint</li>
                  <li>• Center stickers are locked</li>
                  <li>• Use Previous to undo paint</li>
                </ul>
              </div>
            </aside>

            <main className="space-y-6">
              <div className="bg-[#1f2937] border border-white/10 rounded-3xl p-5">
                <div className="flex items-center justify-between gap-4 mb-4">
                  <div>
                    <p className="text-cyan-400 font-semibold">
                      3D Cube Input
                    </p>

                    <h3 className="text-2xl font-extrabold">
                      Rotate and paint stickers
                    </h3>
                  </div>

                  <div className="flex flex-col items-end gap-2">
                    <div className="flex items-center gap-3">
                      <p className="text-sm text-gray-400">
                        {selectedColor ? (
                          <>
                            Selected:{" "}
                            <span className="capitalize text-cyan-400 font-semibold">
                              {selectedColor}
                            </span>
                          </>
                        ) : (
                          "Choose a color first"
                        )}
                      </p>

                      <button
                        onClick={undoLastPaint}
                        disabled={cubeHistory.length === 0}
                        className={`px-4 py-2 rounded-xl text-sm font-semibold transition ${
                          cubeHistory.length === 0
                            ? "bg-gray-700 text-gray-500 cursor-not-allowed"
                            : "bg-white/10 text-white hover:bg-white/20"
                        }`}
                      >
                        Previous
                      </button>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => rotateFace(focusedFace, "counter-clockwise")}
                        className="px-3 py-1 rounded-xl bg-[#2a3544] hover:bg-[#374556] border border-white/10 text-white font-bold text-xs transition cursor-pointer select-none flex items-center justify-center gap-1 shadow-sm"
                      >
                        Rotate Left ↺
                      </button>
                      <button
                        onClick={() => rotateFace(focusedFace, "clockwise")}
                        className="px-3 py-1 rounded-xl bg-[#2a3544] hover:bg-[#374556] border border-white/10 text-white font-bold text-xs transition cursor-pointer select-none flex items-center justify-center gap-1 shadow-sm"
                      >
                        Rotate Right ↻
                      </button>
                    </div>
                  </div>
                </div>

                <Cube3DInput
                  cube={cube}
                  onStickerClick={handleStickerClick}
                  heightClass="h-[480px]"
                  scannedFaces={scannedFaces}
                  onCubeDrag={() => setSelectedColor(null)}
                  targetFace={manualTargetFace}
                  onClosestFaceChange={(f) => {
                    setFocusedFace(f)
                    setManualTargetFace(null)
                  }}
                />
              </div>
            </main>

            {rightSidebar()}
          </div>
        )}
      </div>
    </section>
  )
}

export default ManualInput