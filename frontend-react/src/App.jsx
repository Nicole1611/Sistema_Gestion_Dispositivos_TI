
import { useState } from 'react';

import Header from './components/Header';
import Navegacion from './components/Navegacion';

import FormularioUsuario from './components/FormularioUsuario';
import FormularioDocente from './components/FormularioDocente';
import ConsultarDocentes from './components/ConsultarDocentes';
import ConsultarEstudiantes from './components/ConsultarEstudiantes';

import './App.css';

function App() {
  const [pestañaActiva, setPestañaActiva] = useState('usuarios');

  return (
    <>
      <Header />

      <main className="contenedor-principal">

        <section className="titulo-principal">
          <h2>Panel de administración</h2>
          <p>
            Administra las cuentas y consulta la información
            del personal de la institución.
          </p>
        </section>

        <Navegacion
          pestañaActiva={pestañaActiva}
          cambiarPestana={setPestañaActiva}
        />

        {pestañaActiva === 'usuarios' && <FormularioUsuario />}

        {pestañaActiva === 'docentes' && <FormularioDocente />}

        {pestañaActiva === 'consultarDocentes' && <ConsultarDocentes />}

        {pestañaActiva === 'consultarEstudiantes' && <ConsultarEstudiantes />}

      </main>
    </>
  );
}

export default App;


