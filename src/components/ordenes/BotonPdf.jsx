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

// Cuando llega el PDF, el botón pasa a ser un enlace para guardarlo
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
