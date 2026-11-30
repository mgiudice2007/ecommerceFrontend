import { useId } from 'react'
import './BotonConfirmar.css'

// Pide confirmación antes de borrar. Usa popover de HTML, así no tocamos el DOM
function BotonConfirmar({ texto, textoConfirmar = 'Sí, eliminar', className = 'boton boton-peligro', disabled = false, onConfirmar }) {
  const id = useId()
  const ancla = `--confirmar-${id.replace(/[^a-zA-Z0-9_-]/g, '')}`

  return (
    <>
      <button
        type="button"
        className={className}
        popoverTarget={id}
        disabled={disabled}
        style={{ anchorName: ancla }}
      >
        {texto}
      </button>

      <div id={id} popover="auto" className="boton-confirmar" role="alertdialog" aria-label={`¿Seguro? ${texto}`} style={{ positionAnchor: ancla }}>
        <span className="boton-confirmar-pregunta">¿Seguro?</span>
        <span className="boton-confirmar-botones">
          <button type="button" className="boton-confirmar-no" popoverTarget={id} popoverTargetAction="hide">
            No
          </button>
          <button type="button" className="boton-confirmar-si" popoverTarget={id} popoverTargetAction="hide" onClick={onConfirmar}>
            {textoConfirmar}
          </button>
        </span>
      </div>
    </>
  )
}

export default BotonConfirmar
