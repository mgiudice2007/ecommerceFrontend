import { useSelector } from 'react-redux'
import { Navigate, useLocation } from 'react-router-dom'

function RutaProtegida({ roles, children }) {
  const usuario = useSelector((state) => state.usuario.sesion)
  const location = useLocation()

  if (!usuario) {
    return <Navigate to="/login" state={{ desde: location.pathname }} replace />
  }

  // Si la página no es de su rol, se va al inicio que le corresponde
  if (roles && !roles.includes(usuario.rol)) {
    return <Navigate to={usuario.rol === 'COMPRADOR' ? '/' : '/panel'} replace />
  }

  return children
}

export default RutaProtegida
