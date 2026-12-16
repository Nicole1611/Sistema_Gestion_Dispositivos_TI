
import { useEffect, useState } from 'react'
import Layout from '../layouts/Layout'
import './MisEstudiantes.css'
import '../styles/buttons.css'
import {
  registrarDevolucionesMultiples
} from '../services/api'

function MisEstudiantes() {
  const [estudiantes, setEstudiantes] = useState([])
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState('')
  const [buscar, setBuscar] = useState('')
  const [filtroEstado, setFiltroEstado] = useState('Todos')

  // Préstamos seleccionados y condición individual de recepción
  const [seleccionados, setSeleccionados] = useState({})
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
      setSeleccionados({})

    } catch (error) {
      console.error('Error al consultar estudiantes:', error)
      setError(error.message)
    } finally {
      setCargando(false)
    }
  }

  // Seleccionar o deseleccionar un préstamo
  function manejarSeleccion(estudiante) {
    const id = estudiante.id_prestamo

    setSeleccionados(prev => {
      const nuevos = { ...prev }

      if (nuevos[id]) {
        delete nuevos[id]
      } else {
        nuevos[id] = {
          id_prestamo: id,
          estado_recepcion: 'Bueno'
        }
      }

      return nuevos
    })
  }

  // Cambiar condición de recepción de una laptop
  function cambiarCondicion(id_prestamo, estado_recepcion) {
    setSeleccionados(prev => ({
      ...prev,
      [id_prestamo]: {
        ...prev[id_prestamo],
        estado_recepcion
      }
    }))
  }

  // Seleccionar todos los préstamos activos visibles
  function seleccionarTodos() {
    const activos = estudiantesFiltrados.filter(
      e => e.estado_prestamo === 'Activo'
    )

    const todosSeleccionados =
      activos.length > 0 &&
      activos.every(e => seleccionados[e.id_prestamo])

    if (todosSeleccionados) {
      setSeleccionados(prev => {
        const nuevos = { ...prev }

        activos.forEach(e => {
          delete nuevos[e.id_prestamo]
        })

        return nuevos
      })
    } else {
      setSeleccionados(prev => {
        const nuevos = { ...prev }

        activos.forEach(e => {
          if (!nuevos[e.id_prestamo]) {
            nuevos[e.id_prestamo] = {
              id_prestamo: e.id_prestamo,
              estado_recepcion: 'Bueno'
            }
          }
        })

        return nuevos
      })
    }
  }

  // Registrar todas las devoluciones seleccionadas
  async function manejarDevolucionesMultiples() {
    const devoluciones = Object.values(seleccionados)

    if (devoluciones.length === 0) {
      alert('Debes seleccionar al menos un préstamo.')
      return
    }

    const confirmar = window.confirm(
      `¿Deseas registrar la devolución de ${devoluciones.length} laptop(s)?`
    )

    if (!confirmar) return

    try {
      setGuardandoDevolucion(true)

      const resultado = await registrarDevolucionesMultiples(
        devoluciones
      )

      alert(
        resultado.mensaje ||
        'Devoluciones registradas correctamente.'
      )

      setSeleccionados({})
      await obtenerMisEstudiantes()

    } catch (error) {
      console.error('Error al registrar devoluciones:', error)
      alert(error.message)
    } finally {
      setGuardandoDevolucion(false)
    }
  }

  const estudiantesFiltrados = estudiantes.filter((estudiante) => {
    const texto = buscar.toLowerCase()

    const coincideBusqueda =
      `${estudiante.nombres} ${estudiante.apellidos}`
        .toLowerCase()
        .includes(texto) ||
      String(estudiante.codigo_estudiante || '')
        .toLowerCase()
        .includes(texto) ||
      String(estudiante.codigo_laptop || '')
        .toLowerCase()
        .includes(texto)

    const coincideEstado =
      filtroEstado === 'Todos' ||
      estudiante.estado_prestamo === filtroEstado

    return coincideBusqueda && coincideEstado
  })

  const prestamosActivos = estudiantesFiltrados.filter(
    e => e.estado_prestamo === 'Activo'
  )

  const cantidadSeleccionados = Object.keys(seleccionados).length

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

        {/* Resumen */}
        <div className="mis-estudiantes-resumen">
          <article>
            <h3>Total de préstamos</h3>
            <p>{estudiantes.length}</p>
          </article>

          <article>
            <h3>Préstamos activos</h3>
            <p>
              {estudiantes.filter(
                e => e.estado_prestamo === 'Activo'
              ).length}
            </p>
          </article>

          <article>
            <h3>Préstamos devueltos</h3>
            <p>
              {estudiantes.filter(
                e => e.estado_prestamo === 'Devuelto'
              ).length}
            </p>
          </article>
        </div>

        {/* Buscador y filtros */}
        <div className="mis-estudiantes-filtros">
          <input
            type="text"
            placeholder="Buscar por estudiante, código o laptop..."
            value={buscar}
            onChange={e => setBuscar(e.target.value)}
          />

          <select
            value={filtroEstado}
            onChange={e => setFiltroEstado(e.target.value)}
          >
            <option value="Todos">Todos los préstamos</option>
            <option value="Activo">Activos</option>
            <option value="Devuelto">Devueltos</option>
          </select>
        </div>

        {/* Acciones de selección múltiple */}
        {!cargando && !error && (
          <div className="devolucion-multiple">
            <div>
              <h2>Registrar devoluciones</h2>
              <p>
                Selecciona las laptops que estás recibiendo y
                verifica la condición de cada una.
              </p>
            </div>

            <div className="devolucion-multiple-acciones">
              <label className="devolucion-seleccionar-todos">
                <input
                  type="checkbox"
                  checked={
                    prestamosActivos.length > 0 &&
                    prestamosActivos.every(
                      e => seleccionados[e.id_prestamo]
                    )
                  }
                  onChange={seleccionarTodos}
                  disabled={
                    prestamosActivos.length === 0 ||
                    guardandoDevolucion
                  }
                />
                Seleccionar todos los activos
              </label>

              <span>
                {cantidadSeleccionados} préstamo(s) seleccionado(s)
              </span>

              <button
                type="button"
                className="btn-primary"
                onClick={manejarDevolucionesMultiples}
                disabled={
                  cantidadSeleccionados === 0 ||
                  guardandoDevolucion
                }
              >
                {guardandoDevolucion
                  ? 'Registrando devoluciones...'
                  : 'Registrar devoluciones seleccionadas'}
              </button>
            </div>
          </div>
        )}

        {/* Tabla */}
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
                  <th>Seleccionar</th>
                  <th>Código</th>
                  <th>Estudiante</th>
                  <th>Laptop</th>
                  <th>Fecha de préstamo</th>
                  <th>Condición de entrega</th>
                  <th>Condición de recepción</th>
                  <th>Fecha de devolución</th>
                  <th>Estado</th>
                </tr>
              </thead>

              <tbody>
                {estudiantesFiltrados.map(estudiante => {
                  const seleccionado =
                    seleccionados[estudiante.id_prestamo]

                  const activo =
                    estudiante.estado_prestamo === 'Activo'

                  return (
                    <tr key={estudiante.id_prestamo}>
                      <td>
                        {activo ? (
                          <input
                            type="checkbox"
                            checked={!!seleccionado}
                            onChange={() =>
                              manejarSeleccion(estudiante)
                            }
                            disabled={guardandoDevolucion}
                            aria-label={`Seleccionar préstamo de ${estudiante.nombres}`}
                          />
                        ) : (
                          '—'
                        )}
                      </td>

                      <td>{estudiante.codigo_estudiante}</td>

                      <td>
                        {estudiante.nombres} {estudiante.apellidos}
                      </td>

                      <td>
                        <strong>{estudiante.codigo_laptop}</strong>
                        <br />
                        {estudiante.nombre_laptop}
                      </td>

                      <td>
                        {formatearFecha(estudiante.fecha_entrega)}
                      </td>

                      <td>{estudiante.estado_entrega}</td>

                      <td>
                        {seleccionado ? (
                          <select
                            value={seleccionado.estado_recepcion}
                            onChange={e =>
                              cambiarCondicion(
                                estudiante.id_prestamo,
                                e.target.value
                              )
                            }
                            disabled={guardandoDevolucion}
                          >
                            <option value="Bueno">Bueno</option>
                            <option value="Regular">Regular</option>
                            <option value="Dañado">Dañado</option>
                          </select>
                        ) : (
                          estudiante.estado_recepcion || '—'
                        )}
                      </td>

                      <td>
                        {formatearFecha(estudiante.fecha_devolucion)}
                      </td>

                      <td>
                        <span
                          className={`mis-estudiantes-estado ${
                            activo ? 'activo' : 'devuelto'
                          }`}
                        >
                          {estudiante.estado_prestamo}
                        </span>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          )}
        </div>

      </section>
    </Layout>
  )
}

export default MisEstudiantes
