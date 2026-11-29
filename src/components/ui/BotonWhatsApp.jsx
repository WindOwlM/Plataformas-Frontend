import { useEffect, useRef, useState } from 'react'
import { ChevronDown, Globe, MessageCircle } from 'lucide-react'
import { abrirWhatsApp, enlaceWhatsApp } from '../../lib/vencimientos'

// Botón doble: "WhatsApp" abre la app instalada; la flechita deja escoger WhatsApp Web.
export default function BotonWhatsApp({ telefono, mensaje }) {
  const [abierto, setAbierto] = useState(false)
  const ref = useRef(null)

  useEffect(() => {
    if (!abierto) return
    function cerrar(e) {
      if (e.type === 'keydown' ? e.key === 'Escape' : !ref.current?.contains(e.target)) setAbierto(false)
    }
    document.addEventListener('mousedown', cerrar)
    document.addEventListener('touchstart', cerrar)
    document.addEventListener('keydown', cerrar)
    return () => {
      document.removeEventListener('mousedown', cerrar)
      document.removeEventListener('touchstart', cerrar)
      document.removeEventListener('keydown', cerrar)
    }
  }, [abierto])

  const abrir = (modo) => abrirWhatsApp(enlaceWhatsApp(telefono, mensaje, modo))
  const base =
    'inline-flex items-center justify-center py-1.5 text-sm font-medium text-white bg-green-600 hover:bg-green-700 shadow-sm transition-colors focus:outline-none focus:ring-2 focus:ring-green-500 focus:ring-offset-2 focus:ring-offset-gray-800'

  return (
    <div className="relative inline-flex" ref={ref}>
      <button type="button" onClick={() => abrir('app')} className={`${base} gap-2 rounded-l-lg pl-3 pr-2.5`} title="Abrir en la app de WhatsApp">
        <MessageCircle className="h-3.5 w-3.5" />
        WhatsApp
      </button>
      <button
        type="button"
        onClick={() => setAbierto((v) => !v)}
        className={`${base} rounded-r-lg border-l border-green-800/60 px-1.5`}
        aria-haspopup="menu"
        aria-expanded={abierto}
        aria-label="Más formas de abrir WhatsApp"
        title="Más formas de abrir WhatsApp"
      >
        <ChevronDown className="h-3.5 w-3.5" />
      </button>
      {abierto ? (
        <div
          role="menu"
          className="absolute right-0 top-full mt-1 z-30 min-w-[13rem] rounded-xl border border-gray-700 bg-gray-900 p-1 shadow-xl shadow-black/50"
        >
          <button
            type="button"
            role="menuitem"
            onClick={() => {
              setAbierto(false)
              abrir('web')
            }}
            className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm text-gray-200 hover:bg-gray-700"
          >
            <Globe className="h-4 w-4 shrink-0" />
            Abrir en WhatsApp Web
          </button>
        </div>
      ) : null}
    </div>
  )
}
