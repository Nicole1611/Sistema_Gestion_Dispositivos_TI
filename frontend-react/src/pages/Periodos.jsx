
import { useEffect, useState } from 'react'
import Layout from '../layouts/Layout'
import {
  obtenerPaos,
  registrarPao,
  actualizarPao,
  finalizarPao
} from '../services/api'
import './Periodos.css'

function Periodos() {
  const [paos, setPaos] = useState([])
  const [cargando, setCargando] = useState(true)
  const [guardando, setGuardando] = useState(false)
  const [mensaje, setMensaje] = useState('')
  const [tipoMensaje, setTipoMensaje] = useState('')
  const [paoEditando, setPaoEditando] = useState(null)

  const [formulario, setFormulario] = useState({
    nivel: '',
    periodoAcademico: '',
    fechaInicio: '',
    fechaFin: '',
  })

  // Consultar períodos académicos
  async function cargarPaos() {
    try {
      setCargando(true)

      const resultado = await obtenerPaos()
      setPaos(resultado.datos || [])

    } catch (error) {
      setMensaje(error.message)
      setTipoMensaje('error')
    } finally {
      setCargando(false)
    }
  }

  useEffect(() => {
    cargarPaos()
  }, [])

  // Controlar cambios del formulario
  function manejarCambio(e) {
    const { name, value } = e.target

    setFormulario({
      ...formulario,
      [name]: value,
    })
  }

  // Limpiar formulario
  function cancelarEdicion() {
    setPaoEditando(null)

    setFormulario({
      nivel: '',
      periodoAcademico: '',
      fechaInicio: '',
      fechaFin: '',
    })
  }

  // Seleccionar PAO para editar
  function editarPao(pao) {
    setPaoEditando(pao.id_pao)

    setFormulario({
      nivel: String(pao.nivel),
      periodoAcademico: pao.periodo_academico,
      fechaInicio: String(pao.fecha_inicio).slice(0, 10),
      fechaFin: String(pao.fecha_fin).slice(0, 10),
    })

    setMensaje('')
  }

  // Registrar o actualizar período
  async function manejarRegistro(e) {
    e.preventDefault()

    try {
      setGuardando(true)
      setMensaje('')

      const datos = {
        nivel: Number(formulario.nivel),
        periodoAcademico: formulario.periodoAcademico.trim(),
        fechaInicio: formulario.fechaInicio,
        fechaFin: formulario.fechaFin,
      }

      if (paoEditando !== null) {
        await actualizarPao(paoEditando, datos)
        setMensaje('Período académico actualizado correctamente.')
      } else {
        await registrarPao(datos)
        setMensaje('Período académico registrado correctamente.')
      }

      setTipoMensaje('exito')

      cancelarEdicion()
      await cargarPaos()

    } catch (error) {
      setMensaje(error.message)
      setTipoMensaje('error')
    } finally {
      setGuardando(false)
    }
  }

  // Finalizar período académico
  async function manejarFinalizacion(id) {
    const confirmar = window.confirm(
      '¿Estás seguro de que deseas finalizar este período académico?'
    )

    if (!confirmar) return

    try {
      await finalizarPao(id)

      setMensaje('Período académico finalizado correctamente.')
      setTipoMensaje('exito')

      if (paoEditando === id) {
        cancelarEdicion()
      }

      await cargarPaos()

    } catch (error) {
      setMensaje(error.message)
      setTipoMensaje('error')
    }
  }

  return (
    <Layout>
      <div className="periodos-container">

        <div className="periodos-header">
          <div>
            <h1>Períodos académicos</h1>
            <p>Administra los niveles PAO y sus períodos académicos.</p>
          </div>
        </div>

        {mensaje && (
          <div className={`periodos-mensaje ${tipoMensaje}`}>
            {mensaje}
          </div>
        )}

        {/* Formulario */}
        <div className="periodos-formulario-contenedor">

          <h2>
            {paoEditando !== null
              ? 'Editar período académico'
              : 'Registrar período académico'}
          </h2>

          <form onSubmit={manejarRegistro}>

            <div className="periodos-formulario-grid">

              <div className="periodos-campo">
                <label htmlFor="nivel">Nivel PAO</label>

                <select
                  id="nivel"
                  name="nivel"
                  value={formulario.nivel}
                  onChange={manejarCambio}
                  required
                >
                  <option value="">Seleccione un nivel</option>
                  <option value="0">Nivelación</option>

                  {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((nivel) => (
                    <option key={nivel} value={nivel}>
                      PAO {nivel}
                    </option>
                  ))}
                </select>
              </div>

              <div className="periodos-campo">
                <label htmlFor="periodoAcademico">
                  Período académico
                </label>

                <input
                  type="text"
                  id="periodoAcademico"
                  name="periodoAcademico"
                  placeholder="Ejemplo: 2026-1"
                  maxLength="20"
                  value={formulario.periodoAcademico}
                  onChange={manejarCambio}
                  required
                />
              </div>

              <div className="periodos-campo">
                <label htmlFor="fechaInicio">Fecha de inicio</label>

                <input
                  type="date"
                  id="fechaInicio"
                  name="fechaInicio"
                  value={formulario.fechaInicio}
                  onChange={manejarCambio}
                  required
                />
              </div>

              <div className="periodos-campo">
                <label htmlFor="fechaFin">Fecha de finalización</label>

                <input
                  type="date"
                  id="fechaFin"
                  name="fechaFin"
                  value={formulario.fechaFin}
                  onChange={manejarCambio}
                  min={formulario.fechaInicio || undefined}
                  required
                />
              </div>

            </div>

            <button
              type="submit"
              className="periodos-btn-guardar"
              disabled={guardando}
            >
              {guardando
                ? 'Guardando...'
                : paoEditando !== null
                  ? 'Guardar cambios'
                  : 'Registrar período'}
            </button>

            {paoEditando !== null && (
              <button
                type="button"
                onClick={cancelarEdicion}
                className="periodos-btn-cancelar"
              >
                Cancelar edición
              </button>
            )}

          </form>
        </div>

        {/* Tabla de períodos */}
        <div className="periodos-tabla-contenedor">

          <h2>Listado de períodos académicos</h2>

          {cargando ? (
            <p>Cargando períodos académicos...</p>
          ) : paos.length === 0 ? (
            <p>No existen períodos académicos registrados.</p>
          ) : (

            <table className="periodos-tabla">

              <thead>
                <tr>
                  <th>Nivel PAO</th>
                  <th>Período académico</th>
                  <th>Fecha de inicio</th>
                  <th>Fecha de finalización</th>
                  <th>Estado</th>
                  <th>Acciones</th>
                </tr>
              </thead>

              <tbody>
                {paos.map((pao) => (

                  <tr key={pao.id_pao}>

                    <td>
                      {pao.nivel === 0
                        ? 'Nivelación'
                        : `PAO ${pao.nivel}`}
                    </td>

                    <td>{pao.periodo_academico}</td>

                    <td>
                      {String(pao.fecha_inicio).slice(0, 10)}
                    </td>

                    <td>
                      {String(pao.fecha_fin).slice(0, 10)}
                    </td>

                    <td>{pao.estado}</td>

                    <td>
                      {pao.estado === 'Activo' ? (
                        <>
                          <button
                            type="button"
                            onClick={() => editarPao(pao)}
                            className="periodos-btn-editar"
                          >
                            Editar
                          </button>

                          <button
                            type="button"
                            onClick={() => manejarFinalizacion(pao.id_pao)}
                            className="periodos-btn-finalizar"
                          >
                            Finalizar
                          </button>
                        </>
                      ) : (
                        'Sin acciones'
                      )}
                    </td>

                  </tr>
                ))}
              </tbody>

            </table>
          )}

        </div>

      </div>
    </Layout>
  )
}

export default Periodos
