import { useState, useEffect, useMemo, useCallback } from 'react'
import { Crown, Plus } from 'lucide-react'
import { useApi } from '../../hooks/useApi'
import InputField from '../ui/InputField'
import AutocompleteField, {
  labelNombre,
  labelPlataforma,
  labelProveedor,
  optionId,
} from '../ui/AutocompleteField'
import Button from '../ui/Button'
import Modal from '../ui/Modal'
import { fieldClass } from '../ui/fieldStyles'
import { maxPuestosDe } from '../../lib/cuentaEstado'
import { ordenarPuestos } from '../../lib/perfilPrincipal'
import { puestoCortado, puestoPorCortar } from '../../lib/vencimientos'
import ClienteQuickCreate from './ClienteQuickCreate'

export default function CuentaModal({
  isOpen,
  onClose,
  onSubmit,
  cuenta,
  plataformasPrecargadas,
  clientesPrecargados,
  onClienteCreado,
}) {
  const [correo, setCorreo] = useState('')
  const [contrasena, setContrasena] = useState('')
  const [idPlataforma, setIdPlataforma] = useState('')
  const [idProveedor, setIdProveedor] = useState('')
  const [precioCosto, setPrecioCosto] = useState('')
  const [fechaVencimiento, setFechaVencimiento] = useState('')
  const [notas, setNotas] = useState('')
  const [pinPrincipal, setPinPrincipal] = useState('')
  const [puestos, setPuestos] = useState([
    { id_usuario: '', pin: '', vencimiento_usuario: '', es_combo: false, valor_venta: '' },
  ])
  const [plataformas, setPlataformas] = useState([])
  const [proveedores, setProveedores] = useState([])
  const [clientes, setClientes] = useState([])
  const [catalogosLoading, setCatalogosLoading] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const { request } = useApi()

  const esEdicion = !!cuenta?.id

  useEffect(() => {
    if (isOpen) {
      cargarCatalogos()
      if (esEdicion) {
        setCorreo(cuenta.correo || '')
        setIdPlataforma(cuenta.id_plataforma || '')
        setIdProveedor(cuenta.id_proveedor || '')
        setPrecioCosto(cuenta.precio_costo || '')
        setFechaVencimiento(cuenta.fecha_vencimiento || '')
        setNotas(cuenta.notas || '')
        setContrasena(cuenta.contrasena || '')
        setPinPrincipal(cuenta.pin_principal || '')
        const puestosExistentes = ordenarPuestos(cuenta.usuario_cuenta || cuenta.usuarios_cuenta || [])
        if (puestosExistentes.length > 0) {
          setPuestos(puestosExistentes.map((p) => ({
            id: p.id,
            es_principal: !!p.es_principal,
            id_usuario: p.id_usuario || '',
            pin: p.pin || '',
            vencimiento_usuario: p.vencimiento_usuario || '',
            es_combo: p.es_combo || false,
            valor_venta: p.valor_venta || '',
            notas: p.notas || '',
            estado: p.estado || 'activa',
            fecha_venta: p.fecha_venta || null,
          })))
        } else {
          setPuestos([{ id_usuario: '', pin: '', vencimiento_usuario: '', es_combo: false, valor_venta: '', notas: '' }])
        }
      } else {
        setCorreo('')
        setContrasena('')
        setIdPlataforma('')
        setIdProveedor('')
        setPrecioCosto('')
        setFechaVencimiento('')
        setNotas('')
        setPinPrincipal('')
        setPuestos([{ id_usuario: '', pin: '', vencimiento_usuario: '', es_combo: false, valor_venta: '', notas: '' }])
      }
    }
  }, [isOpen, cuenta])

  async function cargarCatalogos() {
    if (plataformasPrecargadas?.length) setPlataformas(plataformasPrecargadas)
    if (clientesPrecargados?.length) setClientes(clientesPrecargados)

    const faltaPlat = !plataformasPrecargadas?.length
    const faltaCli = !clientesPrecargados?.length
    setCatalogosLoading(true)
    try {
      const [platRes, provRes, cliRes] = await Promise.all([
        faltaPlat
          ? request('/catalogos/plataformas', { silent: true })
          : Promise.resolve({ data: plataformasPrecargadas }),
        request('/catalogos/proveedores', { silent: true }),
        faltaCli
          ? request('/clientes', { silent: true })
          : Promise.resolve({ data: clientesPrecargados }),
      ])
      if (platRes.data) setPlataformas(platRes.data)
      if (provRes.data) setProveedores(provRes.data)
      if (cliRes.data) setClientes(cliRes.data)
    } catch (err) {
      console.error('Error cargando catálogos:', err)
    } finally {
      setCatalogosLoading(false)
    }
  }

  const maxPuestos = useMemo(
    () => maxPuestosDe(plataformas.find((p) => p.id === idPlataforma)),
    [plataformas, idPlataforma]
  )

  // Los puestos en rojo (cortados) o vencidos no ocupan cupo.
  const ocupanCupo = useMemo(
    () => puestos.filter((p) => !puestoCortado(p) && !puestoPorCortar(p)).length,
    [puestos]
  )

  const agregarPuesto = useCallback(() => {
    setPuestos((prev) => {
      const ocupan = prev.filter((p) => !puestoCortado(p) && !puestoPorCortar(p)).length
      if (ocupan >= maxPuestos) return prev
      return [
        ...prev,
        { id_usuario: '', pin: '', vencimiento_usuario: '', es_combo: false, valor_venta: '', notas: '' },
      ]
    })
  }, [maxPuestos])

  function eliminarPuesto(index) {
    setPuestos((prev) => (prev.length === 1 ? prev : prev.filter((_, i) => i !== index)))
  }

  function actualizarPuesto(index, campo, valor) {
    setPuestos((prev) =>
      prev.map((puesto, i) => (i === index ? { ...puesto, [campo]: valor } : puesto))
    )
  }

  // Solo un cliente puede estar en el perfil principal
  function marcarPrincipal(index, activo) {
    setPuestos((prev) => prev.map((p, i) => ({ ...p, es_principal: i === index ? activo : activo ? false : p.es_principal })))
    // El PIN del cliente manda: el perfil principal toma el PIN que ya tenía el cliente
    if (activo && puestos[index]?.pin?.trim()) setPinPrincipal(puestos[index].pin.trim())
  }

  async function handleSubmit(e) {
    e.preventDefault()
    if (!correo.trim()) return

    setIsLoading(true)

    const puestosPayload = puestos.map((p) => ({
      ...(p.id ? { id: p.id } : {}),
      id_cuenta: cuenta?.id || null,
      id_usuario: p.id_usuario || null,
      es_principal: !!p.es_principal,
      pin: (p.es_principal && pinPrincipal.trim()) || p.pin || null,
      vencimiento_usuario: p.vencimiento_usuario || null,
      es_combo: p.es_combo || false,
      valor_venta: parseFloat(p.valor_venta) || 0,
      notas: p.notas?.trim() || null,
      estado: p.estado || 'activa',
      fecha_venta: p.fecha_venta || null,
    }))

    const cuentaData = {
      correo: correo.trim(),
      id_plataforma: idPlataforma,
      id_proveedor: idProveedor,
      precio_costo: parseFloat(precioCosto) || 0,
      fecha_vencimiento: fechaVencimiento || null,
      notas: notas || null,
      puestos: puestosPayload,
    }
    if (pinPrincipal.trim()) cuentaData.pin_principal = pinPrincipal.trim()

    if (contrasena.trim()) {
      cuentaData.contrasena = contrasena.trim()
    }

    await onSubmit(cuentaData)
    setIsLoading(false)
  }

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={esEdicion ? 'Editar cuenta' : 'Nueva cuenta'}
      subtitle={esEdicion ? cuenta.correo : 'Datos de la cuenta y puestos'}
      maxWidth="max-w-3xl"
    >
      {catalogosLoading && (
        <div className="mb-4 p-3 bg-indigo-500/10 border border-indigo-500/30 rounded-lg">
          <p className="text-sm text-indigo-300 text-center">Cargando catálogos...</p>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-6">
        <section className="rounded-xl border border-gray-700 bg-gray-900/40 p-4 space-y-4">
          <h4 className="text-sm font-semibold text-gray-300">Datos de la cuenta</h4>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <AutocompleteField
              id="plataforma"
              label="Plataforma *"
              placeholder="Buscar plataforma..."
              value={idPlataforma}
              onChange={setIdPlataforma}
              options={plataformas}
              getOptionLabel={labelPlataforma}
              getOptionValue={optionId}
              required={!esEdicion}
            />
            <AutocompleteField
              id="proveedor"
              label="Proveedor *"
              placeholder="Buscar proveedor..."
              value={idProveedor}
              onChange={setIdProveedor}
              options={proveedores}
              getOptionLabel={labelProveedor}
              getOptionValue={optionId}
              required={!esEdicion}
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <InputField
              id="correo"
              label="Correo de la cuenta *"
              type="email"
              value={correo}
              onChange={(e) => setCorreo(e.target.value)}
              required
            />
            <InputField
              id="contrasena"
              label={esEdicion ? 'Contraseña' : 'Contraseña *'}
              type="text"
              placeholder="Contraseña del servicio"
              value={contrasena}
              onChange={(e) => setContrasena(e.target.value)}
              required={!esEdicion}
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <InputField
              id="precio"
              label="Precio de costo"
              type="number"
              value={precioCosto}
              onChange={(e) => setPrecioCosto(e.target.value)}
            />
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">Fecha de vencimiento</label>
              <input
                type="date"
                value={fechaVencimiento}
                onChange={(e) => setFechaVencimiento(e.target.value)}
                className={fieldClass}
              />
            </div>
            <InputField
              id="notas"
              label="Notas"
              value={notas}
              onChange={(e) => setNotas(e.target.value)}
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <InputField
              id="pin-principal"
              label="PIN del perfil principal *"
              placeholder="PIN del primer perfil"
              value={pinPrincipal}
              onChange={(e) => setPinPrincipal(e.target.value)}
              required={!esEdicion || !!cuenta?.pin_principal}
            />
            <p className="md:col-span-2 self-end text-xs text-gray-500 pb-2">
              El primer perfil de la cuenta siempre existe, aunque no lo use ningún cliente. Su PIN queda guardado aquí.
            </p>
          </div>
        </section>

        <section className="rounded-xl border border-gray-700 bg-gray-900/40 p-4">
          <div className="flex items-center justify-between mb-4">
            <h4 className="text-sm font-semibold text-gray-300">
              Puestos / perfiles ({ocupanCupo}/{maxPuestos})
            </h4>
            <Button type="button" size="sm" onClick={agregarPuesto} disabled={ocupanCupo >= maxPuestos}>
              <Plus className="h-4 w-4" />
              Agregar puesto
            </Button>
          </div>

          <div className="space-y-3">
            {puestos.map((puesto, index) => (
              <div
                key={index}
                className={`p-4 rounded-xl border ${
                  String(puesto.estado || '').toLowerCase() === 'cortado'
                    ? 'bg-red-500/10 border-red-500/30'
                    : puesto.id_usuario
                      ? 'bg-indigo-500/10 border-indigo-500/30'
                      : 'bg-gray-800/50 border-gray-600/40 border-dashed'
                }`}
              >
                <div className="flex items-center justify-between mb-3">
                  <span className="text-sm font-medium text-gray-300">
                    {puesto.es_principal ? (
                      <span className="mr-2 inline-flex items-center gap-1 text-amber-300">
                        <Crown className="h-3.5 w-3.5" />
                        Perfil principal ·
                      </span>
                    ) : null}
                    Puesto #{index + 1}
                    {String(puesto.estado || '').toLowerCase() === 'cortado' ? (
                      <span className="ml-2 text-xs text-red-300">Quitar del perfil</span>
                    ) : puesto.id_usuario ? (
                      <span className="ml-2 text-xs text-indigo-400">Asignado</span>
                    ) : null}
                  </span>
                  {puestos.length > 1 && (
                    <button
                      type="button"
                      onClick={() => eliminarPuesto(index)}
                      className="text-red-400 hover:text-red-300 text-xs"
                    >
                      Eliminar
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
                  <div>
                    <AutocompleteField
                      id={`cliente-${index}`}
                      label="Cliente"
                      placeholder="Buscar cliente..."
                      value={puesto.id_usuario}
                      onChange={(val) => actualizarPuesto(index, 'id_usuario', val)}
                      options={clientes}
                      getOptionLabel={labelNombre}
                      getOptionValue={optionId}
                    />
                    <ClienteQuickCreate
                      onCreated={(cliente) => {
                        setClientes((prev) => [cliente, ...prev.filter((c) => c.id !== cliente.id)])
                        actualizarPuesto(index, 'id_usuario', cliente.id)
                        onClienteCreado?.(cliente)
                      }}
                    />
                  </div>
                  <InputField
                    id={`pin-${index}`}
                    label={puesto.es_principal ? 'PIN (también del principal)' : 'PIN / Clave'}
                    placeholder="PIN del perfil"
                    value={puesto.es_principal ? pinPrincipal : puesto.pin}
                    onChange={(e) =>
                      puesto.es_principal
                        ? setPinPrincipal(e.target.value)
                        : actualizarPuesto(index, 'pin', e.target.value)
                    }
                  />
                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-2">Vence el</label>
                    <input
                      type="date"
                      value={puesto.vencimiento_usuario}
                      onChange={(e) => actualizarPuesto(index, 'vencimiento_usuario', e.target.value)}
                      className={fieldClass}
                    />
                  </div>
                  <InputField
                    id={`precio-venta-${index}`}
                    label="Precio venta"
                    type="number"
                    placeholder="0.00"
                    value={puesto.valor_venta}
                    onChange={(e) => actualizarPuesto(index, 'valor_venta', e.target.value)}
                  />
                </div>
                <div className="mt-3">
                  <label className="block text-sm font-medium text-gray-300 mb-2">Notas</label>
                  <textarea
                    rows={2}
                    value={puesto.notas || ''}
                    onChange={(e) => actualizarPuesto(index, 'notas', e.target.value)}
                    placeholder="Observaciones de este cliente"
                    className={fieldClass}
                  />
                </div>

                <label className="flex items-center gap-2 cursor-pointer mt-3">
                  <input
                    type="checkbox"
                    checked={puesto.es_combo}
                    onChange={(e) => actualizarPuesto(index, 'es_combo', e.target.checked)}
                    className="rounded bg-gray-700 border-gray-600 text-indigo-600 focus:ring-indigo-500"
                  />
                  <span className="text-xs text-gray-400">Es combo (múltiples servicios)</span>
                </label>
                {String(puesto.estado || '').toLowerCase() !== 'cortado' ? (
                  <label className="flex items-center gap-2 cursor-pointer mt-2">
                    <input
                      type="checkbox"
                      checked={!!puesto.es_principal}
                      onChange={(e) => marcarPrincipal(index, e.target.checked)}
                      className="rounded bg-gray-700 border-gray-600 text-amber-500 focus:ring-amber-500"
                    />
                    <span className="text-xs text-gray-400">Este cliente está en el perfil principal</span>
                  </label>
                ) : null}
              </div>
            ))}
          </div>
        </section>

        <div className="flex gap-3 pt-1">
          <Button type="button" variant="secondary" onClick={onClose} className="flex-1">
            Cancelar
          </Button>
          <Button type="submit" isLoading={isLoading} className="flex-1">
            {esEdicion ? 'Guardar cambios' : `Crear cuenta (${puestos.length} puesto${puestos.length > 1 ? 's' : ''})`}
          </Button>
        </div>
      </form>
    </Modal>
  )
}
