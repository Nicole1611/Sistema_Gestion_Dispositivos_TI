
import { useState } from 'react';

function FormularioDocente() {
  const [formulario, setFormulario] = useState({
    Nombres: '',
    Apellidos: '',
    Cedula: '',
    Telefono: '',
    CorreoInstitucional: '',
    Contrasena: ''
  });

  const [mensaje, setMensaje] = useState('');
  const [tipoMensaje, setTipoMensaje] = useState('');

  function manejarCambio(evento) {
    const { name, value } = evento.target;

    setFormulario({
      ...formulario,
      [name]: value
    });
  }

  async function manejarEnvio(evento) {
    evento.preventDefault();

    setMensaje('');
    setTipoMensaje('');

    try {
      const respuesta = await fetch(
        'http://localhost:3000/api/docentes/registrar',
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json'
          },
          body: JSON.stringify(formulario)
        }
      );

      const resultado = await respuesta.json();

      if (!respuesta.ok) {
        throw new Error(
          resultado.mensaje || 'No se pudo registrar el docente.'
        );
      }

      setMensaje(
        resultado.mensaje || 'Docente registrado correctamente.'
      );
      setTipoMensaje('mensaje-exito');

      setFormulario({
        Nombres: '',
        Apellidos: '',
        Cedula: '',
        Telefono: '',
        CorreoInstitucional: '',
        Contrasena: ''
      });

    } catch (error) {
      setMensaje(error.message);
      setTipoMensaje('mensaje-error');
    }
  }

  return (
    <section className="tarjeta formulario-seccion">
      <div className="titulo-formulario">
        <h2>Registrar docente</h2>
        <p>
          Ingrese la información personal e institucional del docente.
        </p>
      </div>

      <form onSubmit={manejarEnvio}>
        <div className="campo">
          <label htmlFor="nombresDocente">Nombres</label>
          <input
            type="text"
            id="nombresDocente"
            name="Nombres"
            placeholder="Ingrese los nombres"
            value={formulario.Nombres}
            onChange={manejarCambio}
            required
          />
        </div>

        <div className="campo">
          <label htmlFor="apellidosDocente">Apellidos</label>
          <input
            type="text"
            id="apellidosDocente"
            name="Apellidos"
            placeholder="Ingrese los apellidos"
            value={formulario.Apellidos}
            onChange={manejarCambio}
            required
          />
        </div>

        <div className="campo">
          <label htmlFor="cedulaDocente">Cédula</label>
          <input
            type="text"
            id="cedulaDocente"
            name="Cedula"
            placeholder="Ingrese la cédula"
            maxLength="10"
            value={formulario.Cedula}
            onChange={manejarCambio}
            required
          />
        </div>

        <div className="campo">
          <label htmlFor="telefonoDocente">Teléfono</label>
          <input
            type="tel"
            id="telefonoDocente"
            name="Telefono"
            placeholder="Ej. 0998765432"
            maxLength="15"
            value={formulario.Telefono}
            onChange={manejarCambio}
            required
          />
        </div>

        <div className="campo">
          <label htmlFor="correoDocente">Correo institucional</label>
          <input
            type="email"
            id="correoDocente"
            name="CorreoInstitucional"
            placeholder="usuario@espoch.edu.ec"
            value={formulario.CorreoInstitucional}
            onChange={manejarCambio}
            required
          />
        </div>

        <div className="campo">
          <label htmlFor="contrasenaDocente">Contraseña</label>
          <input
            type="password"
            id="contrasenaDocente"
            name="Contrasena"
            placeholder="Ingrese una contraseña"
            value={formulario.Contrasena}
            onChange={manejarCambio}
            required
          />
        </div>

        <div className="acciones">
          <button type="submit" className="btn-principal">
            Registrar docente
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

export default FormularioDocente;
