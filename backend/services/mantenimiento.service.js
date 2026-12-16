
const { conectarBD, sql } = require("../config/database");

// Consultar laptops que pueden ingresar a mantenimiento
async function obtenerLaptopsParaMantenimiento() {
    const pool = await conectarBD();

    const resultado = await pool.request().query(`
        SELECT
            D.id_dispositivo,
            D.codigo,
            D.nombre,
            D.modelo,
            ED.nombre AS estado_actual
        FROM Dispositivo D
        INNER JOIN EstadoDispositivo ED
            ON D.id_estado = ED.id_estado
        WHERE ED.nombre IN ('Disponible', 'Asignado', 'Danado')
        AND NOT EXISTS (
            SELECT 1
            FROM Mantenimiento M
            WHERE M.id_dispositivo = D.id_dispositivo
              AND M.estado = 'En proceso'
        )
        ORDER BY D.codigo;
    `);

    return resultado.recordset;
}

// Consultar historial de mantenimientos
async function obtenerTodosLosMantenimientos() {
    const pool = await conectarBD();

    const resultado = await pool.request().query(`
        SELECT
            M.id_mantenimiento,
            D.id_dispositivo,
            D.codigo AS codigo_laptop,
            D.nombre AS nombre_laptop,
            D.modelo,
            U.id_usuario,
            P.nombres AS nombres_tecnico,
            P.apellidos AS apellidos_tecnico,
            M.tipo_mantenimiento,
            M.motivo,
            M.diagnostico,
            M.trabajo_realizado,
            M.observaciones,
            M.fecha_inicio,
            M.fecha_fin,
            M.estado,
            ER.nombre AS estado_resultante
        FROM Mantenimiento M
        INNER JOIN Dispositivo D
            ON M.id_dispositivo = D.id_dispositivo
        INNER JOIN Usuario U
            ON M.id_usuario = U.id_usuario
        INNER JOIN Persona P
            ON U.id_persona = P.id_persona
        LEFT JOIN EstadoDispositivo ER
            ON M.id_estado_resultante = ER.id_estado
        ORDER BY M.fecha_inicio DESC;
    `);

    return resultado.recordset;
}

// Registrar mantenimiento
async function registrarMantenimiento(datos, id_usuario) {
    const {
        id_dispositivo,
        tipo_mantenimiento,
        motivo,
        diagnostico,
        observaciones
    } = datos;

    if (!id_dispositivo || !tipo_mantenimiento || !motivo?.trim()) {
        throw new Error("Complete los campos obligatorios.");
    }

    if (!['Preventivo', 'Correctivo'].includes(tipo_mantenimiento)) {
        throw new Error("El tipo de mantenimiento no es válido.");
    }

    const pool = await conectarBD();
    const transaccion = new sql.Transaction(pool);

    try {
        await transaccion.begin(sql.ISOLATION_LEVEL.SERIALIZABLE);

        const laptop = await new sql.Request(transaccion)
            .input("id_dispositivo", sql.Int, id_dispositivo)
            .query(`
                SELECT
                    D.id_dispositivo,
                    D.id_estado,
                    ED.nombre AS estado_actual
                FROM Dispositivo D
                INNER JOIN EstadoDispositivo ED
                    ON D.id_estado = ED.id_estado
                WHERE D.id_dispositivo = @id_dispositivo;
            `);

        if (laptop.recordset.length === 0) {
            throw new Error("La laptop no existe.");
        }

        const estadoActual = laptop.recordset[0].estado_actual;

        if (estadoActual === 'Prestado') {
            throw new Error("No se puede enviar a mantenimiento una laptop que está prestada.");
        }

        if (estadoActual === 'Mantenimiento') {
            throw new Error("La laptop ya se encuentra en mantenimiento.");
        }

        if (estadoActual === 'Baja') {
            throw new Error("No se puede realizar mantenimiento a una laptop dada de baja.");
        }

        const mantenimientoActivo = await new sql.Request(transaccion)
            .input("id_dispositivo", sql.Int, id_dispositivo)
            .query(`
                SELECT id_mantenimiento
                FROM Mantenimiento
                WHERE id_dispositivo = @id_dispositivo
                  AND estado = 'En proceso';
            `);

        if (mantenimientoActivo.recordset.length > 0) {
            throw new Error("La laptop ya tiene un mantenimiento en proceso.");
        }

        const estadoMantenimiento = await new sql.Request(transaccion)
            .query(`
                SELECT id_estado
                FROM EstadoDispositivo
                WHERE nombre = 'Mantenimiento';
            `);

        if (estadoMantenimiento.recordset.length === 0) {
            throw new Error("No existe el estado Mantenimiento en el catálogo.");
        }

        await new sql.Request(transaccion)
            .input("id_dispositivo", sql.Int, id_dispositivo)
            .input("id_usuario", sql.Int, id_usuario)
            .input("tipo", sql.VarChar(20), tipo_mantenimiento)
            .input("motivo", sql.VarChar(250), motivo.trim())
            .input("diagnostico", sql.VarChar(500), diagnostico || null)
            .input("observaciones", sql.VarChar(500), observaciones || null)
            .query(`
                INSERT INTO Mantenimiento (
                    id_dispositivo,
                    id_usuario,
                    tipo_mantenimiento,
                    motivo,
                    diagnostico,
                    observaciones
                )
                VALUES (
                    @id_dispositivo,
                    @id_usuario,
                    @tipo,
                    @motivo,
                    @diagnostico,
                    @observaciones
                );
            `);

        await new sql.Request(transaccion)
            .input("id_dispositivo", sql.Int, id_dispositivo)
            .input("id_estado", sql.Int, estadoMantenimiento.recordset[0].id_estado)
            .query(`
                UPDATE Dispositivo
                SET id_estado = @id_estado
                WHERE id_dispositivo = @id_dispositivo;
            `);

        await transaccion.commit();

        return { mensaje: "Mantenimiento registrado correctamente." };

    } catch (error) {
        await transaccion.rollback();
        throw error;
    }
}

// Finalizar mantenimiento
async function finalizarMantenimiento(id_mantenimiento, datos) {
    const { diagnostico, trabajo_realizado, observaciones, id_estado_resultante } = datos;

    if (!id_estado_resultante) {
        throw new Error("Seleccione el estado final de la laptop.");
    }

    if (!trabajo_realizado?.trim()) {
        throw new Error("Ingrese el trabajo realizado.");
    }

    const pool = await conectarBD();
    const transaccion = new sql.Transaction(pool);

    try {
        await transaccion.begin(sql.ISOLATION_LEVEL.SERIALIZABLE);

        const mantenimiento = await new sql.Request(transaccion)
            .input("id_mantenimiento", sql.Int, id_mantenimiento)
            .query(`
                SELECT id_dispositivo, estado
                FROM Mantenimiento
                WHERE id_mantenimiento = @id_mantenimiento;
            `);

        if (mantenimiento.recordset.length === 0) {
            throw new Error("El mantenimiento no existe.");
        }

        if (mantenimiento.recordset[0].estado !== 'En proceso') {
            throw new Error("Este mantenimiento ya fue finalizado.");
        }

        const estadoFinal = await new sql.Request(transaccion)
            .input("id_estado", sql.Int, id_estado_resultante)
            .query(`
                SELECT nombre
                FROM EstadoDispositivo
                WHERE id_estado = @id_estado;
            `);

        if (estadoFinal.recordset.length === 0) {
            throw new Error("El estado seleccionado no existe.");
        }

        const nombreEstado = estadoFinal.recordset[0].nombre;

        if (!['Disponible', 'Asignado', 'Danado', 'Baja'].includes(nombreEstado)) {
            throw new Error("El estado final seleccionado no está permitido.");
        }

        const id_dispositivo = mantenimiento.recordset[0].id_dispositivo;

        await new sql.Request(transaccion)
            .input("id_mantenimiento", sql.Int, id_mantenimiento)
            .input("diagnostico", sql.VarChar(500), diagnostico || null)
            .input("trabajo", sql.VarChar(500), trabajo_realizado.trim())
            .input("observaciones", sql.VarChar(500), observaciones || null)
            .input("id_estado_resultante", sql.Int, id_estado_resultante)
            .query(`
                UPDATE Mantenimiento
                SET
                    diagnostico = @diagnostico,
                    trabajo_realizado = @trabajo,
                    observaciones = @observaciones,
                    id_estado_resultante = @id_estado_resultante,
                    fecha_fin = SYSDATETIME(),
                    estado = 'Finalizado'
                WHERE id_mantenimiento = @id_mantenimiento;
            `);

        await new sql.Request(transaccion)
            .input("id_dispositivo", sql.Int, id_dispositivo)
            .input("id_estado", sql.Int, id_estado_resultante)
            .query(`
                UPDATE Dispositivo
                SET id_estado = @id_estado
                WHERE id_dispositivo = @id_dispositivo;
            `);

        await transaccion.commit();

        return { mensaje: "Mantenimiento finalizado correctamente." };

    } catch (error) {
        await transaccion.rollback();
        throw error;
    }
}

module.exports = {
    obtenerLaptopsParaMantenimiento,
    obtenerTodosLosMantenimientos,
    registrarMantenimiento,
    finalizarMantenimiento
};
