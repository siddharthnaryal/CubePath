import { COLORS } from "../data/cubeData"

function ColorPalette({ selectedColor, setSelectedColor }) {
  return (
    <div className="bg-white/5 border border-white/10 rounded-2xl p-5">
      <h3 className="text-lg font-bold mb-4">Select Color</h3>

      <div className="flex flex-wrap gap-3">
        {COLORS.map((color) => (
          <button
            key={color.name}
            onClick={() => setSelectedColor(color.name)}
            className={`w-12 h-12 rounded-xl border-2 transition ${
              color.className
            } ${
              selectedColor === color.name
                ? "border-cyan-400 scale-110"
                : "border-white/20"
            }`}
            title={color.label}
          ></button>
        ))}
      </div>

     {selectedColor && (
  <p className="text-sm text-gray-400 mt-4">
    Selected:{" "}
    <span className="capitalize text-cyan-400 font-semibold">
      {selectedColor}
    </span>
  </p>
)}
    </div>
  )
}

export default ColorPalette