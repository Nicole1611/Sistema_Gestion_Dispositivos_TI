
const jwt = require("jsonwebtoken");
const authService = require("../services/auth.service");

// Iniciar sesión
async function login(req, res) {
    try {
        const { correo, contrasena } = req.body;

        if (!correo || !contrasena) {
            return res.status(400).json({
                mensaje: "Ingrese el correo y la contraseña."
            });
        }

        const resultado = await authService.iniciarSesion(
            correo.trim(),
            contrasena
        );

        return res.status(200).json(resultado);

    } catch (error) {
        console.error("Error en login:", error.message);

        return res.status(401).json({
            mensaje: error.message
        });
    }
}

// Cambiar contraseña con sesión iniciada
async function cambiarContrasena(req, res) {
    try {
        const {
            contrasenaActual,
            contrasenaNueva,
            confirmarContrasena
        } = req.body;

        if (!contrasenaActual || !contrasenaNueva || !confirmarContrasena) {
            return res.status(400).json({
                mensaje: "Complete todos los campos de contraseña."
            });
        }

        if (contrasenaNueva !== confirmarContrasena) {
            return res.status(400).json({
                mensaje: "Las contraseñas no coinciden."
            });
        }

        const resultado = await authService.cambiarContrasena(
            req.usuario.id_usuario,
            contrasenaActual,
            contrasenaNueva
        );

        const nuevoToken = jwt.sign(
            {
                id_usuario: req.usuario.id_usuario,
                roles: req.usuario.roles,
                debe_cambiar_contrasena: false
            },
            process.env.JWT_SECRET,
            { expiresIn: "2h" }
        );

        return res.status(200).json({
            ...resultado,
            token: nuevoToken
        });

    } catch (error) {
        return res.status(400).json({
            mensaje: error.message
        });
    }
}

// Solicitar recuperación de contraseña
async function solicitarRecuperacion(req, res) {
    try {
        const { correo } = req.body;

        if (!correo || !correo.trim()) {
            return res.status(400).json({
                mensaje: "Ingrese su correo institucional."
            });
        }

        await authService.solicitarRecuperacion(correo.trim());

        // Mensaje genérico para no revelar si existe la cuenta
        return res.status(200).json({
            mensaje: "Si el correo es válido, recibirás un enlace de recuperación."
        });

    } catch (error) {
        console.error("Error al solicitar recuperación:", error.message);

        return res.status(500).json({
            mensaje: "No se pudo procesar la solicitud. Intente nuevamente."
        });
    }
}

// Validar token de recuperación
async function validarTokenRecuperacion(req, res) {
    try {
        const { token } = req.params;

        if (!token) {
            return res.status(400).json({
                mensaje: "El enlace de recuperación no es válido."
            });
        }

        await authService.validarTokenRecuperacion(token);

        return res.status(200).json({
            mensaje: "Token de recuperación válido."
        });

    } catch (error) {
        return res.status(400).json({
            mensaje: error.message
        });
    }
}

// Restablecer contraseña
async function restablecerContrasena(req, res) {
    try {
        const {
            token,
            contrasenaNueva,
            confirmarContrasena
        } = req.body;

        if (!token || !contrasenaNueva || !confirmarContrasena) {
            return res.status(400).json({
                mensaje: "Complete todos los campos."
            });
        }

        if (contrasenaNueva !== confirmarContrasena) {
            return res.status(400).json({
                mensaje: "Las contraseñas no coinciden."
            });
        }

        const resultado = await authService.restablecerContrasena(
            token,
            contrasenaNueva
        );

        return res.status(200).json({
            mensaje: "Contraseña restablecida con éxito."
        });

    } catch (error) {
        return res.status(400).json({
            mensaje: error.message
        });
    }
}

module.exports = {
    login,
    cambiarContrasena,
    solicitarRecuperacion,
    validarTokenRecuperacion,
    restablecerContrasena
};
