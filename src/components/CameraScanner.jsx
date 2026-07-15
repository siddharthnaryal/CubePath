import { useCallback, useEffect, useRef, useState } from "react"

const FACE_OPTIONS = [
  { key: "F", label: "Front", colorHex: "#22c55e", colorName: "Green" },
  { key: "B", label: "Back", colorHex: "#3b82f6", colorName: "Blue" },
  { key: "U", label: "Up", colorHex: "#f8fafc", colorName: "White" },
  { key: "D", label: "Down", colorHex: "#facc15", colorName: "Yellow" },
  { key: "L", label: "Left", colorHex: "#f97316", colorName: "Orange" },
  { key: "R", label: "Right", colorHex: "#ef4444", colorName: "Red" },
]

function rgbToHsv(r, g, b) {
  r /= 255
  g /= 255
  b /= 255

  const max = Math.max(r, g, b)
  const min = Math.min(r, g, b)
  const diff = max - min

  let h = 0

  if (diff !== 0) {
    if (max === r) {
      h = 60 * (((g - b) / diff) % 6)
    } else if (max === g) {
      h = 60 * ((b - r) / diff + 2)
    } else {
      h = 60 * ((r - g) / diff + 4)
    }
  }

  if (h < 0) h += 360

  const s = max === 0 ? 0 : diff / max
  const v = max

  return { h, s, v }
}

function getClosestCubeColor(rgb) {
  const [r, g, b] = rgb
  const { h, s, v } = rgbToHsv(r, g, b)

  // white / grey-ish sticker
  if (s < 0.28 && v > 0.45) {
    return "white"
  }

  // low light fallback
  if (v < 0.18) {
    return "white"
  }

  // For low saturation, default to white to be safe
  if (s < 0.25) {
    return "white"
  }

  // Red vs Orange distinction using both Hue and Green-to-Red ratio
  if (h >= 345 || h < 38) {
    const gToR = g / (r + 1)
    
    if (h >= 9 && h < 38) {
      // Typically orange. If the green channel relative to red is extremely low, it's actually red
      if (gToR < 0.20) {
        return "red"
      }
      return "orange"
    } else {
      // Typically red. If the green channel is moderately high (meaning it's warmer orange), it's orange
      if (h >= 5 && h < 9 && gToR > 0.30) {
        return "orange"
      }
      return "red"
    }
  }

  if (h >= 38 && h < 85) {
    return "yellow"
  }

  if (h >= 85 && h < 170) {
    return "green"
  }

  if (h >= 170 && h < 260) {
    return "blue"
  }

  // pinkish/red under bad lighting
  if (h >= 260 && h < 345) {
    return "red"
  }

  return "white"
}

function isCellValidSticker(rgb, color) {
  const [r, g, b] = rgb
  const { h, s, v } = rgbToHsv(r, g, b)

  if (color === "white") {
    // A real white sticker must be bright, have very low saturation, and be color-balanced (not skin-colored)
    // Skin has a strong red bias, so r/b ratio is high.
    const rToB = r / (b + 1)
    
    // If it's too warm/reddish/yellowish, it's probably skin or wood
    if (s > 0.18 && h < 45 && rToB > 1.30) {
      return false // likely skin/warm background classified as white
    }
    
    // White sticker should have decent brightness
    if (v < 0.45) {
      return false // too dark for white
    }
    
    return true
  }

  // For colored stickers, they must have a minimum saturation and brightness to be a real cube tile
  if (color === "red" || color === "orange") {
    return s >= 0.28 && v >= 0.18
  }

  if (color === "yellow") {
    return s >= 0.25 && v >= 0.20
  }

  if (color === "green") {
    return s >= 0.25 && v >= 0.18
  }

  if (color === "blue") {
    return s >= 0.25 && v >= 0.18
  }

  return false
}

function validateCubeFrame(rgbs, colors) {
  // 1. Uniformity/Background Detection
  const avgR = rgbs.reduce((sum, rgb) => sum + rgb[0], 0) / 9
  const avgG = rgbs.reduce((sum, rgb) => sum + rgb[1], 0) / 9
  const avgB = rgbs.reduce((sum, rgb) => sum + rgb[2], 0) / 9

  let totalDev = 0
  let totalV = 0
  for (let i = 0; i < 9; i++) {
    const [r, g, b] = rgbs[i]
    totalDev += Math.abs(r - avgR) + Math.abs(g - avgG) + Math.abs(b - avgB)
    const hsv = rgbToHsv(r, g, b)
    totalV += hsv.v
  }
  const averageDeviation = totalDev / 9
  const avgV = totalV / 9

  // Calculate unique colors mapped
  const uniqueColors = new Set(colors)

  // If the deviation is extremely small, it's a flat uniform background (like a wall, table, or shirt)
  if (averageDeviation < 15.0) {
    return { isValid: false, reason: "Flat uniform surface detected. Please align a real Rubik's Cube." }
  }

  // If all cells are classified as the exact same color name,
  // we perform safety checks to prevent flat backgrounds from being auto-captured.
  if (uniqueColors.size === 1) {
    const singleColor = colors[0]
    // A dim white background/wall is NOT a real white face of a Rubik's Cube
    if (singleColor === "white" && avgV < 0.55) {
      return { isValid: false, reason: "Dim uniform surface detected. Please align a real Rubik's Cube." }
    }
    // General background/shirt rejection for any solid color with lower deviation
    if (averageDeviation < 35.0 && avgV < 0.40) {
      return { isValid: false, reason: "Solid background color detected. Please align a real Rubik's Cube face." }
    }
  }

  // 2. Valid Stickers Count Check
  let validStickersCount = 0
  for (let i = 0; i < 9; i++) {
    if (isCellValidSticker(rgbs[i], colors[i])) {
      validStickersCount++
    }
  }

  if (validStickersCount < 7) {
    return { isValid: false, reason: "Please align the Rubik's Cube face inside the guide box." }
  }

  return { isValid: true }
}

function CameraScanner({
  onFaceScanned,
  scannedFaces = [],
  rightSidebar,
  selectedFace,
  setSelectedFace,
  validation,
  setMode,
}) {
  const videoRef = useRef(null)
  const streamRef = useRef(null)
  const boxRef = useRef(null)

  const [cameraError, setCameraError] = useState("")

  const [isCameraActive, setIsCameraActive] = useState(scannedFaces.length < 6)
  const [isVideoLoading, setIsVideoLoading] = useState(true)
  const [devices, setDevices] = useState([])
  const [selectedDeviceId, setSelectedDeviceId] = useState("")
  const [isMirrored, setIsMirrored] = useState(true)
  const [boxSize, setBoxSize] = useState(360)

  useEffect(() => {
    if (!boxRef.current) return
    const observer = new ResizeObserver((entries) => {
      for (const entry of entries) {
        setBoxSize(entry.contentRect.width)
      }
    })
    observer.observe(boxRef.current)
    return () => observer.disconnect()
  }, [])

  const [autoCaptureEnabled, setAutoCaptureEnabled] = useState(true)
  const lastDetectionsRef = useRef([])
  const lastFaceChangeTimeRef = useRef(0)

  const updateDeviceList = useCallback(async () => {
    try {
      if (navigator.mediaDevices && navigator.mediaDevices.enumerateDevices) {
        const allDevices = await navigator.mediaDevices.enumerateDevices()
        const videoDevices = allDevices.filter((device) => device.kind === "videoinput")
        setDevices(videoDevices)
      }
    } catch (err) {
      console.warn("Could not enumerate devices:", err)
    }
  }, [])

  const openCamera = useCallback(async (deviceId = "") => {
    try {
      setIsVideoLoading(true)
      setCameraError("")

      // Stop any existing stream before initiating a new one
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((track) => track.stop())
        streamRef.current = null
      }

      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        setCameraError(
          "Camera scanning is not supported by your browser or in this environment. Please ensure you are using HTTPS and try opening the app in a new tab."
        )
        return
      }

      const constraints = {
        audio: false,
        video: deviceId
          ? { deviceId: { exact: deviceId } }
          : { facingMode: { ideal: "environment" } }
      }

      let stream
      try {
        stream = await navigator.mediaDevices.getUserMedia(constraints)
      } catch (initialErr) {
        console.warn("Could not start camera with selected settings, retrying with simple fallback:", initialErr)
        const fallbackConstraints = {
          audio: false,
          video: true,
        }
        stream = await navigator.mediaDevices.getUserMedia(fallbackConstraints)
      }

      streamRef.current = stream
      if (videoRef.current) {
        videoRef.current.srcObject = stream
        videoRef.current.play().catch((playErr) => {
          console.warn("Explicit video play failed, relying on autoplay:", playErr)
        })
      }

      const activeTrack = stream.getVideoTracks()[0]
      if (activeTrack) {
        const settings = activeTrack.getSettings()
        if (settings && settings.deviceId) {
          setSelectedDeviceId(settings.deviceId)
        }

        // Auto-detect if it is a rear/environment-facing camera to turn off mirroring
        const label = (activeTrack.label || "").toLowerCase()
        if (
          label.includes("back") ||
          label.includes("environment") ||
          label.includes("rear") ||
          label.includes("main")
        ) {
          setIsMirrored(false)
        } else {
          setIsMirrored(true)
        }
      }

      // Fetch device list in the background to prevent blocking camera start
      updateDeviceList()
    } catch (error) {
      console.error("Camera access failed completely:", error)
      setCameraError(
        "Could not open camera. Please ensure camera permission is allowed and no other app is using it. If you are in a preview iframe, try clicking 'Open in new tab' to grant permissions directly."
      )
    }
  }, [updateDeviceList])

  const handleCameraChange = async (e) => {
    const devId = e.target.value
    setSelectedDeviceId(devId)
    if (isCameraActive) {
      await openCamera(devId)
    }
  }

  const stopCamera = useCallback(() => {
    Promise.resolve().then(() => {
      setIsVideoLoading(true)
    })
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop())
      streamRef.current = null
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null
    }
  }, [])

  useEffect(() => {
    let active = true

    const init = async () => {
      // Delay call to next microtask tick to avoid synchronous setState calls in useEffect body
      await Promise.resolve()
      if (active && isCameraActive) {
        openCamera()
      } else if (active && !isCameraActive) {
        stopCamera()
      }
    }

    init()

    return () => {
      active = false
      stopCamera()
    }
  }, [openCamera, stopCamera, isCameraActive])

  useEffect(() => {
    const handleVisibilityChange = () => {
      if (document.hidden) {
        stopCamera()
      } else {
        if (isCameraActive) {
          openCamera(selectedDeviceId)
        }
      }
    }

    const handlePageUnload = () => {
      stopCamera()
    }

    document.addEventListener("visibilitychange", handleVisibilityChange)
    window.addEventListener("pagehide", handlePageUnload)
    window.addEventListener("beforeunload", handlePageUnload)

    return () => {
      document.removeEventListener("visibilitychange", handleVisibilityChange)
      window.removeEventListener("pagehide", handlePageUnload)
      window.removeEventListener("beforeunload", handlePageUnload)
    }
  }, [openCamera, stopCamera, selectedDeviceId, isCameraActive])

  // Automatically turn off camera when all 6 faces are successfully scanned
  useEffect(() => {
    if (scannedFaces.length === 6) {
      Promise.resolve().then(() => {
        setIsCameraActive(false)
      })
      stopCamera()
    }
  }, [scannedFaces.length, stopCamera])

  // Automatically turn camera back on and clear status messages when cube is reset (scannedFaces becomes empty)
  useEffect(() => {
    if (scannedFaces.length === 0) {
      Promise.resolve().then(() => {
        setIsCameraActive(true)
      })
    }
  }, [scannedFaces.length])



  const sampleBetterColor = useCallback((ctx, x, y, sampleSize) => {
    const imageData = ctx.getImageData(
      x - sampleSize / 2,
      y - sampleSize / 2,
      sampleSize,
      sampleSize
    )

    const pixels = imageData.data
    const validPixels = []

    for (let i = 0; i < pixels.length; i += 4) {
      const r = pixels[i]
      const g = pixels[i + 1]
      const b = pixels[i + 2]

      const { v } = rgbToHsv(r, g, b)

      // ignore very dark border/shadow pixels
      if (v > 0.22) {
        validPixels.push([r, g, b])
      }
    }

    if (validPixels.length === 0) {
      return [255, 255, 255]
    }

    let r = 0
    let g = 0
    let b = 0

    validPixels.forEach((pixel) => {
      r += pixel[0]
      g += pixel[1]
      b += pixel[2]
    })

    return [
      Math.round(r / validPixels.length),
      Math.round(g / validPixels.length),
      Math.round(b / validPixels.length),
    ]
  }, [])

  const handleCaptureFace = useCallback(() => {
    const video = videoRef.current

    if (!video) return

    const videoWidth = video.videoWidth
    const videoHeight = video.videoHeight

    if (!videoWidth || !videoHeight) {
      return
    }

    const outputSize = 600
    const cropSize = Math.min(videoWidth, videoHeight) * 0.64
    const cropX = (videoWidth - cropSize) / 2
    const cropY = (videoHeight - cropSize) / 2

    const canvas = document.createElement("canvas")
    canvas.width = outputSize
    canvas.height = outputSize

    const ctx = canvas.getContext("2d")

    ctx.save()
    if (isMirrored) {
      ctx.translate(outputSize, 0)
      ctx.scale(-1, 1)
    }

    ctx.drawImage(
      video,
      cropX,
      cropY,
      cropSize,
      cropSize,
      0,
      0,
      outputSize,
      outputSize
    )

    ctx.restore()

    const cellSize = outputSize / 3
    const sampleSize = 60
    const colors = []
    const rgbs = []

    for (let row = 0; row < 3; row++) {
      for (let col = 0; col < 3; col++) {
        // Mirror calculation: reversed as per user request to map opposite logic for capturing and showing in 3D preview.
        const sampleCol = isMirrored ? (2 - col) : col
        const sampleX = sampleCol * cellSize + cellSize / 2
        const sampleY = row * cellSize + cellSize / 2

        const averageRgb = sampleBetterColor(ctx, sampleX, sampleY, sampleSize)
        const cubeColor = getClosestCubeColor(averageRgb)

        colors.push(cubeColor)
        rgbs.push(averageRgb)
      }
    }

    // Force the center sticker (index 4) to be the official color for this face
    const officialCenterColors = {
      U: "white",
      R: "red",
      F: "green",
      D: "yellow",
      L: "orange",
      B: "blue",
    }
    colors[4] = officialCenterColors[selectedFace]

    onFaceScanned(selectedFace, colors)

    const FACE_SEQUENCE = ["F", "B", "U", "D", "L", "R"]
    const currentIndex = FACE_SEQUENCE.indexOf(selectedFace)
    const hasNext = currentIndex !== -1 && currentIndex < FACE_SEQUENCE.length - 1

    if (hasNext) {
      const nextFace = FACE_SEQUENCE[currentIndex + 1]
      setSelectedFace(nextFace, true)
    }
  }, [isMirrored, selectedFace, onFaceScanned, sampleBetterColor, setSelectedFace])

  const detectCurrentColors = useCallback(() => {
    const video = videoRef.current
    if (!video || !isCameraActive || isVideoLoading) {
      return null
    }

    const videoWidth = video.videoWidth
    const videoHeight = video.videoHeight
    if (!videoWidth || !videoHeight) return null

    const outputSize = 300 // smaller for speed
    const cropSize = Math.min(videoWidth, videoHeight) * 0.64
    const cropX = (videoWidth - cropSize) / 2
    const cropY = (videoHeight - cropSize) / 2

    const canvas = document.createElement("canvas")
    canvas.width = outputSize
    canvas.height = outputSize

    const ctx = canvas.getContext("2d")
    if (!ctx) return null

    ctx.save()
    if (isMirrored) {
      ctx.translate(outputSize, 0)
      ctx.scale(-1, 1)
    }

    ctx.drawImage(
      video,
      cropX,
      cropY,
      cropSize,
      cropSize,
      0,
      0,
      outputSize,
      outputSize
    )
    ctx.restore()

    const cellSize = outputSize / 3
    const sampleSize = 30
    const colors = []
    const rgbs = []

    for (let row = 0; row < 3; row++) {
      for (let col = 0; col < 3; col++) {
        const sampleCol = isMirrored ? (2 - col) : col
        const sampleX = sampleCol * cellSize + cellSize / 2
        const sampleY = row * cellSize + cellSize / 2

        const averageRgb = sampleBetterColor(ctx, sampleX, sampleY, sampleSize)
        const cubeColor = getClosestCubeColor(averageRgb)
        colors.push(cubeColor)
        rgbs.push(averageRgb)
      }
    }

    const validation = validateCubeFrame(rgbs, colors)
    if (!validation.isValid) {
      return null
    }

    return colors
  }, [isCameraActive, isVideoLoading, isMirrored, sampleBetterColor])

  useEffect(() => {
    lastDetectionsRef.current = []
    lastFaceChangeTimeRef.current = Date.now()
  }, [selectedFace])

  useEffect(() => {
    if (!isCameraActive || isVideoLoading) {
      return
    }

    const intervalId = setInterval(() => {
      // Cooldown after switching faces to allow the user to transition the cube
      if (Date.now() - lastFaceChangeTimeRef.current < 1500) {
        lastDetectionsRef.current = []
        return
      }

      const colors = detectCurrentColors()
      if (!colors) return

      const officialCenterColors = {
        U: "white",
        R: "red",
        F: "green",
        D: "yellow",
        L: "orange",
        B: "blue",
      }

      const detectedCenterColor = colors[4]
      const targetCenterColor = officialCenterColors[selectedFace]

      // Only proceed with auto-capture if center matches the target face
      if (detectedCenterColor === targetCenterColor) {
        const lastDetections = lastDetectionsRef.current
        lastDetections.push(colors)
        if (lastDetections.length > 5) {
          lastDetections.shift()
        }

        if (lastDetections.length === 5) {
          // Check if all 5 detections are identical
          const first = lastDetections[0]
          const isIdentical = lastDetections.every((det) => {
            return det.every((color, idx) => color === first[idx])
          })

          if (isIdentical && autoCaptureEnabled) {
            handleCaptureFace()
            lastDetectionsRef.current = []
          }
        }
      } else {
        lastDetectionsRef.current = []
      }
    }, 250)

    return () => {
      clearInterval(intervalId)
    }
  }, [detectCurrentColors, isCameraActive, isVideoLoading, selectedFace, autoCaptureEnabled, handleCaptureFace])

  return (
    <div className="grid xl:grid-cols-[260px_1fr_1fr] 2xl:grid-cols-[280px_1fr_1fr] gap-6 items-start">
      {/* Column 1: Left Sidebar */}
      <aside className="xl:sticky xl:top-6 space-y-5">
        <div className="bg-[#1f2937] border border-white/10 rounded-2xl p-5">
          <h3 className="text-cyan-400 font-bold text-lg">Select Face</h3>

          <div className="grid grid-cols-2 gap-3 mt-4">
            {FACE_OPTIONS.map((face) => {
              const isSelected = selectedFace === face.key
              const isScanned = scannedFaces.includes(face.key)

              const btnClasses = isSelected
                ? "bg-cyan-400 text-gray-950 shadow-[0_0_15px_rgba(34,211,238,0.4)] border-cyan-400"
                : isScanned
                ? "bg-green-500/10 border-2 border-green-500/40 text-green-400 hover:bg-green-500/20"
                : "bg-white/10 border border-transparent text-gray-300 hover:bg-white/20"

              return (
                <button
                  key={face.key}
                  onClick={() => {
                    setSelectedFace(face.key, false)
                  }}
                  className={`relative px-3 py-3 rounded-xl font-bold flex flex-col items-start gap-1 transition-all duration-200 select-none border cursor-pointer ${btnClasses}`}
                >
                  <div className="flex items-center gap-2 w-full">
                    <span 
                      className="w-3.5 h-3.5 rounded-full border shrink-0" 
                      style={{ 
                        backgroundColor: face.colorHex,
                        borderColor: isSelected ? "#030712" : "rgba(255, 255, 255, 0.2)"
                      }} 
                    />
                    <span className="text-sm truncate font-black">{face.key}</span>
                  </div>
                  <span className={`text-[11px] font-semibold ${isSelected ? "text-gray-950/90" : "text-gray-400"}`}>
                    {face.label} ({face.colorName})
                  </span>
                  
                  {isScanned && (
                    <span className={`absolute top-1.5 right-1.5 text-[9px] px-1 py-0.2 rounded font-black ${
                      isSelected ? "bg-gray-950/25 text-gray-950" : "bg-green-500/20 text-green-400"
                    }`}>
                      ✓ Done
                    </span>
                  )}
                </button>
              )
            })}
          </div>
        </div>

        <div className="bg-[#1f2937] border border-white/10 rounded-2xl p-5">
          <h3 className="text-cyan-400 font-bold text-lg">Scan Tips</h3>

          <ul className="mt-4 space-y-3 text-sm text-gray-300">
            <li>• Keep the cube flat and straight.</li>
            <li>• Avoid shadows and glare.</li>
            <li>• Fill the scan box with one face.</li>
            <li>• Detection may be wrong in low light.</li>
            <li>• You can fix colors manually after scanning.</li>
          </ul>
        </div>

      </aside>

      {/* Column 2: Camera Scanner Main Card */}
      <div className="bg-[#1f2937] border border-white/10 rounded-3xl p-5">
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 mb-5">
          <div className="max-w-xl">
            <p className="text-cyan-400 font-semibold text-sm">Camera Scanner</p>

            <h3 className="text-2xl font-extrabold mt-1 text-white">
              Align One Cube Face
            </h3>


          </div>

          <div className="flex flex-col items-end gap-3 shrink-0 w-full md:w-auto">
            {/* Top row of camera actions */}
            <div className="flex flex-wrap items-center justify-end gap-2.5 w-full">
              <button
                onClick={() => {
                  if (isCameraActive) {
                    setIsCameraActive(false)
                    stopCamera()
                  } else {
                    setIsCameraActive(true)
                  }
                }}
                className={`px-4 py-2 rounded-xl text-xs font-bold transition select-none cursor-pointer border ${
                  isCameraActive
                    ? "border-red-500/30 bg-red-500/10 text-red-400 hover:bg-red-500/20"
                    : "border-green-500/30 bg-green-500/10 text-green-400 hover:bg-green-500/20"
                }`}
              >
                {isCameraActive ? "Stop Camera" : "Start Camera"}
              </button>



              <button
                type="button"
                onClick={() => setAutoCaptureEnabled((prev) => !prev)}
                className={`px-4 py-2 rounded-xl text-xs font-semibold border transition ${
                  autoCaptureEnabled
                    ? "bg-green-400/10 border-green-500/40 text-green-400"
                    : "border-white/20 text-gray-400 hover:border-white/40"
                }`}
              >
                {autoCaptureEnabled ? "Auto Capture: On" : "Auto Capture: Off"}
              </button>

              <button
                type="button"
                onClick={() => setIsMirrored((prev) => !prev)}
                className={`px-4 py-2 rounded-xl text-xs font-semibold border transition ${
                  isMirrored
                    ? "bg-cyan-400/10 border-cyan-400 text-cyan-400"
                    : "border-white/20 text-gray-300 hover:border-white/40"
                }`}
              >
                {isMirrored ? "Mirrored" : "Not Mirrored"}
              </button>
            </div>

            {/* Camera Selection dropdown */}
            {devices.length > 0 && (
              <div className="relative">
                <select
                  value={selectedDeviceId}
                  onChange={handleCameraChange}
                  className="bg-[#1f2937] text-white border border-white/10 rounded-xl pl-4 pr-10 py-2 text-xs font-semibold focus:border-cyan-400 focus:outline-none cursor-pointer appearance-none min-w-45"
                >
                  {devices.map((device, idx) => (
                    <option key={device.deviceId || idx} value={device.deviceId}>
                      {device.label || `Camera ${idx + 1}`}
                    </option>
                  ))}
                </select>
                <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center pr-3 text-gray-400">
                  <svg
                    className="h-3.5 w-3.5"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M19 9l-7 7-7-7"
                    />
                  </svg>
                </div>
              </div>
            )}
          </div>
        </div>

        {cameraError ? (
          <div className="bg-red-500/10 border border-red-400/30 rounded-2xl p-5">
            <h3 className="text-red-400 font-bold">Camera Error ❌</h3>
            <p className="text-gray-300 mt-2 text-sm">{cameraError}</p>
          </div>
        ) : (
          <>
            <div className="space-y-4">
              <div className="relative w-full h-130 overflow-hidden rounded-2xl border border-white/10 bg-[#111827]">
                {!isCameraActive ? (
                  <div className="absolute inset-0 flex flex-col items-center justify-center p-6 text-center bg-[#111827] z-10 overflow-y-auto">
                    {validation && !validation.isValid ? (
                      <>
                        <div className="h-16 w-16 rounded-2xl bg-yellow-500/10 text-yellow-400 flex items-center justify-center mb-3 text-3xl shadow-lg border border-yellow-500/20">
                          ⚠️
                        </div>
                        <h4 className="text-xl font-bold text-white mb-2">
                          Scanned with Errors
                        </h4>
                        <p className="text-gray-300 text-xs max-w-md mb-4 leading-relaxed">
                          All 6 faces scanned, but sticker counts are incorrect (each color must have exactly 9 stickers). This is usually caused by camera reflections or low light.
                        </p>

                        <div className="grid grid-cols-3 gap-2 w-full max-w-sm mb-5 text-xs">
                          {Object.entries(validation.counts).map(([color, count]) => (
                            <div key={color} className="bg-black/30 rounded-lg p-1.5 flex justify-between items-center border border-white/5">
                              <span className="capitalize text-gray-400 font-medium">{color}</span>
                              <span className={count === 9 ? "text-green-400 font-bold" : "text-yellow-400 font-bold"}>
                                {count}/9
                              </span>
                            </div>
                          ))}
                        </div>

                        <div className="flex flex-wrap justify-center gap-2">
                          {setMode && (
                            <button
                              onClick={() => setMode("manual")}
                              className="px-4 py-2 rounded-xl bg-cyan-400 hover:bg-cyan-300 text-gray-950 font-bold text-xs transition cursor-pointer shadow-md"
                            >
                              Go to Manual Input & Fix
                            </button>
                          )}
                          <button
                            onClick={() => setIsCameraActive(true)}
                            className="px-4 py-2 rounded-xl border border-white/20 text-white hover:bg-white/10 font-bold text-xs transition cursor-pointer shadow-md"
                          >
                            Rescan Face
                          </button>
                        </div>
                      </>
                    ) : (
                      <>
                        <div className="h-16 w-16 rounded-2xl bg-green-500/10 text-green-400 flex items-center justify-center mb-4 text-3xl shadow-lg border border-green-500/20">
                          ✓
                        </div>
                        <h4 className="text-2xl font-bold text-white mb-2">
                          All Faces Scanned!
                        </h4>
                        <p className="text-gray-400 text-sm max-w-sm mb-6 leading-relaxed">
                          All 6 faces of your cube have been successfully captured. The camera has been automatically turned off to conserve resources.
                        </p>
                        <button
                          onClick={() => setIsCameraActive(true)}
                          className="px-5 py-2.5 rounded-xl bg-cyan-400 hover:bg-cyan-300 text-gray-950 font-bold text-xs transition cursor-pointer shadow-md select-none border border-transparent hover:scale-105 active:scale-95"
                        >
                          Turn Camera On
                        </button>
                      </>
                    )}
                  </div>
                ) : (
                  <>
                    {isVideoLoading && (
                      <div className="absolute inset-0 flex flex-col items-center justify-center bg-[#111827] z-10">
                        <div className="w-10 h-10 border-4 border-cyan-400 border-t-transparent rounded-full animate-spin mb-3"></div>
                        <p className="text-xs text-gray-400 font-semibold animate-pulse">Initializing Camera...</p>
                      </div>
                    )}

                    <video
                      ref={videoRef}
                      autoPlay
                      playsInline
                      muted
                      onPlaying={() => setIsVideoLoading(false)}
                      onLoadedMetadata={() => setIsVideoLoading(false)}
                      className={`absolute inset-0 w-full h-full object-cover transition-opacity duration-300 ${
                        isVideoLoading ? "opacity-0" : "opacity-100"
                      } ${
                        isMirrored ? "scale-x-[-1]" : ""
                      }`}
                    />

                    <div className="absolute inset-0 flex items-center justify-center pointer-events-none overflow-hidden">
                      {/* A single seamless backdrop-blur mask with center cutout */}
                      <div
                        className="absolute inset-0 bg-black/60 backdrop-blur-3xl"
                        style={{
                          WebkitMaskImage: 'linear-gradient(black, black), linear-gradient(black, black)',
                          maskImage: 'linear-gradient(black, black), linear-gradient(black, black)',
                          WebkitMaskSize: `100% 100%, ${boxSize}px ${boxSize}px`,
                          maskSize: `100% 100%, ${boxSize}px ${boxSize}px`,
                          WebkitMaskPosition: 'center, center',
                          maskPosition: 'center, center',
                          WebkitMaskRepeat: 'no-repeat, no-repeat',
                          maskRepeat: 'no-repeat, no-repeat',
                          WebkitMaskComposite: 'destination-out',
                          maskComposite: 'exclude',
                        }}
                      />

                      <div ref={boxRef} className="relative w-[64%] max-w-90 aspect-square">
                        {/* The 3x3 scan guide grid overlay */}
                        <div className="absolute inset-0 rounded-2xl overflow-hidden border-4 border-cyan-400 shadow-[0_0_40px_rgba(34,211,238,0.35)]">
                          <div className="grid grid-cols-3 grid-rows-3 w-full h-full bg-black/5">
                            {Array.from({ length: 9 }).map((_, index) => (
                              <div
                                key={index}
                                className="border border-cyan-400/40 relative"
                              />
                            ))}
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="absolute left-4 top-4 bg-black/60 border border-white/10 rounded-xl px-4 py-2">
                      <p className="text-xs text-white font-semibold">
                        Scanning: {selectedFace} face
                      </p>
                    </div>

                    <div className="absolute right-4 top-4 bg-black/60 border border-white/10 rounded-xl px-4 py-2 flex items-center gap-2">
                      <div className={`w-2.5 h-2.5 rounded-full ${autoCaptureEnabled ? "bg-green-400 animate-pulse" : "bg-gray-400"}`} />
                      <span className="text-xs text-white font-semibold">
                        Auto Capture: {autoCaptureEnabled ? "Active" : "Paused"}
                      </span>
                    </div>
                  </>
                )}
              </div>
            </div>
          </>
        )}


      </div>

      {/* Column 3: Live Solution Cube */}
      {typeof rightSidebar === "function" ? rightSidebar(
        <div className="flex justify-start pt-2">
          <button
            onClick={handleCaptureFace}
            disabled={!!cameraError}
            className={`w-full max-w-50 px-5 py-2.5 rounded-xl font-bold text-sm transition-all duration-200 select-none cursor-pointer border ${
              cameraError
                ? "bg-gray-700 text-gray-400 border-transparent cursor-not-allowed"
                : "bg-cyan-400 text-gray-950 border-cyan-400 hover:bg-cyan-300 hover:border-cyan-300 shadow-[0_0_12px_rgba(34,211,238,0.15)] hover:shadow-[0_0_18px_rgba(34,211,238,0.3)] active:scale-98"
            }`}
          >
            Capture {selectedFace} Face
          </button>
        </div>
      ) : rightSidebar}
    </div>
  )
}

export default CameraScanner