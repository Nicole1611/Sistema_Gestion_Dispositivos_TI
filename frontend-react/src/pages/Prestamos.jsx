
import { useEffect, useState } from 'react';
import Layout from '../layouts/Layout';
import './Prestamos.css';
import '../styles/buttons.css';
import {
    registrarPrestamosMultiples,
    obtenerTodosLosPrestamos,
    anularPrestamo
} from '../services/api';

function Prestamos() {
    const usuario = JSON.parse(sessionStorage.getItem('usuario') || '{}');
    const roles = usuario.roles || [];

    const esAdministrador = roles.includes('Administrador');
    const esDocente = roles.includes('Docente');

    // ==========================================
    // ESTADOS DEL DOCENTE
    // ==========================================

    const [laptops, setLaptops] = useState([]);
    const [estudiantesPorLaptop, setEstudiantesPorLaptop] = useState({});
    const [selecciones, setSelecciones] = useState({});
    const [cargando, setCargando] = useState(true);
    const [cargandoEstudiantes, setCargandoEstudiantes] = useState({});
    const [guardandoPrestamos, setGuardandoPrestamos] = useState(false);
    const [error, setError] = useState('');
    const [mensaje, setMensaje] = useState('');

    // ==========================================
    // ESTADOS DEL ADMINISTRADOR
    // ==========================================

    const [todosLosPrestamos, setTodosLosPrestamos] = useState([]);
    const [cargandoTodos, setCargandoTodos] = useState(false);
    const [errorAdmin, setErrorAdmin] = useState('');
    const [mensajeAdmin, setMensajeAdmin] = useState('');
    const [busqueda, setBusqueda] = useState('');
    const [filtroEstado, setFiltroEstado] = useState('Todos');

    // Estados para anular préstamos
    const [prestamoAAnular, setPrestamoAAnular] = useState(null);
    const [motivoAnulacion, setMotivoAnulacion] = useState('');
    const [anulandoPrestamo, setAnulandoPrestamo] = useState(false);

    // ==========================================
    // CARGA INICIAL
    // ==========================================

    useEffect(() => {
        if (esDocente) {
            obtenerLaptopsDisponibles();
        }

        if (esAdministrador) {
            cargarTodosLosPrestamos();
        }

        if (!esDocente && !esAdministrador) {
            setCargando(false);
        }
    }, []);

    // ==========================================
    // FUNCIONES DEL ADMINISTRADOR
    // ==========================================

    async function cargarTodosLosPrestamos() {
        try {
            setCargandoTodos(true);
            setErrorAdmin('');

            const resultado = await obtenerTodosLosPrestamos();

            setTodosLosPrestamos(resultado);

        } catch (error) {
            console.error('Error al consultar todos los préstamos:', error);
            setErrorAdmin(error.message);
        } finally {
            setCargandoTodos(false);
        }
    }

    // Anular un préstamo activo
    async function confirmarAnulacion() {
        if (!prestamoAAnular) return;

        const motivo = motivoAnulacion.trim();

        if (!motivo) {
            setErrorAdmin('Debes escribir el motivo de la anulación.');
            return;
        }

        if (motivo.length > 300) {
            setErrorAdmin('El motivo no puede superar los 300 caracteres.');
            return;
        }

        try {
            setAnulandoPrestamo(true);
            setErrorAdmin('');
            setMensajeAdmin('');

            const resultado = await anularPrestamo(
                prestamoAAnular.id_prestamo,
                motivo
            );

            setMensajeAdmin(
                resultado.mensaje || 'Préstamo anulado correctamente.'
            );

            setPrestamoAAnular(null);
            setMotivoAnulacion('');

            await cargarTodosLosPrestamos();

        } catch (error) {
            console.error('Error al anular préstamo:', error);
            setErrorAdmin(error.message);
        } finally {
            setAnulandoPrestamo(false);
        }
    }

    // Cerrar modal de anulación
    function cerrarModalAnulacion() {
        if (anulandoPrestamo) return;

        setPrestamoAAnular(null);
        setMotivoAnulacion('');
        setErrorAdmin('');
    }

    // Búsqueda y filtros
    const prestamosFiltrados = todosLosPrestamos.filter(prestamo => {
        const texto = busqueda.toLowerCase();

        const coincideBusqueda = [
            prestamo.codigo_estudiante,
            prestamo.nombres_estudiante,
            prestamo.apellidos_estudiante,
            prestamo.nombres_docente,
            prestamo.apellidos_docente,
            prestamo.codigo_laptop,
            prestamo.nombre_laptop,
            prestamo.periodo_academico
        ].some(valor =>
            String(valor || '').toLowerCase().includes(texto)
        );

        const coincideEstado =
            filtroEstado === 'Todos' ||
            prestamo.estado === filtroEstado;

        return coincideBusqueda && coincideEstado;
    });

    // Contadores
    const prestamosActivos = todosLosPrestamos.filter(
        prestamo => prestamo.estado === 'Activo'
    ).length;

    const prestamosDevueltos = todosLosPrestamos.filter(
        prestamo => prestamo.estado === 'Devuelto'
    ).length;

    const prestamosAnulados = todosLosPrestamos.filter(
        prestamo => prestamo.estado === 'Anulado'
    ).length;

    // ==========================================
    // FUNCIONES DEL DOCENTE
    // ==========================================

    async function obtenerLaptopsDisponibles() {
        try {
            setCargando(true);
            setError('');
            setMensaje('');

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

            const listaLaptops = datos.datos || [];

            setLaptops(listaLaptops);
            setSelecciones({});
            setEstudiantesPorLaptop({});

            const consultas = listaLaptops.map(async laptop => {
                const id = laptop.id_laptop_asignacion;

                try {
                    setCargandoEstudiantes(actual => ({
                        ...actual,
                        [id]: true
                    }));

                    const respuestaEstudiantes = await fetch(
                        `http://localhost:3000/api/prestamos/estudiantes/${id}`,
                        {
                            method: 'GET',
                            headers: {
                                Authorization: `Bearer ${sessionStorage.getItem('token')}`
                            }
                        }
                    );

                    const resultado = await respuestaEstudiantes.json();

                    if (!respuestaEstudiantes.ok) {
                        throw new Error(
                            resultado.mensaje ||
                            'Error al consultar estudiantes.'
                        );
                    }

                    setEstudiantesPorLaptop(actual => ({
                        ...actual,
                        [id]: resultado.datos || []
                    }));

                } catch (error) {
                    console.error(
                        `Error al consultar estudiantes de ${id}:`,
                        error
                    );

                    setEstudiantesPorLaptop(actual => ({
                        ...actual,
                        [id]: []
                    }));

                } finally {
                    setCargandoEstudiantes(actual => ({
                        ...actual,
                        [id]: false
                    }));
                }
            });

            await Promise.all(consultas);

        } catch (error) {
            console.error('Error al consultar laptops:', error);
            setError(error.message);
        } finally {
            setCargando(false);
        }
    }

    // Seleccionar o deseleccionar laptop
    function cambiarSeleccion(id, checked) {
        setSelecciones(actual => ({
            ...actual,
            [id]: {
                ...actual[id],
                seleccionada: checked,
                id_estudiante_pao: actual[id]?.id_estudiante_pao || '',
                estado_entrega: actual[id]?.estado_entrega || ''
            }
        }));

        setError('');
        setMensaje('');
    }

    // Cambiar estudiante
    function cambiarEstudiante(id, valor) {
        setSelecciones(actual => ({
            ...actual,
            [id]: {
                ...actual[id],
                seleccionada: actual[id]?.seleccionada || false,
                id_estudiante_pao: valor,
                estado_entrega: actual[id]?.estado_entrega || ''
            }
        }));

        setError('');
    }

    // Cambiar condición de entrega
    function cambiarCondicion(id, valor) {
        setSelecciones(actual => ({
            ...actual,
            [id]: {
                ...actual[id],
                seleccionada: actual[id]?.seleccionada || false,
                id_estudiante_pao: actual[id]?.id_estudiante_pao || '',
                estado_entrega: valor
            }
        }));

        setError('');
    }

    // Registrar varios préstamos
    async function guardarPrestamos() {
        setError('');
        setMensaje('');

        const seleccionados = laptops.filter(laptop =>
            selecciones[laptop.id_laptop_asignacion]?.seleccionada
        );

        if (seleccionados.length === 0) {
            setError('Debes seleccionar al menos una laptop.');
            return;
        }

        for (const laptop of seleccionados) {
            const seleccion = selecciones[laptop.id_laptop_asignacion];

            if (!seleccion.id_estudiante_pao || !seleccion.estado_entrega) {
                setError(
                    `Completa el estudiante y la condición de la laptop ${laptop.codigo_laptop}.`
                );
                return;
            }
        }

        const prestamos = seleccionados.map(laptop => {
            const seleccion = selecciones[laptop.id_laptop_asignacion];

            return {
                id_laptop_asignacion: laptop.id_laptop_asignacion,
                id_estudiante_pao: Number(seleccion.id_estudiante_pao),
                estado_entrega: seleccion.estado_entrega
            };
        });

        try {
            setGuardandoPrestamos(true);

            const resultado = await registrarPrestamosMultiples(prestamos);

            setMensaje(
                resultado.mensaje ||
                'Los préstamos se registraron correctamente.'
            );

            await obtenerLaptopsDisponibles();

        } catch (error) {
            console.error('Error al registrar préstamos:', error);
            setError(error.message);

        } finally {
            setGuardandoPrestamos(false);
        }
    }

    const cantidadSeleccionada = laptops.filter(laptop =>
        selecciones[laptop.id_laptop_asignacion]?.seleccionada
    ).length;

    // ==========================================
    // VISTA GENERAL
    // ==========================================

    return (
        <Layout>
            <div className="prestamos-contenedor">

                <div className="prestamos-encabezado">
                    <div>
                        <h1>Préstamos de laptops</h1>

                        <p>
                            {esAdministrador
                                ? 'Supervisa los préstamos y movimientos de laptops realizados por los docentes.'
                                : 'Selecciona las laptops y registra los préstamos a estudiantes.'}
                        </p>
                    </div>

                    {esDocente && (
                        <button
                            type="button"
                            className="btn-primary"
                            onClick={obtenerLaptopsDisponibles}
                            disabled={cargando || guardandoPrestamos}
                        >
                            {cargando ? 'Actualizando...' : 'Actualizar'}
                        </button>
                    )}

                    {esAdministrador && (
                        <button
                            type="button"
                            className="btn-primary"
                            onClick={cargarTodosLosPrestamos}
                            disabled={cargandoTodos}
                        >
                            {cargandoTodos ? 'Actualizando...' : 'Actualizar'}
                        </button>
                    )}
                </div>

                {/* ================================== */}
                {/* VISTA DEL ADMINISTRADOR */}
                {/* ================================== */}

                {esAdministrador && (
                    <>
                        <div className="prestamos-resumen">

                            <div className="prestamos-resumen-card">
                                <span>Total de préstamos</span>
                                <strong>{todosLosPrestamos.length}</strong>
                            </div>

                            <div className="prestamos-resumen-card">
                                <span>Préstamos activos</span>
                                <strong>{prestamosActivos}</strong>
                            </div>

                            <div className="prestamos-resumen-card">
                                <span>Préstamos devueltos</span>
                                <strong>{prestamosDevueltos}</strong>
                            </div>

                            <div className="prestamos-resumen-card">
                                <span>Préstamos anulados</span>
                                <strong>{prestamosAnulados}</strong>
                            </div>

                        </div>

                        <div className="prestamos-seccion">
                            <h2>Consulta general de préstamos</h2>

                            <p>
                                Consulta los préstamos registrados por los docentes,
                                sus estudiantes, laptops y estados de devolución.
                            </p>

                            <div className="prestamos-filtros">
                                <input
                                    type="text"
                                    placeholder="Buscar por estudiante, docente o laptop..."
                                    value={busqueda}
                                    onChange={e => setBusqueda(e.target.value)}
                                />

                                <select
                                    value={filtroEstado}
                                    onChange={e => setFiltroEstado(e.target.value)}
                                >
                                    <option value="Todos">Todos los estados</option>
                                    <option value="Activo">Activos</option>
                                    <option value="Devuelto">Devueltos</option>
                                    <option value="Anulado">Anulados</option>
                                </select>
                            </div>

                            {mensajeAdmin && (
                                <p className="prestamos-exito">
                                    {mensajeAdmin}
                                </p>
                            )}

                            {errorAdmin && !prestamoAAnular && (
                                <p className="prestamos-error">
                                    {errorAdmin}
                                </p>
                            )}

                            {cargandoTodos ? (
                                <p>Consultando préstamos...</p>
                            ) : prestamosFiltrados.length === 0 ? (
                                <p className="prestamos-vacio">
                                    {todosLosPrestamos.length === 0
                                        ? 'Todavía no existen préstamos registrados.'
                                        : 'No se encontraron préstamos con esos filtros.'}
                                </p>
                            ) : (
                                <div className="prestamos-tabla-contenedor">
                                    <table className="prestamos-tabla">
                                        <thead>
                                            <tr>
                                                <th>Docente</th>
                                                <th>Estudiante</th>
                                                <th>Laptop</th>
                                                <th>PAO</th>
                                                <th>Fecha de entrega</th>
                                                <th>Condición de entrega</th>
                                                <th>Fecha de devolución</th>
                                                <th>Condición de recepción</th>
                                                <th>Estado</th>
                                                <th>Acciones</th>
                                            </tr>
                                        </thead>

                                        <tbody>
                                            {prestamosFiltrados.map(prestamo => (
                                                <tr key={prestamo.id_prestamo}>
                                                    <td>
                                                        {prestamo.nombres_docente || ''}{' '}
                                                        {prestamo.apellidos_docente || ''}
                                                    </td>

                                                    <td>
                                                        <strong>
                                                            {prestamo.codigo_estudiante || ''}
                                                        </strong>
                                                        <br />
                                                        {prestamo.nombres_estudiante || ''}{' '}
                                                        {prestamo.apellidos_estudiante || ''}
                                                    </td>

                                                    <td>
                                                        <strong>
                                                            {prestamo.codigo_laptop || ''}
                                                        </strong>
                                                        <br />
                                                        {prestamo.nombre_laptop || ''}
                                                    </td>

                                                    <td>
                                                        {prestamo.nivel
                                                            ? `PAO ${prestamo.nivel} - `
                                                            : ''}
                                                        {prestamo.periodo_academico || '—'}
                                                    </td>

                                                    <td>
                                                        {prestamo.fecha_entrega
                                                            ? new Date(prestamo.fecha_entrega).toLocaleDateString('es-EC')
                                                            : '—'}
                                                    </td>

                                                    <td>
                                                        {prestamo.estado_entrega || '—'}
                                                    </td>

                                                    <td>
                                                        {prestamo.fecha_devolucion
                                                            ? new Date(prestamo.fecha_devolucion).toLocaleDateString('es-EC')
                                                            : 'Pendiente'}
                                                    </td>

                                                    <td>
                                                        {prestamo.estado_recepcion || '—'}
                                                    </td>

                                                    <td>
                                                        <span
                                                            className={
                                                                prestamo.estado === 'Activo'
                                                                    ? 'prestamo-estado-activo'
                                                                    : prestamo.estado === 'Devuelto'
                                                                        ? 'prestamo-estado-devuelto'
                                                                        : 'prestamo-estado-anulado'
                                                            }
                                                        >
                                                            {prestamo.estado}
                                                        </span>
                                                    </td>

                                                    <td>
                                                        {prestamo.estado === 'Activo' && (
                                                            <button
                                                                type="button"
                                                                className="btn-danger"
                                                                onClick={() => {
                                                                    setPrestamoAAnular(prestamo);
                                                                    setMotivoAnulacion('');
                                                                    setErrorAdmin('');
                                                                    setMensajeAdmin('');
                                                                }}
                                                            >
                                                                Anular
                                                            </button>
                                                        )}

                                                        {prestamo.estado === 'Anulado' && (
                                                            <span className="prestamo-estado-anulado">
                                                                Anulado
                                                            </span>
                                                        )}

                                                        {prestamo.estado === 'Devuelto' && (
                                                            <span>—</span>
                                                        )}
                                                    </td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            )}
                        </div>

                        {/* MODAL PARA ANULAR PRÉSTAMO */}

                        {prestamoAAnular && (
                            <div className="modal-anulacion-fondo">
                                <div className="modal-anulacion">
                                    <h2>Anular préstamo</h2>

                                    <p>
                                        ¿Estás seguro de anular el préstamo de la laptop{' '}
                                        <strong>
                                            {prestamoAAnular.codigo_laptop}
                                        </strong>{' '}
                                        al estudiante{' '}
                                        <strong>
                                            {prestamoAAnular.nombres_estudiante}{' '}
                                            {prestamoAAnular.apellidos_estudiante}
                                        </strong>?
                                    </p>

                                    <label htmlFor="motivoAnulacion">
                                        Motivo de la anulación
                                    </label>

                                    <textarea
                                        id="motivoAnulacion"
                                        value={motivoAnulacion}
                                        onChange={e => {
                                            setMotivoAnulacion(e.target.value);
                                            setErrorAdmin('');
                                        }}
                                        placeholder="Escribe el motivo de la anulación..."
                                        maxLength={300}
                                        rows={4}
                                        disabled={anulandoPrestamo}
                                    />

                                    <small>
                                        {motivoAnulacion.length}/300 caracteres
                                    </small>

                                    {errorAdmin && (
                                        <p className="prestamos-error">
                                            {errorAdmin}
                                        </p>
                                    )}

                                    <div className="modal-anulacion-botones">
                                        <button
                                            type="button"
                                            className="btn-secondary"
                                            onClick={cerrarModalAnulacion}
                                            disabled={anulandoPrestamo}
                                        >
                                            Cancelar
                                        </button>

                                        <button
                                            type="button"
                                            className="btn-danger"
                                            onClick={confirmarAnulacion}
                                            disabled={
                                                anulandoPrestamo ||
                                                !motivoAnulacion.trim()
                                            }
                                        >
                                            {anulandoPrestamo
                                                ? 'Anulando...'
                                                : 'Confirmar anulación'}
                                        </button>
                                    </div>
                                </div>
                            </div>
                        )}
                    </>
                )}

                {/* ================================== */}
                {/* VISTA DEL DOCENTE */}
                {/* ================================== */}

                {esDocente && (
                    <>
                        <div className="prestamos-resumen">
                            <div className="prestamos-resumen-card">
                                <span>Laptops disponibles</span>
                                <strong>{laptops.length}</strong>
                            </div>

                            <div className="prestamos-resumen-card">
                                <span>Laptops seleccionadas</span>
                                <strong>{cantidadSeleccionada}</strong>
                            </div>
                        </div>

                        <div className="prestamos-seccion">
                            <h2>Registrar préstamos</h2>

                            <p>
                                Marca las laptops que deseas prestar y selecciona
                                el estudiante y la condición de entrega de cada una.
                            </p>

                            {cargando ? (
                                <p>Cargando laptops disponibles...</p>
                            ) : error && laptops.length === 0 ? (
                                <p className="prestamos-error">{error}</p>
                            ) : laptops.length === 0 ? (
                                <p className="prestamos-vacio">
                                    No tienes laptops disponibles para préstamo.
                                </p>
                            ) : (
                                <>
                                    <div className="prestamos-tabla-contenedor">
                                        <table className="prestamos-tabla">
                                            <thead>
                                                <tr>
                                                    <th>Seleccionar</th>
                                                    <th>Código</th>
                                                    <th>Laptop</th>
                                                    <th>PAO</th>
                                                    <th>Estudiante</th>
                                                    <th>Condición de entrega</th>
                                                </tr>
                                            </thead>

                                            <tbody>
                                                {laptops.map(laptop => {
                                                    const id = laptop.id_laptop_asignacion;
                                                    const seleccion = selecciones[id] || {};
                                                    const estudiantes = estudiantesPorLaptop[id] || [];

                                                    return (
                                                        <tr key={id}>
                                                            <td>
                                                                <input
                                                                    type="checkbox"
                                                                    checked={!!seleccion.seleccionada}
                                                                    onChange={e =>
                                                                        cambiarSeleccion(id, e.target.checked)
                                                                    }
                                                                    disabled={guardandoPrestamos}
                                                                />
                                                            </td>

                                                            <td>{laptop.codigo_laptop}</td>

                                                            <td>
                                                                {laptop.nombre_laptop}
                                                                <br />
                                                                <small>
                                                                    {laptop.modelo || 'Modelo no registrado'}
                                                                </small>
                                                            </td>

                                                            <td>
                                                                PAO {laptop.nivel} - {laptop.periodo_academico}
                                                            </td>

                                                            <td>
                                                                {cargandoEstudiantes[id] ? (
                                                                    'Cargando estudiantes...'
                                                                ) : estudiantes.length === 0 ? (
                                                                    <span>Sin estudiantes</span>
                                                                ) : (
                                                                    <select
                                                                        value={seleccion.id_estudiante_pao || ''}
                                                                        onChange={e =>
                                                                            cambiarEstudiante(id, e.target.value)
                                                                        }
                                                                        disabled={guardandoPrestamos}
                                                                    >
                                                                        <option value="">
                                                                            Seleccionar estudiante
                                                                        </option>

                                                                        {estudiantes.map(estudiante => (
                                                                            <option
                                                                                key={estudiante.id_estudiante_pao}
                                                                                value={estudiante.id_estudiante_pao}
                                                                            >
                                                                                {estudiante.codigo_estudiante} - {estudiante.nombres} {estudiante.apellidos}
                                                                            </option>
                                                                        ))}
                                                                    </select>
                                                                )}
                                                            </td>

                                                            <td>
                                                                <select
                                                                    value={seleccion.estado_entrega || ''}
                                                                    onChange={e =>
                                                                        cambiarCondicion(id, e.target.value)
                                                                    }
                                                                    disabled={guardandoPrestamos}
                                                                >
                                                                    <option value="">
                                                                        Seleccionar condición
                                                                    </option>
                                                                    <option value="Bueno">Bueno</option>
                                                                    <option value="Regular">Regular</option>
                                                                    <option value="Dañado">Dañado</option>
                                                                </select>
                                                            </td>
                                                        </tr>
                                                    );
                                                })}
                                            </tbody>
                                        </table>
                                    </div>

                                    {error && (
                                        <p className="prestamos-error">{error}</p>
                                    )}

                                    {mensaje && (
                                        <p className="prestamos-exito">{mensaje}</p>
                                    )}

                                    <div className="prestamos-formulario-botones">
                                        <button
                                            type="button"
                                            className="btn-primary"
                                            onClick={guardarPrestamos}
                                            disabled={
                                                cantidadSeleccionada === 0 ||
                                                guardandoPrestamos
                                            }
                                        >
                                            {guardandoPrestamos
                                                ? 'Registrando préstamos...'
                                                : `Registrar préstamos seleccionados (${cantidadSeleccionada})`}
                                        </button>
                                    </div>
                                </>
                            )}
                        </div>
                    </>
                )}

            </div>
        </Layout>
    );
}

export default Prestamos;
