const { conectarBD, sql } = require("../config/database");
const {
    generarContrasenaTemporal,
    encriptarContrasena
} = require("../utils/contrasena");

// Obtener usuarios Administradores y Técnicos

async function obtenerUsuarios() {
    try {
        const pool = await conectarBD();

        const resultado = await pool.request().query(`
            SELECT
                u.id_usuario,
                p.cedula,
                p.nombres,
                p.apellidos,
                p.correo_institucional,
                p.telefono,
                r.nombre AS rol,
                u.estado
            FROM Usuario u
            INNER JOIN Persona p ON u.id_persona = p.id_persona
            INNER JOIN UsuarioRol ur ON u.id_usuario = ur.id_usuario
            INNER JOIN Rol r ON ur.id_rol = r.id_rol
            ORDER BY p.apellidos, p.nombres;
        `);

        return resultado.recordset;

    } catch (error) {
        console.error("Error al obtener usuarios:", error);
        throw error;
    }
}


// Registrar Administrador o Técnico
async function registrarUsuario(datos) {
    const pool = await conectarBD();
    const transaccion = new sql.Transaction(pool);

    try {
        await transaccion.begin();

        const {
            cedula,
            nombres,
            apellidos,
            correo,
            telefono,
            rol
        } = datos;

        // Validar campos obligatorios
        if (!cedula || !nombres || !apellidos || !correo || !rol) {
            throw new Error("Completa todos los campos obligatorios.");
        }

        // Validar cédula
        if (!/^\d{10}$/.test(cedula)) {
            throw new Error("La cédula debe contener 10 dígitos.");
        }

        // Validar correo institucional
        if (!/^[^\s@]+@espoch\.edu\.ec$/i.test(correo.trim())) {
            throw new Error("Ingresa un correo institucional válido de ESPOCH.");
        }

        // Validar rol permitido
        const rolNormalizado = String(rol)
            .trim()
            .normalize("NFD")
            .replace(/[\u0300-\u036f]/g, "");

        if (!["Administrador", "Tecnico"].includes(rolNormalizado)) {
            throw new Error("Solo se pueden registrar Administradores o Técnicos.");
        }

        // Verificar duplicados
        const duplicados = await transaccion.request()
            .input("cedula", sql.VarChar(10), cedula)
            .input("correo", sql.VarChar(150), correo.trim())
            .query(`
                SELECT
                    CASE WHEN EXISTS (
                        SELECT 1 FROM Persona WHERE cedula = @cedula
                    ) THEN 1 ELSE 0 END AS cedulaExiste,

                    CASE WHEN EXISTS (
                        SELECT 1 FROM Persona WHERE correo_institucional = @correo
                    ) THEN 1 ELSE 0 END AS correoExiste;
            `);

        const repetidos = duplicados.recordset[0];

        if (repetidos.cedulaExiste) {
            throw new Error("La cédula ya se encuentra registrada.");
        }

        if (repetidos.correoExiste) {
            throw new Error("El correo institucional ya está registrado.");
        }

        // Buscar el rol en la base de datos
        const resultadoRoles = await transaccion.request()
            .query(`
                SELECT id_rol, nombre
                FROM Rol;
            `);

        const rolEncontrado = resultadoRoles.recordset.find(
            (registro) =>
                String(registro.nombre)
                    .trim()
                    .normalize("NFD")
                    .replace(/[\u0300-\u036f]/g, "") === rolNormalizado
        );

        if (!rolEncontrado) {
            throw new Error("El rol seleccionado no existe.");
        }

        const idRol = rolEncontrado.id_rol;

        // Registrar persona
        const resultadoPersona = await transaccion.request()
            .input("cedula", sql.VarChar(10), cedula)
            .input("nombres", sql.VarChar(100), nombres.trim())
            .input("apellidos", sql.VarChar(100), apellidos.trim())
            .input("correo", sql.VarChar(150), correo.trim())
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

        // Generar contraseña temporal
        const contrasenaTemporal = generarContrasenaTemporal(cedula);
        const hash = await encriptarContrasena(contrasenaTemporal);

        // Crear usuario
        const resultadoUsuario = await transaccion.request()
            .input("id_persona", sql.Int, idPersona)
            .input("hash", sql.VarChar(255), hash)
            .query(`
                INSERT INTO Usuario (
                    id_persona,
                    contrasena_hash,
                    debe_cambiar_contrasena
                )
                OUTPUT INSERTED.id_usuario
                VALUES (
                    @id_persona,
                    @hash,
                    1
                );
            `);

        const idUsuario = resultadoUsuario.recordset[0].id_usuario;

        // Asignar rol
        await transaccion.request()
            .input("id_usuario", sql.Int, idUsuario)
            .input("id_rol", sql.Int, idRol)
            .query(`
                INSERT INTO UsuarioRol (id_usuario, id_rol)
                VALUES (@id_usuario, @id_rol);
            `);

        await transaccion.commit();

        return {
            mensaje: "Usuario registrado correctamente.",
            contrasenaTemporal
        };

    } catch (error) {
        if (transaccion._aborted !== true) {
            try {
                await transaccion.rollback();
            } catch (errorRollback) {
                console.error("Error al revertir el registro:", errorRollback);
            }
        }

        console.error("Error al registrar usuario:", error);
        throw error;
    }
}


// Actualizar información de un usuario
async function actualizarUsuario(id_usuario, datos) {
    const pool = await conectarBD();

    const {
        cedula,
        nombres,
        apellidos,
        correo,
        telefono
    } = datos;

    // Validar campos obligatorios
    if (!cedula || !nombres || !apellidos || !correo) {
        throw new Error("Completa todos los campos obligatorios.");
    }

    const cedulaLimpia = String(cedula).trim();
    const nombresLimpios = String(nombres).trim();
    const apellidosLimpios = String(apellidos).trim();
    const correoLimpio = String(correo).trim();

    // Validar cédula
    if (!/^\d{10}$/.test(cedulaLimpia)) {
        throw new Error("La cédula debe contener 10 dígitos.");
    }

    // Validar correo institucional
    if (!/^[^\s@]+@espoch\.edu\.ec$/i.test(correoLimpio)) {
        throw new Error("Ingresa un correo institucional válido de ESPOCH.");
    }

    // Verificar que el usuario exista
    const usuario = await pool.request()
        .input("id_usuario", sql.Int, id_usuario)
        .query(`
            SELECT id_persona
            FROM Usuario
            WHERE id_usuario = @id_usuario;
        `);

    if (usuario.recordset.length === 0) {
        throw new Error("El usuario no existe.");
    }

    const id_persona = usuario.recordset[0].id_persona;

    // Verificar cédula y correo duplicados
    const duplicados = await pool.request()
        .input("cedula", sql.VarChar(10), cedulaLimpia)
        .input("correo", sql.VarChar(150), correoLimpio)
        .input("id_persona", sql.Int, id_persona)
        .query(`
            SELECT
                CASE WHEN EXISTS (
                    SELECT 1
                    FROM Persona
                    WHERE cedula = @cedula
                    AND id_persona <> @id_persona
                ) THEN 1 ELSE 0 END AS cedulaExiste,

                CASE WHEN EXISTS (
                    SELECT 1
                    FROM Persona
                    WHERE correo_institucional = @correo
                    AND id_persona <> @id_persona
                ) THEN 1 ELSE 0 END AS correoExiste;
        `);

    const repetidos = duplicados.recordset[0];

    if (repetidos.cedulaExiste) {
        throw new Error("La cédula ya pertenece a otro usuario.");
    }

    if (repetidos.correoExiste) {
        throw new Error("El correo institucional ya pertenece a otro usuario.");
    }

    // Actualizar información personal
    await pool.request()
        .input("id_persona", sql.Int, id_persona)
        .input("cedula", sql.VarChar(10), cedulaLimpia)
        .input("nombres", sql.VarChar(100), nombresLimpios)
        .input("apellidos", sql.VarChar(100), apellidosLimpios)
        .input("correo", sql.VarChar(150), correoLimpio)
        .input("telefono", sql.VarChar(15), telefono ? String(telefono).trim() || null : null)
        .query(`
            UPDATE Persona
            SET
                cedula = @cedula,
                nombres = @nombres,
                apellidos = @apellidos,
                correo_institucional = @correo,
                telefono = @telefono
            WHERE id_persona = @id_persona;
        `);

    return {
        mensaje: "Usuario actualizado correctamente."
    };
}


// Habilitar o deshabilitar un usuario
async function actualizarEstadoUsuario(id_usuario, estado, id_usuario_solicitante) {
    const pool = await conectarBD();

    // Validar estado
    if (!["Activo", "Inactivo"].includes(estado)) {
        throw new Error("El estado debe ser Activo o Inactivo.");
    }

    // Evitar que el administrador deshabilite su propia cuenta
    if (estado === "Inactivo" && id_usuario === id_usuario_solicitante) {
        throw new Error("No puedes deshabilitar tu propia cuenta.");
    }

    // Verificar que el usuario exista
    const usuario = await pool.request()
        .input("id_usuario", sql.Int, id_usuario)
        .query(`
            SELECT id_usuario
            FROM Usuario
            WHERE id_usuario = @id_usuario;
        `);

    if (usuario.recordset.length === 0) {
        throw new Error("El usuario no existe.");
    }

    // Actualizar estado
    await pool.request()
        .input("id_usuario", sql.Int, id_usuario)
        .input("estado", sql.VarChar(10), estado)
        .query(`
            UPDATE Usuario
            SET estado = @estado
            WHERE id_usuario = @id_usuario;
        `);

    return {
        mensaje: estado === "Activo"
            ? "Usuario habilitado correctamente."
            : "Usuario deshabilitado correctamente."
    };
}


module.exports = {
    obtenerUsuarios,
    registrarUsuario,
    actualizarUsuario,
    actualizarEstadoUsuario
};