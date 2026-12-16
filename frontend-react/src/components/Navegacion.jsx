
function Navegacion({ pestañaActiva, cambiarPestana }) {
  const pestañas = [
    { id: 'usuarios', texto: 'Registrar cuenta' },
    { id: 'docentes', texto: 'Registrar docente' },
    { id: 'consultarDocentes', texto: 'Consultar docentes' },
    { id: 'consultarEstudiantes', texto: 'Consultar estudiantes' }
  ];

  return (
    <nav className="pestanas">
      {pestañas.map((pestaña) => (
        <button
          key={pestaña.id}
          className={`pestana ${
            pestañaActiva === pestaña.id ? 'activa' : ''
          }`}
          onClick={() => cambiarPestana(pestaña.id)}
        >
          {pestaña.texto}
        </button>
      ))}
    </nav>
  );
}

export default Navegacion;
