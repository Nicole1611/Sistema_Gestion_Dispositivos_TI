
const {
    obtenerUsuarios,
    registrarUsuario,
    actualizarUsuario,
    actualizarEstadoUsuario
} = require("../services/usuarios.service");

// Consultar usuarios
async function listarUsuarios(req, res) {
    try {
        const usuarios = await obtenerUsuarios();

        return res.status(200).json({
            mensaje: "Usuarios consultados correctamente.",
            datos: usuarios
        });

    } catch (error) {
        console.error("Error al consultar usuarios:", error);

        return res.status(500).json({
            mensaje: "Error al consultar los usuarios."
        });
    }
}

// Registrar usuario
async function crearUsuario(req, res) {
    try {
        const resultado = await registrarUsuario(req.body);

        return res.status(201).json({
            mensaje: resultado.mensaje,
            contrasenaTemporal: resultado.contrasenaTemporal
        });

    } catch (error) {
        console.error("Error al registrar usuario:", error);

        return res.status(400).json({
            mensaje: error.message
        });
    }
}

// Actualizar datos de usuario
async function actualizarUsuarioController(req, res) {
    try {
        const id_usuario = parseInt(req.params.id);

        if (!Number.isInteger(id_usuario) || id_usuario <= 0) {
            return res.status(400).json({
                mensaje: "El identificador del usuario no es válido."
            });
        }

        const resultado = await actualizarUsuario(id_usuario, req.body);

        return res.status(200).json({
            mensaje: resultado.mensaje
        });

    } catch (error) {
        console.error("Error al actualizar usuario:", error);

        return res.status(400).json({
            mensaje: error.message
        });
    }
}

// Habilitar o deshabilitar usuario

async function cambiarEstadoUsuario(req, res) {
    try {
        const id_usuario = parseInt(req.params.id);
        const { estado } = req.body;

        if (!Number.isInteger(id_usuario) || id_usuario <= 0) {
            return res.status(400).json({
                mensaje: "El identificador del usuario no es válido."
            });
        }

        const id_usuario_solicitante = req.usuario.id_usuario;

        const resultado = await actualizarEstadoUsuario(
            id_usuario,
            estado,
            id_usuario_solicitante
        );

        return res.status(200).json({
            mensaje: resultado.mensaje
        });

    } catch (error) {
        console.error("Error al cambiar estado del usuario:", error);

        return res.status(400).json({
            mensaje: error.message
        });
    }
}

module.exports = {
    listarUsuarios,
    crearUsuario,
    actualizarUsuario: actualizarUsuarioController,
    cambiarEstadoUsuario
};
