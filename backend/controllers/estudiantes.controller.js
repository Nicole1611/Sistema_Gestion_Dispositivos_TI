
const estudiantesService = require("../services/estudiantes.service");

// Consultar estudiantes
async function listarEstudiantes(req, res) {
    try {
        const estudiantes = await estudiantesService.obtenerEstudiantes();

        return res.status(200).json({
            mensaje: "Estudiantes consultados correctamente.",
            datos: estudiantes
        });

    } catch (error) {
        console.error("Error al consultar estudiantes:", error);

        return res.status(500).json({
            mensaje: "Error al consultar los estudiantes."
        });
    }
}


// Registrar estudiante
async function registrarEstudiante(req, res) {
    try {
        const {
            cedula,
            codigoEstudiante,
            nombres,
            apellidos,
            correo,
            telefono,
            carrera,
            id_pao
        } = req.body;

        // Validar campos obligatorios
        if (
            !cedula ||
            !codigoEstudiante ||
            !nombres ||
            !apellidos ||
            !correo ||
            !carrera ||
            id_pao === undefined ||
            id_pao === null ||
            id_pao === ''
        ) {
            return res.status(400).json({
                mensaje: "Complete todos los campos obligatorios."
            });
        }

        // Validar cédula
        if (!/^\d{10}$/.test(cedula)) {
            return res.status(400).json({
                mensaje: "La cédula debe contener exactamente 10 dígitos."
            });
        }

        // Validar código
        if (!/^\d{4}$/.test(codigoEstudiante)) {
            return res.status(400).json({
                mensaje: "El código debe contener exactamente 4 dígitos."
            });
        }

        // Validar identificador del PAO
        if (
            !Number.isInteger(Number(id_pao)) ||
            Number(id_pao) <= 0
        ) {
            return res.status(400).json({
                mensaje: "Seleccione un PAO válido."
            });
        }

        const resultado = await estudiantesService.registrarEstudiante({
            cedula,
            codigoEstudiante,
            nombres,
            apellidos,
            correo,
            telefono,
            carrera,
            id_pao: Number(id_pao)
        });

        return res.status(201).json(resultado);

    } catch (error) {
        console.error("Error al registrar estudiante:", error);

        return res.status(400).json({
            mensaje: error.message || "No se pudo registrar el estudiante."
        });
    }
}

// Inscribir un estudiante existente en un PAO
async function inscribirEstudiante(req, res) {
    try {
        const { id_estudiante, id_pao } = req.body;

        // Validar campos obligatorios
        if (!id_estudiante || !id_pao) {
            return res.status(400).json({
                mensaje: "Debes seleccionar un estudiante y un PAO."
            });
        }

        // Validar identificadores
        if (
            !Number.isInteger(Number(id_estudiante)) ||
            Number(id_estudiante) <= 0 ||
            !Number.isInteger(Number(id_pao)) ||
            Number(id_pao) <= 0
        ) {
            return res.status(400).json({
                mensaje: "Selecciona un estudiante y un PAO válidos."
            });
        }

        const resultado = await estudiantesService.inscribirEstudiantePAO({
            id_estudiante: Number(id_estudiante),
            id_pao: Number(id_pao)
        });

        return res.status(201).json(resultado);

    } catch (error) {
        console.error("Error al inscribir estudiante:", error);

        return res.status(400).json({
            mensaje: error.message || "No se pudo inscribir al estudiante."
        });
    }
}

module.exports = {
    listarEstudiantes,
    registrarEstudiante,
    inscribirEstudiante
};
