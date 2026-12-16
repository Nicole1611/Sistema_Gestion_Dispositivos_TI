
const paosService = require("../services/paos.service");

// Listar períodos académicos
async function listarPaos(req, res) {
    try {
        const paos = await paosService.obtenerPaos();

        res.status(200).json({
            mensaje: "Períodos académicos obtenidos correctamente.",
            datos: paos
        });

    } catch (error) {
        console.error("Error al listar períodos académicos:", error);

        res.status(500).json({
            mensaje: "Error al obtener los períodos académicos."
        });
    }
}

// Registrar período académico
async function registrarPao(req, res) {
    try {
        const resultado = await paosService.registrarPao(req.body);

        res.status(201).json(resultado);

    } catch (error) {
        console.error("Error al registrar período académico:", error);

        res.status(400).json({
            mensaje: error.message || "No se pudo registrar el período académico."
        });
    }
}

// Actualizar período académico
async function actualizarPao(req, res) {
    try {
        const { id } = req.params;

        const resultado = await paosService.actualizarPao(id, req.body);

        res.status(200).json(resultado);

    } catch (error) {
        console.error("Error al actualizar período académico:", error);

        res.status(400).json({
            mensaje: error.message || "No se pudo actualizar el período académico."
        });
    }
}

// Finalizar período académico
async function finalizarPao(req, res) {
    try {
        const { id } = req.params;

        const resultado = await paosService.finalizarPao(id);

        res.status(200).json(resultado);

    } catch (error) {
        console.error("Error al finalizar período académico:", error);

        res.status(400).json({
            mensaje: error.message || "No se pudo finalizar el período académico."
        });
    }
}

module.exports = {
    listarPaos,
    registrarPao,
    actualizarPao,
    finalizarPao
};
