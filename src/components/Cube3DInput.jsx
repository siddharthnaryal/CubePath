import { Canvas, useFrame, useThree } from "@react-three/fiber"
import { OrbitControls } from "@react-three/drei"
import { useRef, useEffect } from "react"
import * as THREE from "three"

const COLOR_HEX = {
  white: "#f5f5f5",
  yellow: "#facc15",
  red: "#ef4444",
  orange: "#f97316",
  blue: "#3b82f6",
  green: "#22c55e",
}

function getStickerTransform(faceKey, index) {
  const row = Math.floor(index / 3)
  const col = index % 3

  const gap = 1.04
  const x = (col - 1) * gap
  const y = (1 - row) * gap
  const offset = 1.56

  switch (faceKey) {
    case "F":
      return {
        position: [x, y, offset],
        rotation: [0, 0, 0],
      }

    case "B":
      return {
        position: [-x, y, -offset],
        rotation: [0, Math.PI, 0],
      }

    case "R":
      return {
        position: [offset, y, -x],
        rotation: [0, Math.PI / 2, 0],
      }

    case "L":
      return {
        position: [-offset, y, x],
        rotation: [0, -Math.PI / 2, 0],
      }

    case "U":
      return {
        position: [x, offset, -y],
        rotation: [-Math.PI / 2, 0, 0],
      }

    case "D":
      return {
        position: [x, -offset, y],
        rotation: [Math.PI / 2, 0, 0],
      }

    default:
      return {
        position: [0, 0, 0],
        rotation: [0, 0, 0],
      }
  }
}

function isStickerInMovingLayer(faceKey, index, move) {
  if (!move) return false

  const face = move[0]

  if (faceKey === face) return true

  const topRow = [0, 1, 2]
  const bottomRow = [6, 7, 8]
  const leftCol = [0, 3, 6]
  const rightCol = [2, 5, 8]

  if (face === "U") {
    return (
      (faceKey === "F" && topRow.includes(index)) ||
      (faceKey === "R" && topRow.includes(index)) ||
      (faceKey === "B" && topRow.includes(index)) ||
      (faceKey === "L" && topRow.includes(index))
    )
  }

  if (face === "D") {
    return (
      (faceKey === "F" && bottomRow.includes(index)) ||
      (faceKey === "R" && bottomRow.includes(index)) ||
      (faceKey === "B" && bottomRow.includes(index)) ||
      (faceKey === "L" && bottomRow.includes(index))
    )
  }

  if (face === "F") {
    return (
      (faceKey === "U" && bottomRow.includes(index)) ||
      (faceKey === "R" && leftCol.includes(index)) ||
      (faceKey === "D" && topRow.includes(index)) ||
      (faceKey === "L" && rightCol.includes(index))
    )
  }

  if (face === "B") {
    return (
      (faceKey === "U" && topRow.includes(index)) ||
      (faceKey === "R" && rightCol.includes(index)) ||
      (faceKey === "D" && bottomRow.includes(index)) ||
      (faceKey === "L" && leftCol.includes(index))
    )
  }

  if (face === "R") {
    return (
      (faceKey === "U" && rightCol.includes(index)) ||
      (faceKey === "F" && rightCol.includes(index)) ||
      (faceKey === "D" && rightCol.includes(index)) ||
      (faceKey === "B" && leftCol.includes(index))
    )
  }

  if (face === "L") {
    return (
      (faceKey === "U" && leftCol.includes(index)) ||
      (faceKey === "F" && leftCol.includes(index)) ||
      (faceKey === "D" && leftCol.includes(index)) ||
      (faceKey === "B" && rightCol.includes(index))
    )
  }

  return false
}

function getMoveRotation(move, progress) {
  if (!move) return [0, 0, 0]

  const face = move[0]
  const modifier = move.slice(1)

  let amount = Math.PI / 2

  if (modifier === "2") {
    amount = Math.PI
  }

  if (modifier === "'") {
    amount *= -1
  }

  const angle = amount * progress

  switch (face) {
    case "U":
      return [0, -angle, 0]

    case "D":
      return [0, angle, 0]

    case "F":
      return [0, 0, -angle]

    case "B":
      return [0, 0, angle]

    case "R":
      return [-angle, 0, 0]

    case "L":
      return [angle, 0, 0]

    default:
      return [0, 0, 0]
  }
}

function StickerMesh({ faceKey, index, color, onStickerClick, readOnly }) {
  const { position, rotation } = getStickerTransform(faceKey, index)
  const isCenter = index === 4

  const handleClick = (event) => {
    event.stopPropagation()

    if (readOnly) return
    if (isCenter) return
    if (!onStickerClick) return

    onStickerClick(faceKey, index)
  }

  return (
    <group position={position} rotation={rotation} onClick={handleClick}>
      {/* Black backing piece */}
      <mesh position={[0, 0, -0.025]}>
        <boxGeometry args={[1.02, 1.02, 0.08]} />

        <meshStandardMaterial
          color="#020617"
          metalness={0.18}
          roughness={0.6}
        />
      </mesh>

      {/* Colored sticker */}
      <mesh position={[0, 0, 0.035]}>
        <boxGeometry args={[0.84, 0.84, 0.035]} />

        <meshStandardMaterial
          color={COLOR_HEX[color] || "#6b7280"}
          metalness={0.08}
          roughness={0.4}
        />
      </mesh>
    </group>
  )
}

function AnimatedSticker({
  faceKey,
  index,
  color,
  onStickerClick,
  readOnly,
  turningMove,
  turnProgress,
}) {
  const groupRef = useRef(null)
  const shouldAnimate = isStickerInMovingLayer(faceKey, index, turningMove)

  useFrame(() => {
    if (!groupRef.current) return

    if (shouldAnimate && turningMove) {
      const [rx, ry, rz] = getMoveRotation(turningMove, turnProgress)

      groupRef.current.rotation.x = rx
      groupRef.current.rotation.y = ry
      groupRef.current.rotation.z = rz
    } else {
      groupRef.current.rotation.x = 0
      groupRef.current.rotation.y = 0
      groupRef.current.rotation.z = 0
    }
  })

  return (
    <group ref={groupRef}>
      <StickerMesh
        faceKey={faceKey}
        index={index}
        color={color}
        onStickerClick={onStickerClick}
        readOnly={readOnly}
      />
    </group>
  )
}

function CameraDirector({ targetFace, onClosestFaceChange }) {
  const { camera } = useThree()
  const controlsRef = useRef()
  const targetPosRef = useRef(new THREE.Vector3(6, 6, 6))
  const isAutoRotatingRef = useRef(false)
  const lastClosestFaceRef = useRef(null)

  useEffect(() => {
    if (!targetFace) return

    const positions = {
      F: [0, 1.2, 7.8],
      B: [0, 1.2, -7.8],
      R: [7.8, 1.2, 0],
      L: [-7.8, 1.2, 0],
      U: [0, 7.8, 1.2],
      D: [0, -7.8, 1.2],
    }

    const pos = positions[targetFace]
    if (pos) {
      targetPosRef.current.set(...pos)
      isAutoRotatingRef.current = true
    }
  }, [targetFace])

  useFrame(() => {
    if (controlsRef.current && targetFace && isAutoRotatingRef.current) {
      const currentPos = camera.position
      const targetPos = targetPosRef.current

      if (currentPos.distanceTo(targetPos) > 0.02) {
        currentPos.lerp(targetPos, 0.1)
        controlsRef.current.update()
      } else {
        currentPos.copy(targetPos)
        controlsRef.current.update()
        isAutoRotatingRef.current = false
      }
    }

    // Determine closest face to camera
    if (onClosestFaceChange && !isAutoRotatingRef.current) {
      const { x, y, z } = camera.position
      const absX = Math.abs(x)
      const absY = Math.abs(y)
      const absZ = Math.abs(z)

      let closest = "F"
      if (absX >= absY && absX >= absZ) {
        closest = x > 0 ? "R" : "L"
      } else if (absY >= absX && absY >= absZ) {
        closest = y > 0 ? "U" : "D"
      } else {
        closest = z > 0 ? "F" : "B"
      }

      if (closest !== lastClosestFaceRef.current) {
        lastClosestFaceRef.current = closest
        setTimeout(() => {
          onClosestFaceChange(closest)
        }, 0)
      }
    }
  })

  return (
    <OrbitControls
      ref={controlsRef}
      enablePan={false}
      enableZoom={true}
      enableRotate={true}
      enableDamping={true}
      dampingFactor={0.08}
      rotateSpeed={0.75}
      zoomSpeed={0.45}
      minDistance={4.5}
      maxDistance={9.5}
      onStart={() => {
        isAutoRotatingRef.current = false
      }}
    />
  )
}

function CubeScene({
  cube,
  onStickerClick,
  readOnly,
  turningMove,
  turnProgress,
  scannedFaces = [],
  targetFace = null,
  onClosestFaceChange,
}) {
  return (
    <>
      <ambientLight intensity={1.2} />
      <directionalLight position={[6, 8, 6]} intensity={1.8} />
      <directionalLight position={[-6, -4, -6]} intensity={0.7} />

      {Object.entries(cube).flatMap(([faceKey, stickers]) =>
        stickers.map((color, index) => (
          <AnimatedSticker
            key={`${faceKey}-${index}`}
            faceKey={faceKey}
            index={index}
            color={color}
            onStickerClick={onStickerClick}
            readOnly={readOnly}
            turningMove={turningMove}
            turnProgress={turnProgress}
            isScanned={scannedFaces?.includes(faceKey)}
          />
        ))
      )}

      <CameraDirector
        targetFace={targetFace}
        onClosestFaceChange={onClosestFaceChange}
      />
    </>
  )
}

function Cube3DInput({
  cube,
  onStickerClick,
  readOnly = false,
  turningMove = null,
  turnProgress = 0,
  heightClass = "h-[520px]",
  scannedFaces = [],
  onCubeDrag,
  targetFace = null,
  onClosestFaceChange,
  forceFrontView = false,
}) {
  const pointerStartRef = useRef(null)

  const handlePointerDown = (e) => {
    pointerStartRef.current = { x: e.clientX, y: e.clientY }
  }

  const handlePointerMove = (e) => {
    if (!pointerStartRef.current) return
    const dx = e.clientX - pointerStartRef.current.x
    const dy = e.clientY - pointerStartRef.current.y
    const distance = Math.hypot(dx, dy)
    
    if (distance > 8) {
      if (onCubeDrag) {
        onCubeDrag()
      }
      pointerStartRef.current = null // Only trigger once per drag gesture
    }
  }

  const handlePointerUp = () => {
    pointerStartRef.current = null
  }

  return (
    <div
      className={`${heightClass} w-full rounded-2xl overflow-hidden bg-[#111827] border border-white/10`}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerLeave={handlePointerUp}
    >
      <Canvas camera={{ position: forceFrontView ? [0, 3.2, 7.1] : [4.8, 4.8, 4.8], fov: 42 }}>
        <CubeScene
          cube={cube}
          onStickerClick={onStickerClick}
          readOnly={readOnly}
          turningMove={turningMove}
          turnProgress={turnProgress}
          scannedFaces={scannedFaces}
          targetFace={targetFace}
          onClosestFaceChange={onClosestFaceChange}
        />
      </Canvas>
    </div>
  )
}

export default Cube3DInput