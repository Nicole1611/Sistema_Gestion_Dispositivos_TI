
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'

import './Layout.css'
import '../styles/navbar.css'

import Navbar from '../components/Navbar'
import Sidebar from '../components/Sidebar'

function Layout({ children }) {
  const usuario = JSON.parse(
    sessionStorage.getItem('usuario') || '{}'
  )

  const roles = usuario.roles || []

  const esAdministrador = roles.includes('Administrador')

  const esTecnico =
    roles.includes('Tecnico') || roles.includes('Técnico')

  const esDocente = roles.includes('Docente')

  const navigate = useNavigate()

  const [sidebarAbierto, setSidebarAbierto] = useState(false)

  function cerrarSesion() {
    sessionStorage.removeItem('token')
    sessionStorage.removeItem('usuario')

    navigate('/', { replace: true })
  }

  function cerrarSidebar() {
    setSidebarAbierto(false)
  }

  return (
    <div className="layout">

      <Navbar
        usuario={usuario}
        onAbrirSidebar={() => setSidebarAbierto(!sidebarAbierto)}
        onCerrarSesion={cerrarSesion}
      />

      <Sidebar
        esAdministrador={esAdministrador}
        esTecnico={esTecnico}
        esDocente={esDocente}
        sidebarAbierto={sidebarAbierto}
        onCerrarSidebar={cerrarSidebar}
      />

      <main className="contenido-principal">
        {children}
      </main>

    </div>
  )
}

export default Layout
