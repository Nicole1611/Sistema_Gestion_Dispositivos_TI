
import { useEffect, useState } from 'react';

function ConsultarEstudiantes() {
  const [estudiantes, setEstudiantes] = useState([]);
  const [busqueda, setBusqueda] = useState('');
  const [mensaje, setMensaje] = useState('');
  const [cargando, setCargando] = useState(true);

  // Consultar estudiantes al cargar el componente
  useEffect(() => {
    async function obtenerEstudiantes() {
      try {
        const respuesta = await fetch(
          'http://localhost:3000/api/estudiantes/consultar'
        );

        const resultado = await respuesta.json();

        if (!respuesta.ok) {
          throw new Error(
            resultado.mensaje || 'Error al consultar estudiantes.'
          );
        }

        setEstudiantes(resultado.datos || []);
      } catch (error) {
        setMensaje(error.message);
      } finally {
        setCargando(false);
      }
    }

    obtenerEstudiantes();
  }, []);

  // Buscar por cédula, correo o matrícula
  const estudiantesFiltrados = estudiantes.filter((estudiante) => {
    const termino = busqueda.toLowerCase().trim();

    return (
      estudiante.Cedula?.toLowerCase().includes(termino) ||
      estudiante.CorreoInstitucional?.toLowerCase().includes(termino) ||
      estudiante.CodigoMatricula?.toLowerCase().includes(termino)
    );
  });

  return (
    <section className="tarjeta formulario-seccion">
      <div className="titulo-formulario">
        <h2>Consultar estudiantes registrados</h2>
        <p>
          Consulte y verifique la información de los estudiantes
          registrados en el sistema.
        </p>
      </div>

      <div className="campo busqueda-docentes">
        <label htmlFor="buscarEstudiante">Buscar estudiante</label>

        <input
          type="text"
          id="buscarEstudiante"
          placeholder="Buscar por cédula, correo institucional o matrícula..."
          autoComplete="off"
          value={busqueda}
          onChange={(evento) => setBusqueda(evento.target.value)}
        />
      </div>

      <div className="contenedor-tabla">
        <table>
          <thead>
            <tr>
              <th>Nombres</th>
              <th>Apellidos</th>
              <th>Cédula</th>
              <th>Correo institucional</th>
              <th>Matrícula</th>
              <th>Estado</th>
            </tr>
          </thead>

          <tbody>
            {cargando ? (
              <tr>
                <td colSpan="6">Cargando estudiantes...</td>
              </tr>
            ) : mensaje ? (
              <tr>
                <td colSpan="6">{mensaje}</td>
              </tr>
            ) : estudiantesFiltrados.length > 0 ? (
              estudiantesFiltrados.map((estudiante, indice) => (
                <tr key={estudiante.CodigoMatricula || indice}>
                  <td>{estudiante.Nombres}</td>
                  <td>{estudiante.Apellidos}</td>
                  <td>{estudiante.Cedula}</td>
                  <td>{estudiante.CorreoInstitucional}</td>
                  <td>{estudiante.CodigoMatricula}</td>
                  <td>{estudiante.Estado}</td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan="6">
                  No se encontraron estudiantes registrados.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <p className="mensaje" role="status">
        {estudiantes.length > 0
          ? `Total de estudiantes registrados: ${estudiantes.length}`
          : ''}
      </p>
    </section>
  );
}

export default ConsultarEstudiantes;
