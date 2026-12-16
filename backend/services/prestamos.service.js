
const { conectarBD, sql } = require("../config/database");

// Consultar laptops disponibles para préstamo del docente
async function obtenerLaptopsDisponibles(id_usuario) {
    const pool = await conectarBD();

    const resultado = await pool.request()
        .input("id_usuario", sql.Int, id_usuario)
        .query(`
            SELECT
                LA.id_laptop_asignacion,

                AT.id_asignacion,

                D.id_docente,
                P.nombres AS nombres_docente,
                P.apellidos AS apellidos_docente,

                PAO.id_pao,
                PAO.nivel,
                PAO.periodo_academico,

                DIS.id_dispositivo,
                DIS.codigo AS codigo_laptop,
                DIS.nombre AS nombre_laptop,
                DIS.modelo,
                DIS.numero_serie,

                ED.nombre AS estado_dispositivo,

                LA.fecha_asignacion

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
                AND AT.estado = 'Activa'
                AND LA.estado = 'Activa'
                AND ED.nombre = 'Asignado'

                AND NOT EXISTS (
                    SELECT 1
                    FROM Prestamo PR
                    WHERE PR.id_laptop_asignacion = LA.id_laptop_asignacion
                    AND PR.estado = 'Activo'
                    AND PR.fecha_devolucion IS NULL
                )

            ORDER BY LA.fecha_asignacion DESC
        `);

    return resultado.recordset;
}


// Obtener estudiantes inscritos en el PAO de una laptop asignada al docente
async function obtenerEstudiantesParaPrestamo(id_usuario, id_laptop_asignacion) {
    const pool = await conectarBD();

    const resultado = await pool.request()
        .input("id_usuario", sql.Int, id_usuario)
        .input("id_laptop_asignacion", sql.Int, id_laptop_asignacion)
        .query(`
            SELECT
                EP.id_estudiante_pao,
                E.id_estudiante,
                E.codigo_estudiante,
                P.nombres,
                P.apellidos,
                PAO.nivel,
                PAO.periodo_academico

            FROM LaptopAsignacion LA

            INNER JOIN AsignacionTutor AT
                ON LA.id_asignacion = AT.id_asignacion

            INNER JOIN Docente D
                ON AT.id_docente = D.id_docente

            INNER JOIN Persona PD
                ON D.id_persona = PD.id_persona

            INNER JOIN Usuario U
                ON U.id_persona = PD.id_persona

            INNER JOIN PAO
                ON AT.id_pao = PAO.id_pao

            INNER JOIN EstudiantePAO EP
                ON EP.id_pao = PAO.id_pao

            INNER JOIN Estudiante E
                ON EP.id_estudiante = E.id_estudiante

            INNER JOIN Persona P
                ON E.id_persona = P.id_persona

            WHERE U.id_usuario = @id_usuario
                AND LA.id_laptop_asignacion = @id_laptop_asignacion
                AND LA.estado = 'Activa'
                AND AT.estado = 'Activa'
                AND EP.estado = 'Activo'
                AND E.estado = 'Activo'

            ORDER BY P.apellidos, P.nombres;
        `);

    return resultado.recordset;
}


// Registrar un préstamo de laptop a un estudiante
async function registrarPrestamo(
    id_usuario,
    id_laptop_asignacion,
    id_estudiante_pao,
    estado_entrega
) {
    const condicionesPermitidas = ['Bueno', 'Regular', 'Dañado'];

    if (!condicionesPermitidas.includes(estado_entrega)) {
        throw new Error('La condición de entrega no es válida.');
    }

    const pool = await conectarBD();
    const transaccion = new sql.Transaction(pool);

    try {
        // Iniciar transacción para proteger el registro
        await transaccion.begin(sql.ISOLATION_LEVEL.SERIALIZABLE);

        // Comprobar que la laptop y el estudiante pertenecen
        // al mismo PAO del docente autenticado.
        const validacion = await new sql.Request(transaccion)
            .input('id_usuario', sql.Int, id_usuario)
            .input('id_laptop_asignacion', sql.Int, id_laptop_asignacion)
            .input('id_estudiante_pao', sql.Int, id_estudiante_pao)
            .query(`
                SELECT
                    LA.id_dispositivo
                FROM LaptopAsignacion LA WITH (UPDLOCK, HOLDLOCK)

                INNER JOIN AsignacionTutor AT
                    ON LA.id_asignacion = AT.id_asignacion

                INNER JOIN Docente D
                    ON AT.id_docente = D.id_docente

                INNER JOIN Persona PD
                    ON D.id_persona = PD.id_persona

                INNER JOIN Usuario U
                    ON U.id_persona = PD.id_persona

                INNER JOIN PAO
                    ON AT.id_pao = PAO.id_pao

                INNER JOIN EstudiantePAO EP
                    ON EP.id_pao = PAO.id_pao

                INNER JOIN Estudiante E
                    ON EP.id_estudiante = E.id_estudiante

                INNER JOIN Dispositivo DIS WITH (UPDLOCK, HOLDLOCK)
                    ON LA.id_dispositivo = DIS.id_dispositivo

                INNER JOIN EstadoDispositivo ED
                    ON DIS.id_estado = ED.id_estado

                WHERE U.id_usuario = @id_usuario
                    AND LA.id_laptop_asignacion = @id_laptop_asignacion
                    AND EP.id_estudiante_pao = @id_estudiante_pao
                    AND LA.estado = 'Activa'
                    AND AT.estado = 'Activa'
                    AND EP.estado = 'Activo'
                    AND E.estado = 'Activo'
                    AND ED.nombre = 'Asignado'

                    AND NOT EXISTS (
                        SELECT 1
                        FROM Prestamo PR WITH (UPDLOCK, HOLDLOCK)
                        WHERE PR.id_laptop_asignacion = LA.id_laptop_asignacion
                            AND PR.estado = 'Activo'
                            AND PR.fecha_devolucion IS NULL
                    );
            `);

        if (validacion.recordset.length === 0) {
            throw new Error(
                'No se puede registrar el préstamo. Verifica que la laptop esté asignada a tu usuario, que el estudiante pertenezca a tu PAO y que la laptop no tenga otro préstamo pendiente.'
            );
        }

        const id_dispositivo = validacion.recordset[0].id_dispositivo;

        // Registrar el préstamo
        const registro = await new sql.Request(transaccion)
            .input('id_laptop_asignacion', sql.Int, id_laptop_asignacion)
            .input('id_estudiante_pao', sql.Int, id_estudiante_pao)
            .input('id_usuario_entrega', sql.Int, id_usuario)
            .input('estado_entrega', sql.VarChar(30), estado_entrega)
            .query(`
                INSERT INTO Prestamo (
                    id_laptop_asignacion,
                    id_estudiante_pao,
                    id_usuario_entrega,
                    fecha_entrega,
                    estado_entrega,
                    estado
                )
                VALUES (
                    @id_laptop_asignacion,
                    @id_estudiante_pao,
                    @id_usuario_entrega,
                    SYSDATETIME(),
                    @estado_entrega,
                    'Activo'
                );

                SELECT CAST(SCOPE_IDENTITY() AS INT) AS id_prestamo;
            `);

        // Cambiar el estado del dispositivo a Prestado
        const actualizacion = await new sql.Request(transaccion)
            .input('id_dispositivo', sql.Int, id_dispositivo)
            .query(`
                UPDATE Dispositivo
                SET id_estado = (
                    SELECT id_estado
                    FROM EstadoDispositivo
                    WHERE nombre = 'Prestado'
                )
                WHERE id_dispositivo = @id_dispositivo
                    AND id_estado = (
                        SELECT id_estado
                        FROM EstadoDispositivo
                        WHERE nombre = 'Asignado'
                    );
            `);

        if (actualizacion.rowsAffected[0] !== 1) {
            throw new Error(
                'No se pudo actualizar el estado de la laptop.'
            );
        }

        // Confirmar las operaciones
        await transaccion.commit();

        return {
            id_prestamo: registro.recordset[0].id_prestamo,
            mensaje: 'Préstamo registrado correctamente.'
        };

    } catch (error) {
        try {
            await transaccion.rollback();
        } catch (errorRollback) {
            console.error('Error al revertir la transacción:', errorRollback);
        }

        throw error;
    }
}

// Registrar varios préstamos en una sola operación
async function registrarPrestamosMultiples(id_usuario, prestamos) {
    const condicionesPermitidas = ["Bueno", "Regular", "Dañado"];

    if (!Array.isArray(prestamos) || prestamos.length === 0) {
        throw new Error("Debes seleccionar al menos una laptop.");
    }

    // Evitar que se seleccione dos veces la misma laptop
    const laptopsSeleccionadas = prestamos.map(
        p => Number(p.id_laptop_asignacion)
    );

    if (new Set(laptopsSeleccionadas).size !== laptopsSeleccionadas.length) {
        throw new Error("No puedes seleccionar una misma laptop más de una vez.");
    }

    // Validar los datos antes de iniciar la transacción
    for (const prestamo of prestamos) {
        const id_laptop_asignacion = Number(prestamo.id_laptop_asignacion);
        const id_estudiante_pao = Number(prestamo.id_estudiante_pao);

        if (
            !Number.isInteger(id_laptop_asignacion) ||
            id_laptop_asignacion <= 0 ||
            !Number.isInteger(id_estudiante_pao) ||
            id_estudiante_pao <= 0
        ) {
            throw new Error("Cada préstamo debe tener una laptop y un estudiante válidos.");
        }

        if (!condicionesPermitidas.includes(prestamo.estado_entrega)) {
            throw new Error("Cada préstamo debe tener una condición de entrega válida.");
        }
    }

    const pool = await conectarBD();
    const transaccion = new sql.Transaction(pool);
    const prestamosRegistrados = [];

    try {
        await transaccion.begin(sql.ISOLATION_LEVEL.SERIALIZABLE);

        for (const prestamo of prestamos) {
            const id_laptop_asignacion = Number(
                prestamo.id_laptop_asignacion
            );
            const id_estudiante_pao = Number(
                prestamo.id_estudiante_pao
            );
            const estado_entrega = prestamo.estado_entrega;

            // Comprobar que la laptop y el estudiante pertenecen
            // al mismo PAO del docente autenticado.
            const validacion = await new sql.Request(transaccion)
                .input("id_usuario", sql.Int, id_usuario)
                .input("id_laptop_asignacion", sql.Int, id_laptop_asignacion)
                .input("id_estudiante_pao", sql.Int, id_estudiante_pao)
                .query(`
                    SELECT LA.id_dispositivo
                    FROM LaptopAsignacion LA WITH (UPDLOCK, HOLDLOCK)

                    INNER JOIN AsignacionTutor AT
                        ON LA.id_asignacion = AT.id_asignacion

                    INNER JOIN Docente D
                        ON AT.id_docente = D.id_docente

                    INNER JOIN Persona PD
                        ON D.id_persona = PD.id_persona

                    INNER JOIN Usuario U
                        ON U.id_persona = PD.id_persona

                    INNER JOIN PAO
                        ON AT.id_pao = PAO.id_pao

                    INNER JOIN EstudiantePAO EP
                        ON EP.id_pao = PAO.id_pao

                    INNER JOIN Estudiante E
                        ON EP.id_estudiante = E.id_estudiante

                    INNER JOIN Dispositivo DIS WITH (UPDLOCK, HOLDLOCK)
                        ON LA.id_dispositivo = DIS.id_dispositivo

                    INNER JOIN EstadoDispositivo ED
                        ON DIS.id_estado = ED.id_estado

                    WHERE U.id_usuario = @id_usuario
                        AND LA.id_laptop_asignacion = @id_laptop_asignacion
                        AND EP.id_estudiante_pao = @id_estudiante_pao
                        AND LA.estado = 'Activa'
                        AND AT.estado = 'Activa'
                        AND EP.estado = 'Activo'
                        AND E.estado = 'Activo'
                        AND ED.nombre = 'Asignado'

                        AND NOT EXISTS (
                            SELECT 1
                            FROM Prestamo PR WITH (UPDLOCK, HOLDLOCK)
                            WHERE PR.id_laptop_asignacion = LA.id_laptop_asignacion
                                AND PR.estado = 'Activo'
                                AND PR.fecha_devolucion IS NULL
                        );
                `);

            if (validacion.recordset.length === 0) {
                throw new Error(
                    `No se puede prestar la laptop ${id_laptop_asignacion}. Verifica que esté asignada a tu usuario, que el estudiante pertenezca a tu PAO y que la laptop no tenga otro préstamo pendiente.`
                );
            }

            const id_dispositivo = validacion.recordset[0].id_dispositivo;

            // Registrar el préstamo
            const registro = await new sql.Request(transaccion)
                .input("id_laptop_asignacion", sql.Int, id_laptop_asignacion)
                .input("id_estudiante_pao", sql.Int, id_estudiante_pao)
                .input("id_usuario_entrega", sql.Int, id_usuario)
                .input("estado_entrega", sql.VarChar(30), estado_entrega)
                .query(`
                    INSERT INTO Prestamo (
                        id_laptop_asignacion,
                        id_estudiante_pao,
                        id_usuario_entrega,
                        fecha_entrega,
                        estado_entrega,
                        estado
                    )
                    VALUES (
                        @id_laptop_asignacion,
                        @id_estudiante_pao,
                        @id_usuario_entrega,
                        SYSDATETIME(),
                        @estado_entrega,
                        'Activo'
                    );

                    SELECT CAST(SCOPE_IDENTITY() AS INT) AS id_prestamo;
                `);

            // Cambiar el estado de la laptop a Prestado
            const actualizacion = await new sql.Request(transaccion)
                .input("id_dispositivo", sql.Int, id_dispositivo)
                .query(`
                    UPDATE Dispositivo
                    SET id_estado = (
                        SELECT id_estado
                        FROM EstadoDispositivo
                        WHERE nombre = 'Prestado'
                    )
                    WHERE id_dispositivo = @id_dispositivo
                        AND id_estado = (
                            SELECT id_estado
                            FROM EstadoDispositivo
                            WHERE nombre = 'Asignado'
                        );
                `);

            if (actualizacion.rowsAffected[0] !== 1) {
                throw new Error(
                    "No se pudo actualizar el estado de una de las laptops."
                );
            }

            prestamosRegistrados.push({
                id_prestamo: registro.recordset[0].id_prestamo,
                id_laptop_asignacion,
                id_estudiante_pao
            });
        }

        // Confirmar todos los préstamos
        await transaccion.commit();

        return {
            cantidad: prestamosRegistrados.length,
            prestamos: prestamosRegistrados,
            mensaje: "Todos los préstamos seleccionados se registraron correctamente."
        };

    } catch (error) {
        // Si uno falla, se revierten todos los préstamos
        try {
            await transaccion.rollback();
        } catch (errorRollback) {
            console.error("Error al revertir la transacción:", errorRollback);
        }

        throw error;
    }
}

// Consultar estudiantes que tienen o tuvieron préstamos con el docente
async function obtenerMisEstudiantes(id_usuario) {
    const pool = await conectarBD();

    const resultado = await pool.request()
        .input("id_usuario", sql.Int, id_usuario)
        .query(`
            SELECT
                PR.id_prestamo,

                E.id_estudiante,
                EP.id_estudiante_pao,
                E.codigo_estudiante,

                P.nombres,
                P.apellidos,

                DIS.codigo AS codigo_laptop,
                DIS.nombre AS nombre_laptop,

                PR.fecha_entrega,
                PR.estado_entrega,

                PR.fecha_devolucion,
                PR.estado_recepcion,

                PR.estado AS estado_prestamo

            FROM Prestamo PR

            INNER JOIN EstudiantePAO EP
                ON PR.id_estudiante_pao = EP.id_estudiante_pao

            INNER JOIN Estudiante E
                ON EP.id_estudiante = E.id_estudiante

            INNER JOIN Persona P
                ON E.id_persona = P.id_persona

            INNER JOIN LaptopAsignacion LA
                ON PR.id_laptop_asignacion = LA.id_laptop_asignacion

            INNER JOIN Dispositivo DIS
                ON LA.id_dispositivo = DIS.id_dispositivo

            WHERE PR.id_usuario_entrega = @id_usuario

            ORDER BY PR.fecha_entrega DESC;
        `);

    return resultado.recordset;
}




// Registrar la devolución de una laptop por parte del docente
async function registrarDevolucion(
    id_usuario,
    id_prestamo,
    estado_recepcion
) {
    const condicionesPermitidas = ['Bueno', 'Regular', 'Dañado'];

    if (!condicionesPermitidas.includes(estado_recepcion)) {
        throw new Error('La condición de recepción no es válida.');
    }

    const pool = await conectarBD();
    const transaccion = new sql.Transaction(pool);

    try {
        await transaccion.begin(sql.ISOLATION_LEVEL.SERIALIZABLE);

        // Verificar que el préstamo pertenezca al docente
        // y que la laptop continúe prestada.
        const validacion = await new sql.Request(transaccion)
            .input('id_usuario', sql.Int, id_usuario)
            .input('id_prestamo', sql.Int, id_prestamo)
            .query(`
                SELECT
                    DIS.id_dispositivo
                FROM Prestamo PR WITH (UPDLOCK, HOLDLOCK)
                INNER JOIN LaptopAsignacion LA
                    ON PR.id_laptop_asignacion = LA.id_laptop_asignacion
                INNER JOIN Dispositivo DIS WITH (UPDLOCK, HOLDLOCK)
                    ON LA.id_dispositivo = DIS.id_dispositivo
                INNER JOIN EstadoDispositivo ED
                    ON DIS.id_estado = ED.id_estado
                WHERE PR.id_prestamo = @id_prestamo
                    AND PR.id_usuario_entrega = @id_usuario
                    AND PR.estado = 'Activo'
                    AND PR.fecha_devolucion IS NULL
                    AND ED.nombre = 'Prestado';
            `);

        if (validacion.recordset.length === 0) {
            throw new Error(
                'No se puede registrar la devolución. El préstamo no existe, no pertenece a tu usuario o ya fue devuelto.'
            );
        }

        const id_dispositivo = validacion.recordset[0].id_dispositivo;

        // Determinar el estado físico que tendrá la laptop.
        const estadoDispositivo =
            estado_recepcion === 'Dañado' ? 'Danado' : 'Asignado';

        // Verificar que el estado exista en la base de datos.
        const estadoBD = await new sql.Request(transaccion)
            .input('nombre_estado', sql.VarChar(30), estadoDispositivo)
            .query(`
                SELECT id_estado
                FROM EstadoDispositivo
                WHERE nombre = @nombre_estado;
            `);

        if (estadoBD.recordset.length === 0) {
            throw new Error(
                `No existe el estado '${estadoDispositivo}' en EstadoDispositivo.`
            );
        }

        const id_estado = estadoBD.recordset[0].id_estado;

        // Actualizar los datos de recepción del préstamo.
        const actualizacionPrestamo = await new sql.Request(transaccion)
            .input('id_prestamo', sql.Int, id_prestamo)
            .input('id_usuario_recepcion', sql.Int, id_usuario)
            .input('estado_recepcion', sql.VarChar(30), estado_recepcion)
            .query(`
                UPDATE Prestamo
                SET
                    id_usuario_recepcion = @id_usuario_recepcion,
                    fecha_devolucion = SYSDATETIME(),
                    estado_recepcion = @estado_recepcion,
                    estado = 'Devuelto'
                WHERE id_prestamo = @id_prestamo
                    AND estado = 'Activo'
                    AND fecha_devolucion IS NULL;
            `);

        if (actualizacionPrestamo.rowsAffected[0] !== 1) {
            throw new Error(
                'No se pudo actualizar el registro de devolución.'
            );
        }

        // Actualizar el estado físico de la laptop.
        const actualizacionDispositivo = await new sql.Request(transaccion)
            .input('id_dispositivo', sql.Int, id_dispositivo)
            .input('id_estado', sql.Int, id_estado)
            .query(`
                UPDATE Dispositivo
                SET id_estado = @id_estado
                WHERE id_dispositivo = @id_dispositivo
                    AND id_estado = (
                        SELECT id_estado
                        FROM EstadoDispositivo
                        WHERE nombre = 'Prestado'
                    );
            `);

        if (actualizacionDispositivo.rowsAffected[0] !== 1) {
            throw new Error(
                'No se pudo actualizar el estado de la laptop.'
            );
        }

        await transaccion.commit();

        return {
            id_prestamo,
            mensaje: 'Devolución registrada correctamente.'
        };

    } catch (error) {
        try {
            await transaccion.rollback();
        } catch (errorRollback) {
            console.error(
                'Error al revertir la transacción:',
                errorRollback
            );
        }

        throw error;
    }
}


// Registrar múltiples devoluciones en una sola transacción
async function registrarDevolucionesMultiples(id_usuario, devoluciones) {
    const condicionesPermitidas = ['Bueno', 'Regular', 'Dañado'];

    if (!Array.isArray(devoluciones) || devoluciones.length === 0) {
        throw new Error(
            'Debes seleccionar al menos un préstamo para devolver.'
        );
    }

    // Validar identificadores y evitar préstamos repetidos.
    const idsPrestamos = devoluciones.map(
        d => Number(d.id_prestamo)
    );

    if (idsPrestamos.some(id => !Number.isInteger(id) || id <= 0)) {
        throw new Error(
            'Uno de los identificadores de préstamo no es válido.'
        );
    }

    if (new Set(idsPrestamos).size !== idsPrestamos.length) {
        throw new Error(
            'No puedes seleccionar el mismo préstamo más de una vez.'
        );
    }

    // Validar condiciones de recepción.
    for (const devolucion of devoluciones) {
        if (!condicionesPermitidas.includes(devolucion.estado_recepcion)) {
            throw new Error(
                'Cada préstamo debe tener una condición de recepción válida.'
            );
        }
    }

    const pool = await conectarBD();
    const transaccion = new sql.Transaction(pool);
    const devolucionesRegistradas = [];

    try {
        await transaccion.begin(sql.ISOLATION_LEVEL.SERIALIZABLE);

        for (const devolucion of devoluciones) {
            const id_prestamo = Number(devolucion.id_prestamo);
            const estado_recepcion = devolucion.estado_recepcion;

            // Verificar que el préstamo pertenezca al docente
            // y que la laptop continúe prestada.
            const validacion = await new sql.Request(transaccion)
                .input('id_usuario', sql.Int, id_usuario)
                .input('id_prestamo', sql.Int, id_prestamo)
                .query(`
                    SELECT
                        DIS.id_dispositivo
                    FROM Prestamo PR WITH (UPDLOCK, HOLDLOCK)
                    INNER JOIN LaptopAsignacion LA
                        ON PR.id_laptop_asignacion = LA.id_laptop_asignacion
                    INNER JOIN Dispositivo DIS WITH (UPDLOCK, HOLDLOCK)
                        ON LA.id_dispositivo = DIS.id_dispositivo
                    INNER JOIN EstadoDispositivo ED
                        ON DIS.id_estado = ED.id_estado
                    WHERE PR.id_prestamo = @id_prestamo
                        AND PR.id_usuario_entrega = @id_usuario
                        AND PR.estado = 'Activo'
                        AND PR.fecha_devolucion IS NULL
                        AND ED.nombre = 'Prestado';
                `);

            if (validacion.recordset.length === 0) {
                throw new Error(
                    `No se puede devolver el préstamo ${id_prestamo}. No existe, no pertenece a tu usuario, ya fue devuelto o la laptop no está en estado Prestado.`
                );
            }

            const id_dispositivo = validacion.recordset[0].id_dispositivo;

            // Determinar el estado físico de la laptop.
            const estadoDispositivo =
                estado_recepcion === 'Dañado' ? 'Danado' : 'Asignado';

            // Verificar que el estado exista en la base de datos.
            const estadoBD = await new sql.Request(transaccion)
                .input('nombre_estado', sql.VarChar(30), estadoDispositivo)
                .query(`
                    SELECT id_estado
                    FROM EstadoDispositivo
                    WHERE nombre = @nombre_estado;
                `);

            if (estadoBD.recordset.length === 0) {
                throw new Error(
                    `No existe el estado '${estadoDispositivo}' en EstadoDispositivo.`
                );
            }

            const id_estado = estadoBD.recordset[0].id_estado;

            // Registrar la devolución.
            const actualizacionPrestamo = await new sql.Request(transaccion)
                .input('id_prestamo', sql.Int, id_prestamo)
                .input('id_usuario_recepcion', sql.Int, id_usuario)
                .input('estado_recepcion', sql.VarChar(30), estado_recepcion)
                .query(`
                    UPDATE Prestamo
                    SET
                        id_usuario_recepcion = @id_usuario_recepcion,
                        fecha_devolucion = SYSDATETIME(),
                        estado_recepcion = @estado_recepcion,
                        estado = 'Devuelto'
                    WHERE id_prestamo = @id_prestamo
                        AND estado = 'Activo'
                        AND fecha_devolucion IS NULL;
                `);

            if (actualizacionPrestamo.rowsAffected[0] !== 1) {
                throw new Error(
                    `No se pudo actualizar la devolución del préstamo ${id_prestamo}.`
                );
            }

            // Actualizar el estado físico de la laptop.
            const actualizacionDispositivo = await new sql.Request(transaccion)
                .input('id_dispositivo', sql.Int, id_dispositivo)
                .input('id_estado', sql.Int, id_estado)
                .query(`
                    UPDATE Dispositivo
                    SET id_estado = @id_estado
                    WHERE id_dispositivo = @id_dispositivo
                        AND id_estado = (
                            SELECT id_estado
                            FROM EstadoDispositivo
                            WHERE nombre = 'Prestado'
                        );
                `);

            if (actualizacionDispositivo.rowsAffected[0] !== 1) {
                throw new Error(
                    `No se pudo actualizar el estado de la laptop del préstamo ${id_prestamo}.`
                );
            }

            devolucionesRegistradas.push({
                id_prestamo,
                id_dispositivo,
                estado_recepcion,
                estado_dispositivo: estadoDispositivo
            });
        }

        // Confirmar todas las devoluciones.
        await transaccion.commit();

        return {
            cantidad: devolucionesRegistradas.length,
            devoluciones: devolucionesRegistradas,
            mensaje: 'Todas las devoluciones se registraron correctamente.'
        };

    } catch (error) {
        // Si una devolución falla, revertir todas.
        try {
            await transaccion.rollback();
        } catch (errorRollback) {
            console.error(
                'Error al revertir la transacción:',
                errorRollback
            );
        }

        throw error;
    }
}

// Consultar todos los préstamos para el administrador
async function obtenerTodosLosPrestamos() {
    const pool = await conectarBD();

    const resultado = await pool.request().query(`
        SELECT
            PR.id_prestamo,

            -- Docente que realizó el préstamo
            PD.nombres AS nombres_docente,
            PD.apellidos AS apellidos_docente,

            -- Estudiante
            E.codigo_estudiante,
            PE.nombres AS nombres_estudiante,
            PE.apellidos AS apellidos_estudiante,

            -- Laptop
            DIS.codigo AS codigo_laptop,
            DIS.nombre AS nombre_laptop,

            -- PAO
            PAO.nivel,
            PAO.periodo_academico,

            -- Datos del préstamo
            PR.fecha_entrega,
            PR.estado_entrega,
            PR.fecha_devolucion,
            PR.estado_recepcion,
            PR.estado AS estado,
            PR.observacion_entrega,
            PR.observacion_recepcion

        FROM Prestamo PR

        INNER JOIN EstudiantePAO EP
            ON PR.id_estudiante_pao = EP.id_estudiante_pao

        INNER JOIN Estudiante E
            ON EP.id_estudiante = E.id_estudiante

        INNER JOIN Persona PE
            ON E.id_persona = PE.id_persona

        INNER JOIN LaptopAsignacion LA
            ON PR.id_laptop_asignacion = LA.id_laptop_asignacion

        INNER JOIN AsignacionTutor AT
            ON LA.id_asignacion = AT.id_asignacion

        INNER JOIN PAO
            ON AT.id_pao = PAO.id_pao

        INNER JOIN Dispositivo DIS
            ON LA.id_dispositivo = DIS.id_dispositivo

        INNER JOIN Usuario U
            ON PR.id_usuario_entrega = U.id_usuario

        INNER JOIN Persona PD
            ON U.id_persona = PD.id_persona

        ORDER BY PR.fecha_entrega DESC;
    `);

    return resultado.recordset;
}

// Anular un préstamo (Administrador)
async function anularPrestamo(id_usuario, id_prestamo, motivo_anulacion) {
    const motivo = String(motivo_anulacion || '').trim();

    if (!motivo) {
        throw new Error('Debes ingresar el motivo de la anulación.');
    }

    if (motivo.length > 300) {
        throw new Error('El motivo no puede superar los 300 caracteres.');
    }

    const pool = await conectarBD();
    const transaccion = new sql.Transaction(pool);

    try {
        await transaccion.begin(sql.ISOLATION_LEVEL.SERIALIZABLE);

        // Verificar que el préstamo esté activo y obtener su laptop
        const validacion = await new sql.Request(transaccion)
            .input('id_prestamo', sql.Int, id_prestamo)
            .query(`
                SELECT
                    DIS.id_dispositivo
                FROM Prestamo PR WITH (UPDLOCK, HOLDLOCK)

                INNER JOIN LaptopAsignacion LA
                    ON PR.id_laptop_asignacion = LA.id_laptop_asignacion

                INNER JOIN Dispositivo DIS WITH (UPDLOCK, HOLDLOCK)
                    ON LA.id_dispositivo = DIS.id_dispositivo

                INNER JOIN EstadoDispositivo ED
                    ON DIS.id_estado = ED.id_estado

                WHERE PR.id_prestamo = @id_prestamo
                    AND PR.estado = 'Activo'
                    AND PR.fecha_devolucion IS NULL
                    AND ED.nombre = 'Prestado';
            `);

        if (validacion.recordset.length === 0) {
            throw new Error(
                'No se puede anular el préstamo. No existe, ya fue devuelto, ya fue anulado o la laptop no está en estado Prestado.'
            );
        }

        const id_dispositivo = validacion.recordset[0].id_dispositivo;

        // Registrar la anulación
        const actualizacionPrestamo = await new sql.Request(transaccion)
            .input('id_prestamo', sql.Int, id_prestamo)
            .input('id_usuario_anulacion', sql.Int, id_usuario)
            .input('motivo_anulacion', sql.VarChar(300), motivo)
            .query(`
                UPDATE Prestamo
                SET
                    estado = 'Anulado',
                    fecha_anulacion = SYSDATETIME(),
                    id_usuario_anulacion = @id_usuario_anulacion,
                    motivo_anulacion = @motivo_anulacion
                WHERE id_prestamo = @id_prestamo
                    AND estado = 'Activo'
                    AND fecha_devolucion IS NULL;
            `);

        if (actualizacionPrestamo.rowsAffected[0] !== 1) {
            throw new Error('No se pudo actualizar el préstamo.');
        }

        // La laptop vuelve a estar asignada al docente
        const actualizacionDispositivo = await new sql.Request(transaccion)
            .input('id_dispositivo', sql.Int, id_dispositivo)
            .query(`
                UPDATE Dispositivo
                SET id_estado = (
                    SELECT id_estado
                    FROM EstadoDispositivo
                    WHERE nombre = 'Asignado'
                )
                WHERE id_dispositivo = @id_dispositivo
                    AND id_estado = (
                        SELECT id_estado
                        FROM EstadoDispositivo
                        WHERE nombre = 'Prestado'
                    );
            `);

        if (actualizacionDispositivo.rowsAffected[0] !== 1) {
            throw new Error('No se pudo actualizar el estado de la laptop.');
        }

        await transaccion.commit();

        return {
            id_prestamo,
            mensaje: 'Préstamo anulado correctamente.'
        };

    } catch (error) {
        try {
            await transaccion.rollback();
        } catch (errorRollback) {
            console.error('Error al revertir la transacción:', errorRollback);
        }

        throw error;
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