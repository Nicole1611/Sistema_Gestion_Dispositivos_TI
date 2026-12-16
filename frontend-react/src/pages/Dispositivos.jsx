
import { useEffect, useState } from 'react'
import Layout from '../layouts/Layout'
import './Dispositivos.css'

function Dispositivos() {
  const token = sessionStorage.getItem('token')

  const usuario = JSON.parse(sessionStorage.getItem('usuario') || '{}')
  const roles = Array.isArray(usuario.roles) ? usuario.roles : []

  const esAdministrador = roles.includes('Administrador')
  const puedeDarDeBaja =
    esAdministrador || roles.includes('Tecnico')

  const [dispositivos, setDispositivos] = useState([])
  const [tipos, setTipos] = useState([])
  const [marcas, setMarcas] = useState([])
  const [estados, setEstados] = useState([])

  const [mostrarFormulario, setMostrarFormulario] = useState(false)
  const [dispositivoEnEdicion, setDispositivoEnEdicion] = useState(null)
  const [dispositivoDetalle, setDispositivoDetalle] = useState(null)

  const [dispositivoBaja, setDispositivoBaja] = useState(null)
  
  const [motivoBaja, setMotivoBaja] = useState('')
  const [procesandoBaja, setProcesandoBaja] = useState(false)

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

  // Procesar respuestas del servidor
  async function leerRespuesta(respuesta) {
    const texto = await respuesta.text()

    let resultado = {}

    try {
      resultado = texto ? JSON.parse(texto) : {}
    } catch {
      throw new Error(
        `El servidor respondió con un formato no válido. Código: ${respuesta.status}`
      )
    }

    if (!respuesta.ok) {
      throw new Error(
        resultado.mensaje || `Error del servidor: ${respuesta.status}`
      )
    }

    return resultado
  }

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

      const resultado = await leerRespuesta(respuesta)

      setTipos(resultado.datos?.tipos || [])
      setMarcas(resultado.datos?.marcas || [])
      setEstados(resultado.datos?.estados || [])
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

      const resultado = await leerRespuesta(respuesta)

      setDispositivos(resultado.datos || [])
    } catch (error) {
      setMensaje(error.message || 'No se pudieron cargar los dispositivos.')
    } finally {
      setCargando(false)
    }
  }

  useEffect(() => {
    if (!token) {
      setMensaje('No existe una sesión activa. Inicie sesión nuevamente.')
      setCargando(false)
      return
    }

    cargarCatalogos()
    cargarDispositivos()
  }, [])

  // Manejar cambios del formulario
  function manejarCambio(e) {
    const { name, value } = e.target

    setFormulario((anterior) => ({
      ...anterior,
      [name]: value
    }))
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
    setDispositivoBaja(null)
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
    setMostrarFormulario(false)
    setDispositivoBaja(null)
    setMensaje('')
    setDispositivoDetalle(dispositivo)
  }

  // Preparar edición
  function editarDispositivo(dispositivo) {
    setDispositivoEnEdicion(dispositivo.id_dispositivo)
    setDispositivoDetalle(null)
    setDispositivoBaja(null)
    setMensaje('')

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

      const resultado = await leerRespuesta(respuesta)

      alert(resultado.mensaje || 'Operación realizada correctamente.')

      limpiarFormulario()
      setMostrarFormulario(false)
      await cargarDispositivos()
    } catch (error) {
      setMensaje(error.message || 'Error al guardar el dispositivo.')
    } finally {
      setGuardando(false)
    }
  }

  // Abrir formulario de baja
  function abrirBaja(dispositivo) {
    if (!puedeDarDeBaja) {
      setMensaje('No tienes permisos para dar de baja dispositivos.')
      return
    }

    if ([3, 4, 6].includes(Number(dispositivo.id_estado))) {
      setMensaje(
        'No se puede dar de baja un dispositivo prestado, en mantenimiento o que ya está dado de baja.'
      )
      return
    }

    limpiarFormulario()
    setMostrarFormulario(false)
    setDispositivoDetalle(null)
    setMotivoBaja('')
    setMensaje('')

    setDispositivoBaja(dispositivo)
  }

  // Cancelar baja
  function cancelarBaja() {
    setDispositivoBaja(null)
    setMotivoBaja('')
    setMensaje('')
  }

  // Confirmar baja
  async function confirmarBaja(e) {
    e.preventDefault()

    if (!dispositivoBaja) {
      setMensaje('No se ha seleccionado ningún dispositivo.')
      return
    }

    if (!motivoBaja.trim()) {
      setMensaje('Debe ingresar el motivo de la baja.')
      return
    }

    if (!token) {
      setMensaje('La sesión ha expirado. Inicie sesión nuevamente.')
      return
    }

    const confirmar = window.confirm(
      `¿Está seguro de dar de baja el dispositivo ${dispositivoBaja.codigo}?`
    )

    if (!confirmar) return

    try {
      setProcesandoBaja(true)
      setMensaje('')

      const respuesta = await fetch(
        `http://localhost:3000/api/dispositivos/${dispositivoBaja.id_dispositivo}/baja`,
        {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`
          },
          body: JSON.stringify({
            motivo: motivoBaja.trim()
          })
        }
      )

      const resultado = await leerRespuesta(respuesta)

      alert(resultado.mensaje || 'Dispositivo dado de baja correctamente.')

      setDispositivoBaja(null)
      setMotivoBaja('')
      setDispositivoDetalle(null)

      await cargarDispositivos()
    } catch (error) {
      setMensaje(error.message || 'Error al dar de baja el dispositivo.')
    } finally {
      setProcesandoBaja(false)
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

            {esAdministrador && (
              <button
                type="button"
                className="btn-primary"
                onClick={abrirFormulario}
              >
                Registrar dispositivo
              </button>
            )}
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

          {mensaje && (
            <p className="mensaje-dispositivos" role="alert">
              {mensaje}
            </p>
          )}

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

                          {Number(dispositivo.id_estado) !== 6 && (
                            <>
                              <button
                                type="button"
                                className="btn-primary"
                                onClick={() => editarDispositivo(dispositivo)}
                              >
                                Editar
                              </button>

                              {puedeDarDeBaja &&
                                ![3, 4].includes(Number(dispositivo.id_estado)) && (
                                  <button
                                    type="button"
                                    className="btn-danger"
                                    onClick={() => abrirBaja(dispositivo)}
                                  >
                                    Dar de baja
                                  </button>
                                )}
                            </>
                          )}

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

        {/* Formulario para dar de baja */}
        {dispositivoBaja && (
          <section className="seccion-dispositivos formulario-dispositivo">

            <div className="encabezado-formulario">
              <div>
                <h2>Dar de baja dispositivo</h2>
                <p>
                  Dispositivo: {dispositivoBaja.codigo} - {dispositivoBaja.nombre}
                </p>
              </div>

              <button
                type="button"
                className="btn-secondary"
                onClick={cancelarBaja}
              >
                Cerrar
              </button>
            </div>

            <form className="formulario" onSubmit={confirmarBaja}>
              <div className="form-group">
                <label htmlFor="motivoBaja">
                  Motivo de la baja *
                </label>

                <textarea
                  id="motivoBaja"
                  value={motivoBaja}
                  onChange={(e) => setMotivoBaja(e.target.value)}
                  placeholder="Escribe el motivo de la baja..."
                  maxLength={500}
                  rows={4}
                  required
                />
              </div>

              {mensaje && (
                <p className="mensaje-dispositivos" role="alert">
                  {mensaje}
                </p>
              )}

              <div className="formulario-acciones">
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={cancelarBaja}
                  disabled={procesandoBaja}
                >
                  Cancelar
                </button>

                <button
                  type="submit"
                  className="btn-danger"
                  disabled={procesandoBaja || !motivoBaja.trim()}
                >
                  {procesandoBaja ? 'Procesando...' : 'Confirmar baja'}
                </button>
              </div>
            </form>
          </section>
        )}

        {/* Formulario de registro o edición */}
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

              {mensaje && (
                <p className="mensaje-dispositivos" role="alert">
                  {mensaje}
                </p>
              )}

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
