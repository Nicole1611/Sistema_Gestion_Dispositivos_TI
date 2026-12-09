
import { useEffect, useState } from 'react'
import Layout from '../layouts/Layout'
import './Dispositivos.css'

function Dispositivos() {
  const token = sessionStorage.getItem('token')

  const [dispositivos, setDispositivos] = useState([])
  const [tipos, setTipos] = useState([])
  const [marcas, setMarcas] = useState([])
  const [estados, setEstados] = useState([])

  const [mostrarFormulario, setMostrarFormulario] = useState(false)
  const [dispositivoEnEdicion, setDispositivoEnEdicion] = useState(null)
  const [dispositivoDetalle, setDispositivoDetalle] = useState(null)

  const [buscar, setBuscar] = useState('')
  const [filtroTipo, setFiltroTipo] = useState('Todos')
  const [filtroEstado, setFiltroEstado] = useState('Todos')

  const [cargando, setCargando] = useState(true)
  const [guardando, setGuardando] = useState(false)
  const [mensaje, setMensaje] = useState('')

  const formularioInicial = {
    codigo: '',
    nombre: '',
    id_tipo: '',
    id_marca: '',
    modelo: '',
    numero_serie: '',
    id_estado: '',
    descripcion: ''
  }

  const [formulario, setFormulario] = useState(formularioInicial)

  // Cargar catálogos
  async function cargarCatalogos() {
    try {
      const respuesta = await fetch(
        'http://localhost:3000/api/dispositivos/catalogos',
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

      setTipos(resultado.datos.tipos || [])
      setMarcas(resultado.datos.marcas || [])
      setEstados(resultado.datos.estados || [])
    } catch (error) {
      setMensaje(error.message || 'Error al cargar los catálogos.')
    }
  }

  // Consultar dispositivos
  async function cargarDispositivos() {
    try {
      setCargando(true)

      const respuesta = await fetch(
        'http://localhost:3000/api/dispositivos',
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

      setDispositivos(resultado.datos || [])
    } catch (error) {
      setMensaje(error.message || 'No se pudieron cargar los dispositivos.')
    } finally {
      setCargando(false)
    }
  }

  useEffect(() => {
    cargarCatalogos()
    cargarDispositivos()
  }, [])

  // Manejar cambios del formulario
  function manejarCambio(e) {
    const { name, value } = e.target

    setFormulario({
      ...formulario,
      [name]: value
    })
  }

  // Limpiar formulario
  function limpiarFormulario() {
    setFormulario(formularioInicial)
    setDispositivoEnEdicion(null)
  }

  // Abrir formulario de registro
  function abrirFormulario() {
    limpiarFormulario()
    setDispositivoDetalle(null)
    setMensaje('')
    setMostrarFormulario(true)
  }

  // Cancelar formulario
  function cancelarFormulario() {
    limpiarFormulario()
    setMostrarFormulario(false)
    setMensaje('')
  }

  // Ver detalle
  function verDetalle(dispositivo) {
    setDispositivoDetalle(dispositivo)
    setMostrarFormulario(false)
  }

  // Preparar edición
  function editarDispositivo(dispositivo) {
    setDispositivoEnEdicion(dispositivo.id_dispositivo)
    setDispositivoDetalle(null)

    setFormulario({
      codigo: dispositivo.codigo || '',
      nombre: dispositivo.nombre || '',
      id_tipo: String(dispositivo.id_tipo || ''),
      id_marca: String(dispositivo.id_marca || ''),
      modelo: dispositivo.modelo || '',
      numero_serie: dispositivo.numero_serie || '',
      id_estado: String(dispositivo.id_estado || ''),
      descripcion: dispositivo.descripcion || ''
    })

    setMostrarFormulario(true)
    setMensaje('')
  }

  // Registrar o actualizar dispositivo
  async function guardarDispositivo(e) {
    e.preventDefault()

    try {
      setGuardando(true)
      setMensaje('')

      const datosDispositivo = {
        codigo: formulario.codigo.trim(),
        nombre: formulario.nombre.trim(),
        id_tipo: formulario.id_tipo,
        id_marca: formulario.id_marca,
        modelo: formulario.modelo.trim(),
        numero_serie: formulario.numero_serie.trim(),
        descripcion: formulario.descripcion.trim()
      }

      let url = 'http://localhost:3000/api/dispositivos'
      let metodo = 'POST'

      if (dispositivoEnEdicion !== null) {
        url += `/${dispositivoEnEdicion}`
        metodo = 'PUT'
      } else {
        datosDispositivo.id_estado = formulario.id_estado
      }

      const respuesta = await fetch(url, {
        method: metodo,
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify(datosDispositivo)
      })

      const resultado = await respuesta.json()

      if (!respuesta.ok) {
        throw new Error(resultado.mensaje)
      }

      alert(resultado.mensaje)

      limpiarFormulario()
      setMostrarFormulario(false)
      await cargarDispositivos()
    } catch (error) {
      setMensaje(error.message || 'Error al guardar el dispositivo.')
    } finally {
      setGuardando(false)
    }
  }

  // Filtrar dispositivos
  const dispositivosFiltrados = dispositivos.filter((dispositivo) => {
    const texto = buscar.toLowerCase().trim()

    const coincideBusqueda =
      String(dispositivo.codigo || '').toLowerCase().includes(texto) ||
      String(dispositivo.nombre || '').toLowerCase().includes(texto)

    const coincideTipo =
      filtroTipo === 'Todos' ||
      String(dispositivo.id_tipo) === filtroTipo

    const coincideEstado =
      filtroEstado === 'Todos' ||
      String(dispositivo.id_estado) === filtroEstado

    return coincideBusqueda && coincideTipo && coincideEstado
  })

  return (
    <Layout>
      <main className="pagina-dispositivos">

        {/* Encabezado */}
        <header className="encabezado-pagina">
          <h1>Gestión de dispositivos</h1>
          <p>Administra los dispositivos tecnológicos de la carrera.</p>
        </header>

        {/* Listado */}
        <section className="seccion-dispositivos">

          <div className="barra-acciones">
            <h2>Listado de dispositivos</h2>

            <button
              type="button"
              className="btn-primary"
              onClick={abrirFormulario}
            >
              Registrar dispositivo
            </button>
          </div>

          {/* Búsqueda y filtros */}
          <div className="filtros-dispositivos">

            <div className="busqueda-dispositivo">
              <label>Buscar dispositivo</label>
              <input
                type="text"
                placeholder="Buscar por código o nombre..."
                value={buscar}
                onChange={(e) => setBuscar(e.target.value)}
              />
            </div>

            <div className="filtro-tipo">
              <label>Filtrar por tipo</label>
              <select
                value={filtroTipo}
                onChange={(e) => setFiltroTipo(e.target.value)}
              >
                <option value="Todos">Todos los tipos</option>
                {tipos.map((tipo) => (
                  <option key={tipo.id_tipo} value={tipo.id_tipo}>
                    {tipo.nombre}
                  </option>
                ))}
              </select>
            </div>

            <div className="filtro-estado">
              <label>Filtrar por estado</label>
              <select
                value={filtroEstado}
                onChange={(e) => setFiltroEstado(e.target.value)}
              >
                <option value="Todos">Todos los estados</option>
                {estados.map((estado) => (
                  <option key={estado.id_estado} value={estado.id_estado}>
                    {estado.nombre}
                  </option>
                ))}
              </select>
            </div>

            <div className="contador-dispositivos">
              {dispositivosFiltrados.length} dispositivos
            </div>
          </div>

          {mensaje && <p className="mensaje-dispositivos">{mensaje}</p>}

          {/* Tabla */}
          <div className="tabla-contenedor">
            <table className="tabla">
              <thead>
                <tr>
                  <th>Código</th>
                  <th>Nombre</th>
                  <th>Tipo</th>
                  <th>Marca</th>
                  <th>Modelo</th>
                  <th>Estado</th>
                  <th>Acciones</th>
                </tr>
              </thead>

              <tbody>
                {cargando ? (
                  <tr>
                    <td colSpan="7">Cargando dispositivos...</td>
                  </tr>
                ) : dispositivosFiltrados.length === 0 ? (
                  <tr>
                    <td colSpan="7">
                      No se encontraron dispositivos en el inventario.
                    </td>
                  </tr>
                ) : (
                  dispositivosFiltrados.map((dispositivo) => (
                    <tr key={dispositivo.id_dispositivo}>
                      <td>{dispositivo.codigo}</td>
                      <td>{dispositivo.nombre}</td>
                      <td>{dispositivo.tipo}</td>
                      <td>{dispositivo.marca}</td>
                      <td>{dispositivo.modelo || '—'}</td>
                      <td>{dispositivo.estado}</td>
                      <td>
                        <div className="acciones-dispositivo">
                          <button
                            type="button"
                            className="btn-secondary"
                            onClick={() => verDetalle(dispositivo)}
                          >
                            Ver detalle
                          </button>

                          <button
                            type="button"
                            className="btn-primary"
                            onClick={() => editarDispositivo(dispositivo)}
                          >
                            Editar
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </section>

        {/* Detalle del dispositivo */}
        {dispositivoDetalle && (
          <section className="seccion-dispositivos detalle-dispositivo">

            <div className="encabezado-formulario">
              <div>
                <h2>Detalle del dispositivo</h2>
                <p>Información completa del dispositivo seleccionado.</p>
              </div>

              <button
                type="button"
                className="btn-secondary"
                onClick={() => setDispositivoDetalle(null)}
              >
                Cerrar
              </button>
            </div>

            <div className="detalle-grid">
              <div className="detalle-item">
                <span>Código de inventario</span>
                <strong>{dispositivoDetalle.codigo || '—'}</strong>
              </div>

              <div className="detalle-item">
                <span>Nombre</span>
                <strong>{dispositivoDetalle.nombre || '—'}</strong>
              </div>

              <div className="detalle-item">
                <span>Tipo</span>
                <strong>{dispositivoDetalle.tipo || '—'}</strong>
              </div>

              <div className="detalle-item">
                <span>Marca</span>
                <strong>{dispositivoDetalle.marca || '—'}</strong>
              </div>

              <div className="detalle-item">
                <span>Modelo</span>
                <strong>{dispositivoDetalle.modelo || '—'}</strong>
              </div>

              <div className="detalle-item">
                <span>Número de serie</span>
                <strong>{dispositivoDetalle.numero_serie || '—'}</strong>
              </div>

              <div className="detalle-item">
                <span>Estado</span>
                <strong>{dispositivoDetalle.estado || '—'}</strong>
              </div>

              <div className="detalle-item">
                <span>Fecha de registro</span>
                <strong>
                  {dispositivoDetalle.fecha_registro
                    ? new Date(dispositivoDetalle.fecha_registro).toLocaleDateString('es-EC')
                    : '—'}
                </strong>
              </div>

              <div className="detalle-item detalle-descripcion">
                <span>Observaciones</span>
                <strong>
                  {dispositivoDetalle.descripcion || 'Sin observaciones'}
                </strong>
              </div>
            </div>
          </section>
        )}

        {/* Formulario de dispositivo */}
        {mostrarFormulario && (
          <section className="seccion-dispositivos formulario-dispositivo">

            <div className="encabezado-formulario">
              <div>
                <h2>
                  {dispositivoEnEdicion
                    ? 'Actualizar dispositivo'
                    : 'Registrar dispositivo'}
                </h2>

                <p>
                  {dispositivoEnEdicion
                    ? 'Modifica los datos del dispositivo seleccionado.'
                    : 'Ingresa los datos del nuevo dispositivo tecnológico.'}
                </p>
              </div>
            </div>

            <form className="formulario" onSubmit={guardarDispositivo}>
              <div className="formulario-grid">

                <div className="form-group">
                  <label>Código *</label>
                  <input
                    type="text"
                    name="codigo"
                    value={formulario.codigo}
                    onChange={manejarCambio}
                    maxLength="30"
                    placeholder="Ej. DIS-001"
                    required
                  />
                </div>

                <div className="form-group">
                  <label>Nombre *</label>
                  <input
                    type="text"
                    name="nombre"
                    value={formulario.nombre}
                    onChange={manejarCambio}
                    maxLength="100"
                    placeholder="Ej. Laptop para docentes"
                    required
                  />
                </div>

                <div className="form-group">
                  <label>Tipo *</label>
                  <select
                    name="id_tipo"
                    value={formulario.id_tipo}
                    onChange={manejarCambio}
                    required
                  >
                    <option value="">Seleccione el tipo</option>
                    {tipos.map((tipo) => (
                      <option key={tipo.id_tipo} value={tipo.id_tipo}>
                        {tipo.nombre}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="form-group">
                  <label>Marca *</label>
                  <select
                    name="id_marca"
                    value={formulario.id_marca}
                    onChange={manejarCambio}
                    required
                  >
                    <option value="">Seleccione la marca</option>
                    {marcas.map((marca) => (
                      <option key={marca.id_marca} value={marca.id_marca}>
                        {marca.nombre}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="form-group">
                  <label>Modelo</label>
                  <input
                    type="text"
                    name="modelo"
                    value={formulario.modelo}
                    onChange={manejarCambio}
                    maxLength="80"
                    placeholder="Ingrese el modelo"
                  />
                </div>

                <div className="form-group">
                  <label>Número de serie</label>
                  <input
                    type="text"
                    name="numero_serie"
                    value={formulario.numero_serie}
                    onChange={manejarCambio}
                    maxLength="80"
                    placeholder="Ingrese el número de serie"
                  />
                </div>

                {/* Estado solo al registrar */}
                {!dispositivoEnEdicion && (
                  <div className="form-group">
                    <label>Estado *</label>
                    <select
                      name="id_estado"
                      value={formulario.id_estado}
                      onChange={manejarCambio}
                      required
                    >
                      <option value="">Seleccione el estado</option>
                      {estados.map((estado) => (
                        <option key={estado.id_estado} value={estado.id_estado}>
                          {estado.nombre}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                <div className="form-group">
                  <label>Descripción</label>
                  <input
                    type="text"
                    name="descripcion"
                    value={formulario.descripcion}
                    onChange={manejarCambio}
                    maxLength="250"
                    placeholder="Detalles adicionales"
                  />
                </div>

              </div>

              {mensaje && <p className="mensaje-dispositivos">{mensaje}</p>}

              <div className="formulario-acciones">
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={cancelarFormulario}
                >
                  Cancelar
                </button>

                <button
                  type="submit"
                  className="btn-primary"
                  disabled={guardando}
                >
                  {guardando
                    ? 'Guardando...'
                    : dispositivoEnEdicion
                      ? 'Guardar cambios'
                      : 'Guardar dispositivo'}
                </button>
              </div>
            </form>
          </section>
        )}

      </main>
    </Layout>
  )
}

export default Dispositivos
