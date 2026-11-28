// Ícono de descarga del botón
const Icono = () => (
  <svg
    viewBox="0 0 24 24"
    width="18"
    height="18"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <path d="M12 3v12M7 10l5 5 5-5M5 21h14" />
  </svg>
)

// Orden de compra en PDF. Primero el padre la pide al back (slice `ordenes`); cuando llega, `url` trae su dirección
// local y el botón pasa a ser un enlace común que la guarda en la compu. Si se vuelve a la orden, el PDF ya está
function BotonPdf({ ordenId, url, descargando, onDescargar }) {
  if (url) {
    return (
      <a className="boton boton-secundario" href={url} download={`orden-de-compra-${ordenId}.pdf`}>
        <Icono />
        Guardar PDF
      </a>
    )
  }

  return (
    <button className="boton boton-secundario" onClick={onDescargar} disabled={descargando}>
      <Icono />
      {descargando ? 'Preparando PDF…' : 'Descargar PDF'}
    </button>
  )
}

export default BotonPdf
