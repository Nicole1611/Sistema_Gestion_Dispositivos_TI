import { Navigate, useLocation } from 'react-router-dom'

function ProtectedRoute({ children }) {
  const token = sessionStorage.getItem('token')
  const usuarioGuardado = sessionStorage.getItem('usuario')
  const location = useLocation()

  if (!token || !usuarioGuardado) {
    return <Navigate to="/" replace />
  }

  let usuario

  try {
    usuario = JSON.parse(usuarioGuardado)
  } catch {
    sessionStorage.clear()
    return <Navigate to="/" replace />
  }

  // Verificar si el usuario debe cambiar su contraseña
  if (
    usuario.debe_cambiar_contrasena &&
    location.pathname !== '/cambiar-contrasena'
  ) {
    return <Navigate to="/cambiar-contrasena" replace />
  }

  return children
}

export default ProtectedRoute