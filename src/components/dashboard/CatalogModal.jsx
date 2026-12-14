import { useState, useEffect } from 'react'
import InputField from '../ui/InputField'
import Button from '../ui/Button'
import Modal from '../ui/Modal'

export default function CatalogModal({
  isOpen,
  onClose,
  onSubmit,
  item = null,
  titleNew,
  titleEdit,
  label,
  placeholder,
  nameKey,
  withMaxPuestos = false,
  withPrecios = false,
}) {
  const [nombre, setNombre] = useState('')
  const [maxPuestos, setMaxPuestos] = useState(5)
  const [precioSola, setPrecioSola] = useState('')
  const [precioCombo, setPrecioCombo] = useState('')
  const [isLoading, setIsLoading] = useState(false)

  useEffect(() => {
    if (item) {
      setNombre(item[nameKey] || '')
      setMaxPuestos(item.max_puestos || 5)
      setPrecioSola(item.precio_sola ?? '')
      setPrecioCombo(item.precio_combo ?? '')
    } else {
      setNombre('')
      setMaxPuestos(5)
      setPrecioSola('')
      setPrecioCombo('')
    }
  }, [item, isOpen, nameKey])

  async function handleSubmit(e) {
    e.preventDefault()
    if (!nombre.trim()) return

    setIsLoading(true)
    const payload = { [nameKey]: nombre.trim() }
    if (withMaxPuestos) payload.max_puestos = Number(maxPuestos) || 5
    if (withPrecios) {
      payload.precio_sola = precioSola === '' ? null : Number(precioSola)
      payload.precio_combo = precioCombo === '' ? null : Number(precioCombo)
    }
    const ok = await onSubmit(payload)
    setIsLoading(false)
    // Si falló (por ejemplo faltan columnas en la BD) el formulario queda abierto
    if (ok === false) return
    setNombre('')
    onClose()
  }

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={item ? titleEdit : titleNew}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <InputField
          id={nameKey}
          label={`${label} *`}
          placeholder={placeholder}
          value={nombre}
          onChange={(e) => setNombre(e.target.value)}
          required
        />
        {withMaxPuestos && (
          <InputField
            id="max_puestos"
            label="Máximo de puestos"
            type="number"
            min="1"
            value={maxPuestos}
            onChange={(e) => setMaxPuestos(e.target.value)}
          />
        )}
        {withPrecios && (
          <div>
            <div className="grid grid-cols-2 gap-3">
              <InputField
                id="precio_sola"
                label="Precio sola"
                type="number"
                min="0"
                placeholder="Ej: 15000"
                value={precioSola}
                onChange={(e) => setPrecioSola(e.target.value)}
              />
              <InputField
                id="precio_combo"
                label="Precio en combo"
                type="number"
                min="0"
                placeholder="Ej: 12000"
                value={precioCombo}
                onChange={(e) => setPrecioCombo(e.target.value)}
              />
            </div>
            <p className="mt-1 text-xs text-gray-500">
              Se ponen solos al asignar un cliente (puedes cambiarlos ahí). Déjalos vacíos si no quieres precio por defecto.
            </p>
          </div>
        )}
        <div className="flex gap-3 pt-2">
          <Button type="button" variant="secondary" onClick={onClose} className="flex-1">
            Cancelar
          </Button>
          <Button type="submit" isLoading={isLoading} className="flex-1">
            {item ? 'Guardar cambios' : 'Crear'}
          </Button>
        </div>
      </form>
    </Modal>
  )
}
