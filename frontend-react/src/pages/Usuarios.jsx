
import { useState, useEffect } from 'react'
import Layout from '../layouts/Layout'
import './Usuarios.css'
import '../styles/buttons.css'
function Usuarios() {
  // Estados de la lista de usuarios
  const [usuarios, setUsuarios] = useState([])
  const [buscar, setBuscar] = useState('')
  const [filtroRol, setFiltroRol] = useState('Todos')
  const [filtroEstado, setFiltroEstado] = useState('Todos')
  const [cargando, setCargando] = useState(true)
  const [mensaje, setMensaje] = useState('')

  // Estados del formulario de registro
  const [mostrarFormulario, setMostrarFormulario] = useState(false)
  const [registrando, setRegistrando] = useState(false)
  const [mensajeRegistro, setMensajeRegistro] = useState('')

  const [formulario, setFormulario] = useState({
    cedula: '',
    nombres: '',
    apellidos: '',
    correo: '',
    telefono: '',
    rol: ''
  })
// Estados del formulario de edición
const [mostrarEdicion, setMostrarEdicion] = useState(false)
const [editando, setEditando] = useState(false)
const [mensajeEdicion, setMensajeEdicion] = useState('')
const [usuarioEditando, setUsuarioEditando] = useState(null)
  const token = sessionStorage.getItem('token')
// Leer respuestas del backend y detectar errores que no sean JSON
async function leerRespuesta(respuesta) {
    const texto = await respuesta.text()

    try {
        return texto ? JSON.parse(texto) : {}
    } catch {
        console.error('Error en la respuesta del servidor:', {
            estado: respuesta.status,
            url: respuesta.url,
            respuesta: texto
        })

        throw new Error(
            `El servidor respondió con un formato inesperado. Código: ${respuesta.status}`
        )
    }
}
  // Cargar usuarios desde el backend
  useEffect(() => {
    async function cargarUsuarios() {
      try {
        const respuesta = await fetch('http://localhost:3000/api/usuarios', {
          headers: {
            Authorization: `Bearer ${token}`
          }
        })

        const resultado = await leerRespuesta(respuesta)

        if (!respuesta.ok) {
          throw new Error(resultado.mensaje || 'Error al cargar usuarios')
        }

        setUsuarios(resultado.datos)
      } catch (error) {
        setMensaje(error.message)
      } finally {
        setCargando(false)
      }
    }

    cargarUsuarios()
  }, [token])

  // Filtrar usuarios por búsqueda, rol y estado
  const usuariosFiltrados = usuarios.filter((usuario) => {
    const nombreCompleto = `${usuario.nombres} ${usuario.apellidos}`.toLowerCase()
    const texto = buscar.toLowerCase().trim()

    const coincideBusqueda =
      usuario.cedula.toLowerCase().includes(texto) ||
      nombreCompleto.includes(texto) ||
      usuario.correo_institucional.toLowerCase().includes(texto)

    const coincideRol =
      filtroRol === 'Todos' || usuario.rol === filtroRol

    const coincideEstado =
      filtroEstado === 'Todos' || usuario.estado === filtroEstado

    return coincideBusqueda && coincideRol && coincideEstado
  })

  // Manejar cambios en los campos del formulario
  function manejarCambio(e) {
    const { name, value } = e.target

    setFormulario({
      ...formulario,
      [name]: value
    })
  }

  // Abrir formulario y limpiar sus campos
  function abrirFormulario() {
    setFormulario({
      cedula: '',
      nombres: '',
      apellidos: '',
      correo: '',
      telefono: '',
      rol: ''
    })

    setMensajeRegistro('')
    setMostrarFormulario(true)
  }

  // Cancelar registro
  function cancelarRegistro() {
    setMostrarFormulario(false)
    setMensajeRegistro('')
  }

  // Registrar un nuevo usuario
  async function manejarRegistro(e) {
    e.preventDefault()
    setMensajeRegistro('')

    const datos = {
      cedula: formulario.cedula.trim(),
      nombres: formulario.nombres.trim(),
      apellidos: formulario.apellidos.trim(),
      correo: formulario.correo.trim(),
      telefono: formulario.telefono.trim(),
      rol: formulario.rol
    }

    try {
      setRegistrando(true)

      const respuesta = await fetch('http://localhost:3000/api/usuarios', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify(datos)
      })

      const resultado = await respuesta.json()

      if (!respuesta.ok) {
        throw new Error(resultado.mensaje || 'Error al registrar usuario')
      }

      // Mostrar contraseña temporal generada por el backend
      alert(
        `${resultado.mensaje}\n\n` +
        `Contraseña temporal: ${resultado.contrasenaTemporal}\n\n` +
        `Entrega esta contraseña al usuario. Deberá cambiarla al iniciar sesión.`
      )

      cancelarRegistro()

      // Actualizar el listado de usuarios
      const respuestaUsuarios = await fetch('http://localhost:3000/api/usuarios', {
        headers: {
          Authorization: `Bearer ${token}`
        }
      })

      const resultadoUsuarios = await leerRespuesta(respuestaUsuarios)

      if (!respuestaUsuarios.ok) {
        throw new Error(
          resultadoUsuarios.mensaje ||
          'Usuario registrado, pero no se pudo actualizar el listado'
        )
      }

      setUsuarios(resultadoUsuarios.datos)

    } catch (error) {
      setMensajeRegistro(error.message)
    } finally {
      setRegistrando(false)
    }
  }

// Abrir formulario de edición
function abrirEdicion(usuario) {
    setUsuarioEditando({
        id_usuario: usuario.id_usuario,
        cedula: usuario.cedula,
        nombres: usuario.nombres,
        apellidos: usuario.apellidos,
        correo: usuario.correo_institucional,
        telefono: usuario.telefono || ''
    })

    setMensajeEdicion('')
    setMostrarEdicion(true)
}

// Manejar cambios del formulario de edición
function manejarCambioEdicion(e) {
    const { name, value } = e.target

    setUsuarioEditando((actual) => ({
        ...actual,
        [name]: value
    }))
}

// Cancelar edición
function cancelarEdicion() {
    setMostrarEdicion(false)
    setUsuarioEditando(null)
    setMensajeEdicion('')
}

// Guardar cambios del usuario

// Guardar cambios del usuario
async function guardarEdicion(e) {
    e.preventDefault()
    setMensajeEdicion('')

    try {
        setEditando(true)

        const respuesta = await fetch(
            `http://localhost:3000/api/usuarios/${usuarioEditando.id_usuario}`,
            {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json',
                    Authorization: `Bearer ${token}`
                },
                body: JSON.stringify({
                    cedula: usuarioEditando.cedula.trim(),
                    nombres: usuarioEditando.nombres.trim(),
                    apellidos: usuarioEditando.apellidos.trim(),
                    correo: usuarioEditando.correo.trim(),
                    telefono: usuarioEditando.telefono.trim()
                })
            }
        )

        const resultado = await leerRespuesta(respuesta)

        if (!respuesta.ok) {
            throw new Error(resultado.mensaje || 'Error al actualizar usuario')
        }

        // Actualizar listado
        const respuestaUsuarios = await fetch(
            'http://localhost:3000/api/usuarios',
            {
                headers: {
                    Authorization: `Bearer ${token}`
                }
            }
        )

        const resultadoUsuarios = await leerRespuesta(respuestaUsuarios)

        if (!respuestaUsuarios.ok) {
            throw new Error(
                resultadoUsuarios.mensaje ||
                'Usuario actualizado, pero no se pudo actualizar el listado'
            )
        }

        setUsuarios(resultadoUsuarios.datos)
        setMensaje('Usuario actualizado correctamente.')
        cancelarEdicion()

    } catch (error) {
        console.error('Error al editar usuario:', error)
        setMensajeEdicion(error.message)
    } finally {
        setEditando(false)
    }
}

// Habilitar o deshabilitar usuario

// Habilitar o deshabilitar usuario
async function cambiarEstado(usuario) {
    const nuevoEstado = usuario.estado === 'Activo'
        ? 'Inactivo'
        : 'Activo'

    const confirmacion = window.confirm(
        `¿Estás seguro de ${
            nuevoEstado === 'Inactivo' ? 'deshabilitar' : 'habilitar'
        } a ${usuario.nombres} ${usuario.apellidos}?`
    )

    if (!confirmacion) return

    try {
        const respuesta = await fetch(
            `http://localhost:3000/api/usuarios/${usuario.id_usuario}/estado`,
            {
                method: 'PATCH',
                headers: {
                    'Content-Type': 'application/json',
                    Authorization: `Bearer ${token}`
                },
                body: JSON.stringify({
                    estado: nuevoEstado
                })
            }
        )

        const resultado = await leerRespuesta(respuesta)

        if (!respuesta.ok) {
            throw new Error(resultado.mensaje || 'Error al cambiar estado')
        }

        setMensaje(resultado.mensaje)

        setUsuarios((actuales) =>
            actuales.map((item) =>
                item.id_usuario === usuario.id_usuario
                    ? { ...item, estado: nuevoEstado }
                    : item
            )
        )

    } catch (error) {
        console.error('Error al cambiar estado:', error)
        setMensaje(error.message)
    }
}


  return (
    <Layout>
      {/* Encabezado de la página */}
      <header className="encabezado-pagina">
        <div>
          <h1>Gestión de usuarios</h1>
          <p>Administra las cuentas de Administradores y Técnicos del sistema.</p>
        </div>
      </header>

      {/* Sección de usuarios */}
      <section className="seccion-usuarios">
        <div className="barra-acciones">
          <div>
            <h2>Usuarios registrados</h2>
            <p>Personal autorizado para gestionar el sistema.</p>
          </div>

          <button
            type="button"
            className="btn-primary"
            onClick={abrirFormulario}
          >
            Registrar usuario
          </button>
        </div>

        {/* Filtros */}
        <div className="filtros-usuarios">
          <div className="busqueda-usuario">
            <label htmlFor="buscarUsuario">Buscar usuario</label>
            <input
              type="text"
              id="buscarUsuario"
              placeholder="Buscar por cédula, nombre o correo..."
              value={buscar}
              onChange={(e) => setBuscar(e.target.value)}
            />
          </div>

          <div className="filtro-rol">
            <label htmlFor="filtroRol">Filtrar por rol</label>
            <select
              id="filtroRol"
              value={filtroRol}
              onChange={(e) => setFiltroRol(e.target.value)}
            >
              <option value="Todos">Todos los roles</option>
              <option value="Administrador">Administrador</option>
              <option value="Técnico">Técnico</option>
              <option value="Docente">Docente</option>
              <option value="Estudiante">Estudiante</option>
            </select>
          </div>

          <div className="filtro-estado">
            <label htmlFor="filtroEstado">Filtrar por estado</label>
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

          <div className="contador-usuarios">
            <span>
              {usuariosFiltrados.length}{' '}
              {usuariosFiltrados.length === 1
                ? 'usuario encontrado'
                : 'usuarios encontrados'}
            </span>
          </div>
        </div>

        {/* Tabla de usuarios */}
        <div className="tabla-contenedor">
          <table>
            <thead>
              <tr>
                <th>Cédula</th>
                <th>Nombre completo</th>
                <th>Correo institucional</th>
                <th>Teléfono</th>
                <th>Rol</th>
                <th>Estado</th>
                <th>Acciones</th>
              </tr>
            </thead>

            <tbody>
              {cargando ? (
                <tr>
                  <td colSpan="7">Cargando usuarios...</td>
                </tr>
              ) : mensaje ? (
                <tr>
                  <td colSpan="7">{mensaje}</td>
                </tr>
              ) : usuariosFiltrados.length === 0 ? (
                <tr>
                  <td colSpan="7">No se encontraron usuarios.</td>
                </tr>
              ) : (
                usuariosFiltrados.map((usuario) => (
                  <tr key={usuario.id_usuario}>
                    <td>{usuario.cedula}</td>
                    <td>{usuario.nombres} {usuario.apellidos}</td>
                    <td>{usuario.correo_institucional}</td>
                    <td>{usuario.telefono || '—'}</td>
                    <td>{usuario.rol}</td>
                    <td>{usuario.estado}</td>
                    
<td>
    <div className="acciones-tabla">
        <button
            type="button"
            className="btn-secondary"
            onClick={() => abrirEdicion(usuario)}
        >
            Editar
        </button>

        <button
            type="button"
            className={
                usuario.estado === 'Activo'
                    ? 'btn-danger'
                    : 'btn-primary'
            }
            onClick={() => cambiarEstado(usuario)}
        >
            {usuario.estado === 'Activo'
                ? 'Deshabilitar'
                : 'Habilitar'}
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

      {/* Formulario de registro */}
      {mostrarFormulario && (
        <section className="formulario-usuario">
          <div className="encabezado-formulario">
            <div>
              <h2>Registrar usuario</h2>
              <p>Completa los datos del nuevo Administrador o Técnico.</p>
            </div>
          </div>

          <form onSubmit={manejarRegistro}>
            <div className="formulario-grid">

              <div className="form-group">
                <label htmlFor="cedula">Cédula *</label>
                <input
                  type="text"
                  id="cedula"
                  name="cedula"
                  maxLength="10"
                  inputMode="numeric"
                  pattern="[0-9]{10}"
                  placeholder="Ej. 1234567890"
                  value={formulario.cedula}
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
                  value={formulario.apellidos}
                  onChange={manejarCambio}
                  required
                />
              </div>

              <div className="form-group">
                <label htmlFor="correoRegistro">Correo institucional *</label>
                <input
                  type="email"
                  id="correoRegistro"
                  name="correo"
                  maxLength="150"
                  placeholder="usuario@espoch.edu.ec"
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
                  value={formulario.telefono}
                  onChange={manejarCambio}
                />
              </div>

              <div className="form-group">
                <label htmlFor="rolRegistro">Rol *</label>
                <select
                  id="rolRegistro"
                  name="rol"
                  value={formulario.rol}
                  onChange={manejarCambio}
                  required
                >
                  <option value="">Selecciona un rol</option>
                  <option value="Administrador">Administrador</option>
                  <option value="Tecnico">Técnico</option>
                </select>
              </div>

            </div>

            {/* Mensaje de error */}
            {mensajeRegistro && (
              <p className="mensaje-error">
                {mensajeRegistro}
              </p>
            )}

            {/* Botones del formulario */}
            <div className="acciones-formulario">
              <button
                type="button"
                className="btn-secondary"
                onClick={cancelarRegistro}
                disabled={registrando}
              >
                Cancelar
              </button>

              <button
                type="submit"
                className="btn-primary"
                disabled={registrando}
              >
                {registrando ? 'Registrando...' : 'Registrar usuario'}
              </button>
            </div>
          </form>
        </section>
      )}

{/* Formulario de edición */}
{mostrarEdicion && usuarioEditando && (
    <section className="formulario-usuario">
        <div className="encabezado-formulario">
            <div>
                <h2>Editar usuario</h2>
                <p>Modifica la información del usuario seleccionado.</p>
            </div>
        </div>

        <form onSubmit={guardarEdicion}>
            <div className="formulario-grid">

                <div className="form-group">
                    <label htmlFor="editarCedula">Cédula *</label>
                    <input
                        type="text"
                        id="editarCedula"
                        name="cedula"
                        maxLength="10"
                        inputMode="numeric"
                        pattern="[0-9]{10}"
                        value={usuarioEditando.cedula}
                        onChange={manejarCambioEdicion}
                        required
                    />
                </div>

                <div className="form-group">
                    <label htmlFor="editarNombres">Nombres *</label>
                    <input
                        type="text"
                        id="editarNombres"
                        name="nombres"
                        maxLength="100"
                        value={usuarioEditando.nombres}
                        onChange={manejarCambioEdicion}
                        required
                    />
                </div>

                <div className="form-group">
                    <label htmlFor="editarApellidos">Apellidos *</label>
                    <input
                        type="text"
                        id="editarApellidos"
                        name="apellidos"
                        maxLength="100"
                        value={usuarioEditando.apellidos}
                        onChange={manejarCambioEdicion}
                        required
                    />
                </div>

                <div className="form-group">
                    <label htmlFor="editarCorreo">Correo institucional *</label>
                    <input
                        type="email"
                        id="editarCorreo"
                        name="correo"
                        maxLength="150"
                        value={usuarioEditando.correo}
                        onChange={manejarCambioEdicion}
                        required
                    />
                </div>

                <div className="form-group">
                    <label htmlFor="editarTelefono">Teléfono</label>
                    <input
                        type="tel"
                        id="editarTelefono"
                        name="telefono"
                        maxLength="15"
                        value={usuarioEditando.telefono}
                        onChange={manejarCambioEdicion}
                    />
                </div>

            </div>

            {mensajeEdicion && (
                <p className="mensaje-error">{mensajeEdicion}</p>
            )}

            <div className="acciones-formulario">
                <button
                    type="button"
                    className="btn-secondary"
                    onClick={cancelarEdicion}
                    disabled={editando}
                >
                    Cancelar
                </button>

                <button
                    type="submit"
                    className="btn-primary"
                    disabled={editando}
                >
                    {editando ? 'Guardando...' : 'Guardar cambios'}
                </button>
            </div>
        </form>
    </section>
)}

    </Layout>
  )
}

export default Usuarios
