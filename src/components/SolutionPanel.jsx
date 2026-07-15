import { useCallback, useEffect, useMemo, useState } from "react"
import Cube3DInput from "./Cube3DInput"
import { getMoveDescription } from "../utils/solver"
import { getCubeAfterMoves } from "../utils/cubeMoves"

const TURN_DURATION = 900
const AUTO_DELAY = 2000

function SolutionPanel({
  solution,
  currentStep,
  setCurrentStep,
  resetSolution,
  inputCube,
  mode = "manual",
}) {
  const [isTurning, setIsTurning] = useState(false)
  const [turnProgress, setTurnProgress] = useState(0)
  const [turningMove, setTurningMove] = useState(null)
  const [isAutoPlaying, setIsAutoPlaying] = useState(false)

  const totalMoves = solution?.moves?.length || 0
  const isSolved = solution ? currentStep >= totalMoves : false
  const currentMove = solution && !isSolved ? solution.moves[currentStep] : null

  const displayCube = useMemo(() => {
    if (!solution || !inputCube) return inputCube

    return getCubeAfterMoves(inputCube, solution.moves, currentStep)
  }, [inputCube, solution, currentStep])

  const applyNextMove = useCallback(() => {
    if (!solution) return
    if (currentStep >= solution.moves.length) return
    if (isTurning) return

    const moveToAnimate = solution.moves[currentStep]

    setIsTurning(true)
    setTurningMove(moveToAnimate)
    setTurnProgress(0)

    const startTime = performance.now()

    const animate = (time) => {
      const elapsed = time - startTime
      const rawProgress = Math.min(elapsed / TURN_DURATION, 1)

      const easedProgress =
        rawProgress < 0.5
          ? 2 * rawProgress * rawProgress
          : 1 - Math.pow(-2 * rawProgress + 2, 2) / 2

      setTurnProgress(easedProgress)

      if (rawProgress < 1) {
        requestAnimationFrame(animate)
      } else {
        const nextStep = currentStep + 1

        setCurrentStep(nextStep)
        setTurnProgress(0)
        setTurningMove(null)
        setIsTurning(false)

        if (nextStep >= solution.moves.length) {
          setIsAutoPlaying(false)
        }
      }
    }

    requestAnimationFrame(animate)
  }, [solution, currentStep, isTurning, setCurrentStep])

  useEffect(() => {
    if (!solution) return
    if (!isAutoPlaying) return
    if (isSolved) return
    if (isTurning) return

    const timer = setTimeout(() => {
      applyNextMove()
    }, AUTO_DELAY)

    return () => {
      clearTimeout(timer)
    }
  }, [solution, isAutoPlaying, isSolved, isTurning, applyNextMove])

  if (!solution) {
    return null
  }

  const goToPreviousMove = () => {
    if (isTurning) return

    setIsAutoPlaying(false)

    if (currentStep > 0) {
      setCurrentStep(currentStep - 1)
    }
  }

  const jumpToStep = (step) => {
    if (isTurning) return

    setIsAutoPlaying(false)
    setCurrentStep(step)
  }

  const handleClearSolution = () => {
    if (isTurning) return

    setIsAutoPlaying(false)
    resetSolution()
  }

  const toggleAutoPlay = () => {
    if (isSolved) return
    if (isTurning) return

    setIsAutoPlaying((prev) => !prev)
  }

  const isCamera = mode === "camera"
  const containerMinHeight = isCamera ? "min-h-[400px]" : "min-h-[600px]"
  const cubeHeightClass = isCamera ? "h-[400px]" : "h-[480px]"

  return (
    <div className={`bg-[#1f2937] border border-white/10 rounded-3xl p-5 ${containerMinHeight} flex flex-col gap-4`}>
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-cyan-400 font-semibold text-sm">
            Live Solution Cube
          </p>

          <h3 className="text-2xl font-extrabold">
            {currentStep === 0
              ? "Start state"
              : isSolved
              ? "Cube solved"
              : `After ${currentStep} move${currentStep > 1 ? "s" : ""}`}
          </h3>

          <p className="text-gray-400 text-sm mt-1">
            Use Apply Next Move or Auto Move to solve step by step.
          </p>
        </div>

        <div className="flex flex-col items-end gap-3">
          <button
            onClick={handleClearSolution}
            disabled={isTurning}
            className={`border border-white/20 px-4 py-2 rounded-xl text-sm transition ${
              isTurning
                ? "text-gray-500 cursor-not-allowed"
                : "hover:border-red-400 hover:text-red-400"
            }`}
          >
            Clear
          </button>

          <button
            onClick={toggleAutoPlay}
            disabled={isSolved || isTurning}
            className={`px-4 py-2 rounded-xl text-sm font-semibold transition ${
              isSolved || isTurning
                ? "bg-gray-700 text-gray-400 cursor-not-allowed"
                : isAutoPlaying
                ? "bg-red-400 text-gray-950 hover:bg-red-300"
                : "bg-green-400 text-gray-950 hover:bg-green-300"
            }`}
          >
            {isAutoPlaying ? "Pause Auto" : "Auto Move"}
          </button>
        </div>
      </div>

      <Cube3DInput
        cube={displayCube}
        readOnly={true}
        turningMove={turningMove}
        turnProgress={turnProgress}
        heightClass={cubeHeightClass}
        forceFrontView={true}
      />

      <div className="bg-gray-950/40 border border-white/10 rounded-2xl p-4">
        {isSolved ? (
          <div>
            <h4 className="text-xl font-bold text-green-400">
              Cube solved ✅
            </h4>

            <p className="text-gray-400 text-sm mt-1">
              You have applied all moves in the solution.
            </p>
          </div>
        ) : (
          <div className="flex items-center gap-4">
            <div
              className={`w-20 h-20 shrink-0 rounded-2xl flex items-center justify-center text-4xl font-black transition-all ${
                isTurning
                  ? "bg-green-400 text-gray-950 scale-110"
                  : "bg-cyan-400 text-gray-950 scale-100"
              }`}
            >
              {currentMove}
            </div>

            <div>
              <p className="text-gray-400 text-sm">Next move</p>

              <h4 className="text-2xl font-bold">
                {isTurning ? `Turning ${currentMove}...` : currentMove}
              </h4>

              <p className="text-gray-400 text-sm mt-1">
                {getMoveDescription(currentMove)}
              </p>
            </div>
          </div>
        )}
      </div>

      <div className="flex flex-wrap gap-3">
        <button
          onClick={goToPreviousMove}
          disabled={currentStep === 0 || isTurning}
          className={`px-4 py-2 rounded-xl font-semibold transition ${
            currentStep === 0 || isTurning
              ? "bg-gray-700 text-gray-400 cursor-not-allowed"
              : "bg-white/10 hover:bg-white/20"
          }`}
        >
          Previous
        </button>

        <button
          onClick={applyNextMove}
          disabled={isSolved || isTurning || isAutoPlaying}
          className={`px-5 py-2 rounded-xl font-semibold transition ${
            isSolved || isTurning || isAutoPlaying
              ? "bg-gray-700 text-gray-400 cursor-not-allowed"
              : "bg-cyan-400 text-gray-950 hover:bg-cyan-300"
          }`}
        >
          {isTurning ? "Turning..." : isSolved ? "Solved" : "Apply Next Move"}
        </button>
      </div>

      <div>
        <div className="flex items-center justify-between gap-3 mb-2">
          <h4 className="font-bold text-sm">Move Timeline</h4>

          {isAutoPlaying && (
            <p className="text-xs text-green-400 font-semibold">
              Auto solving every 1 sec
            </p>
          )}
        </div>

        <div className="flex flex-wrap gap-2 max-h-23.75 overflow-y-auto pr-1">
          <button
            onClick={() => jumpToStep(0)}
            disabled={isTurning}
            className={`px-3 py-2 rounded-xl text-sm font-bold transition ${
              currentStep === 0
                ? "bg-cyan-400 text-gray-950"
                : "bg-white/10 text-gray-300 hover:bg-white/20"
            } ${isTurning ? "cursor-not-allowed opacity-50" : ""}`}
          >
            Start
          </button>

          {solution.moves.map((move, index) => {
            const appliedCount = index + 1

            return (
              <button
                key={`${move}-${index}`}
                onClick={() => jumpToStep(appliedCount)}
                disabled={isTurning}
                className={`px-3 py-2 rounded-xl text-sm font-bold transition ${
                  currentStep === appliedCount
                    ? "bg-cyan-400 text-gray-950"
                    : currentStep > appliedCount
                    ? "bg-green-500/20 text-green-300"
                    : "bg-white/10 text-gray-300 hover:bg-white/20"
                } ${isTurning ? "cursor-not-allowed opacity-50" : ""}`}
              >
                {appliedCount}. {move}
              </button>
            )
          })}
        </div>
      </div>
    </div>
  )
}

export default SolutionPanel