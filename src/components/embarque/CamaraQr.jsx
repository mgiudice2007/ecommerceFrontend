import { Scanner, setZXingModuleOverrides } from '@yudiel/react-qr-scanner'
import lectorQrWasm from 'zxing-wasm/reader/zxing_reader.wasm?url'
import './CamaraQr.css'

// El lector en WebAssembly va local para que ande sin internet
setZXingModuleOverrides({
  locateFile: (archivo, prefijo) => (archivo.endsWith('.wasm') ? lectorQrWasm : prefijo + archivo),
})

const MENSAJES = {
  'permission-denied': 'No se dio permiso para usar la cámara. Habilitalo en el candado de la barra de direcciones.',
  'no-camera': 'No se encontró ninguna cámara en este dispositivo.',
  'in-use': 'La cámara la está usando otra aplicación.',
  'insecure-context': 'La cámara solo funciona en localhost o con https.',
  unsupported: 'Este navegador no permite usar la cámara.',
}

function CamaraQr({ onLeer, onError }) {
  const leer = (codigos) => {
    if (codigos.length > 0) onLeer(codigos[0].rawValue)
  }

  const fallar = (error) => onError(MENSAJES[error.kind] ?? 'No se pudo usar la cámara.')

  return (
    <div className="camara-qr">
      <Scanner
        onScan={leer}
        onError={fallar}
        formats={['qr_code']}
        components={{ finder: true, torch: false, onOff: false, zoom: false }}
        sound
        styles={{ container: { width: '100%', height: '100%' }, video: { objectFit: 'cover' } }}
      />
    </div>
  )
}

export default CamaraQr
