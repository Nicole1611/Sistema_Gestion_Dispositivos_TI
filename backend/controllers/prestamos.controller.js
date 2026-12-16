
const prestamosService = require("../services/prestamos.service");

// Consultar laptops disponibles para préstamo
async function obtenerLaptopsDisponibles(req, res) {
    try {
        const id_usuario = req.usuario.id_usuario;

        const laptops =
            await prestamosService.obtenerLaptopsDisponibles(id_usuario);

        return res.status(200).json({
            mensaje: "Laptops disponibles consultadas correctamente.",
            datos: laptops
        });

    } catch (error) {
        console.error("Error al consultar laptops disponibles:", error);

        return res.status(500).json({
            mensaje: "Error al consultar las laptops disponibles."
        });
    }
}

// Consultar estudiantes del PAO de una laptop
async function obtenerEstudiantesParaPrestamo(req, res) {
    try {
        const id_usuario = req.usuario.id_usuario;
        const id_laptop_asignacion = Number(
            req.params.id_laptop_asignacion
        );

        if (!Number.isInteger(id_laptop_asignacion) || id_laptop_asignacion <= 0) {
            return res.status(400).json({
                mensaje: "El identificador de la laptop no es válido."
            });
        }

        const estudiantes =
            await prestamosService.obtenerEstudiantesParaPrestamo(
                id_usuario,
                id_laptop_asignacion
            );

        return res.status(200).json({
            mensaje: "Estudiantes consultados correctamente.",
            datos: estudiantes
        });

    } catch (error) {
        console.error("Error al consultar estudiantes para préstamo:", error);

        return res.status(500).json({
            mensaje: "Error al consultar los estudiantes."
        });
    }
}

// Registrar préstamo de laptop
async function registrarPrestamo(req, res) {
    try {
        const id_usuario = req.usuario.id_usuario;

        const id_laptop_asignacion = Number(
            req.body.id_laptop_asignacion
        );

        const id_estudiante_pao = Number(
            req.body.id_estudiante_pao
        );

        const { estado_entrega } = req.body;

        // Validar identificadores
        if (
            !Number.isInteger(id_laptop_asignacion) ||
            id_laptop_asignacion <= 0 ||
            !Number.isInteger(id_estudiante_pao) ||
            id_estudiante_pao <= 0
        ) {
            return res.status(400).json({
                mensaje: "Debes seleccionar una laptop y un estudiante válidos."
            });
        }

        // Validar condición de entrega
        const condicionesPermitidas = [
            "Bueno",
            "Regular",
            "Dañado"
        ];

        if (!condicionesPermitidas.includes(estado_entrega)) {
            return res.status(400).json({
                mensaje: "Debes seleccionar una condición válida para la laptop."
            });
        }

        const resultado = await prestamosService.registrarPrestamo(
            id_usuario,
            id_laptop_asignacion,
            id_estudiante_pao,
            estado_entrega
        );

        return res.status(201).json({
            mensaje: resultado.mensaje,
            datos: resultado
        });

    } catch (error) {
        console.error("Error al registrar préstamo:", error);

        const erroresValidacion = [
            "La condición de entrega no es válida.",
            "No se puede registrar el préstamo.",
            "No se pudo actualizar el estado de la laptop."
        ];

        const esValidacion = erroresValidacion.some(
            mensaje => error.message.startsWith(mensaje)
        );

        return res.status(esValidacion ? 400 : 500).json({
            mensaje: esValidacion
                ? error.message
                : "Error interno al registrar el préstamo."
        });
    }
}


 // Registrar múltiples préstamos
async function registrarPrestamosMultiples(req, res) {
    try {
        const id_usuario = req.usuario.id_usuario;
        const { prestamos } = req.body;

        if (!Array.isArray(prestamos) || prestamos.length === 0) {
            return res.status(400).json({
                mensaje: "Debes seleccionar al menos una laptop."
            });
        }

        const resultado = await prestamosService.registrarPrestamosMultiples(
            id_usuario,
            prestamos
        );

        return res.status(201).json({
            mensaje: resultado.mensaje,
            datos: resultado
        });

    } catch (error) {
        console.error("Error al registrar préstamos múltiples:", error);

        return res.status(400).json({
            mensaje: error.message || "Error al registrar los préstamos."
        });
    }
}

// Consultar estudiantes que tienen o tuvieron préstamos con el docente
async function obtenerMisEstudiantes(req, res) {
    try {
        const id_usuario = req.usuario.id_usuario;

        const estudiantes = await prestamosService.obtenerMisEstudiantes(
            id_usuario
        );

        return res.status(200).json({
            mensaje: "Estudiantes consultados correctamente.",
            datos: estudiantes
        });

    } catch (error) {
        console.error("Error al consultar estudiantes con préstamos:", error);

        return res.status(500).json({
            mensaje: "Error al consultar los estudiantes con préstamos."
        });
    }
}

// Registrar la devolución de una laptop
async function registrarDevolucion(req, res) {
    try {
        const id_usuario = req.usuario.id_usuario;
        const id_prestamo = Number(req.params.id_prestamo);
        const { estado_recepcion } = req.body;

        if (!Number.isInteger(id_prestamo) || id_prestamo <= 0) {
            return res.status(400).json({
                mensaje: "El identificador del préstamo no es válido."
            });
        }

        const condicionesPermitidas = ["Bueno", "Regular", "Dañado"];

        if (!condicionesPermitidas.includes(estado_recepcion)) {
            return res.status(400).json({
                mensaje: "Debes seleccionar una condición válida para la recepción."
            });
        }

        const resultado = await prestamosService.registrarDevolucion(
            id_usuario,
            id_prestamo,
            estado_recepcion
        );

        return res.status(200).json({
            mensaje: resultado.mensaje,
            datos: resultado
        });

    } catch (error) {
        console.error("Error al registrar devolución:", error);

        const esValidacion =
            error.message.startsWith("No se puede registrar la devolución.") ||
            error.message.startsWith("No se pudo actualizar");

        return res.status(esValidacion ? 400 : 500).json({
            mensaje: esValidacion
                ? error.message
                : "Error interno al registrar la devolución."
        });
    }
}

// Registrar múltiples devoluciones
async function registrarDevolucionesMultiples(req, res) {
    try {
        const id_usuario = req.usuario.id_usuario;
        const { devoluciones } = req.body;

        if (!Array.isArray(devoluciones) || devoluciones.length === 0) {
            return res.status(400).json({
                mensaje: "Debes seleccionar al menos un préstamo para devolver."
            });
        }

        const condicionesPermitidas = ["Bueno", "Regular", "Dañado"];

        for (const devolucion of devoluciones) {
            const id_prestamo = Number(devolucion.id_prestamo);

            if (!Number.isInteger(id_prestamo) || id_prestamo <= 0) {
                return res.status(400).json({
                    mensaje: "Uno de los identificadores de préstamo no es válido."
                });
            }

            if (!condicionesPermitidas.includes(devolucion.estado_recepcion)) {
                return res.status(400).json({
                    mensaje: "Cada préstamo debe tener una condición de recepción válida."
                });
            }
        }

        const resultado =
            await prestamosService.registrarDevolucionesMultiples(
                id_usuario,
                devoluciones
            );

        return res.status(200).json({
            mensaje: resultado.mensaje,
            datos: resultado
        });

    } catch (error) {
        console.error("Error al registrar devoluciones múltiples:", error);

        return res.status(400).json({
            mensaje: error.message || "Error al registrar las devoluciones."
        });
    }
}

// Consultar todos los préstamos del sistema (Administrador)
async function obtenerTodosLosPrestamos(req, res) {
    try {
        const prestamos =
            await prestamosService.obtenerTodosLosPrestamos();

        return res.status(200).json({
            mensaje: "Préstamos consultados correctamente.",
            datos: prestamos
        });

    } catch (error) {
        console.error("Error al consultar todos los préstamos:", error);

        return res.status(500).json({
            mensaje: "Error al consultar los préstamos."
        });
    }
}

// Anular un préstamo (Administrador)
async function anularPrestamo(req, res) {
    try {
        const id_usuario = req.usuario.id_usuario;
        const id_prestamo = Number(req.params.id_prestamo);
        const { motivo_anulacion } = req.body;

        if (!Number.isInteger(id_prestamo) || id_prestamo <= 0) {
            return res.status(400).json({
                mensaje: "El identificador del préstamo no es válido."
            });
        }

        if (
            typeof motivo_anulacion !== "string" ||
            !motivo_anulacion.trim()
        ) {
            return res.status(400).json({
                mensaje: "Debes ingresar el motivo de la anulación."
            });
        }

        const resultado = await prestamosService.anularPrestamo(
            id_usuario,
            id_prestamo,
            motivo_anulacion
        );

        return res.status(200).json({
            mensaje: resultado.mensaje,
            datos: resultado
        });

    } catch (error) {
        console.error("Error al anular préstamo:", error);

        const erroresValidacion = [
            "Debes ingresar el motivo",
            "El motivo no puede superar",
            "No se puede anular el préstamo",
            "No se pudo actualizar"
        ];

        const esValidacion = erroresValidacion.some(
            mensaje => error.message.startsWith(mensaje)
        );

        return res.status(esValidacion ? 400 : 500).json({
            mensaje: esValidacion
                ? error.message
                : "Error interno al anular el préstamo."
        });
    }
}

module.exports = {
    obtenerLaptopsDisponibles,
    obtenerEstudiantesParaPrestamo,
    registrarPrestamo,
    registrarPrestamosMultiples,
    obtenerMisEstudiantes,
    registrarDevolucion,
    registrarDevolucionesMultiples,
    obtenerTodosLosPrestamos,
    anularPrestamo
};