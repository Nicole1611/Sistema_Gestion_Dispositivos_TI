const router = require("express").Router();
const { conectarBD, sql } = require("../config/database");
const {
    verificarToken,
    verificarCambioContrasena
} = require("../middlewares/auth.middleware");
const { verificarRol } = require("../middlewares/verificarRol");

router.use(verificarToken, verificarCambioContrasena, verificarRol("Docente"));

router.use((req, res, next) => {
    res.set("Cache-Control", "no-store");

    if (Object.keys(req.query).length > 0) {
        return res.status(400).json({
            mensaje: "El perfil se identifica mediante la sesión."
        });
    }

    next();
});

// La consulta y la actualización usan el usuario de la sesión.
const origenPerfil = `
    FROM dbo.Persona p
    JOIN dbo.Usuario u ON u.id_persona = p.id_persona
    JOIN dbo.Docente d ON d.id_persona = p.id_persona
    WHERE u.id_usuario = @usuario
`;

router.get("/", async (req, res) => {
    const pool = await conectarBD();
    const resultado = await pool.request()
        .input("usuario", sql.Int, req.usuario.id_usuario)
        .query(`
            SELECT p.nombres, p.apellidos, p.cedula,
                   d.codigo_docente, p.correo_institucional,
                   p.telefono, u.estado AS estado_cuenta
            ${origenPerfil};
        `);

    const perfil = resultado.recordset[0];

    if (!perfil) {
        return res.status(404).json({
            mensaje: "No hay ficha docente vinculada a esta cuenta."
        });
    }

    res.json({
        ...perfil,
        rol: req.usuario.roles.join(", ")
    });
});

router.patch("/", async (req, res) => {
    const datos = req.body;

    if (!datos || Object.keys(datos).length !== 1 ||
        typeof datos.telefono !== "string") {
        return res.status(400).json({
            mensaje: "Solo se permite enviar el teléfono."
        });
    }

    const telefono = datos.telefono.trim();

    // Se admite un teléfono vacío porque el contacto es opcional.
    if (telefono && (telefono.length > 15 || !/^\+?[0-9]{7,15}$/.test(telefono))) {
        return res.status(400).json({
            mensaje: "Escribe un teléfono válido de hasta 15 caracteres."
        });
    }

    const pool = await conectarBD();
    const resultado = await pool.request()
        .input("usuario", sql.Int, req.usuario.id_usuario)
        .input("telefono", sql.VarChar(15), telefono || null)
        .query(`
            UPDATE p
            SET telefono = @telefono
            ${origenPerfil}
              AND ISNULL(p.telefono, '') <> ISNULL(@telefono, '');

            DECLARE @cambios INT = @@ROWCOUNT;

            SELECT @cambios AS cambios, p.telefono
            ${origenPerfil};
        `);

    const fila = resultado.recordset[0];

    if (!fila) {
        return res.status(404).json({
            mensaje: "No hay ficha docente vinculada a esta cuenta."
        });
    }

    res.json({
        telefono: fila.telefono,
        mensaje: fila.cambios ? "Perfil actualizado correctamente" : "Sin cambios"
    });
});

router.use((error, req, res, next) => {
    console.error("Error en HU-10:", error.message);
    res.status(500).json({ mensaje: "No se pudo procesar el perfil." });
});

module.exports = router;