import { fechaLarga, hora } from './formato'

// Si la aerolínea canceló el vuelo, se puede cancelar sin el límite de 24 h
export const textoCancelacion = (orden) => {
  if (orden.vueloCancelado) {
    return 'La aerolínea canceló uno de los vuelos de esta compra: podés cancelarla cuando quieras.'
  }
  return orden.sePuedeCancelar
    ? `Podés cancelar sin cargo hasta el ${fechaLarga(orden.cancelableHasta)} a las ${hora(orden.cancelableHasta)} hs (24 horas antes del vuelo).`
    : 'Ya no se puede cancelar: faltan menos de 24 horas para el vuelo o el vuelo ya salió.'
}

export const numerosDeVuelo = (orden) => {
  const numeros = []
  orden.items.forEach((item) => {
    if (!numeros.includes(item.numeroVuelo)) numeros.push(item.numeroVuelo)
  })
  return numeros
}

export const rotuloVuelos = (orden) => (numerosDeVuelo(orden).length === 1 ? 'Vuelo N°' : 'Vuelos N°')

export const textoNumerosDeVuelo = (orden) => `${rotuloVuelos(orden)} ${numerosDeVuelo(orden).join(' · ')}`

export const sellosDeViaje = (ordenes, aeropuertos) => {
  const porDestino = {}
  ;(ordenes ?? [])
    .filter((orden) => orden.estado === 'CONFIRMADA')
    .forEach((orden) =>
      orden.items.forEach((item) => {
        const anterior = porDestino[item.destino]
        if (anterior && anterior.fecha <= item.fechaSalida) return
        const aeropuerto = aeropuertos.find((a) => a.ciudad === item.destino)
        porDestino[item.destino] = {
          clave: item.destino,
          iata: item.destinoIata ?? aeropuerto?.codigoIata ?? item.destino.slice(0, 3).toUpperCase(),
          ciudad: item.destino,
          fecha: item.fechaSalida,
        }
      }),
    )
  return Object.values(porDestino).sort((a, b) => a.fecha.localeCompare(b.fecha))
}

export const proximoVuelo = (ordenes, ahora = Date.now()) => {
  let proximo = null
  ;(ordenes ?? [])
    .filter((orden) => orden.estado === 'CONFIRMADA')
    .forEach((orden) =>
      orden.items.forEach((item) => {
        const salida = new Date(item.fechaSalida).getTime()
        if (salida > ahora && (!proximo || salida < proximo.salida)) {
          proximo = { salida, destino: item.destino, numeroVuelo: item.numeroVuelo, ordenId: orden.id }
        }
      }),
    )
  return proximo
}

export const momentoDeCompra = (orden, ahora = Date.now()) => {
  if (orden.estado === 'CANCELADA') return 'cancelada'
  const quedaAlguno = orden.items.some((item) => new Date(item.fechaSalida).getTime() > ahora)
  return quedaAlguno ? 'proxima' : 'realizada'
}

const primeraSalida = (orden) => Math.min(...orden.items.map((item) => new Date(item.fechaSalida).getTime()))

export const comprasPorMomento = (ordenes, ahora = Date.now()) => {
  const grupos = { proxima: [], realizada: [], cancelada: [] }
  ;(ordenes ?? []).forEach((orden) => grupos[momentoDeCompra(orden, ahora)].push(orden))
  grupos.proxima.sort((a, b) => primeraSalida(a) - primeraSalida(b))
  grupos.realizada.sort((a, b) => primeraSalida(b) - primeraSalida(a))
  return grupos
}

export const tramoYaSalio = (item, ahora = Date.now()) => new Date(item.fechaSalida).getTime() <= ahora
