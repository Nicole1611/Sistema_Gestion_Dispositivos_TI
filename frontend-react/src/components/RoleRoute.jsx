import { Navigate } from 'react-router-dom'

function RoleRoute({ children, rolesPermitidos }) {
  let usuario = {}

  try {
    usuario = JSON.parse(sessionStorage.getItem('usuario') || '{}')
  } catch {
    sessionStorage.removeItem('usuario')
    sessionStorage.removeItem('token')
    return <Navigate to="/" replace />
  }

  const rolesUsuario = usuario.roles || []

  const tienePermiso = rolesUsuario.some((rol) =>
    rolesPermitidos.includes(rol)
  )

  if (!tienePermiso) {
    return <Navigate to="/inicio" replace />
  }

  return children
}

export default RoleRoute