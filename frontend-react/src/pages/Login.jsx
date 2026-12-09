import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { iniciarSesion } from '../services/api'
import './Login.css'

function Login() {
  const navigate = useNavigate()

  const [correo, setCorreo] = useState('')
  const [contrasena, setContrasena] = useState('')
  const [mensaje, setMensaje] = useState('')
  const [cargando, setCargando] = useState(false)

  async function manejarInicioSesion(e) {
    e.preventDefault()

    setMensaje('')
    setCargando(true)

    try {
      const resultado = await iniciarSesion(correo, contrasena)

      // Guardar token y usuario
      sessionStorage.setItem('token', resultado.token)
      sessionStorage.setItem('usuario', JSON.stringify(resultado.usuario))

      // Redirigir según el estado de la cuenta
      if (resultado.usuario.debe_cambiar_contrasena) {
        navigate('/cambiar-contrasena')
      } else {
        navigate('/inicio')
      }

    } catch (error) {
      setMensaje(error.message)
    } finally {
      setCargando(false)
    }
  }

  return (
    <main className="login-page">
      <section className="login-card">

        <div className="login-header">
          <img
            src="/sell2.png"
            alt="Sello ESPOCH"
            className="login-logo"
          />

          <h1>Gestión de Dispositivos TI</h1>
          <h2>ESPOCH - Sede Orellana</h2>

          <p>Ingresa tus credenciales para acceder al sistema</p>
        </div>

        <form className="login-form" onSubmit={manejarInicioSesion}>
          <div className="login-group">
            <label htmlFor="correo">Correo institucional</label>
            <input
              type="email"
              id="correo"
              placeholder="Ingrese su correo institucional"
              value={correo}
              onChange={(e) => setCorreo(e.target.value)}
              required
            />
          </div>

          <div className="login-group">
            <label htmlFor="contrasena">Contraseña</label>
            <input
              type="password"
              id="contrasena"
              placeholder="Ingrese su contraseña"
              value={contrasena}
              onChange={(e) => setContrasena(e.target.value)}
              required
            />
          </div>

          {mensaje && (
            <p className="login-error">
              {mensaje}
            </p>
          )}

          <button
            type="submit"
            className="login-button"
            disabled={cargando}
          >
            {cargando ? 'Ingresando...' : 'Iniciar sesión'}
          </button>
        </form>

        <footer className="login-footer">
          <p>Facultad de Informática y Electrónica</p>
          <p>Carrera de Tecnologías de la Información</p>
        </footer>

      </section>
    </main>
  )
}

export default Login