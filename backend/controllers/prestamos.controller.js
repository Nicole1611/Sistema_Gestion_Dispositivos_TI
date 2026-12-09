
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

module.exports = {
    obtenerLaptopsDisponibles,
    obtenerEstudiantesParaPrestamo,
    registrarPrestamo,
    obtenerMisEstudiantes,
    registrarDevolucion
};