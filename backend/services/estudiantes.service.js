
const { conectarBD, sql } = require("../config/database");

// Obtener todos los estudiantes registrados

async function obtenerEstudiantes() {
    try {
        const pool = await conectarBD();

        const resultado = await pool.request().query(`
            SELECT
                E.id_estudiante,
                E.codigo_estudiante,
                P.cedula,
                P.nombres,
                P.apellidos,
                P.correo_institucional,
                P.telefono,
                E.carrera,
                PAO.nivel,
                PAO.periodo_academico,
                E.estado,
                EP.estado AS estado_inscripcion
            FROM Estudiante E
            INNER JOIN Persona P
                ON E.id_persona = P.id_persona
            INNER JOIN EstudiantePAO EP
                ON E.id_estudiante = EP.id_estudiante
            INNER JOIN PAO
                ON EP.id_pao = PAO.id_pao
            WHERE EP.estado = 'Activo'
            ORDER BY P.apellidos, P.nombres;
        `);

        return resultado.recordset;

    } catch (error) {
        console.error("Error al obtener estudiantes:", error);
        throw error;
    }
}


// Registrar un estudiante e inscribirlo en un PAO
async function registrarEstudiante(datos) {
    const pool = await conectarBD();
    const transaccion = new sql.Transaction(pool);

    try {
        await transaccion.begin();

        const {
            cedula,
            codigoEstudiante,
            nombres,
            apellidos,
            correo,
            telefono,
            carrera,
            id_pao
        } = datos;

        // 1. Verificar que el PAO exista y esté activo
        const pao = await transaccion.request()
            .input("id_pao", sql.Int, Number(id_pao))
            .query(`
                SELECT id_pao, nivel
                FROM PAO
                WHERE id_pao = @id_pao
                AND estado = 'Activo';
            `);

        if (pao.recordset.length === 0) {
            throw new Error("El PAO seleccionado no existe o está finalizado.");
        }

        const nivel = pao.recordset[0].nivel;

        // 2. Verificar datos duplicados
        const duplicados = await transaccion.request()
            .input("cedula", sql.VarChar(10), cedula)
            .input("codigo", sql.Char(4), codigoEstudiante)
            .input("correo", sql.VarChar(150), correo)
            .query(`
                SELECT
                    CASE WHEN EXISTS (
                        SELECT 1
                        FROM Persona
                        WHERE cedula = @cedula
                    ) THEN 1 ELSE 0 END AS cedulaExiste,

                    CASE WHEN EXISTS (
                        SELECT 1
                        FROM Estudiante
                        WHERE codigo_estudiante = @codigo
                    ) THEN 1 ELSE 0 END AS codigoExiste,

                    CASE WHEN EXISTS (
                        SELECT 1
                        FROM Persona
                        WHERE correo_institucional = @correo
                    ) THEN 1 ELSE 0 END AS correoExiste;
            `);

        const repetidos = duplicados.recordset[0];

        if (repetidos.cedulaExiste) {
            throw new Error("La cédula ya se encuentra registrada.");
        }

        if (repetidos.codigoExiste) {
            throw new Error("El código de estudiante ya está registrado.");
        }

        if (repetidos.correoExiste) {
            throw new Error("El correo institucional ya está registrado.");
        }

        // 3. Registrar datos personales
        const resultadoPersona = await transaccion.request()
            .input("cedula", sql.VarChar(10), cedula)
            .input("nombres", sql.VarChar(100), nombres)
            .input("apellidos", sql.VarChar(100), apellidos)
            .input("correo", sql.VarChar(150), correo)
            .input("telefono", sql.VarChar(15), telefono || null)
            .query(`
                INSERT INTO Persona (
                    cedula,
                    nombres,
                    apellidos,
                    correo_institucional,
                    telefono
                )
                OUTPUT INSERTED.id_persona
                VALUES (
                    @cedula,
                    @nombres,
                    @apellidos,
                    @correo,
                    @telefono
                );
            `);

        const idPersona = resultadoPersona.recordset[0].id_persona;

        // 4. Registrar información académica
        const resultadoEstudiante = await transaccion.request()
            .input("id_persona", sql.Int, idPersona)
            .input("codigo", sql.Char(4), codigoEstudiante)
            .input("carrera", sql.VarChar(100), carrera)
            .input("nivel", sql.Int, nivel)
            .query(`
                INSERT INTO Estudiante (
                    id_persona,
                    codigo_estudiante,
                    carrera,
                    nivel
                )
                OUTPUT INSERTED.id_estudiante
                VALUES (
                    @id_persona,
                    @codigo,
                    @carrera,
                    @nivel
                );
            `);

        const idEstudiante = resultadoEstudiante.recordset[0].id_estudiante;

        // 5. Inscribir al estudiante en el PAO
        await transaccion.request()
            .input("id_estudiante", sql.Int, idEstudiante)
            .input("id_pao", sql.Int, Number(id_pao))
            .query(`
                INSERT INTO EstudiantePAO (
                    id_estudiante,
                    id_pao
                )
                VALUES (
                    @id_estudiante,
                    @id_pao
                );
            `);

        // 6. Confirmar transacción
        await transaccion.commit();

        return {
            mensaje: "Estudiante registrado e inscrito al PAO correctamente."
        };

    } catch (error) {
        try {
            await transaccion.rollback();
        } catch (errorRollback) {
            console.error("Error al revertir la transacción:", errorRollback);
        }

        console.error("Error al registrar estudiante:", error);
        throw error;
    }
}

// Inscribir un estudiante existente en un nuevo PAO
// Inscribir un estudiante existente en un nuevo PAO
async function inscribirEstudiantePAO(datos) {
    const pool = await conectarBD();
    const transaccion = new sql.Transaction(pool);

    try {
        await transaccion.begin();

        const { id_estudiante, id_pao } = datos;

        // 1. Verificar que el estudiante exista
        const estudiante = await transaccion.request()
            .input("id_estudiante", sql.Int, Number(id_estudiante))
            .query(`
                SELECT id_estudiante
                FROM Estudiante
                WHERE id_estudiante = @id_estudiante
                AND estado = 'Activo';
            `);

        if (estudiante.recordset.length === 0) {
            throw new Error("El estudiante no existe o está inactivo.");
        }

        // 2. Verificar que el PAO exista y esté activo
        const pao = await transaccion.request()
            .input("id_pao", sql.Int, Number(id_pao))
            .query(`
                SELECT id_pao
                FROM PAO
                WHERE id_pao = @id_pao
                AND estado = 'Activo';
            `);

        if (pao.recordset.length === 0) {
            throw new Error("El PAO seleccionado no existe o está finalizado.");
        }

        // 3. Comprobar si ya existe esa inscripción
        const inscripcionExistente = await transaccion.request()
            .input("id_estudiante", sql.Int, Number(id_estudiante))
            .input("id_pao", sql.Int, Number(id_pao))
            .query(`
                SELECT id_estudiante_pao
                FROM EstudiantePAO
                WHERE id_estudiante = @id_estudiante
                AND id_pao = @id_pao;
            `);

        if (inscripcionExistente.recordset.length > 0) {
            throw new Error("El estudiante ya tiene una inscripción registrada en este PAO.");
        }

        // 4. Finalizar la inscripción activa anterior
        await transaccion.request()
            .input("id_estudiante", sql.Int, Number(id_estudiante))
            .query(`
                UPDATE EstudiantePAO
                SET estado = 'Finalizado'
                WHERE id_estudiante = @id_estudiante
                AND estado = 'Activo';
            `);

        // 5. Registrar la nueva inscripción
        await transaccion.request()
            .input("id_estudiante", sql.Int, Number(id_estudiante))
            .input("id_pao", sql.Int, Number(id_pao))
            .query(`
                INSERT INTO EstudiantePAO (
                    id_estudiante,
                    id_pao,
                    fecha_registro,
                    estado
                )
                VALUES (
                    @id_estudiante,
                    @id_pao,
                    SYSDATETIME(),
                    'Activo'
                );
            `);

        // 6. Confirmar transacción
        await transaccion.commit();

        return {
            mensaje: "Estudiante inscrito en el nuevo PAO correctamente."
        };

    } catch (error) {
        try {
            await transaccion.rollback();
        } catch (errorRollback) {
            console.error("Error al revertir la transacción:", errorRollback);
        }

        console.error("Error al inscribir estudiante en PAO:", error);
        throw error;
    }
}

module.exports = {
    obtenerEstudiantes,
    registrarEstudiante, 
    inscribirEstudiantePAO
};
