
import { useEffect, useState } from 'react'
import Layout from '../layouts/Layout'

import {
  obtenerDatosAsignacion,
  registrarAsignacion as guardarAsignacion,
  obtenerAsignaciones,
  transferirLaptop,
  obtenerMisAsignaciones,
} from '../services/api'

import './Asignaciones.css'

function Asignaciones() {
  // Identificar al usuario que inició sesión
  const usuario = JSON.parse(sessionStorage.getItem('usuario') || 'null')
  const roles = usuario?.roles || []

  const esAdministrador = roles.includes('Administrador')
  const esDocente = roles.includes('Docente')

  // Datos administrativos
  const [docentes, setDocentes] = useState([])
  const [paos, setPaos] = useState([])
  const [laptops, setLaptops] = useState([])
  const [asignaciones, setAsignaciones] = useState([])

  // Datos del docente
  const [misAsignaciones, setMisAsignaciones] = useState([])

  // Formulario de asignación
  const [idDocente, setIdDocente] = useState('')
  const [idPao, setIdPao] = useState('')
  const [idDispositivo, setIdDispositivo] = useState('')

  // Formulario de transferencia
  const [idLaptopAsignacion, setIdLaptopAsignacion] = useState('')
  const [idNuevoDocente, setIdNuevoDocente] = useState('')
  const [idNuevoPao, setIdNuevoPao] = useState('')
  const [observacionesTransferencia, setObservacionesTransferencia] = useState('')

  // Estados de carga
  const [cargando, setCargando] = useState(true)
  const [cargandoAsignaciones, setCargandoAsignaciones] = useState(true)
  const [guardando, setGuardando] = useState(false)
  const [transfiriendo, setTransfiriendo] = useState(false)

  const [mensaje, setMensaje] = useState('')
  const [error, setError] = useState('')

  // ==========================================
  // FUNCIONES DEL ADMINISTRADOR
  // ==========================================

  // Cargar docentes, PAO y laptops disponibles
  async function cargarDatos() {
    try {
      setCargando(true)

      const respuesta = await obtenerDatosAsignacion()
      const datos = respuesta.datos

      setDocentes(datos.docentes || [])
      setPaos(datos.paos || [])
      setLaptops(datos.laptops || [])
    } catch (err) {
      setError(err.message || 'No se pudieron cargar los datos.')
    } finally {
      setCargando(false)
    }
  }

  // Consultar todas las asignaciones
  async function cargarAsignaciones() {
    try {
      setCargandoAsignaciones(true)

      const respuesta = await obtenerAsignaciones()
      setAsignaciones(respuesta.datos || [])
    } catch (err) {
      setError(err.message || 'No se pudieron consultar las asignaciones.')
    } finally {
      setCargandoAsignaciones(false)
    }
  }

  // Registrar asignación
  async function registrarAsignacion(e) {
    e.preventDefault()

    setMensaje('')
    setError('')

    if (!idDocente || !idPao || !idDispositivo) {
      setError('Selecciona el docente, el PAO y la laptop.')
      return
    }

    try {
      setGuardando(true)

      const respuesta = await guardarAsignacion({
        id_docente: Number(idDocente),
        id_pao: Number(idPao),
        id_dispositivo: Number(idDispositivo),
      })

      setMensaje(respuesta.mensaje)

      setIdDispositivo('')

      await Promise.all([
        cargarDatos(),
        cargarAsignaciones(),
      ])
    } catch (err) {
      setError(err.message || 'No se pudo registrar la asignación.')
    } finally {
      setGuardando(false)
    }
  }

  // Transferir laptop a otro docente
  async function realizarTransferencia(e) {
    e.preventDefault()

    setMensaje('')
    setError('')

    if (!idLaptopAsignacion || !idNuevoDocente || !idNuevoPao) {
      setError('Selecciona la laptop, el nuevo docente y el PAO.')
      return
    }

    try {
      setTransfiriendo(true)

      const respuesta = await transferirLaptop({
        id_laptop_asignacion: Number(idLaptopAsignacion),
        id_docente: Number(idNuevoDocente),
        id_pao: Number(idNuevoPao),
        observaciones: observacionesTransferencia.trim(),
      })

      setMensaje(respuesta.mensaje)

      setIdLaptopAsignacion('')
      setIdNuevoDocente('')
      setIdNuevoPao('')
      setObservacionesTransferencia('')

      await Promise.all([
        cargarDatos(),
        cargarAsignaciones(),
      ])
    } catch (err) {
      setError(err.message || 'No se pudo transferir la laptop.')
    } finally {
      setTransfiriendo(false)
    }
  }

  // ==========================================
  // FUNCIONES DEL DOCENTE
  // ==========================================

  // Consultar únicamente las laptops del docente


async function cargarMisAsignaciones() {
  try {
    setCargando(true)
    setCargandoAsignaciones(true)
    setError('')
    setMensaje('')

    const respuesta = await obtenerMisAsignaciones()

    console.log('LAPTOPS DEL DOCENTE:', respuesta)

    setMisAsignaciones(respuesta || [])

  } catch (err) {
    console.error('Error al cargar laptops:', err)
    setError(err.message || 'No se pudieron consultar tus laptops asignadas.')
    setMisAsignaciones([])
  } finally {
    setCargando(false)
    setCargandoAsignaciones(false)
  }
}
  // ==========================================
  // CARGA INICIAL SEGÚN EL ROL
  // ==========================================

  useEffect(() => {
    if (esAdministrador) {
      cargarDatos()
      cargarAsignaciones()
    } else if (esDocente) {
      cargarMisAsignaciones()
    } else {
      setCargando(false)
      setCargandoAsignaciones(false)
    }
  }, [])

  // Formatear fecha
  function formatearFecha(fecha) {
    if (!fecha) return 'No disponible'

    return new Date(fecha).toLocaleDateString('es-EC')
  }
// Mostrar los estados con su escritura correcta
function mostrarEstadoDispositivo(estado) {
  if (estado === 'Danado') return 'Dañado'
  return estado || 'No disponible'
}
  // ==========================================
  // VISTA DE CARGA
  // ==========================================

  if (cargando || (esDocente && cargandoAsignaciones)) {
    return (
      <Layout>
        <div className="asignaciones-container">
          <p>Cargando información...</p>
        </div>
      </Layout>
    )
  }

  // ==========================================
  // VISTA DEL DOCENTE
  // ==========================================

  if (esDocente) {
    return (
      <Layout>
        <div className="asignaciones-container">

          <div className="asignaciones-header">
            <div>
              <h1>Mis laptops asignadas</h1>
              <p>
                Consulta las laptops que te han sido asignadas como docente tutor.
              </p>
            </div>

            <button
              type="button"
              onClick={cargarMisAsignaciones}
              disabled={cargandoAsignaciones}
            >
              {cargandoAsignaciones ? 'Actualizando...' : 'Actualizar'}
            </button>
          </div>

          {error && (
            <div className="asignaciones-mensaje error">
              {error}
            </div>
          )}

          <div className="asignaciones-card">
            <h2>Información del docente</h2>

            <p>
              <strong>Docente:</strong>{' '}
              {usuario?.nombres} {usuario?.apellidos}
            </p>

            <p>
              <strong>Correo:</strong>{' '}
              {usuario?.correo}
            </p>
          </div>

          <div className="asignaciones-card">
            <div className="asignaciones-listado-header">
              <div>
                <h2>Mis laptops</h2>
                <p className="asignaciones-descripcion">
                  Aquí puedes consultar los equipos que tienes asignados.
                </p>
              </div>
            </div>

            {misAsignaciones.length === 0 ? (
              <p>
                Actualmente no tienes laptops asignadas.
              </p>
            ) : (
              <div className="asignaciones-tabla-contenedor">
                <table className="asignaciones-tabla">
                  <thead>
                    <tr>
                      <th>PAO</th>
                      <th>Período académico</th>
                      <th>Código de laptop</th>
                      <th>Nombre de laptop</th>
                      <th>Fecha de asignación</th>
                      <th>Estado de asignación</th>
                      <th>Estado fisico</th>
                    </tr>
                  </thead>

                  <tbody>
                    {misAsignaciones.map((asignacion) => (
                      <tr key={asignacion.id_laptop_asignacion}>
                        <td>
                          PAO {asignacion.nivel}
                        </td>

                        <td>
                          {asignacion.periodo_academico}
                        </td>

                        <td>
                          {asignacion.codigo_laptop}
                        </td>

                        <td>
                          {asignacion.nombre_laptop}
                        </td>

                        <td>
                          {formatearFecha(asignacion.fecha_asignacion)}
                        </td>

                        <td>
                          <span className={`asignaciones-estado ${
                            asignacion.estado_asignacion === 'Activa'
                              ? 'activa'
                              : 'finalizada'
                          }`}>
                            {asignacion.estado_asignacion}
                          </span>
                        </td>
                        <td>
  <span className={`asignaciones-estado ${
    asignacion.estado_dispositivo === 'Disponible'
      ? 'activa'
      : asignacion.estado_dispositivo === 'Asignado'
        ? 'activa'
        : 'finalizada'
  }`}>
    {mostrarEstadoDispositivo(asignacion.estado_dispositivo)}
  </span>
</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

        </div>
      </Layout>
    )
  }

  // ==========================================
  // VISTA SIN PERMISOS
  // ==========================================

  if (!esAdministrador) {
    return (
      <Layout>
        <div className="asignaciones-container">
          <div className="asignaciones-mensaje error">
            No tienes permisos para acceder a esta sección.
          </div>
        </div>
      </Layout>
    )
  }

  // ==========================================
  // VISTA DEL ADMINISTRADOR
  // ==========================================

  return (
    <Layout>
      <div className="asignaciones-container">

        <div className="asignaciones-header">
          <div>
            <h1>Asignación de laptops</h1>
            <p>
              Asigna laptops a los docentes tutores de cada PAO.
            </p>
          </div>
        </div>

        {mensaje && (
          <div className="asignaciones-mensaje exito">
            {mensaje}
          </div>
        )}

        {error && (
          <div className="asignaciones-mensaje error">
            {error}
          </div>
        )}

        {/* FORMULARIOS ADMINISTRATIVOS */}

        <div className="asignaciones-formularios">

          {/* Nueva asignación */}
          <div className="asignaciones-card">
            <h2>Nueva asignación</h2>

            <p className="asignaciones-descripcion">
              Selecciona el docente tutor, el PAO y la laptop que deseas asignar.
            </p>

            <form onSubmit={registrarAsignacion}>

              <div className="asignaciones-form-group">
                <label htmlFor="docente">
                  Docente tutor
                </label>

                <select
                  id="docente"
                  value={idDocente}
                  onChange={(e) => setIdDocente(e.target.value)}
                  required
                >
                  <option value="">Seleccionar docente</option>

                  {docentes.map((docente) => (
                    <option
                      key={docente.id_docente}
                      value={docente.id_docente}
                    >
                      {docente.apellidos} {docente.nombres} - {docente.codigo_docente}
                    </option>
                  ))}
                </select>
              </div>

              <div className="asignaciones-form-group">
                <label htmlFor="pao">
                  PAO
                </label>

                <select
                  id="pao"
                  value={idPao}
                  onChange={(e) => setIdPao(e.target.value)}
                  required
                >
                  <option value="">Seleccionar PAO</option>

                  {paos.map((pao) => (
                    <option
                      key={pao.id_pao}
                      value={pao.id_pao}
                    >
                      PAO {pao.nivel} - {pao.periodo_academico}
                    </option>
                  ))}
                </select>
              </div>

              <div className="asignaciones-form-group">
                <label htmlFor="laptop">
                  Laptop disponible
                </label>

                <select
                  id="laptop"
                  value={idDispositivo}
                  onChange={(e) => setIdDispositivo(e.target.value)}
                  required
                >
                  <option value="">Seleccionar laptop</option>

                  {laptops.map((laptop) => (
                    <option
                      key={laptop.id_dispositivo}
                      value={laptop.id_dispositivo}
                    >
                      {laptop.codigo} - {laptop.nombre} - {laptop.marca}
                    </option>
                  ))}
                </select>

                {laptops.length === 0 && (
                  <small>
                    No hay laptops disponibles para asignar.
                  </small>
                )}
              </div>

              <button
                type="submit"
                disabled={guardando || laptops.length === 0}
              >
                {guardando ? 'Registrando...' : 'Registrar asignación'}
              </button>

            </form>
          </div>

          {/* Transferir laptop */}
          <div className="asignaciones-card">
            <h2>Transferir laptop</h2>

            <p className="asignaciones-descripcion">
              Selecciona una laptop actualmente asignada y el nuevo docente tutor que la recibirá.
            </p>

            <form onSubmit={realizarTransferencia}>

              <div className="asignaciones-form-group">
                <label htmlFor="laptop-transferir">
                  Laptop asignada
                </label>

                <select
                  id="laptop-transferir"
                  value={idLaptopAsignacion}
                  onChange={(e) => setIdLaptopAsignacion(e.target.value)}
                  required
                >
                  <option value="">Seleccionar laptop</option>

                  {asignaciones
                    .filter((asignacion) => asignacion.estado_asignacion === 'Activa')
                    .map((asignacion) => (
                      <option
                        key={asignacion.id_laptop_asignacion}
                        value={asignacion.id_laptop_asignacion}
                      >
                        {asignacion.codigo_laptop} - {asignacion.apellidos_docente} {asignacion.nombres_docente} - PAO {asignacion.nivel}
                      </option>
                    ))}
                </select>

                {asignaciones.filter(
                  (asignacion) => asignacion.estado_asignacion === 'Activa'
                ).length === 0 && (
                  <small>
                    No hay laptops con asignaciones activas para transferir.
                  </small>
                )}
              </div>

              <div className="asignaciones-form-group">
                <label htmlFor="nuevo-docente">
                  Nuevo docente tutor
                </label>

                <select
                  id="nuevo-docente"
                  value={idNuevoDocente}
                  onChange={(e) => setIdNuevoDocente(e.target.value)}
                  required
                >
                  <option value="">Seleccionar docente</option>

                  {docentes.map((docente) => (
                    <option
                      key={docente.id_docente}
                      value={docente.id_docente}
                    >
                      {docente.apellidos} {docente.nombres} - {docente.codigo_docente}
                    </option>
                  ))}
                </select>
              </div>

              <div className="asignaciones-form-group">
                <label htmlFor="nuevo-pao">
                  PAO
                </label>

                <select
                  id="nuevo-pao"
                  value={idNuevoPao}
                  onChange={(e) => setIdNuevoPao(e.target.value)}
                  required
                >
                  <option value="">Seleccionar PAO</option>

                  {paos.map((pao) => (
                    <option
                      key={pao.id_pao}
                      value={pao.id_pao}
                    >
                      PAO {pao.nivel} - {pao.periodo_academico}
                    </option>
                  ))}
                </select>
              </div>

              <div className="asignaciones-form-group">
                <label htmlFor="observaciones-transferencia">
                  Observaciones (opcional)
                </label>

                <textarea
                  id="observaciones-transferencia"
                  value={observacionesTransferencia}
                  onChange={(e) => setObservacionesTransferencia(e.target.value)}
                  maxLength={250}
                  placeholder="Motivo de la transferencia..."
                  rows="3"
                />
              </div>

              <button
                type="submit"
                disabled={
                  transfiriendo ||
                  asignaciones.filter(
                    (asignacion) => asignacion.estado_asignacion === 'Activa'
                  ).length === 0
                }
              >
                {transfiriendo ? 'Transfiriendo...' : 'Transferir laptop'}
              </button>

            </form>
          </div>

        </div>

        {/* TABLA GENERAL DE ASIGNACIONES */}

        <div className="asignaciones-card">

          <div className="asignaciones-listado-header">
            <div>
              <h2>Asignaciones registradas</h2>

              <p className="asignaciones-descripcion">
                Consulta los docentes tutores y las laptops asignadas a cada PAO.
              </p>
            </div>

            <button
              type="button"
              onClick={cargarAsignaciones}
              disabled={cargandoAsignaciones}
            >
              {cargandoAsignaciones ? 'Actualizando...' : 'Actualizar'}
            </button>
          </div>

          {cargandoAsignaciones ? (
            <p>Cargando asignaciones...</p>
          ) : asignaciones.length === 0 ? (
            <p>No existen asignaciones registradas.</p>
          ) : (
            <div className="asignaciones-tabla-contenedor">

              <table className="asignaciones-tabla">

                <thead>
                  <tr>
                    <th>Docente tutor</th>
                    <th>PAO</th>
                    <th>Período</th>
                    <th>Laptop</th>
                    <th>Estudiantes</th>
                    <th>Estado de asignación</th>
                    <th>Estado físico</th>
                  </tr>
                </thead>

                <tbody>
                  {asignaciones.map((asignacion) => (
                    <tr key={asignacion.id_laptop_asignacion}>

                      <td>
                        {asignacion.apellidos_docente} {asignacion.nombres_docente}

                        <small>
                          Código: {asignacion.codigo_docente}
                        </small>
                      </td>

                      <td>
                        PAO {asignacion.nivel}
                      </td>

                      <td>
                        {asignacion.periodo_academico}
                      </td>

                      <td>
                        {asignacion.codigo_laptop}

                        <small>
                          {asignacion.nombre_laptop}
                        </small>
                      </td>

                      <td>
                        {asignacion.cantidad_estudiantes}
                      </td>

                      <td>
                        <span className={`asignaciones-estado ${
                          asignacion.estado_asignacion === 'Activa'
                            ? 'activa'
                            : 'finalizada'
                        }`}>
                          {asignacion.estado_asignacion}
                        </span>
                      </td>
                        <td>
  <span className={`asignaciones-estado ${
    asignacion.estado_dispositivo === 'Disponible' ||
    asignacion.estado_dispositivo === 'Asignado'
      ? 'activa'
      : 'finalizada'
  }`}>
    {mostrarEstadoDispositivo(asignacion.estado_dispositivo)}
  </span>
</td>
                    </tr>
                  ))}
                </tbody>

              </table>

            </div>
          )}

        </div>

      </div>
    </Layout>
  )
}

export default Asignaciones
