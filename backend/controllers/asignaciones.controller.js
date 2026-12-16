
const asignacionesService = require("../services/asignaciones.service");

// Consultar datos necesarios para realizar una asignación
async function obtenerDatosAsignacion(req, res) {
    try {
        const datos = await asignacionesService.obtenerDatosAsignacion();

        return res.status(200).json({
            mensaje: "Datos para asignaciones consultados correctamente.",
            datos
        });

    } catch (error) {
        console.error("Error al consultar datos de asignaciones:", error);

        return res.status(500).json({
            mensaje: "Error al consultar los datos para las asignaciones."
        });
    }
}

// Registrar asignación de laptop a un tutor
async function registrarAsignacion(req, res) {
    try {
        const { id_docente, id_pao, id_dispositivo } = req.body;

        if (!id_docente || !id_pao || !id_dispositivo) {
            return res.status(400).json({
                mensaje: "Seleccione un docente, un PAO y una laptop."
            });
        }

        const ids = [id_docente, id_pao, id_dispositivo];

        if (!ids.every(id => Number.isInteger(Number(id)) && Number(id) > 0)) {
            return res.status(400).json({
                mensaje: "Los identificadores enviados no son válidos."
            });
        }

        const resultado = await asignacionesService.registrarAsignacion({
            id_docente: Number(id_docente),
            id_pao: Number(id_pao),
            id_dispositivo: Number(id_dispositivo),
            id_usuario: req.usuario.id_usuario
        });

        return res.status(201).json(resultado);

    } catch (error) {
        console.error("Error al registrar asignación:", error);

        return res.status(400).json({
            mensaje: error.message || "No se pudo registrar la asignación."
        });
    }
}

// Transferir una laptop a otro docente tutor
async function transferirLaptop(req, res) {
    try {
        const {
            id_laptop_asignacion,
            id_docente,
            id_pao,
            observaciones
        } = req.body;

        // Validar que se hayan enviado los datos obligatorios
        if (!id_laptop_asignacion || !id_docente || !id_pao) {
            return res.status(400).json({
                mensaje: "Seleccione la laptop, el nuevo docente y el PAO."
            });
        }

        // Validar identificadores
        const ids = [
            id_laptop_asignacion,
            id_docente,
            id_pao
        ];

        if (!ids.every(id => Number.isInteger(Number(id)) && Number(id) > 0)) {
            return res.status(400).json({
                mensaje: "Los identificadores enviados no son válidos."
            });
        }

        // Validar observaciones
        if (
            observaciones !== undefined &&
            observaciones !== null &&
            (typeof observaciones !== "string" || observaciones.length > 250)
        ) {
            return res.status(400).json({
                mensaje: "Las observaciones no pueden superar los 250 caracteres."
            });
        }

        const resultado = await asignacionesService.transferirLaptop({
            id_laptop_asignacion: Number(id_laptop_asignacion),
            id_docente: Number(id_docente),
            id_pao: Number(id_pao),
            id_usuario: req.usuario.id_usuario,
            observaciones
        });

        return res.status(200).json(resultado);

    } catch (error) {
        console.error("Error al transferir laptop:", error);

        return res.status(400).json({
            mensaje: error.message || "No se pudo transferir la laptop."
        });
    }
}

// Consultar todas las asignaciones registradas
async function obtenerAsignaciones(req, res) {
    try {
        const asignaciones = await asignacionesService.obtenerAsignaciones();

        return res.status(200).json({
            mensaje: "Asignaciones consultadas correctamente.",
            datos: asignaciones
        });

    } catch (error) {
        console.error("Error al consultar asignaciones:", error);

        return res.status(500).json({
            mensaje: "Error al consultar las asignaciones."
        });
    }
}

// Consultar únicamente las laptops asignadas al docente que inició sesión
async function obtenerAsignacionesDocente(req, res) {
    try {
        // Obtener el ID del usuario desde el token
        const id_usuario = req.usuario.id_usuario;

        const asignaciones =
            await asignacionesService.obtenerAsignacionesDocente(id_usuario);

        return res.status(200).json({
            mensaje: "Laptops asignadas al docente consultadas correctamente.",
            datos: asignaciones
        });

    } catch (error) {
        console.error("Error al consultar las asignaciones del docente:", error);

        return res.status(500).json({
            mensaje: "Error al consultar las laptops asignadas al docente."
        });
    }
}

module.exports = {
    obtenerDatosAsignacion,
    registrarAsignacion,
    transferirLaptop,
    obtenerAsignaciones,
    obtenerAsignacionesDocente
};
