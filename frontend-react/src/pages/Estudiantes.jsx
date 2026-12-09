
import { useEffect, useState } from 'react'
import Layout from '../layouts/Layout'
import { obtenerPaos } from '../services/api'
import './Estudiantes.css'

function Estudiantes() {
  const [estudiantes, setEstudiantes] = useState([])
  const [paos, setPaos] = useState([])

  const [mostrarFormulario, setMostrarFormulario] = useState(false)
  const [cargando, setCargando] = useState(true)
  const [guardando, setGuardando] = useState(false)

  const [mensaje, setMensaje] = useState('')
  const [buscar, setBuscar] = useState('')
  const [filtroNivel, setFiltroNivel] = useState('Todos')
  const [filtroEstado, setFiltroEstado] = useState('Todos')

  const [formulario, setFormulario] = useState({
    cedula: '',
    codigoEstudiante: '',
    nombres: '',
    apellidos: '',
    correo: '',
    telefono: '',
    carrera: 'Tecnologías de la Información',
    id_pao: ''
  })

  const token = sessionStorage.getItem('token')

  // Obtener estudiantes
  async function cargarEstudiantes() {
    try {
      setCargando(true)

      const respuesta = await fetch(
        'http://localhost:3000/api/estudiantes',
        {
          headers: {
            Authorization: `Bearer ${token}`
          }
        }
      )

      const resultado = await respuesta.json()

      if (!respuesta.ok) {
        throw new Error(resultado.mensaje)
      }

      setEstudiantes(resultado.datos || [])

    } catch (error) {
      setMensaje(error.message || 'No se pudieron cargar los estudiantes.')
    } finally {
      setCargando(false)
    }
  }

  // Obtener PAO activos
  async function cargarPaos() {
    try {
      const respuesta = await obtenerPaos()
      setPaos(respuesta.datos || [])
    } catch (error) {
      setMensaje(error.message || 'No se pudieron cargar los PAO.')
    }
  }

  // Cargar información inicial
  useEffect(() => {
    cargarEstudiantes()
    cargarPaos()
  }, [])

  // Filtrar estudiantes
  const estudiantesFiltrados = estudiantes.filter((estudiante) => {
    const texto = buscar.toLowerCase().trim()

    const coincideBusqueda =
      estudiante.cedula?.toLowerCase().includes(texto) ||
      estudiante.codigo_estudiante?.toLowerCase().includes(texto) ||
      estudiante.nombres?.toLowerCase().includes(texto) ||
      estudiante.apellidos?.toLowerCase().includes(texto)

    const coincideNivel =
      filtroNivel === 'Todos' ||
      String(estudiante.nivel) === filtroNivel

    const coincideEstado =
      filtroEstado === 'Todos' ||
      estudiante.estado === filtroEstado

    return coincideBusqueda && coincideNivel && coincideEstado
  })

  // Actualizar campos del formulario
  function manejarCambio(e) {
    const { name, value } = e.target

    setFormulario((anterior) => ({
      ...anterior,
      [name]: value
    }))
  }

  // Limpiar formulario
  function limpiarFormulario() {
    setFormulario({
      cedula: '',
      codigoEstudiante: '',
      nombres: '',
      apellidos: '',
      correo: '',
      telefono: '',
      carrera: 'Tecnologías de la Información',
      id_pao: ''
    })
  }

  // Cancelar registro
  function cancelarRegistro() {
    limpiarFormulario()
    setMostrarFormulario(false)
    setMensaje('')
  }

  // Registrar estudiante
  async function registrarEstudiante(e) {
    e.preventDefault()

    try {
      setGuardando(true)
      setMensaje('')

      const respuesta = await fetch(
        'http://localhost:3000/api/estudiantes',
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`
          },
          body: JSON.stringify(formulario)
        }
      )

      const resultado = await respuesta.json()

      if (!respuesta.ok) {
        throw new Error(resultado.mensaje)
      }

      limpiarFormulario()
      setMostrarFormulario(false)

      await cargarEstudiantes()

      alert(
        resultado.mensaje || 'Estudiante registrado correctamente.'
      )

    } catch (error) {
      setMensaje(error.message || 'Error al registrar estudiante.')
    } finally {
      setGuardando(false)
    }
  }

  return (
    <Layout>
      <section className="pagina-estudiantes">

        <header className="encabezado-pagina">
          <h1>Gestión de estudiantes</h1>
          <p>Administra los estudiantes registrados en el sistema</p>
        </header>

        <section className="seccion-estudiantes">

          <div className="barra-acciones">
            <h2>Listado de estudiantes</h2>

            <button
              type="button"
              className="btn-primary"
              onClick={() => {
                setMensaje('')
                setMostrarFormulario(true)
              }}
            >
              Registrar estudiante
            </button>
          </div>

          {/* Búsqueda y filtros */}
          <div className="filtros-estudiantes">

            <div className="form-group">
              <label htmlFor="buscarEstudiante">
                Buscar estudiante
              </label>

              <input
                type="text"
                id="buscarEstudiante"
                placeholder="Cédula, código o nombre..."
                value={buscar}
                onChange={(e) => setBuscar(e.target.value)}
              />
            </div>

            <div className="form-group">
              <label htmlFor="filtroNivel">Filtrar por PAO</label>

              <select
                id="filtroNivel"
                value={filtroNivel}
                onChange={(e) => setFiltroNivel(e.target.value)}
              >
                <option value="Todos">Todos los PAO</option>

                <option value="0">PAO 0 - Nivelación</option>

                {Array.from({ length: 9 }, (_, i) => (
                  <option key={i + 1} value={String(i + 1)}>
                    PAO {i + 1}
                  </option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label htmlFor="filtroEstado">
                Filtrar por estado
              </label>

              <select
                id="filtroEstado"
                value={filtroEstado}
                onChange={(e) => setFiltroEstado(e.target.value)}
              >
                <option value="Todos">Todos los estados</option>
                <option value="Activo">Activo</option>
                <option value="Inactivo">Inactivo</option>
              </select>
            </div>

          </div>

          {mensaje && (
            <p className="mensaje-estudiantes">{mensaje}</p>
          )}

          {/* Tabla de estudiantes */}
          <div className="tabla-contenedor">
            <table className="tabla">
              <thead>
                <tr>
                  <th>Código</th>
                  <th>Cédula</th>
                  <th>Estudiante</th>
                  <th>Correo institucional</th>
                  <th>PAO</th>
                  <th>Período académico</th>
                  <th>Estado</th>
                  <th>Acciones</th>
                </tr>
              </thead>

              <tbody>
                {cargando ? (
                  <tr>
                    <td colSpan="7">Cargando estudiantes...</td>
                  </tr>
                ) : estudiantesFiltrados.length === 0 ? (
                  <tr>
                    <td colSpan="7">
                      {estudiantes.length === 0
                        ? 'No hay estudiantes registrados.'
                        : 'No se encontraron estudiantes con los criterios de búsqueda.'}
                    </td>
                  </tr>
                ) : (
                  estudiantesFiltrados.map((estudiante) => (
                    <tr key={estudiante.id_estudiante}>
                      <td>{estudiante.codigo_estudiante}</td>
                      <td>{estudiante.cedula}</td>

                      <td>
                        {estudiante.nombres} {estudiante.apellidos}
                      </td>

                      <td>{estudiante.correo_institucional}</td>

                      <td>
  {estudiante.nivel === 0
    ? 'PAO 0 - Nivelación'
    : `PAO ${estudiante.nivel}`}
</td>

<td>{estudiante.periodo_academico}</td>

<td>{estudiante.estado}</td>

                      <td>—</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

        </section>

        {/* Formulario de registro */}
        {mostrarFormulario && (
          <section className="seccion-estudiantes formulario-estudiante">

            <div className="encabezado-formulario">
              <div>
                <h2>Registrar estudiante</h2>
                <p>Ingresa los datos del nuevo estudiante.</p>
              </div>
            </div>

            <form onSubmit={registrarEstudiante}>

              <div className="formulario-grid">

                <div className="form-group">
                  <label>Cédula *</label>

                  <input
                    type="text"
                    name="cedula"
                    value={formulario.cedula}
                    onChange={manejarCambio}
                    maxLength="10"
                    pattern="[0-9]{10}"
                    placeholder="Ingrese la cédula"
                    required
                  />
                </div>

                <div className="form-group">
                  <label>Código de estudiante *</label>

                  <input
                    type="text"
                    name="codigoEstudiante"
                    value={formulario.codigoEstudiante}
                    onChange={manejarCambio}
                    maxLength="4"
                    pattern="[0-9]{4}"
                    placeholder="Ej. 0123"
                    required
                  />
                </div>

                <div className="form-group">
                  <label>Nombres *</label>

                  <input
                    type="text"
                    name="nombres"
                    value={formulario.nombres}
                    onChange={manejarCambio}
                    maxLength="100"
                    required
                  />
                </div>

                <div className="form-group">
                  <label>Apellidos *</label>

                  <input
                    type="text"
                    name="apellidos"
                    value={formulario.apellidos}
                    onChange={manejarCambio}
                    maxLength="100"
                    required
                  />
                </div>

                <div className="form-group">
                  <label>Correo institucional *</label>

                  <input
                    type="email"
                    name="correo"
                    value={formulario.correo}
                    onChange={manejarCambio}
                    maxLength="150"
                    placeholder="correo@espoch.edu.ec"
                    required
                  />
                </div>

                <div className="form-group">
                  <label>Teléfono</label>

                  <input
                    type="tel"
                    name="telefono"
                    value={formulario.telefono}
                    onChange={manejarCambio}
                    maxLength="15"
                    placeholder="Ingrese el teléfono"
                  />
                </div>

                <div className="form-group">
                  <label>Carrera *</label>

                  <input
                    type="text"
                    name="carrera"
                    value={formulario.carrera}
                    readOnly
                  />
                </div>

                <div className="form-group">
                  <label>Período académico y PAO *</label>

                  <select
                    name="id_pao"
                    value={formulario.id_pao}
                    onChange={manejarCambio}
                    required
                  >
                    <option value="">
                      Seleccione el PAO
                    </option>

                    {paos.map((pao) => (
                      <option
                        key={pao.id_pao}
                        value={pao.id_pao}
                      >
                        PAO {pao.nivel === 0
                          ? '0 - Nivelación'
                          : pao.nivel}
                        {' - '}
                        {pao.periodo_academico}
                      </option>
                    ))}
                  </select>

                  {paos.length === 0 && (
                    <small>
                      No hay PAO activos disponibles.
                    </small>
                  )}
                </div>

              </div>

              <div className="formulario-acciones">

                <button
                  type="button"
                  className="btn-secondary"
                  onClick={cancelarRegistro}
                >
                  Cancelar
                </button>

                <button
                  type="submit"
                  className="btn-primary"
                  disabled={guardando || paos.length === 0}
                >
                  {guardando
                    ? 'Guardando...'
                    : 'Guardar estudiante'}
                </button>

              </div>

            </form>
          </section>
        )}

      </section>
    </Layout>
  )
}

export default Estudiantes
