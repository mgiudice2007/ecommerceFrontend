export const MOMENTOS = {
  amanecer: { emoji: '🌅', nombre: 'Amanecer' },
  tarde: { emoji: '☀', nombre: 'Día' },
  atardecer: { emoji: '🌇', nombre: 'Atardecer' },
  noche: { emoji: '🌙', nombre: 'Noche' },
}

export const momentoDelDia = (fecha = new Date()) => {
  const hora = fecha.getHours()
  if (hora >= 6 && hora < 10) return 'amanecer'
  if (hora >= 10 && hora < 18) return 'tarde'
  if (hora >= 18 && hora < 20) return 'atardecer'
  return 'noche'
}

export const saludoDe = (fecha = new Date()) => {
  const hora = fecha.getHours()
  if (hora >= 6 && hora < 12) return 'Buen día'
  if (hora >= 12 && hora < 20) return 'Buenas tardes'
  return 'Buenas noches'
}

export const SALUDO_FORZADO = {
  amanecer: 'Buen día',
  tarde: 'Buenas tardes',
  atardecer: 'Buenas tardes',
  noche: 'Buenas noches',
}
