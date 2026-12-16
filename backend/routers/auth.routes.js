
const express = require("express");
const router = express.Router();

const authController = require("../controllers/auth.controller");
const { verificarToken } = require("../middlewares/auth.middleware");

// Iniciar sesión
router.post("/login", authController.login);

// Cambiar contraseña con sesión iniciada
router.put(
    "/cambiar-contrasena",
    verificarToken,
    authController.cambiarContrasena
);

// Solicitar recuperación de contraseña
router.post(
    "/recuperar-contrasena",
    authController.solicitarRecuperacion
);

// Validar token de recuperación
router.get(
    "/validar-token/:token",
    authController.validarTokenRecuperacion
);

// Restablecer contraseña
router.post(
    "/restablecer-contrasena",
    authController.restablecerContrasena
);

module.exports = router;
