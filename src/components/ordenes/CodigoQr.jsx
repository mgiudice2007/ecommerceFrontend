import { QRCodeSVG } from 'qrcode.react'
import './CodigoQr.css'

function CodigoQr({ valor, titulo, lado = 112 }) {
  return (
    <div className="codigo-qr">
      <QRCodeSVG value={valor} size={lado} level="M" title={titulo} />
    </div>
  )
}

export default CodigoQr
