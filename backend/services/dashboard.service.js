
const { conectarBD } = require("../config/database");

async function obtenerEstadisticas() {
    try {
        const pool = await conectarBD();

        const resultado = await pool.request().query(`
            SELECT
                (SELECT COUNT(*)
                 FROM Usuario) AS totalUsuarios,

                (SELECT COUNT(*)
                 FROM Dispositivo) AS totalDispositivos,

                (SELECT COUNT(*)
                 FROM LaptopAsignacion
                 WHERE estado = 'Activa'
                   AND fecha_devolucion IS NULL
                ) AS totalAsignaciones,

                (SELECT TOP 1 periodo_academico
                 FROM PAO
                 WHERE estado = 'Activo'
                   AND CAST(GETDATE() AS DATE)
                       BETWEEN CAST(fecha_inicio AS DATE)
                       AND CAST(fecha_fin AS DATE)
                 ORDER BY fecha_inicio DESC
                ) AS paoActivo;
        `);

        return resultado.recordset[0];

    } catch (error) {
        console.error("Error al obtener estadísticas:", error);
        throw error;
    }
}

async function obtenerEstadisticasTecnico() {
    const pool = await conectarBD();

    const resultado = await pool.request().query(`
        SELECT
            COUNT(*) AS totalLaptops,

            SUM(CASE
                WHEN id_estado = 1 THEN 1
                ELSE 0
            END) AS disponibles,

            SUM(CASE
                WHEN id_estado = 4 THEN 1
                ELSE 0
            END) AS enMantenimiento,

            SUM(CASE
                WHEN id_estado = 5 THEN 1
                ELSE 0
            END) AS danadas

        FROM Dispositivo
        WHERE id_tipo = 1;
    `);

    return resultado.recordset[0];
}

module.exports = {
    obtenerEstadisticas,
    obtenerEstadisticasTecnico
};
