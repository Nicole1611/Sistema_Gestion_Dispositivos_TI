
import { useEffect, useState } from 'react'
import Layout from '../layouts/Layout'
import './MisEstudiantes.css'
import '../styles/buttons.css'
import {
  obtenerMisEstudiantes as obtenerMisEstudiantesAPI,
  registrarDevolucion
} from '../services/api'

function MisEstudiantes() {
  const [estudiantes, setEstudiantes] = useState([])
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState('')
  const [buscar, setBuscar] = useState('')
  const [filtroEstado, setFiltroEstado] = useState('Todos')
const [prestamoSeleccionado, setPrestamoSeleccionado] = useState(null)
const [estadoRecepcion, setEstadoRecepcion] = useState('Bueno')
const [guardandoDevolucion, setGuardandoDevolucion] = useState(false)

  useEffect(() => {
    obtenerMisEstudiantes()
  }, [])

  async function obtenerMisEstudiantes() {
    try {
      setCargando(true)
      setError('')

      const respuesta = await fetch(
        'http://localhost:3000/api/prestamos/mis-estudiantes',
        {
          headers: {
            Authorization: `Bearer ${sessionStorage.getItem('token')}`
          }
        }
      )

      const resultado = await respuesta.json()

      if (!respuesta.ok) {
        throw new Error(
          resultado.mensaje || 'Error al consultar los estudiantes.'
        )
      }

      setEstudiantes(resultado.datos || [])

    } catch (error) {
      console.error('Error al consultar estudiantes:', error)
      setError(error.message)
    } finally {
      setCargando(false)
    }
  }

  async function manejarDevolucion() {
  if (!prestamoSeleccionado) return

  try {
    setGuardandoDevolucion(true)

    await registrarDevolucion(
      prestamoSeleccionado.id_prestamo,
      estadoRecepcion
    )

    alert('Devolución registrada correctamente.')

    setPrestamoSeleccionado(null)
    setEstadoRecepcion('Bueno')

    await obtenerMisEstudiantes()

  } catch (error) {
    console.error('Error al registrar devolución:', error)
    alert(error.message)
  } finally {
    setGuardandoDevolucion(false)
  }
}

  const estudiantesFiltrados = estudiantes.filter((estudiante) => {
    const texto = buscar.toLowerCase()

    const coincideBusqueda =
      `${estudiante.nombres} ${estudiante.apellidos}`.toLowerCase().includes(texto) ||
      estudiante.codigo_estudiante.toLowerCase().includes(texto) ||
      estudiante.codigo_laptop.toLowerCase().includes(texto)

    const coincideEstado =
      filtroEstado === 'Todos' ||
      estudiante.estado_prestamo === filtroEstado

    return coincideBusqueda && coincideEstado
  })

  function formatearFecha(fecha) {
    if (!fecha) return '—'

    return new Date(fecha).toLocaleString('es-EC', {
      dateStyle: 'short',
      timeStyle: 'short'
    })
  }

  return (
    <Layout>
      <section className="mis-estudiantes">

        <header className="mis-estudiantes-encabezado">
          <div>
            <h1>Mis estudiantes</h1>
            <p>
              Consulta los estudiantes que tienen o tuvieron laptops
              prestadas por ti.
            </p>
          </div>
        </header>

        <div className="mis-estudiantes-resumen">
          <article>
            <h3>Total de préstamos</h3>
            <p>{estudiantes.length}</p>
          </article>

          <article>
            <h3>Préstamos activos</h3>
            <p>
              {estudiantes.filter(e => e.estado_prestamo === 'Activo').length}
            </p>
          </article>

          <article>
            <h3>Préstamos devueltos</h3>
            <p>
              {estudiantes.filter(e => e.estado_prestamo === 'Devuelto').length}
            </p>
          </article>
        </div>

        <div className="mis-estudiantes-filtros">
          <input
            type="text"
            placeholder="Buscar por estudiante, código o laptop..."
            value={buscar}
            onChange={(e) => setBuscar(e.target.value)}
          />

          <select
            value={filtroEstado}
            onChange={(e) => setFiltroEstado(e.target.value)}
          >
            <option value="Todos">Todos los préstamos</option>
            <option value="Activo">Activos</option>
            <option value="Devuelto">Devueltos</option>
          </select>
        </div>

{prestamoSeleccionado && (
  <div className="devolucion-formulario">
    <h2>Registrar devolución</h2>

    <p>
      Estudiante: <strong>
        {prestamoSeleccionado.nombres} {prestamoSeleccionado.apellidos}
      </strong>
    </p>

    <p>
      Laptop: <strong>
        {prestamoSeleccionado.codigo_laptop}
      </strong>
    </p>

    <div className="devolucion-campo">
      <label htmlFor="estadoRecepcion">
        Condición de la laptop al recibirla:
      </label>

      <select
        id="estadoRecepcion"
        value={estadoRecepcion}
        onChange={(e) => setEstadoRecepcion(e.target.value)}
      >
        <option value="Bueno">Bueno</option>
        <option value="Regular">Regular</option>
        <option value="Dañado">Dañado</option>
      </select>
    </div>

    <div className="devolucion-acciones">
      <button
        type="button"
        className="btn-primary"
        onClick={manejarDevolucion}
        disabled={guardandoDevolucion}
      >
        {guardandoDevolucion
          ? 'Registrando...'
          : 'Confirmar devolución'}
      </button>

      <button
        type="button"
        className="btn-secondary"
        onClick={() => setPrestamoSeleccionado(null)}
        disabled={guardandoDevolucion}
      >
        Cancelar
      </button>
    </div>
  </div>
)}

        <div className="mis-estudiantes-tabla-contenedor">
          {cargando ? (
            <p className="mis-estudiantes-mensaje">
              Cargando estudiantes...
            </p>
          ) : error ? (
            <p className="mis-estudiantes-error">{error}</p>
          ) : estudiantesFiltrados.length === 0 ? (
            <p className="mis-estudiantes-mensaje">
              No se encontraron estudiantes con préstamos.
            </p>
          ) : (
            <table className="mis-estudiantes-tabla">
              <thead>
                <tr>
                  <th>Código</th>
                  <th>Estudiante</th>
                  <th>Laptop</th>
                  <th>Fecha de préstamo</th>
                  <th>Condición de entrega</th>
                  <th>Fecha de devolución</th>
                  <th>Estado</th>
                  <th>Acciones</th>
                </tr>
              </thead>

              <tbody>
                {estudiantesFiltrados.map((estudiante) => (
                  <tr key={estudiante.id_prestamo}>
                    <td>{estudiante.codigo_estudiante}</td>

                    <td>
                      {estudiante.nombres} {estudiante.apellidos}
                    </td>

                    <td>
                      <strong>{estudiante.codigo_laptop}</strong>
                      <br />
                      {estudiante.nombre_laptop}
                    </td>

                    <td>{formatearFecha(estudiante.fecha_entrega)}</td>

                    <td>{estudiante.estado_entrega}</td>

                    <td>{formatearFecha(estudiante.fecha_devolucion)}</td>

                    <td>
                      <span
                        className={`mis-estudiantes-estado ${
                          estudiante.estado_prestamo === 'Activo'
                            ? 'activo'
                            : 'devuelto'
                        }`}
                      >
                        {estudiante.estado_prestamo}
                      </span>
                    </td>
                    <td>
  {estudiante.estado_prestamo === 'Activo' ? (
    <button
      type="button"
      className="btn-primary"
      onClick={() => {
        setPrestamoSeleccionado(estudiante)
        setEstadoRecepcion('Bueno')
      }}
    >
      Registrar devolución
    </button>
  ) : (
    <span>Sin acciones</span>
  )}
</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

      </section>
    </Layout>
  )
}

export default MisEstudiantes
