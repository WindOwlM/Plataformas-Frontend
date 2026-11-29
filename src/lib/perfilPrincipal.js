// Perfil principal: el primer perfil de cada cuenta. Siempre existe y su PIN
// se guarda en la cuenta (cuenta.pin_principal), aunque nadie lo esté usando.

export function puestoPrincipalActivo(puesto) {
  return !!puesto?.es_principal && String(puesto?.estado || 'activa').toLowerCase() !== 'cortado'
}

// Los perfiles van en el orden en que llegaron, nunca alfabético
export function ordenarPuestos(puestos) {
  return [...(puestos || [])].sort((a, b) => {
    const va = a?.posicion != null && Number.isFinite(Number(a.posicion)) ? Number(a.posicion) : Infinity
    const vb = b?.posicion != null && Number.isFinite(Number(b.posicion)) ? Number(b.posicion) : Infinity
    if (va !== vb) return va - vb
    return String(a?.fecha_venta || '').localeCompare(String(b?.fecha_venta || ''))
  })
}
