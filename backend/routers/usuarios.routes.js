
const express = require("express");
const router = express.Router();

const {
    listarUsuarios,
    crearUsuario,
    actualizarUsuario,
    cambiarEstadoUsuario
} = require("../controllers/usuarios.controller");

const { verificarToken } = require("../middlewares/auth.middleware");
const { verificarRol } = require("../middlewares/verificarRol");

// Consultar usuarios: solo Administrador
router.get(
    "/",
    verificarToken,
    verificarRol("Administrador"),
    listarUsuarios
);

// Registrar usuario: solo Administrador
router.post(
    "/",
    verificarToken,
    verificarRol("Administrador"),
    crearUsuario
);

// Actualizar datos de usuario: solo Administrador
router.put(
    "/:id",
    verificarToken,
    verificarRol("Administrador"),
    actualizarUsuario
);

// Habilitar o deshabilitar usuario: solo Administrador
router.patch(
    "/:id/estado",
    verificarToken,
    verificarRol("Administrador"),
    cambiarEstadoUsuario
);

module.exports = router;
