
import { useState } from 'react';

function FormularioUsuario() {
  const [formulario, setFormulario] = useState({
    Nombres: '',
    Apellidos: '',
    Cedula: '',
    Telefono: '',
    CorreoInstitucional: '',
    Contrasena: '',
    IdRol: ''
  });

  const [mensaje, setMensaje] = useState('');
  const [tipoMensaje, setTipoMensaje] = useState('');

  // Actualiza el campo que el usuario está escribiendo
  function manejarCambio(evento) {
    const { name, value } = evento.target;

    setFormulario({
      ...formulario,
      [name]: value
    });
  }

  // Envía los datos al backend
  async function manejarEnvio(evento) {
    evento.preventDefault();

    setMensaje('');
    setTipoMensaje('');

    try {
      const respuesta = await fetch(
        'http://localhost:3000/api/usuarios/registrar',
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            ...formulario,
            IdRol: Number(formulario.IdRol)
          })
        }
      );

      const resultado = await respuesta.json();

      if (!respuesta.ok) {
        throw new Error(
          resultado.mensaje || 'No se pudo registrar la cuenta.'
        );
      }

      setMensaje(resultado.mensaje || 'Cuenta registrada correctamente.');
      setTipoMensaje('mensaje-exito');

      // Limpia el formulario después del registro
      setFormulario({
        Nombres: '',
        Apellidos: '',
        Cedula: '',
        Telefono: '',
        CorreoInstitucional: '',
        Contrasena: '',
        IdRol: ''
      });

    } catch (error) {
      setMensaje(error.message);
      setTipoMensaje('mensaje-error');
    }
  }

  return (
    <section className="tarjeta formulario-seccion">
      <div className="titulo-formulario">
        <h2>Registrar cuenta de personal</h2>
        <p>
          Ingrese los datos para crear una nueva cuenta de acceso.
        </p>
      </div>

      <form onSubmit={manejarEnvio}>
        <div className="campo">
          <label htmlFor="nombresUsuario">Nombres</label>
          <input
            type="text"
            id="nombresUsuario"
            name="Nombres"
            placeholder="Ingrese los nombres"
            value={formulario.Nombres}
            onChange={manejarCambio}
            required
          />
        </div>

        <div className="campo">
          <label htmlFor="apellidosUsuario">Apellidos</label>
          <input
            type="text"
            id="apellidosUsuario"
            name="Apellidos"
            placeholder="Ingrese los apellidos"
            value={formulario.Apellidos}
            onChange={manejarCambio}
            required
          />
        </div>

        <div className="campo">
          <label htmlFor="cedulaUsuario">Cédula</label>
          <input
            type="text"
            id="cedulaUsuario"
            name="Cedula"
            placeholder="Ingrese la cédula"
            maxLength="10"
            value={formulario.Cedula}
            onChange={manejarCambio}
            required
          />
        </div>

        <div className="campo">
          <label htmlFor="telefonoUsuario">Teléfono</label>
          <input
            type="tel"
            id="telefonoUsuario"
            name="Telefono"
            placeholder="Ej. 0998765432"
            maxLength="15"
            value={formulario.Telefono}
            onChange={manejarCambio}
            required
          />
        </div>

        <div className="campo">
          <label htmlFor="correoUsuario">Correo institucional</label>
          <input
            type="email"
            id="correoUsuario"
            name="CorreoInstitucional"
            placeholder="usuario@espoch.edu.ec"
            value={formulario.CorreoInstitucional}
            onChange={manejarCambio}
            required
          />
        </div>

        <div className="campo">
          <label htmlFor="contrasenaUsuario">Contraseña</label>
          <input
            type="password"
            id="contrasenaUsuario"
            name="Contrasena"
            placeholder="Ingrese una contraseña"
            value={formulario.Contrasena}
            onChange={manejarCambio}
            required
          />
        </div>

        <div className="campo">
          <label htmlFor="rolUsuario">Rol</label>
          <select
            id="rolUsuario"
            name="IdRol"
            value={formulario.IdRol}
            onChange={manejarCambio}
            required
          >
            <option value="">Seleccione un rol</option>
            <option value="1">Administrador</option>
            <option value="2">Docente</option>
            <option value="3">Estudiante</option>
            <option value="4">Técnico</option>
          </select>
        </div>

        <div className="acciones">
          <button type="submit" className="btn-principal">
            Registrar cuenta
          </button>
        </div>
      </form>

      {mensaje && (
        <p className={`mensaje ${tipoMensaje}`} role="status">
          {mensaje}
        </p>
      )}
    </section>
  );
}

export default FormularioUsuario;
