import { useEffect } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { fetchPortadas } from '../redux/vuelosSlice'

// Pide solo las portadas que todavía no están en el store
export function usePortadas(vueloIds) {
  const dispatch = useDispatch()
  const portadas = useSelector((state) => state.vuelos.portadas)

  const faltantes = [...new Set(vueloIds)].filter((id) => !(id in portadas)).join(',')

  useEffect(() => {
    if (faltantes) {
      dispatch(fetchPortadas(faltantes.split(',').map(Number)))
    }
  }, [faltantes, dispatch])

  return portadas
}
