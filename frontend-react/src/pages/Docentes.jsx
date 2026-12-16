
import { useEffect, useState } from 'react'
import Layout from '../layouts/Layout'
import './Docentes.css'

function Docentes() {
  const [docentes, setDocentes] = useState([])
  const [mostrarFormulario, setMostrarFormulario] = useState(false)
  const [cargando, setCargando] = useState(true)
  const [guardando, setGuardando] = useState(false)
  const [mensaje, setMensaje] = useState('')
const [buscar, setBuscar] = useState('')
const [filtroEstado, setFiltroEstado] = useState('Todos')

  const formularioInicial = {
    cedula: '',
    codigoDocente: '',
    nombres: '',
    apellidos: '',
    correo: '',
    telefono: ''
  }

  const [formulario, setFormulario] = useState(formularioInicial)

  // Obtener docentes desde el backend
  async function cargarDocentes() {
    try {
      const token = sessionStorage.getItem('token')

      const respuesta = await fetch('http://localhost:3000/api/docentes', {
        method: 'GET',
        headers: {
          Authorization: `Bearer ${token}`
        }
      })

      const resultado = await respuesta.json()

      if (!respuesta.ok) {
        throw new Error(resultado.mensaje || 'Error al cargar docentes.')
      }

      setDocentes(resultado.datos || [])
    } catch (error) {
      console.error('Error al cargar docentes:', error)
      setMensaje(error.message || 'No se pudieron cargar los docentes.')
    } finally {
      setCargando(false)
    }
  }

  // Cargar docentes al entrar en la página
  useEffect(() => {
    cargarDocentes()
  }, [])

  // Filtrar docentes por cédula, código, nombre, apellido o correo
const docentesFiltrados = docentes.filter((docente) => {
  const texto = buscar.toLowerCase().trim()

  const coincideBusqueda =
    String(docente.cedula || '').toLowerCase().includes(texto) ||
    String(docente.codigo_docente || '').toLowerCase().includes(texto) ||
    String(docente.nombres || '').toLowerCase().includes(texto) ||
    String(docente.apellidos || '').toLowerCase().includes(texto) ||
    String(docente.correo_institucional || '').toLowerCase().includes(texto)

  const coincideEstado =
    filtroEstado === 'Todos' || docente.estado === filtroEstado

  return coincideBusqueda && coincideEstado
})

  // Actualizar los campos del formulario
  function manejarCambio(evento) {
    const { name, value } = evento.target

    setFormulario({
      ...formulario,
      [name]: value
    })
  }

  // Mostrar formulario
  function abrirFormulario() {
    setFormulario(formularioInicial)
    setMensaje('')
    setMostrarFormulario(true)
  }

  // Cancelar y limpiar formulario
  function cancelarFormulario() {
    setFormulario(formularioInicial)
    setMensaje('')
    setMostrarFormulario(false)
  }

  // Registrar docente
  async function guardarDocente(evento) {
    evento.preventDefault()
    setGuardando(true)
    setMensaje('')

    try {
      const token = sessionStorage.getItem('token')

      const datosDocente = {
        cedula: formulario.cedula.trim(),
        codigoDocente: formulario.codigoDocente.trim(),
        nombres: formulario.nombres.trim(),
        apellidos: formulario.apellidos.trim(),
        correo: formulario.correo.trim(),
        telefono: formulario.telefono.trim()
      }

      const respuesta = await fetch('http://localhost:3000/api/docentes', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify(datosDocente)
      })

      const resultado = await respuesta.json()

      if (!respuesta.ok) {
        throw new Error(resultado.mensaje || 'Error al registrar docente.')
      }

      // Limpiar y ocultar formulario
      setFormulario(formularioInicial)
      setMostrarFormulario(false)

      // Actualizar tabla
      await cargarDocentes()

      // Mostrar contraseña temporal
      window.alert(
        `${resultado.mensaje}\n\n` +
        `Contraseña temporal del docente: ${resultado.contrasenaTemporal}\n\n` +
        'Entrégala al docente para que pueda iniciar sesión y cambiarla.'
      )
    } catch (error) {
      console.error('Error al registrar docente:', error)
      setMensaje(error.message)
    } finally {
      setGuardando(false)
    }
  }

  return (
    <Layout>
      <div className="pagina-docentes">

        {/* Encabezado */}
        <header className="encabezado-pagina">
          <h1>Gestión de docentes</h1>
          <p>Administra los docentes registrados en el sistema.</p>
        </header>

        {/* Listado de docentes */}
        <section className="seccion-docentes">

          <div className="barra-acciones">
            <h2>Listado de docentes</h2>

            <button
              type="button"
              className="btn-primary"
              onClick={abrirFormulario}
            >
              Registrar docente
            </button>
          </div>

{/* Búsqueda y filtros */}
<div className="filtros-docentes">

  <div className="form-group">
    <label htmlFor="buscarDocente">Buscar docente</label>
    <input
      type="text"
      id="buscarDocente"
      placeholder="Cédula, código, nombre o correo..."
      value={buscar}
      onChange={(e) => setBuscar(e.target.value)}
    />
  </div>

  <div className="form-group">
    <label htmlFor="filtroEstadoDocente">Filtrar por estado</label>
    <select
      id="filtroEstadoDocente"
      value={filtroEstado}
      onChange={(e) => setFiltroEstado(e.target.value)}
    >
      <option value="Todos">Todos los estados</option>
      <option value="Activo">Activo</option>
      <option value="Inactivo">Inactivo</option>
    </select>
  </div>

</div>
          {mensaje && !mostrarFormulario && (
            <div className="mensaje-docentes">
              {mensaje}
            </div>
          )}

          <div className="tabla-contenedor">
            <table className="tabla">
              <thead>
                <tr>
                  <th>Código</th>
                  <th>Cédula</th>
                  <th>Docente</th>
                  <th>Correo institucional</th>
                  <th>Teléfono</th>
                  <th>Estado</th>
                  <th>Acciones</th>
                </tr>
              </thead>

              <tbody>
                {cargando ? (
                  <tr>
                    <td colSpan="7">Cargando docentes...</td>
                  </tr>
                ) : docentesFiltrados.length === 0 ? (
  <tr>
    <td colSpan="7">
      {docentes.length === 0
        ? 'No hay docentes registrados.'
        : 'No se encontraron docentes con los criterios de búsqueda.'}
    </td>
  </tr>
                ) : (
                  docentesFiltrados.map((docente) => (
                    <tr key={docente.id_docente || docente.codigo_docente}>
                      <td>{docente.codigo_docente}</td>
                      <td>{docente.cedula}</td>
                      <td>
                        {docente.nombres} {docente.apellidos}
                      </td>
                      <td>{docente.correo_institucional}</td>
                      <td>{docente.telefono || '—'}</td>
                      <td>{docente.estado}</td>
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
          <section className="seccion-docentes formulario-docente">

            <div className="encabezado-formulario">
              <div>
                <h2>Registrar docente</h2>
                <p>Ingresa los datos del nuevo docente.</p>
              </div>
            </div>

            <form className="formulario" onSubmit={guardarDocente}>
              <div className="formulario-grid">

                <div className="form-group">
                  <label htmlFor="cedula">Cédula *</label>
                  <input
                    type="text"
                    id="cedula"
                    name="cedula"
                    maxLength="10"
                    pattern="[0-9]{10}"
                    placeholder="Ingrese la cédula"
                    value={formulario.cedula}
                    onChange={manejarCambio}
                    required
                  />
                </div>

                <div className="form-group">
                  <label htmlFor="codigoDocente">Código de docente *</label>
                  <input
                    type="text"
                    id="codigoDocente"
                    name="codigoDocente"
                    maxLength="20"
                    placeholder="Ingrese el código"
                    value={formulario.codigoDocente}
                    onChange={manejarCambio}
                    required
                  />
                </div>

                <div className="form-group">
                  <label htmlFor="nombres">Nombres *</label>
                  <input
                    type="text"
                    id="nombres"
                    name="nombres"
                    maxLength="100"
                    placeholder="Ingrese los nombres"
                    value={formulario.nombres}
                    onChange={manejarCambio}
                    required
                  />
                </div>

                <div className="form-group">
                  <label htmlFor="apellidos">Apellidos *</label>
                  <input
                    type="text"
                    id="apellidos"
                    name="apellidos"
                    maxLength="100"
                    placeholder="Ingrese los apellidos"
                    value={formulario.apellidos}
                    onChange={manejarCambio}
                    required
                  />
                </div>

                <div className="form-group">
                  <label htmlFor="correo">Correo institucional *</label>
                  <input
                    type="email"
                    id="correo"
                    name="correo"
                    maxLength="150"
                    placeholder="correo@espoch.edu.ec"
                    value={formulario.correo}
                    onChange={manejarCambio}
                    required
                  />
                </div>

                <div className="form-group">
                  <label htmlFor="telefono">Teléfono</label>
                  <input
                    type="tel"
                    id="telefono"
                    name="telefono"
                    maxLength="15"
                    placeholder="Ingrese el teléfono"
                    value={formulario.telefono}
                    onChange={manejarCambio}
                  />
                </div>

              </div>

              {mensaje && (
                <div className="mensaje-docentes">
                  {mensaje}
                </div>
              )}

              <div className="acciones-formulario">
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={cancelarFormulario}
                  disabled={guardando}
                >
                  Cancelar
                </button>

                <button
                  type="submit"
                  className="btn-primary"
                  disabled={guardando}
                >
                  {guardando ? 'Guardando...' : 'Guardar docente'}
                </button>
              </div>
            </form>
          </section>
        )}

      </div>
    </Layout>
  )
}

export default Docentes
