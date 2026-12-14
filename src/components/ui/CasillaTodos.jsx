import { useEffect, useRef } from 'react'

// Casilla "Todos": marca o desmarca todas las líneas de una renovación.
// Queda a medias (–) cuando solo algunas están marcadas.
export default function CasillaTodos({ total, marcadas, onChange }) {
  const ref = useRef(null)
  const todas = total > 0 && marcadas === total

  useEffect(() => {
    if (ref.current) ref.current.indeterminate = marcadas > 0 && marcadas < total
  }, [marcadas, total])

  return (
    <label className="flex items-center justify-between gap-2 rounded-xl border border-indigo-500/30 bg-indigo-500/5 px-3 py-2 cursor-pointer">
      <span className="flex items-center gap-2 text-sm font-medium text-white">
        <input
          ref={ref}
          type="checkbox"
          checked={todas}
          onChange={(e) => onChange(e.target.checked)}
          className="h-4 w-4 rounded border-gray-600 bg-gray-900 text-indigo-600 focus:ring-indigo-500"
        />
        Todos
      </span>
      <span className="text-xs text-gray-400">
        {marcadas} de {total} marcada{total === 1 ? '' : 's'}
      </span>
    </label>
  )
}
