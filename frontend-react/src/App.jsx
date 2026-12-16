
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'

import Login from './pages/Login'
import Inicio from './pages/Inicio'
import Usuarios from './pages/Usuarios'
import Docentes from './pages/Docentes'
import Estudiantes from './pages/Estudiantes'
import Dispositivos from './pages/Dispositivos'
import Periodos from './pages/Periodos'
import Asignaciones from './pages/Asignaciones'
import Prestamos from './pages/Prestamos';
import MisEstudiantes from './pages/MisEstudiantes'
import Mantenimiento from './pages/Mantenimiento';

import ProtectedRoute from './components/ProtectedRoute'
import RoleRoute from './components/RoleRoute'
import CambiarContrasena from './pages/CambiarContrasena'

function App() {
  return (
    <BrowserRouter>
      <Routes>

        {/* Login público */}
        <Route path="/" element={<Login />} />

        {/* Inicio: cualquier usuario autenticado */}
        <Route
          path="/inicio"
          element={
            <ProtectedRoute>
              <Inicio />
            </ProtectedRoute>
          }
        />

        {/* Cambiar contraseña */}
        <Route
          path="/cambiar-contrasena"
          element={
            <ProtectedRoute>
              <CambiarContrasena />
            </ProtectedRoute>
          }
        />

        {/* Usuarios: solo Administrador */}
        <Route
          path="/usuarios"
          element={
            <ProtectedRoute>
              <RoleRoute rolesPermitidos={['Administrador']}>
                <Usuarios />
              </RoleRoute>
            </ProtectedRoute>
          }
        />

        {/* Docentes: solo Administrador */}
        <Route
          path="/docentes"
          element={
            <ProtectedRoute>
              <RoleRoute rolesPermitidos={['Administrador']}>
                <Docentes />
              </RoleRoute>
            </ProtectedRoute>
          }
        />

        {/* Estudiantes: solo Administrador */}
        <Route
          path="/estudiantes"
          element={
            <ProtectedRoute>
              <RoleRoute rolesPermitidos={['Administrador']}>
                <Estudiantes />
              </RoleRoute>
            </ProtectedRoute>
          }
        />

{/* Dispositivos: Administrador y Técnico */}
<Route
  path="/dispositivos"
  element={
    <ProtectedRoute>
      <RoleRoute rolesPermitidos={['Administrador', 'Tecnico']}>
        <Dispositivos />
      </RoleRoute>
    </ProtectedRoute>
  }
/>

<Route
  path="/periodos"
  element={
    <ProtectedRoute>
      <RoleRoute rolesPermitidos={['Administrador']}>
        <Periodos />
      </RoleRoute>
    </ProtectedRoute>
  }
/>


{/* Asignaciones: Administrador y Docente */}
<Route
  path="/asignaciones"
  element={
    <ProtectedRoute>
      <RoleRoute rolesPermitidos={['Administrador', 'Docente']}>
        <Asignaciones />
      </RoleRoute>
    </ProtectedRoute>
  }
/>

{/* Préstamos: Administrador y Docente */}
<Route
  path="/prestamos"
  element={
    <ProtectedRoute>
      <RoleRoute rolesPermitidos={['Administrador', 'Docente']}>
        <Prestamos />
      </RoleRoute>
    </ProtectedRoute>
  }
/>

{/* Mis estudiantes: solo Docente */}
<Route
  path="/mis-estudiantes"
  element={
    <ProtectedRoute>
      <RoleRoute rolesPermitidos={['Docente']}>
        <MisEstudiantes />
      </RoleRoute>
    </ProtectedRoute>
  }
/>
{/* Mantenimiento: Administrador y Técnico */}
<Route
  path="/mantenimiento"
  element={
    <ProtectedRoute>
      <RoleRoute rolesPermitidos={['Administrador', 'Tecnico']}>
        <Mantenimiento />
      </RoleRoute>
    </ProtectedRoute>
  }
/>
        {/* Ruta desconocida */}
        <Route path="*" element={<Navigate to="/" replace />} />

      </Routes>
    </BrowserRouter>
  )
}

export default App
