import { useNavigate } from 'react-router-dom'

function Navbar({ usuario, onAbrirSidebar, onCerrarSesion }) {
  const navigate = useNavigate()

  return (
    <header className="navbar">
      <button
        className="btn-menu"
        onClick={onAbrirSidebar}
      >
        ☰
      </button>

      <div className="navbar-title">
        <h2>GESTIÓN DE DISPOSITIVOS TI</h2>
      </div>

      <div className="navbar-user">
        <div className="usuario-info">
          <span>
            {usuario.nombres} {usuario.apellidos}
          </span>

          <span className="user-role">
            {usuario.roles?.[0]}
          </span>
        </div>

        <button
          className="btn-cambiar-contrasena"
          onClick={() => navigate('/cambiar-contrasena')}
        >
          Cambiar contraseña
        </button>

        <button
          className="btn-cambiar-contrasena"
          onClick={onCerrarSesion}
        >
          Cerrar sesión
        </button>
      </div>
    </header>
  )
}

export default Navbar