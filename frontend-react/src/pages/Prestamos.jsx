
import { useEffect, useState } from 'react';
import Layout from '../layouts/Layout';
import './Prestamos.css';
import '../styles/buttons.css';

function Prestamos() {
    // Identificar al usuario autenticado
    const usuario = JSON.parse(sessionStorage.getItem('usuario') || '{}');
    const roles = usuario.roles || [];

    const esAdministrador = roles.includes('Administrador');
    const esDocente = roles.includes('Docente');

    // Estados generales
    const [laptops, setLaptops] = useState([]);
    const [cargando, setCargando] = useState(true);
    const [error, setError] = useState('');

    // Estados del formulario de préstamo
    const [laptopSeleccionada, setLaptopSeleccionada] = useState(null);
    const [estudiantes, setEstudiantes] = useState([]);
    const [estudianteSeleccionado, setEstudianteSeleccionado] = useState('');
    const [cargandoEstudiantes, setCargandoEstudiantes] = useState(false);
    const [errorFormulario, setErrorFormulario] = useState('');
const [estadoEntrega, setEstadoEntrega] = useState('');
const [guardandoPrestamo, setGuardandoPrestamo] = useState(false);

    // Consultar laptops disponibles al cargar la página
    useEffect(() => {
        if (esDocente) {
            obtenerLaptopsDisponibles();
        } else {
            setCargando(false);
        }
    }, []);

    // Consultar laptops disponibles del docente
    async function obtenerLaptopsDisponibles() {
        try {
            setCargando(true);
            setError('');

            const respuesta = await fetch(
                'http://localhost:3000/api/prestamos/disponibles',
                {
                    method: 'GET',
                    headers: {
                        Authorization: `Bearer ${sessionStorage.getItem('token')}`
                    }
                }
            );

            const datos = await respuesta.json();

            if (!respuesta.ok) {
                throw new Error(
                    datos.mensaje || 'Error al consultar las laptops.'
                );
            }

            setLaptops(datos.datos || []);

        } catch (error) {
            console.error('Error al consultar laptops:', error);
            setError(error.message);
        } finally {
            setCargando(false);
        }
    }

    // Consultar estudiantes del PAO de la laptop seleccionada
    async function consultarEstudiantes(laptop) {
        try {
            setLaptopSeleccionada(laptop);
            setEstudiantes([]);
            setEstudianteSeleccionado('');
            setErrorFormulario('');
            setCargandoEstudiantes(true);

            const respuesta = await fetch(
                `http://localhost:3000/api/prestamos/estudiantes/${laptop.id_laptop_asignacion}`,
                {
                    method: 'GET',
                    headers: {
                        Authorization: `Bearer ${sessionStorage.getItem('token')}`
                    }
                }
            );

            const datos = await respuesta.json();

            if (!respuesta.ok) {
                throw new Error(
                    datos.mensaje || 'Error al consultar los estudiantes.'
                );
            }

            setEstudiantes(datos.datos || []);

        } catch (error) {
            console.error('Error al consultar estudiantes:', error);
            setErrorFormulario(error.message);
        } finally {
            setCargandoEstudiantes(false);
        }
    }

    async function guardarPrestamo() {
    if (!estudianteSeleccionado || !estadoEntrega) {
        setErrorFormulario('Debes seleccionar un estudiante y la condición de entrega.');
        return;
    }

    try {
        setGuardandoPrestamo(true);
        setErrorFormulario('');

        const respuesta = await fetch('http://localhost:3000/api/prestamos', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                Authorization: `Bearer ${sessionStorage.getItem('token')}`
            },
            body: JSON.stringify({
                id_laptop_asignacion: laptopSeleccionada.id_laptop_asignacion,
                id_estudiante_pao: Number(estudianteSeleccionado),
                estado_entrega: estadoEntrega
            })
        });

        const datos = await respuesta.json();

        if (!respuesta.ok) {
            throw new Error(datos.mensaje || 'Error al registrar el préstamo.');
        }

        alert('Préstamo registrado correctamente.');

        cancelarPrestamo();
        setEstadoEntrega('');
        await obtenerLaptopsDisponibles();

    } catch (error) {
        console.error('Error al registrar préstamo:', error);
        setErrorFormulario(error.message);
    } finally {
        setGuardandoPrestamo(false);
    }
}

    // Cerrar formulario de préstamo
    function cancelarPrestamo() {
        setLaptopSeleccionada(null);
        setEstudiantes([]);
        setEstudianteSeleccionado('');
        setErrorFormulario('');
        setCargandoEstudiantes(false);
    }

    return (
        <Layout>
            <div className="prestamos-contenedor">

                {/* ENCABEZADO */}
                <div className="prestamos-encabezado">
                    <div>
                        <h1>Préstamos de laptops</h1>

                        <p>
                            {esAdministrador
                                ? 'Supervisa los préstamos y movimientos de laptops realizados por los docentes.'
                                : 'Consulta las laptops disponibles y gestiona los préstamos a estudiantes.'}
                        </p>
                    </div>

                    {esDocente && (
                        <button
                            type="button"
                            className="btn-primary"
                            onClick={obtenerLaptopsDisponibles}
                            disabled={cargando}
                        >
                            {cargando ? 'Actualizando...' : 'Actualizar'}
                        </button>
                    )}
                </div>

                {/* VISTA DEL ADMINISTRADOR */}
                {esAdministrador && (
                    <>
                        <div className="prestamos-resumen">
                            <div className="prestamos-resumen-card">
                                <span>Supervisión de préstamos</span>
                                <strong>Administración</strong>
                            </div>
                        </div>

                        <div className="prestamos-seccion">
                            <h2>Consulta general de préstamos</h2>

                            <p>
                                Desde esta sección podrás consultar los
                                préstamos registrados por los docentes,
                                las devoluciones pendientes y el historial
                                de movimientos.
                            </p>

                            <p className="prestamos-vacio">
                                La consulta general de préstamos se
                                implementará en el siguiente paso.
                            </p>
                        </div>
                    </>
                )}

                {/* VISTA DEL DOCENTE */}
                {esDocente && (
                    <>
                        <div className="prestamos-resumen">
                            <div className="prestamos-resumen-card">
                                <span>Laptops disponibles</span>
                                <strong>{laptops.length}</strong>
                            </div>
                        </div>

                        {/* TABLA DE LAPTOPS */}
                        <div className="prestamos-seccion">
                            <h2>Laptops disponibles para préstamo</h2>

                            {cargando ? (
                                <p>Cargando laptops disponibles...</p>
                            ) : error ? (
                                <p className="prestamos-error">
                                    {error}
                                </p>
                            ) : laptops.length === 0 ? (
                                <p className="prestamos-vacio">
                                    No tienes laptops disponibles para préstamo.
                                </p>
                            ) : (
                                <div className="prestamos-tabla-contenedor">
                                    <table className="prestamos-tabla">
                                        <thead>
                                            <tr>
                                                <th>Código</th>
                                                <th>Laptop</th>
                                                <th>Modelo</th>
                                                <th>PAO</th>
                                                <th>Estado</th>
                                                <th>Acción</th>
                                            </tr>
                                        </thead>

                                        <tbody>
                                            {laptops.map((laptop) => (
                                                <tr key={laptop.id_laptop_asignacion}>
                                                    <td>
                                                        {laptop.codigo_laptop}
                                                    </td>

                                                    <td>
                                                        {laptop.nombre_laptop}
                                                    </td>

                                                    <td>
                                                        {laptop.modelo || 'No registrado'}
                                                    </td>

                                                    <td>
                                                        PAO {laptop.nivel} - {laptop.periodo_academico}
                                                    </td>

                                                    <td>
                                                        <span className="prestamos-estado">
                                                            Disponible
                                                        </span>
                                                    </td>

                                                    <td>
                                                        <button
                                                            type="button"
                                                            className="btn-primary"
                                                            onClick={() => consultarEstudiantes(laptop)}
                                                            disabled={cargandoEstudiantes}
                                                        >
                                                            Registrar préstamo
                                                        </button>
                                                    </td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            )}
                        </div>

                        {/* FORMULARIO DE PRÉSTAMO */}
                        {laptopSeleccionada && (
                            <div className="prestamos-seccion">

                                <div className="prestamos-encabezado">
                                    <div>
                                        <h2>Registrar préstamo</h2>

                                        <p>
                                            Laptop: {laptopSeleccionada.codigo_laptop} - {laptopSeleccionada.nombre_laptop}
                                        </p>

                                        <p>
                                            PAO {laptopSeleccionada.nivel} - {laptopSeleccionada.periodo_academico}
                                        </p>
                                    </div>

                                    <button
                                        type="button"
                                        className="btn-secondary"
                                        onClick={cancelarPrestamo}
                                    >
                                        Cancelar
                                    </button>
                                </div>

                                {cargandoEstudiantes ? (
                                    <p>Cargando estudiantes...</p>
                                ) : errorFormulario ? (
                                    <p className="prestamos-error">
                                        {errorFormulario}
                                    </p>
                                ) : estudiantes.length === 0 ? (
                                    <p className="prestamos-vacio">
                                        No existen estudiantes inscritos en este PAO.
                                    </p>
                                ) : (
                                    <div className="prestamos-formulario">

                                        <label htmlFor="estudiante-prestamo">
                                            Seleccionar estudiante
                                        </label>

                                        <select
                                            id="estudiante-prestamo"
                                            value={estudianteSeleccionado}
                                            onChange={(e) =>
                                                setEstudianteSeleccionado(e.target.value)
                                            }
                                        >
                                            <option value="">
                                                Seleccione un estudiante
                                            </option>

                                            {estudiantes.map((estudiante) => (
                                                <option
                                                    key={estudiante.id_estudiante_pao}
                                                    value={estudiante.id_estudiante_pao}
                                                >
                                                    {estudiante.codigo_estudiante} - {estudiante.nombres} {estudiante.apellidos}
                                                </option>
                                            ))}
                                        </select>

                                        <p>
                                            Selecciona el estudiante que recibirá la laptop.
                                        </p>

                                        {/* El botón para guardar se conectará
                                            cuando implementemos el POST del backend. */}
                                            <label htmlFor="estado-entrega">
    Condición de la laptop al entregar
</label>

<select
    id="estado-entrega"
    value={estadoEntrega}
    onChange={(e) => setEstadoEntrega(e.target.value)}
>
    <option value="">Seleccione la condición</option>
    <option value="Bueno">Bueno</option>
    <option value="Regular">Regular</option>
    <option value="Dañado">Dañado</option>
</select>

<div className="prestamos-formulario-botones">
    <button
        type="button"
        className="btn-primary"
        onClick={guardarPrestamo}
        disabled={!estudianteSeleccionado || !estadoEntrega || guardandoPrestamo}
    >
        {guardandoPrestamo ? 'Guardando...' : 'Guardar préstamo'}
    </button>
</div>

                                    </div>
                                )}
                            </div>
                        )}
                    </>
                )}

            </div>
        </Layout>
    );
}

export default Prestamos;
