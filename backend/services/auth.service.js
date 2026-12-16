
const { conectarBD, sql } = require("../config/database");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const crypto = require("crypto");

// =====================================================
// VALIDAR POLÍTICA DE CONTRASEÑAS
// =====================================================
function validarContrasena(contrasena) {
    if (!contrasena || contrasena.length < 10 || contrasena.length > 64) {
        throw new Error("La contraseña debe tener entre 10 y 64 caracteres.");
    }
}

// =====================================================
// INICIAR SESIÓN
// =====================================================
async function iniciarSesion(correo, contrasena) {
    validarContrasena(contrasena);

    const pool = await conectarBD();

    const resultado = await pool.request()
        .input("correo", sql.VarChar(150), correo)
        .query(`
            SELECT
                U.id_usuario,
                U.contrasena_hash,
                U.estado,
                U.debe_cambiar_contrasena,
                P.id_persona,
                P.nombres,
                P.apellidos,
                P.correo_institucional,
                R.nombre AS rol
            FROM Usuario U
            INNER JOIN Persona P ON U.id_persona = P.id_persona
            INNER JOIN UsuarioRol UR ON U.id_usuario = UR.id_usuario
            INNER JOIN Rol R ON UR.id_rol = R.id_rol
            WHERE P.correo_institucional = @correo
        `);

    if (resultado.recordset.length === 0) {
        throw new Error("Correo o contraseña incorrectos.");
    }

    const usuario = resultado.recordset[0];

    if (usuario.estado !== "Activo") {
        throw new Error("La cuenta se encuentra inactiva.");
    }

    const contrasenaValida = await bcrypt.compare(
        contrasena,
        usuario.contrasena_hash
    );

    if (!contrasenaValida) {
        throw new Error("Correo o contraseña incorrectos.");
    }

    const roles = [
        ...new Set(resultado.recordset.map(fila => fila.rol))
    ];

    const token = jwt.sign(
        {
            id_usuario: usuario.id_usuario,
            roles,
            debe_cambiar_contrasena: usuario.debe_cambiar_contrasena
        },
        process.env.JWT_SECRET,
        { expiresIn: "2h" }
    );

    return {
        mensaje: "Inicio de sesión exitoso.",
        token,
        usuario: {
            id_usuario: usuario.id_usuario,
            id_persona: usuario.id_persona,
            nombres: usuario.nombres,
            apellidos: usuario.apellidos,
            correo: usuario.correo_institucional,
            roles,
            debe_cambiar_contrasena: usuario.debe_cambiar_contrasena
        }
    };
}

// =====================================================
// CAMBIAR CONTRASEÑA CON SESIÓN INICIADA
// =====================================================
async function cambiarContrasena(id_usuario, contrasenaActual, contrasenaNueva) {
    validarContrasena(contrasenaNueva);

    const pool = await conectarBD();

    const resultado = await pool.request()
        .input("id_usuario", sql.Int, id_usuario)
        .query(`
            SELECT U.contrasena_hash, P.cedula
            FROM Usuario U
            INNER JOIN Persona P ON U.id_persona = P.id_persona
            WHERE U.id_usuario = @id_usuario
        `);

    if (resultado.recordset.length === 0) {
        throw new Error("Usuario no encontrado.");
    }

    const { contrasena_hash, cedula } = resultado.recordset[0];

    if (contrasenaNueva === cedula) {
        throw new Error("La nueva contraseña no puede ser igual a su número de cédula.");
    }

    const coincide = await bcrypt.compare(
        contrasenaActual,
        contrasena_hash
    );

    if (!coincide) {
        throw new Error("La contraseña actual es incorrecta.");
    }

    const esLaMisma = await bcrypt.compare(
        contrasenaNueva,
        contrasena_hash
    );

    if (esLaMisma) {
        throw new Error("La nueva contraseña debe ser diferente a la actual.");
    }

    const nuevoHash = await bcrypt.hash(contrasenaNueva, 10);

    await pool.request()
        .input("id_usuario", sql.Int, id_usuario)
        .input("contrasena_hash", sql.VarChar(255), nuevoHash)
        .query(`
            UPDATE Usuario
            SET contrasena_hash = @contrasena_hash,
                debe_cambiar_contrasena = 0
            WHERE id_usuario = @id_usuario
        `);

    return {
        mensaje: "Contraseña actualizada correctamente."
    };
}

// =====================================================
// SOLICITAR RECUPERACIÓN DE CONTRASEÑA
// =====================================================
async function solicitarRecuperacion(correo) {
    const pool = await conectarBD();

    const resultado = await pool.request()
        .input("correo", sql.VarChar(150), correo)
        .query(`
            SELECT
                U.id_usuario,
                U.estado
            FROM Usuario U
            INNER JOIN Persona P ON U.id_persona = P.id_persona
            WHERE P.correo_institucional = @correo
        `);

    // No revelar si el correo existe o si la cuenta está inactiva
    if (
        resultado.recordset.length === 0 ||
        resultado.recordset[0].estado !== "Activo"
    ) {
        return;
    }

    const id_usuario = resultado.recordset[0].id_usuario;

    // Invalidar solicitudes anteriores todavía no utilizadas
    await pool.request()
        .input("id_usuario", sql.Int, id_usuario)
        .query(`
            UPDATE TokenRecuperacion
            SET usado = 1
            WHERE id_usuario = @id_usuario
              AND usado = 0
        `);

    // Generar token aleatorio seguro
    const token = crypto.randomBytes(32).toString("hex");

    // Guardar únicamente el hash del token
    const tokenHash = crypto
        .createHash("sha256")
        .update(token)
        .digest("hex");

    // El token caduca en 15 minutos
    await pool.request()
        .input("id_usuario", sql.Int, id_usuario)
        .input("token_hash", sql.VarChar(255), tokenHash)
        .query(`
            INSERT INTO TokenRecuperacion (
                id_usuario,
                token_hash,
                fecha_expiracion,
                usado
            )
            VALUES (
                @id_usuario,
                @token_hash,
                DATEADD(MINUTE, 15, SYSDATETIME()),
                0
            )
        `);

    // URL temporal para pruebas locales
    const enlace = `${process.env.FRONTEND_URL}/restablecer-contrasena/${token}`;

    // Por ahora se muestra el enlace en la terminal.
    // Después conectaremos Nodemailer con Outlook institucional.
    console.log("====================================");
    console.log("ENLACE DE RECUPERACIÓN:");
    console.log(enlace);
    console.log("====================================");

    return;
}

// =====================================================
// VALIDAR TOKEN DE RECUPERACIÓN
// =====================================================
async function validarTokenRecuperacion(token) {
    const tokenHash = crypto
        .createHash("sha256")
        .update(token)
        .digest("hex");

    const pool = await conectarBD();

    const resultado = await pool.request()
        .input("token_hash", sql.VarChar(255), tokenHash)
        .query(`
            SELECT
                T.id_token,
                T.id_usuario
            FROM TokenRecuperacion T
            INNER JOIN Usuario U ON T.id_usuario = U.id_usuario
            WHERE T.token_hash = @token_hash
              AND T.usado = 0
              AND T.fecha_expiracion > SYSDATETIME()
              AND U.estado = 'Activo'
        `);

    if (resultado.recordset.length === 0) {
        throw new Error("El enlace ha expirado o no es válido. Solicite uno nuevo.");
    }

    return resultado.recordset[0];
}

// =====================================================
// RESTABLECER CONTRASEÑA
// =====================================================
async function restablecerContrasena(token, contrasenaNueva) {
    validarContrasena(contrasenaNueva);

    const tokenHash = crypto
        .createHash("sha256")
        .update(token)
        .digest("hex");

    const pool = await conectarBD();
    const transaccion = new sql.Transaction(pool);

    await transaccion.begin();

    try {
        const resultado = await new sql.Request(transaccion)
            .input("token_hash", sql.VarChar(255), tokenHash)
            .query(`
                SELECT
                    T.id_token,
                    T.id_usuario,
                    U.contrasena_hash,
                    P.cedula
                FROM TokenRecuperacion T
                INNER JOIN Usuario U ON T.id_usuario = U.id_usuario
                INNER JOIN Persona P ON U.id_persona = P.id_persona
                WHERE T.token_hash = @token_hash
                  AND T.usado = 0
                  AND T.fecha_expiracion > SYSDATETIME()
                  AND U.estado = 'Activo'
            `);

        if (resultado.recordset.length === 0) {
            throw new Error("El enlace ha expirado o no es válido. Solicite uno nuevo.");
        }

        const usuario = resultado.recordset[0];

        if (contrasenaNueva === usuario.cedula) {
            throw new Error("La contraseña no puede ser igual a su número de cédula.");
        }

        const esLaMisma = await bcrypt.compare(
            contrasenaNueva,
            usuario.contrasena_hash
        );

        if (esLaMisma) {
            throw new Error("La nueva contraseña debe ser diferente a la actual.");
        }

        const nuevoHash = await bcrypt.hash(contrasenaNueva, 10);

        await new sql.Request(transaccion)
            .input("id_usuario", sql.Int, usuario.id_usuario)
            .input("contrasena_hash", sql.VarChar(255), nuevoHash)
            .query(`
                UPDATE Usuario
                SET contrasena_hash = @contrasena_hash,
                    debe_cambiar_contrasena = 0
                WHERE id_usuario = @id_usuario
            `);

        await new sql.Request(transaccion)
            .input("id_token", sql.Int, usuario.id_token)
            .query(`
                UPDATE TokenRecuperacion
                SET usado = 1
                WHERE id_token = @id_token
            `);

        await transaccion.commit();

        return {
            mensaje: "Contraseña restablecida con éxito."
        };

    } catch (error) {
        await transaccion.rollback();
        throw error;
    }
}

module.exports = {
    iniciarSesion,
    cambiarContrasena,
    solicitarRecuperacion,
    validarTokenRecuperacion,
    restablecerContrasena
};
