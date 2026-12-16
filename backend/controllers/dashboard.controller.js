
const dashboardService = require("../services/dashboard.service");

async function consultarEstadisticas(req, res) {
    try {
        const estadisticas = await dashboardService.obtenerEstadisticas();

        return res.status(200).json({
            mensaje: "Estadísticas consultadas correctamente.",
            datos: estadisticas
        });

    } catch (error) {
        console.error("Error al consultar estadísticas:", error);

        return res.status(500).json({
            mensaje: "Error al consultar las estadísticas."
        });
    }
}

async function consultarEstadisticasTecnico(req, res) {
    try {
        const estadisticas =
            await dashboardService.obtenerEstadisticasTecnico();

        return res.status(200).json({
            mensaje: "Estadísticas del panel técnico consultadas correctamente.",
            datos: estadisticas
        });

    } catch (error) {
        console.error("Error al consultar estadísticas del técnico:", error);

        return res.status(500).json({
            mensaje: "Error al consultar las estadísticas del técnico."
        });
    }
}

module.exports = {
    consultarEstadisticas,
    consultarEstadisticasTecnico
};