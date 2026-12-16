
import { useEffect, useState } from 'react';
import Layout from '../layouts/Layout';
import './Mantenimiento.css';

import {
    obtenerLaptopsParaMantenimiento,
    obtenerTodosLosMantenimientos,
    registrarMantenimiento,
    finalizarMantenimiento
} from '../services/api';

function Mantenimiento() {
    const [laptops, setLaptops] = useState([]);
    const [mantenimientos, setMantenimientos] = useState([]);
    const [cargando, setCargando] = useState(true);
    const [guardando, setGuardando] = useState(false);
    const [mensaje, setMensaje] = useState('');
    const [error, setError] = useState('');

    const [formulario, setFormulario] = useState({
        id_dispositivo: '',
        tipo_mantenimiento: 'Preventivo',
        motivo: '',
        diagnostico: '',
        observaciones: ''
    });

    const [seleccionado, setSeleccionado] = useState(null);

    const [formFinalizar, setFormFinalizar] = useState({
        diagnostico: '',
        trabajo_realizado: '',
        observaciones: '',
        id_estado_resultante: '1'
    });

    async function cargarDatos() {
        try {
            setCargando(true);
            setError('');

            const [datosLaptops, datosMantenimientos] = await Promise.all([
                obtenerLaptopsParaMantenimiento(),
                obtenerTodosLosMantenimientos()
            ]);

            setLaptops(datosLaptops);
            setMantenimientos(datosMantenimientos);
        } catch (err) {
            setError(err.message);
        } finally {
            setCargando(false);
        }
    }

    useEffect(() => {
        cargarDatos();
    }, []);

    function cambiarFormulario(e) {
        setFormulario({
            ...formulario,
            [e.target.name]: e.target.value
        });
    }

    async function guardarMantenimiento(e) {
        e.preventDefault();

        try {
            setGuardando(true);
            setMensaje('');
            setError('');

            await registrarMantenimiento({
                ...formulario,
                id_dispositivo: Number(formulario.id_dispositivo)
            });

            setMensaje('Mantenimiento registrado correctamente.');

            setFormulario({
                id_dispositivo: '',
                tipo_mantenimiento: 'Preventivo',
                motivo: '',
                diagnostico: '',
                observaciones: ''
            });

            await cargarDatos();
        } catch (err) {
            setError(err.message);
        } finally {
            setGuardando(false);
        }
    }

    function abrirFinalizacion(mantenimiento) {
        setSeleccionado(mantenimiento);

        setFormFinalizar({
            diagnostico: mantenimiento.diagnostico || '',
            trabajo_realizado: '',
            observaciones: mantenimiento.observaciones || '',
            id_estado_resultante: '1'
        });

        setMensaje('');
        setError('');
    }

    async function guardarFinalizacion(e) {
        e.preventDefault();

        try {
            setGuardando(true);
            setMensaje('');
            setError('');

            await finalizarMantenimiento(
                seleccionado.id_mantenimiento,
                {
                    ...formFinalizar,
                    id_estado_resultante: Number(formFinalizar.id_estado_resultante)
                }
            );

            setMensaje('Mantenimiento finalizado correctamente.');
            setSeleccionado(null);

            await cargarDatos();
        } catch (err) {
            setError(err.message);
        } finally {
            setGuardando(false);
        }
    }

    const enProceso = mantenimientos.filter(
        item => item.estado === 'En proceso'
    ).length;

    const finalizados = mantenimientos.filter(
        item => item.estado === 'Finalizado'
    ).length;

    return (
        <Layout>
            <div className="mantenimiento-contenedor">

                <div className="mantenimiento-encabezado">
                    <div>
                        <h1>Gestión de mantenimiento</h1>
                        <p>Registro y control de mantenimiento de laptops.</p>
                    </div>

                    <button
                        type="button"
                        className="mant-btn-secundario"
                        onClick={cargarDatos}
                    >
                        Actualizar
                    </button>
                </div>

                {mensaje && (
                    <div className="mant-alerta mant-exito">
                        {mensaje}
                    </div>
                )}

                {error && (
                    <div className="mant-alerta mant-error">
                        {error}
                    </div>
                )}

                <div className="mant-estadisticas">
                    <div className="mant-estadistica">
                        <span>Total de mantenimientos</span>
                        <strong>{mantenimientos.length}</strong>
                    </div>

                    <div className="mant-estadistica">
                        <span>En proceso</span>
                        <strong>{enProceso}</strong>
                    </div>

                    <div className="mant-estadistica">
                        <span>Finalizados</span>
                        <strong>{finalizados}</strong>
                    </div>
                </div>

                {!seleccionado ? (
                    <section className="mant-panel">
                        <h2>Registrar mantenimiento</h2>

                        <form onSubmit={guardarMantenimiento}>
                            <div className="mant-grid-form">

                                <div className="mant-campo">
                                    <label>Laptop *</label>
                                    <select
                                        name="id_dispositivo"
                                        value={formulario.id_dispositivo}
                                        onChange={cambiarFormulario}
                                        required
                                    >
                                        <option value="">Seleccione una laptop</option>

                                        {laptops.map(laptop => (
                                            <option
                                                key={laptop.id_dispositivo}
                                                value={laptop.id_dispositivo}
                                            >
                                                {laptop.codigo} - {laptop.nombre}
                                                {laptop.modelo ? ` (${laptop.modelo})` : ''}
                                            </option>
                                        ))}
                                    </select>

                                    {laptops.length === 0 && (
                                        <small>No hay laptops disponibles para mantenimiento.</small>
                                    )}
                                </div>

                                <div className="mant-campo">
                                    <label>Tipo de mantenimiento *</label>
                                    <select
                                        name="tipo_mantenimiento"
                                        value={formulario.tipo_mantenimiento}
                                        onChange={cambiarFormulario}
                                        required
                                    >
                                        <option value="Preventivo">Preventivo</option>
                                        <option value="Correctivo">Correctivo</option>
                                    </select>
                                </div>

                                <div className="mant-campo mant-campo-completo">
                                    <label>Motivo *</label>
                                    <textarea
                                        name="motivo"
                                        value={formulario.motivo}
                                        onChange={cambiarFormulario}
                                        maxLength="250"
                                        placeholder="Describa el motivo del mantenimiento"
                                        required
                                    />
                                </div>

                                <div className="mant-campo mant-campo-completo">
                                    <label>Diagnóstico inicial</label>
                                    <textarea
                                        name="diagnostico"
                                        value={formulario.diagnostico}
                                        onChange={cambiarFormulario}
                                        maxLength="500"
                                        placeholder="Describa el problema identificado"
                                    />
                                </div>

                                <div className="mant-campo mant-campo-completo">
                                    <label>Observaciones</label>
                                    <textarea
                                        name="observaciones"
                                        value={formulario.observaciones}
                                        onChange={cambiarFormulario}
                                        maxLength="500"
                                        placeholder="Observaciones adicionales"
                                    />
                                </div>
                            </div>

                            <button
                                type="submit"
                                className="mant-btn-principal"
                                disabled={guardando || laptops.length === 0}
                            >
                                {guardando ? 'Registrando...' : 'Registrar mantenimiento'}
                            </button>
                        </form>
                    </section>
                ) : (
                    <section className="mant-panel">
                        <h2>Finalizar mantenimiento</h2>

                        <p>
                            Laptop: <strong>{seleccionado.codigo_laptop}</strong>
                        </p>

                        <form onSubmit={guardarFinalizacion}>
                            <div className="mant-grid-form">

                                <div className="mant-campo mant-campo-completo">
                                    <label>Diagnóstico final</label>
                                    <textarea
                                        value={formFinalizar.diagnostico}
                                        onChange={e => setFormFinalizar({
                                            ...formFinalizar,
                                            diagnostico: e.target.value
                                        })}
                                        maxLength="500"
                                    />
                                </div>

                                <div className="mant-campo mant-campo-completo">
                                    <label>Trabajo realizado *</label>
                                    <textarea
                                        value={formFinalizar.trabajo_realizado}
                                        onChange={e => setFormFinalizar({
                                            ...formFinalizar,
                                            trabajo_realizado: e.target.value
                                        })}
                                        maxLength="500"
                                        placeholder="Describa las actividades realizadas"
                                        required
                                    />
                                </div>

                                <div className="mant-campo mant-campo-completo">
                                    <label>Observaciones</label>
                                    <textarea
                                        value={formFinalizar.observaciones}
                                        onChange={e => setFormFinalizar({
                                            ...formFinalizar,
                                            observaciones: e.target.value
                                        })}
                                        maxLength="500"
                                    />
                                </div>

                                <div className="mant-campo">
                                    <label>Estado final de la laptop *</label>
                                    <select
                                        value={formFinalizar.id_estado_resultante}
                                        onChange={e => setFormFinalizar({
                                            ...formFinalizar,
                                            id_estado_resultante: e.target.value
                                        })}
                                        required
                                    >
                                        <option value="1">Disponible</option>
                                        <option value="2">Asignado</option>
                                        <option value="5">Dañado</option>
                                        <option value="6">Baja</option>
                                    </select>
                                </div>
                            </div>

                            <div className="mant-acciones">
                                <button
                                    type="submit"
                                    className="mant-btn-principal"
                                    disabled={guardando}
                                >
                                    {guardando ? 'Guardando...' : 'Finalizar mantenimiento'}
                                </button>

                                <button
                                    type="button"
                                    className="mant-btn-secundario"
                                    onClick={() => setSeleccionado(null)}
                                >
                                    Cancelar
                                </button>
                            </div>
                        </form>
                    </section>
                )}

                <section className="mant-panel">
                    <h2>Historial de mantenimientos</h2>

                    {cargando ? (
                        <p>Cargando información...</p>
                    ) : mantenimientos.length === 0 ? (
                        <p className="mant-vacio">
                            Todavía no existen mantenimientos registrados.
                        </p>
                    ) : (
                        <div className="mant-tabla-contenedor">
                            <table className="mant-tabla">
                                <thead>
                                    <tr>
                                        <th>Laptop</th>
                                        <th>Tipo</th>
                                        <th>Motivo</th>
                                        <th>Técnico</th>
                                        <th>Inicio</th>
                                        <th>Fin</th>
                                        <th>Estado</th>
                                        <th>Acción</th>
                                    </tr>
                                </thead>

                                <tbody>
                                    {mantenimientos.map(item => (
                                        <tr key={item.id_mantenimiento}>
                                            <td>
                                                <strong>{item.codigo_laptop}</strong>
                                                <small>{item.nombre_laptop}</small>
                                            </td>

                                            <td>{item.tipo_mantenimiento}</td>
                                            <td>{item.motivo}</td>

                                            <td>
                                                {item.nombres_tecnico} {item.apellidos_tecnico}
                                            </td>

                                            <td>
                                                {new Date(item.fecha_inicio).toLocaleString()}
                                            </td>

                                            <td>
                                                {item.fecha_fin
                                                    ? new Date(item.fecha_fin).toLocaleString()
                                                    : '—'}
                                            </td>

                                            <td>
                                                <span className={`mant-estado ${
                                                    item.estado === 'Finalizado'
                                                        ? 'mant-estado-finalizado'
                                                        : 'mant-estado-proceso'
                                                }`}>
                                                    {item.estado}
                                                </span>
                                            </td>

                                            <td>
                                                {item.estado === 'En proceso' && (
                                                    <button
                                                        type="button"
                                                        className="mant-btn-accion"
                                                        onClick={() => abrirFinalizacion(item)}
                                                    >
                                                        Finalizar
                                                    </button>
                                                )}
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}
                </section>
            </div>
        </Layout>
    );
}

export default Mantenimiento;
