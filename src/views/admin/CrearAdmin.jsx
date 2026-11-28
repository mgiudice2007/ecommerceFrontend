import { useEffect } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { Link } from 'react-router-dom'
import EncabezadoPagina from '../../components/EncabezadoPagina'
import FormAdministrador from '../../components/admin/FormAdministrador'
import { reiniciarError } from '../../redux/usuarioSlice'
import './Panel.css'

function CrearAdmin() {
  const dispatch = useDispatch()
  const { administradoresCreados } = useSelector((state) => state.usuario)

  useEffect(() => {
    dispatch(reiniciarError())
  }, [dispatch])

  return (
    <>
      <EncabezadoPagina
        etiqueta="Solo administradores"
        titulo="Crear administrador"
        subtitulo="Un administrador publica y gestiona los vuelos de la aerolínea, y administra las cuentas de usuario."
      >
        <Link to="/panel/usuarios">← Volver a usuarios</Link>
      </EncabezadoPagina>

      <div className="contenedor sobre-encabezado">
        {/* Cada administrador creado cambia la key y el formulario se vuelve a armar vacío. El aviso lo pone el slice de avisos */}
        <FormAdministrador key={administradoresCreados} />
      </div>
    </>
  )
}

export default CrearAdmin
