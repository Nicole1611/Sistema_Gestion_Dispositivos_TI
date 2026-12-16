
const { conectarBD, sql } = require("../config/database");

// Consultar docentes, PAO y laptops disponibles para asignación
async function obtenerDatosAsignacion() {
    const pool = await conectarBD();

    const [docentes, paos, laptops] = await Promise.all([
        pool.request().query(`
            SELECT
                D.id_docente,
                D.codigo_docente,
                P.nombres,
                P.apellidos
            FROM Docente D
            INNER JOIN Persona P ON D.id_persona = P.id_persona
            WHERE D.estado = 'Activo'
            ORDER BY P.apellidos, P.nombres
        `),

        pool.request().query(`
            SELECT
                id_pao,
                nivel,
                periodo_academico,
                fecha_inicio,
                fecha_fin
            FROM PAO
            WHERE estado = 'Activo'
            ORDER BY nivel, periodo_academico
        `),

        pool.request().query(`
            SELECT
                D.id_dispositivo,
                D.codigo,
                D.nombre,
                M.nombre AS marca,
                E.nombre AS estado
            FROM Dispositivo D
            INNER JOIN Marca M ON D.id_marca = M.id_marca
            INNER JOIN EstadoDispositivo E ON D.id_estado = E.id_estado
            WHERE E.nombre = 'Disponible'
            ORDER BY D.codigo
        `)
    ]);

    return {
        docentes: docentes.recordset,
        paos: paos.recordset,
        laptops: laptops.recordset
    };
}

// Asignar una laptop a un tutor
async function registrarAsignacion(datos) {
    const {
        id_docente,
        id_pao,
        id_dispositivo,
        id_usuario
    } = datos;

    const pool = await conectarBD();
    const transaccion = new sql.Transaction(pool);

    try {
        await transaccion.begin();

        // Comprobar que el docente esté activo
        const docente = await new sql.Request(transaccion)
            .input("id_docente", sql.Int, id_docente)
            .query(`
                SELECT id_docente
                FROM Docente
                WHERE id_docente = @id_docente
                AND estado = 'Activo'
            `);

        if (docente.recordset.length === 0) {
            throw new Error("El docente seleccionado no existe o está inactivo.");
        }

        // Comprobar que el PAO esté activo
        const pao = await new sql.Request(transaccion)
            .input("id_pao", sql.Int, id_pao)
            .query(`
                SELECT id_pao
                FROM PAO
                WHERE id_pao = @id_pao
                AND estado = 'Activo'
            `);

        if (pao.recordset.length === 0) {
            throw new Error("El PAO seleccionado no existe o está finalizado.");
        }

        // Buscar asignación activa del docente al PAO
        let asignacion = await new sql.Request(transaccion)
            .input("id_docente", sql.Int, id_docente)
            .input("id_pao", sql.Int, id_pao)
            .query(`
                SELECT id_asignacion
                FROM AsignacionTutor
                WHERE id_docente = @id_docente
                AND id_pao = @id_pao
                AND estado = 'Activa'
            `);

        let id_asignacion;

        if (asignacion.recordset.length > 0) {
            id_asignacion = asignacion.recordset[0].id_asignacion;
        } else {
            const nuevaAsignacion = await new sql.Request(transaccion)
                .input("id_docente", sql.Int, id_docente)
                .input("id_pao", sql.Int, id_pao)
                .input("asignado_por", sql.Int, id_usuario)
                .query(`
                    INSERT INTO AsignacionTutor (
                        id_docente,
                        id_pao,
                        asignado_por
                    )
                    OUTPUT INSERTED.id_asignacion
                    VALUES (
                        @id_docente,
                        @id_pao,
                        @asignado_por
                    )
                `);

            id_asignacion = nuevaAsignacion.recordset[0].id_asignacion;
        }

        // Comprobar disponibilidad de la laptop
        const laptop = await new sql.Request(transaccion)
            .input("id_dispositivo", sql.Int, id_dispositivo)
            .query(`
                SELECT D.id_dispositivo
                FROM Dispositivo D
                INNER JOIN EstadoDispositivo E
                    ON D.id_estado = E.id_estado
                WHERE D.id_dispositivo = @id_dispositivo
                AND E.nombre = 'Disponible'
            `);

        if (laptop.recordset.length === 0) {
            throw new Error("La laptop no está disponible para asignación.");
        }

        // Registrar laptop bajo responsabilidad del tutor
        const resultado = await new sql.Request(transaccion)
            .input("id_asignacion", sql.Int, id_asignacion)
            .input("id_dispositivo", sql.Int, id_dispositivo)
            .input("asignado_por", sql.Int, id_usuario)
            .query(`
                INSERT INTO LaptopAsignacion (
                    id_asignacion,
                    id_dispositivo,
                    asignado_por
                )
                OUTPUT INSERTED.id_laptop_asignacion
                VALUES (
                    @id_asignacion,
                    @id_dispositivo,
                    @asignado_por
                )
            `);

        // Actualizar estado de la laptop
        await new sql.Request(transaccion)
            .input("id_dispositivo", sql.Int, id_dispositivo)
            .query(`
                UPDATE Dispositivo
                SET id_estado = (
                    SELECT id_estado
                    FROM EstadoDispositivo
                    WHERE nombre = 'Asignado'
                )
                WHERE id_dispositivo = @id_dispositivo
            `);

        await transaccion.commit();

        return {
            mensaje: "Laptop asignada al tutor correctamente.",
            id_asignacion,
            id_laptop_asignacion:
                resultado.recordset[0].id_laptop_asignacion
        };

    } catch (error) {
        await transaccion.rollback();
        throw error;
    }
}


// Transferir una laptop de un tutor a otro
async function transferirLaptop(datos) {
    const {
        id_laptop_asignacion,
        id_docente,
        id_pao,
        id_usuario,
        observaciones
    } = datos;

    const pool = await conectarBD();
    const transaccion = new sql.Transaction(pool);

    try {
        await transaccion.begin();

        // Comprobar que la laptop tenga una asignación activa
        const asignacionAnterior = await new sql.Request(transaccion)
            .input("id_laptop_asignacion", sql.Int, id_laptop_asignacion)
            .query(`
                SELECT
                    LA.id_laptop_asignacion,
                    LA.id_dispositivo,
                    AT.id_docente,
                    AT.id_pao
                FROM LaptopAsignacion LA WITH (UPDLOCK, HOLDLOCK)
                INNER JOIN AsignacionTutor AT
                    ON LA.id_asignacion = AT.id_asignacion
                WHERE LA.id_laptop_asignacion = @id_laptop_asignacion
                AND LA.estado = 'Activa'
            `);

        if (asignacionAnterior.recordset.length === 0) {
            throw new Error("La laptop no tiene una asignación activa.");
        }

        const anterior = asignacionAnterior.recordset[0];

        // Evitar transferir al mismo tutor en el mismo PAO
        if (
            anterior.id_docente === id_docente &&
            anterior.id_pao === id_pao
        ) {
            throw new Error("La laptop ya está asignada a este docente en ese PAO.");
        }

        // Comprobar que el nuevo docente esté activo
        const docente = await new sql.Request(transaccion)
            .input("id_docente", sql.Int, id_docente)
            .query(`
                SELECT id_docente
                FROM Docente
                WHERE id_docente = @id_docente
                AND estado = 'Activo'
            `);

        if (docente.recordset.length === 0) {
            throw new Error("El docente seleccionado no existe o está inactivo.");
        }

        // Comprobar que el PAO esté activo
        const pao = await new sql.Request(transaccion)
            .input("id_pao", sql.Int, id_pao)
            .query(`
                SELECT id_pao
                FROM PAO
                WHERE id_pao = @id_pao
                AND estado = 'Activo'
            `);

        if (pao.recordset.length === 0) {
            throw new Error("El PAO seleccionado no existe o está finalizado.");
        }

        // Finalizar únicamente la asignación de esta laptop
        await new sql.Request(transaccion)
            .input("id_laptop_asignacion", sql.Int, id_laptop_asignacion)
            .input("recibido_por", sql.Int, id_usuario)
            .input("observaciones", sql.VarChar(250), observaciones || null)
            .query(`
                UPDATE LaptopAsignacion
                SET
                    estado = 'Finalizada',
                    fecha_devolucion = SYSDATETIME(),
                    recibido_por = @recibido_por,
                    observaciones = COALESCE(@observaciones, observaciones)
                WHERE id_laptop_asignacion = @id_laptop_asignacion
                AND estado = 'Activa'
            `);

        // Buscar si el nuevo tutor ya tiene una asignación activa para el PAO
        const asignacionNueva = await new sql.Request(transaccion)
            .input("id_docente", sql.Int, id_docente)
            .input("id_pao", sql.Int, id_pao)
            .query(`
                SELECT id_asignacion
                FROM AsignacionTutor
                WHERE id_docente = @id_docente
                AND id_pao = @id_pao
                AND estado = 'Activa'
            `);

        let id_asignacion;

        if (asignacionNueva.recordset.length > 0) {
            id_asignacion = asignacionNueva.recordset[0].id_asignacion;
        } else {
            const nuevaAsignacion = await new sql.Request(transaccion)
                .input("id_docente", sql.Int, id_docente)
                .input("id_pao", sql.Int, id_pao)
                .input("asignado_por", sql.Int, id_usuario)
                .query(`
                    INSERT INTO AsignacionTutor (
                        id_docente,
                        id_pao,
                        asignado_por
                    )
                    OUTPUT INSERTED.id_asignacion
                    VALUES (
                        @id_docente,
                        @id_pao,
                        @asignado_por
                    )
                `);

            id_asignacion = nuevaAsignacion.recordset[0].id_asignacion;
        }

        // Registrar la laptop bajo la responsabilidad del nuevo tutor
        const nuevoRegistro = await new sql.Request(transaccion)
            .input("id_asignacion", sql.Int, id_asignacion)
            .input("id_dispositivo", sql.Int, anterior.id_dispositivo)
            .input("asignado_por", sql.Int, id_usuario)
            .query(`
                INSERT INTO LaptopAsignacion (
                    id_asignacion,
                    id_dispositivo,
                    asignado_por
                )
                OUTPUT INSERTED.id_laptop_asignacion
                VALUES (
                    @id_asignacion,
                    @id_dispositivo,
                    @asignado_por
                )
            `);

        await transaccion.commit();

        return {
            mensaje: "Laptop transferida correctamente al nuevo tutor.",
            id_laptop_asignacion:
                nuevoRegistro.recordset[0].id_laptop_asignacion,
            id_asignacion
        };

    } catch (error) {
        await transaccion.rollback();
        throw error;
    }
}

// Consultar las laptops asignadas a los docentes tutores
async function obtenerAsignaciones() {
    const pool = await conectarBD();

    const resultado = await pool.request().query(`
        SELECT
            AT.id_asignacion,
            LA.id_laptop_asignacion,

            D.id_docente,
            P.nombres AS nombres_docente,
            P.apellidos AS apellidos_docente,
            D.codigo_docente,

            PAO.id_pao,
            PAO.nivel,
            PAO.periodo_academico,

            DIS.id_dispositivo,
            DIS.codigo AS codigo_laptop,
            DIS.nombre AS nombre_laptop,
            ED.nombre AS estado_dispositivo,

            LA.fecha_asignacion,
            LA.estado AS estado_asignacion,

            (
                SELECT COUNT(*)
                FROM EstudiantePAO EP
                WHERE EP.id_pao = PAO.id_pao
                AND EP.estado = 'Activo'
            ) AS cantidad_estudiantes

        FROM LaptopAsignacion LA

        INNER JOIN AsignacionTutor AT
            ON LA.id_asignacion = AT.id_asignacion

        INNER JOIN Docente D
            ON AT.id_docente = D.id_docente

        INNER JOIN Persona P
            ON D.id_persona = P.id_persona

        INNER JOIN PAO
            ON AT.id_pao = PAO.id_pao

        INNER JOIN Dispositivo DIS
            ON LA.id_dispositivo = DIS.id_dispositivo

        INNER JOIN EstadoDispositivo ED
            ON DIS.id_estado = ED.id_estado
            
        ORDER BY LA.fecha_asignacion DESC
    `);

    return resultado.recordset;
}


// Consultar únicamente las laptops asignadas al docente que inició sesión

async function obtenerAsignacionesDocente(id_usuario) {
    const pool = await conectarBD();

    const resultado = await pool.request()
        .input("id_usuario", sql.Int, id_usuario)
        .query(`
            SELECT
                AT.id_asignacion,
                LA.id_laptop_asignacion,

                D.id_docente,
                P.nombres AS nombres_docente,
                P.apellidos AS apellidos_docente,
                D.codigo_docente,

                PAO.id_pao,
                PAO.nivel,
                PAO.periodo_academico,

                DIS.id_dispositivo,
                DIS.codigo AS codigo_laptop,
                DIS.nombre AS nombre_laptop,
                ED.nombre AS estado_dispositivo,

                LA.fecha_asignacion,
                LA.estado AS estado_asignacion

            FROM LaptopAsignacion LA

            INNER JOIN AsignacionTutor AT
                ON LA.id_asignacion = AT.id_asignacion

            INNER JOIN Docente D
                ON AT.id_docente = D.id_docente

            INNER JOIN Persona P
                ON D.id_persona = P.id_persona

            INNER JOIN Usuario U
                ON U.id_persona = P.id_persona

            INNER JOIN PAO
                ON AT.id_pao = PAO.id_pao

            INNER JOIN Dispositivo DIS
                ON LA.id_dispositivo = DIS.id_dispositivo

            INNER JOIN EstadoDispositivo ED
                ON DIS.id_estado = ED.id_estado
                
            WHERE U.id_usuario = @id_usuario
            AND LA.estado = 'Activa'

            ORDER BY LA.fecha_asignacion DESC
        `);

    return resultado.recordset;
}

module.exports = {
    obtenerDatosAsignacion,
    registrarAsignacion,
    transferirLaptop,
    obtenerAsignaciones,
    obtenerAsignacionesDocente
};