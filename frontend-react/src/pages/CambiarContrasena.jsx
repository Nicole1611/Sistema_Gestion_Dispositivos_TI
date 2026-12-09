
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import './CambiarContrasena.css'

function CambiarContrasena() {
  const navigate = useNavigate()

  const [contrasenaActual, setContrasenaActual] = useState('')
  const [contrasenaNueva, setContrasenaNueva] = useState('')
  const [confirmarContrasena, setConfirmarContrasena] = useState('')
  const [mensaje, setMensaje] = useState('')
  const [cargando, setCargando] = useState(false)

  async function manejarCambioContrasena(e) {
    e.preventDefault()
    setMensaje('')

    const token = sessionStorage.getItem('token')

    if (!token) {
      setMensaje('Debes iniciar sesión nuevamente.')
      return
    }

    if (contrasenaNueva.length < 12 || contrasenaNueva.length > 64) {
      setMensaje('La contraseña debe tener entre 12 y 64 caracteres.')
      return
    }

    if (contrasenaNueva !== confirmarContrasena) {
      setMensaje('Las contraseñas no coinciden.')
      return
    }

    try {
      setCargando(true)

      const respuesta = await fetch(
        'http://localhost:3000/api/auth/cambiar-contrasena',
        {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            contrasenaActual,
            contrasenaNueva,
            confirmarContrasena,
          }),
        }
      )

      const resultado = await respuesta.json()

      if (!respuesta.ok) {
        throw new Error(resultado.mensaje || 'Error al cambiar la contraseña.')
      }

      setMensaje('Contraseña actualizada correctamente.')

      sessionStorage.setItem('token', resultado.token)

      const usuario = JSON.parse(
        sessionStorage.getItem('usuario') || '{}'
      )

      usuario.debe_cambiar_contrasena = false

      sessionStorage.setItem('usuario', JSON.stringify(usuario))

      setTimeout(() => {
        navigate('/inicio', { replace: true })
      }, 1500)

    } catch (error) {
      setMensaje(error.message)
    } finally {
      setCargando(false)
    }
  }

  return (
    <main className="contenedor-cambio">
      <section className="tarjeta-cambio">
        <h1>Cambiar contraseña</h1>

        <p>
          Actualiza tu contraseña para mantener segura tu cuenta.
        </p>

        <form onSubmit={manejarCambioContrasena}>
          <div className="form-group">
            <label htmlFor="contrasenaActual">
              Contraseña actual
            </label>
            <input
              type="password"
              id="contrasenaActual"
              value={contrasenaActual}
              onChange={(e) => setContrasenaActual(e.target.value)}
              minLength={12}
              maxLength={64}
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="contrasenaNueva">
              Nueva contraseña
            </label>
            <input
              type="password"
              id="contrasenaNueva"
              value={contrasenaNueva}
              onChange={(e) => setContrasenaNueva(e.target.value)}
              minLength={12}
              maxLength={64}
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="confirmarContrasena">
              Confirmar nueva contraseña
            </label>
            <input
              type="password"
              id="confirmarContrasena"
              value={confirmarContrasena}
              onChange={(e) => setConfirmarContrasena(e.target.value)}
              minLength={12}
              maxLength={64}
              required
            />
          </div>

          <button type="submit" disabled={cargando}>
            {cargando ? 'Actualizando...' : 'Cambiar contraseña'}
          </button>

          <p className="mensaje-cambio">{mensaje}</p>
        </form>
      </section>
    </main>
  )
}

export default CambiarContrasena
