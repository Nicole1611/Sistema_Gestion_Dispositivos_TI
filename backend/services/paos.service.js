
const { conectarBD, sql } = require("../config/database");

// Consultar todos los períodos académicos
async function obtenerPaos() {
    try {
        const pool = await conectarBD();

        const resultado = await pool.request().query(`
            SELECT
                id_pao,
                nivel,
                periodo_academico,
                fecha_inicio,
                fecha_fin,
                estado
            FROM PAO
            ORDER BY fecha_inicio DESC, nivel ASC;
        `);

        return resultado.recordset;

    } catch (error) {
        console.error("Error al obtener períodos académicos:", error);
        throw error;
    }
}

// Registrar un período académico
async function registrarPao(datos) {
    try {
        const pool = await conectarBD();

        const {
            nivel,
            periodoAcademico,
            fechaInicio,
            fechaFin
        } = datos;

        // Validar campos obligatorios
        if (
            nivel === undefined ||
            !periodoAcademico ||
            !fechaInicio ||
            !fechaFin
        ) {
            throw new Error("Completa todos los campos obligatorios.");
        }

        // Validar nivel PAO
        const nivelNumero = Number(nivel);

        if (
            !Number.isInteger(nivelNumero) ||
            nivelNumero < 0 ||
            nivelNumero > 9
        ) {
            throw new Error("El nivel PAO debe estar entre 0 y 9.");
        }

        // Validar período académico
        if (periodoAcademico.trim().length > 20) {
            throw new Error("El período académico no puede superar los 20 caracteres.");
        }

        // Validar fechas
        const inicio = new Date(`${fechaInicio}T00:00:00`);
        const fin = new Date(`${fechaFin}T00:00:00`);

        if (
            Number.isNaN(inicio.getTime()) ||
            Number.isNaN(fin.getTime())
        ) {
            throw new Error("Las fechas ingresadas no son válidas.");
        }

        if (fin < inicio) {
            throw new Error("La fecha de finalización no puede ser anterior a la fecha de inicio.");
        }

        // Verificar período duplicado
        const duplicado = await pool.request()
            .input("nivel", sql.Int, nivelNumero)
            .input("periodo", sql.VarChar(20), periodoAcademico.trim())
            .query(`
                SELECT id_pao
                FROM PAO
                WHERE nivel = @nivel
                AND periodo_academico = @periodo;
            `);

        if (duplicado.recordset.length > 0) {
            throw new Error("Ya existe un período académico registrado para ese nivel.");
        }

        // Registrar período
        const resultado = await pool.request()
            .input("nivel", sql.Int, nivelNumero)
            .input("periodo", sql.VarChar(20), periodoAcademico.trim())
            .input("fechaInicio", sql.Date, fechaInicio)
            .input("fechaFin", sql.Date, fechaFin)
            .query(`
                INSERT INTO PAO (
                    nivel,
                    periodo_academico,
                    fecha_inicio,
                    fecha_fin
                )
                OUTPUT INSERTED.*
                VALUES (
                    @nivel,
                    @periodo,
                    @fechaInicio,
                    @fechaFin
                );
            `);

        return {
            mensaje: "Período académico registrado correctamente.",
            datos: resultado.recordset[0]
        };

    } catch (error) {
        console.error("Error al registrar período académico:", error);
        throw error;
    }
}

// Editar un período académico
async function actualizarPao(id, datos) {
    try {
        const pool = await conectarBD();

        const {
            nivel,
            periodoAcademico,
            fechaInicio,
            fechaFin
        } = datos;

        if (
            nivel === undefined ||
            !periodoAcademico ||
            !fechaInicio ||
            !fechaFin
        ) {
            throw new Error("Completa todos los campos obligatorios.");
        }

        const nivelNumero = Number(nivel);

        if (
            !Number.isInteger(nivelNumero) ||
            nivelNumero < 0 ||
            nivelNumero > 9
        ) {
            throw new Error("El nivel PAO debe estar entre 0 y 9.");
        }

        if (periodoAcademico.trim().length > 20) {
            throw new Error("El período académico no puede superar los 20 caracteres.");
        }

        const inicio = new Date(`${fechaInicio}T00:00:00`);
        const fin = new Date(`${fechaFin}T00:00:00`);

        if (
            Number.isNaN(inicio.getTime()) ||
            Number.isNaN(fin.getTime())
        ) {
            throw new Error("Las fechas ingresadas no son válidas.");
        }

        if (fin < inicio) {
            throw new Error("La fecha de finalización no puede ser anterior a la fecha de inicio.");
        }

        const resultado = await pool.request()
            .input("id", sql.Int, Number(id))
            .input("nivel", sql.Int, nivelNumero)
            .input("periodo", sql.VarChar(20), periodoAcademico.trim())
            .input("fechaInicio", sql.Date, fechaInicio)
            .input("fechaFin", sql.Date, fechaFin)
            .query(`
                UPDATE PAO
                SET
                    nivel = @nivel,
                    periodo_academico = @periodo,
                    fecha_inicio = @fechaInicio,
                    fecha_fin = @fechaFin
                WHERE id_pao = @id
                AND estado = 'Activo';

                SELECT @@ROWCOUNT AS filasActualizadas;
            `);

        if (resultado.recordset[0].filasActualizadas === 0) {
            throw new Error("No se encontró el período o ya se encuentra finalizado.");
        }

        return {
            mensaje: "Período académico actualizado correctamente."
        };

    } catch (error) {
        console.error("Error al actualizar período académico:", error);
        throw error;
    }
}

// Finalizar un período académico
async function finalizarPao(id) {
    try {
        const pool = await conectarBD();

        const resultado = await pool.request()
            .input("id", sql.Int, Number(id))
            .query(`
                UPDATE PAO
                SET estado = 'Finalizado'
                WHERE id_pao = @id
                AND estado = 'Activo';

                SELECT @@ROWCOUNT AS filasActualizadas;
            `);

        if (resultado.recordset[0].filasActualizadas === 0) {
            throw new Error("No se encontró el período o ya está finalizado.");
        }

        return {
            mensaje: "Período académico finalizado correctamente."
        };

    } catch (error) {
        console.error("Error al finalizar período académico:", error);
        throw error;
    }
}

module.exports = {
    obtenerPaos,
    registrarPao,
    actualizarPao,
    finalizarPao
};
