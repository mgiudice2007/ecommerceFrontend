import { useEffect, useState } from 'react'
import './LetrasGiratorias.css'

const ALFABETO = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789'
const VUELTAS_POR_LETRA = 5

// Para que vuelva a girar, el padre le cambia la key
function LetrasGiratorias({ texto, largo = String(texto).length, demora = 0, paletas = true }) {
  const final = String(texto).toUpperCase().padEnd(largo).slice(0, largo)
  const total = demora + largo + VUELTAS_POR_LETRA
  const [vuelta, setVuelta] = useState(0)

  useEffect(() => {
    const id = setInterval(() => {
      setVuelta((v) => {
        if (v >= total) clearInterval(id)
        return Math.min(v + 1, total)
      })
    }, 55)
    return () => clearInterval(id)
  }, [total])

  return (
    <span className={`letras-giratorias ${paletas ? '' : 'limpias'}`.trim()} aria-label={final.trim()}>
      {[...final].map((letra, i) => {
        const asentada = vuelta >= demora + i + VUELTAS_POR_LETRA
        const mostrada = asentada || letra === ' ' ? letra : ALFABETO[(i * 7 + vuelta * 11) % ALFABETO.length]
        return (
          <span key={i} className={asentada ? 'letra' : 'letra girando'} aria-hidden="true">
            {mostrada === ' ' ? ' ' : mostrada}
          </span>
        )
      })}
    </span>
  )
}

export default LetrasGiratorias
