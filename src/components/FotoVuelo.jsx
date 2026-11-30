import { fotoDelDestino } from '../utils/fotosDestino'
import './FotoVuelo.css'

// La foto del vuelo; si no tiene, la del destino; si tampoco, el código
function FotoVuelo({ imagen, destinoIata, destinoCiudad }) {
  const foto = imagen || fotoDelDestino(destinoIata, destinoCiudad)

  if (foto) {
    return <img className="foto-vuelo" src={foto} alt={`Foto de ${destinoCiudad}`} loading="lazy" />
  }

  return (
    <div className="foto-vuelo foto-vuelo-vacia" aria-hidden="true">
      <span>{destinoIata || '✈'}</span>
    </div>
  )
}

export default FotoVuelo
