
import { useEffect, useState } from 'react';

function ConsultarDocentes() {
  const [docentes, setDocentes] = useState([]);
  const [busqueda, setBusqueda] = useState('');
  const [mensaje, setMensaje] = useState('');
  const [cargando, setCargando] = useState(true);

  // Consultar los docentes al cargar el componente
  useEffect(() => {
    async function obtenerDocentes() {
      try {
        const respuesta = await fetch(
          'http://localhost:3000/api/docentes/consultar'
        );

        const resultado = await respuesta.json();

        if (!respuesta.ok) {
          throw new Error(
            resultado.mensaje || 'Error al consultar docentes.'
          );
        }

        setDocentes(resultado.datos || []);
      } catch (error) {
        setMensaje(error.message);
      } finally {
        setCargando(false);
      }
    }

    obtenerDocentes();
  }, []);

  // Filtrar docentes por código, cédula o correo
  const docentesFiltrados = docentes.filter((docente) => {
    const termino = busqueda.toLowerCase().trim();

    return (
      docente.CodigoInstitucional?.toLowerCase().includes(termino) ||
      docente.Cedula?.toLowerCase().includes(termino) ||
      docente.CorreoInstitucional?.toLowerCase().includes(termino)
    );
  });

  return (
    <section className="tarjeta formulario-seccion">
      <div className="titulo-formulario">
        <h2>Consultar docentes registrados</h2>
        <p>
          Consulte y verifique la información de los docentes
          registrados en el sistema.
        </p>
      </div>

      <div className="campo busqueda-docentes">
        <label htmlFor="buscarDocente">Buscar docente</label>

        <input
          type="text"
          id="buscarDocente"
          placeholder="Buscar por código institucional, cédula o correo institucional..."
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
              <th>Teléfono</th>
              <th>Correo institucional</th>
              <th>Código institucional</th>
              <th>Estado</th>
            </tr>
          </thead>

          <tbody>
            {cargando ? (
              <tr>
                <td colSpan="7">Cargando docentes...</td>
              </tr>
            ) : mensaje ? (
              <tr>
                <td colSpan="7">{mensaje}</td>
              </tr>
            ) : docentesFiltrados.length > 0 ? (
              docentesFiltrados.map((docente, indice) => (
                <tr key={docente.CodigoInstitucional || indice}>
                  <td>{docente.Nombres}</td>
                  <td>{docente.Apellidos}</td>
                  <td>{docente.Cedula}</td>
                  <td>{docente.Telefono}</td>
                  <td>{docente.CorreoInstitucional}</td>
                  <td>{docente.CodigoInstitucional}</td>
                  <td>{docente.Estado}</td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan="7">
                  No se encontraron docentes registrados.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <p className="mensaje" role="status">
        {docentes.length > 0
          ? `Total de docentes registrados: ${docentes.length}`
          : ''}
      </p>
    </section>
  );
}

export default ConsultarDocentes;
