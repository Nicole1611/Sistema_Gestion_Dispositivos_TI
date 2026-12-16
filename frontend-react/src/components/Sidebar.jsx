
import { NavLink } from 'react-router-dom'

function Sidebar({
  esAdministrador,
  esTecnico,
  esDocente,
  sidebarAbierto,
  onCerrarSidebar
}) {
  return (
    <>
      {/* Fondo oscuro para móviles */}
      <div
        className={`sidebar-overlay ${sidebarAbierto ? 'activo' : ''}`}
        onClick={onCerrarSidebar}
      ></div>

      {/* Menú lateral */}
      <aside className={`sidebar ${sidebarAbierto ? 'abierto' : ''}`}>
        <div className="sidebar-header">
          <img
            src="/sell2.png"
            alt="Sello ESPOCH"
            className="sidebar-logo"
          />

          <h2>Gestión de Dispositivos TI</h2>
          <p>ESPOCH - Sede Orellana</p>
        </div>

        <nav className="sidebar-menu">

          {/* Inicio para todos */}
          <NavLink
            to="/inicio"
            className={({ isActive }) =>
              isActive ? 'menu-item active' : 'menu-item'
            }
            onClick={onCerrarSidebar}
          >
            Inicio
          </NavLink>

          {/* Opciones exclusivas del Administrador */}
          {esAdministrador && (
            <>
              <NavLink
                to="/usuarios"
                className={({ isActive }) =>
                  isActive ? 'menu-item active' : 'menu-item'
                }
                onClick={onCerrarSidebar}
              >
                Usuarios
              </NavLink>

              <NavLink
                to="/docentes"
                className={({ isActive }) =>
                  isActive ? 'menu-item active' : 'menu-item'
                }
                onClick={onCerrarSidebar}
              >
                Docentes
              </NavLink>

              <NavLink
                to="/estudiantes"
                className={({ isActive }) =>
                  isActive ? 'menu-item active' : 'menu-item'
                }
                onClick={onCerrarSidebar}
              >
                Estudiantes
              </NavLink>

              <NavLink
                to="/periodos"
                className={({ isActive }) =>
                  isActive ? 'menu-item active' : 'menu-item'
                }
                onClick={onCerrarSidebar}
              >
                Períodos académicos
              </NavLink>

              <NavLink
                to="/dispositivos"
                className={({ isActive }) =>
                  isActive ? 'menu-item active' : 'menu-item'
                }
                onClick={onCerrarSidebar}
              >
                Dispositivos
              </NavLink>
            </>
          )}

          {/* Dispositivos para Técnico */}
          {esTecnico && !esAdministrador && (
            <NavLink
              to="/dispositivos"
              className={({ isActive }) =>
                isActive ? 'menu-item active' : 'menu-item'
              }
              onClick={onCerrarSidebar}
            >
              Dispositivos
            </NavLink>
          )}
{/* Mantenimiento para Administrador y Técnico */}
{(esAdministrador || esTecnico) && (
  <NavLink
    to="/mantenimiento"
    className={({ isActive }) =>
      isActive ? 'menu-item active' : 'menu-item'
    }
    onClick={onCerrarSidebar}
  >
    Mantenimiento
  </NavLink>
)}
          {/* Asignaciones para Administrador y Docente */}
          {(esAdministrador || esDocente) && (
            <NavLink
              to="/asignaciones"
              className={({ isActive }) =>
                isActive ? 'menu-item active' : 'menu-item'
              }
              onClick={onCerrarSidebar}
            >
              Asignación de laptops
            </NavLink>
          )}

{/* Préstamos para Administrador y Docente */}
{(esAdministrador || esDocente) && (
  <NavLink
    to="/prestamos"
    className={({ isActive }) =>
      isActive ? 'menu-item active' : 'menu-item'
    }
    onClick={onCerrarSidebar}
  >
    Préstamos de laptops
  </NavLink>
)}

{/* Mis estudiantes: solo Docente */}
{esDocente && (
  <NavLink
    to="/mis-estudiantes"
    className={({ isActive }) =>
      isActive ? 'menu-item active' : 'menu-item'
    }
    onClick={onCerrarSidebar}
  >
    Mis estudiantes
  </NavLink>
)}

        </nav>
      </aside>
    </>
  )
}

export default Sidebar
