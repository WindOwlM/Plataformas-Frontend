import { useEffect, useState } from 'react'
import { useApi } from '../../hooks/useApi'
import Button from '../ui/Button'
import Modal from '../ui/Modal'
import { fieldClass } from '../ui/fieldStyles'
import { fechaHoy, fechaRenovacion, formatFecha, puestoCortado, sumarDias, sumarMeses } from '../../lib/vencimientos'
import CasillaTodos from '../ui/CasillaTodos'
import { errorPago, pagoInicial, pagoParaEnviar } from '../../lib/pagos'
import PagoRenovacion from './PagoRenovacion'

function fechaKey(value) {
  const s = String(value || '').slice(0, 10)
  return /^\d{4}-\d{2}-\d{2}$/.test(s) ? s : ''
}

export default function RenovarClienteModal({ isOpen, onClose, onSaved, cliente, saldoFavor = 0 }) {
  const { request } = useApi()
  const [lineas, setLineas] = useState([])
  const [guardando, setGuardando] = useState(false)
  const [error, setError] = useState('')
  const [pago, setPago] = useState(pagoInicial)

  useEffect(() => {
    if (!isOpen || !cliente) return
    const filas = (cliente.usuario_cuenta || [])
      .filter((p) => p.cuenta && p.id && !puestoCortado(p))
      .map((puesto) => {
      const actual = fechaKey(puesto.vencimiento_usuario)
      return {
        id_puesto: puesto.id,
        id_cuenta: puesto.cuenta.id,
        plataforma: puesto.cuenta?.plataforma?.nombre_plat || '—',
        correo: puesto.cuenta?.correo || '—',
        valor: Number(puesto.valor_venta) || 0,
        fechaActual: actual,
        // Mismo día del mes siguiente (10 → 10)
        fechaNueva: fechaRenovacion(actual),
        incluida: true,
      }
    })
    setLineas(filas)
    setError('')
    setPago(pagoInicial())
  }, [isOpen, cliente])

  const seleccionadas = lineas.filter((l) => l.incluida)
  const montoSugerido = seleccionadas.reduce((suma, l) => suma + l.valor, 0)

  async function confirmar() {
    if (seleccionadas.length === 0) {
      setError('Elige al menos una cuenta para renovar.')
      return
    }
    const incompleta = seleccionadas.find((l) => !fechaKey(l.fechaNueva))
    if (incompleta) {
      setError('Todas las cuentas seleccionadas deben tener fecha.')
      return
    }
    const problemaPago = errorPago(pago, montoSugerido, saldoFavor)
    if (problemaPago) {
      setError(problemaPago)
      return
    }
    setGuardando(true)
    setError('')
    const { error: err } = await request('/cuentas/vencimientos/fecha', {
      method: 'PATCH',
      body: JSON.stringify({
        fecha: seleccionadas[0].fechaNueva,
        tipo: 'combo',
        renovaciones: seleccionadas.map((l) => ({
          id_puesto: l.id_puesto,
          id_cuenta: l.id_cuenta,
          fecha: l.fechaNueva,
        })),
        id_usuario: cliente?.id || null,
        pago: pagoParaEnviar(
          pago,
          seleccionadas.map((l) => ({ plataforma: l.plataforma, correo: l.correo, valor: l.valor, fecha: l.fechaNueva })),
          montoSugerido,
          saldoFavor
        ),
      }),
    })
    setGuardando(false)
    if (err) {
      setError(err)
      return
    }
    onSaved()
  }

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Renovar cuentas"
      subtitle={cliente?.nombre || ''}
      maxWidth="max-w-lg"
    >
      <div className="space-y-4">
        {lineas.length === 0 ? (
          <p className="text-sm text-gray-400">Este cliente no tiene cuentas activas para renovar.</p>
        ) : (
          <>
            <p className="text-sm text-gray-400">
              Confirma cuáles cuentas renovar y la fecha de cada una. Por defecto queda el mismo día del mes siguiente.
            </p>

            {lineas.length > 1 ? (
              <CasillaTodos
                total={lineas.length}
                marcadas={seleccionadas.length}
                onChange={(todas) => setLineas((prev) => prev.map((l) => ({ ...l, incluida: todas })))}
              />
            ) : null}

            <div className="rounded-xl border border-gray-700 divide-y divide-gray-700 overflow-hidden">
              {lineas.map((linea) => (
                <label
                  key={linea.id_puesto}
                  className={`flex flex-col gap-2 px-3 py-3 cursor-pointer ${
                    linea.incluida ? 'bg-gray-900/40' : 'bg-gray-900/10 opacity-60'
                  }`}
                >
                  <div className="flex items-start gap-2 min-w-0">
                    <input
                      type="checkbox"
                      checked={linea.incluida}
                      onChange={(e) =>
                        setLineas((prev) =>
                          prev.map((l) =>
                            l.id_puesto === linea.id_puesto ? { ...l, incluida: e.target.checked } : l
                          )
                        )
                      }
                      className="mt-1 rounded bg-gray-700 border-gray-600 text-indigo-600 focus:ring-indigo-500"
                    />
                    <div className="min-w-0">
                      <p className="text-sm text-white font-medium">{linea.plataforma}</p>
                      <p className="text-xs text-gray-400 truncate">{linea.correo}</p>
                      <p className="text-xs text-gray-500">Actual: {formatFecha(linea.fechaActual)}</p>
                    </div>
                  </div>
                  {linea.incluida ? (
                    <div>
                      <input
                        type="date"
                        value={linea.fechaNueva}
                        onChange={(e) =>
                          setLineas((prev) =>
                            prev.map((l) =>
                              l.id_puesto === linea.id_puesto ? { ...l, fechaNueva: e.target.value } : l
                            )
                          )
                        }
                        className={fieldClass}
                      />
                      <div className="flex flex-wrap gap-2 mt-2">
                        <Button
                          type="button"
                          size="sm"
                          variant="secondary"
                          onClick={(e) => {
                            e.preventDefault()
                            setLineas((prev) =>
                              prev.map((l) =>
                                l.id_puesto === linea.id_puesto
                                  ? { ...l, fechaNueva: sumarMeses(l.fechaNueva || l.fechaActual, 1) }
                                  : l
                              )
                            )
                          }}
                        >
                          +1 mes
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          variant="secondary"
                          onClick={(e) => {
                            e.preventDefault()
                            setLineas((prev) =>
                              prev.map((l) =>
                                l.id_puesto === linea.id_puesto
                                  ? { ...l, fechaNueva: sumarDias(fechaHoy(), 30) }
                                  : l
                              )
                            )
                          }}
                        >
                          Hoy +30
                        </Button>
                      </div>
                    </div>
                  ) : null}
                </label>
              ))}
            </div>

            <p className="text-xs text-gray-500">
              Se renovarán {seleccionadas.length} de {lineas.length} cuenta{lineas.length === 1 ? '' : 's'}.
            </p>

            <PagoRenovacion tipo="cobro" pago={pago} onChange={setPago} sugerido={montoSugerido} saldo={saldoFavor} />
          </>
        )}

        {error ? <p className="text-sm text-red-400">{error}</p> : null}

        <div className="flex gap-3 pt-1">
          <Button type="button" variant="secondary" onClick={onClose} className="flex-1">
            Cancelar
          </Button>
          <Button
            type="button"
            onClick={confirmar}
            isLoading={guardando}
            disabled={lineas.length === 0}
            className="flex-1"
          >
            Confirmar renovación
          </Button>
        </div>
      </div>
    </Modal>
  )
}
