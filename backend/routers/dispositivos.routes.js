
const express = require("express");
const router = express.Router();

const dispositivosController = require("../controllers/dispositivos.controller");

const {
    verificarToken,
    verificarCambioContrasena
} = require("../middlewares/auth.middleware");

const { verificarRol } = require("../middlewares/verificarRol");

// Consultar catálogos
router.get(
    "/catalogos",
    verificarToken,
    verificarCambioContrasena,
    verificarRol("Administrador", "Tecnico"),
    dispositivosController.listarCatalogos
);

// Consultar dispositivos
router.get(
    "/",
    verificarToken,
    verificarCambioContrasena,
    verificarRol("Administrador", "Tecnico"),
    dispositivosController.listarDispositivos
);

// Registrar dispositivo: solo Administrador
router.post(
    "/",
    verificarToken,
    verificarCambioContrasena,
    verificarRol("Administrador"),
    dispositivosController.registrarDispositivo
);

// Dar de baja un dispositivo
router.patch(
  "/:id/baja",
  verificarToken,
  verificarCambioContrasena,
  verificarRol("Administrador", "Tecnico"),
  dispositivosController.darDeBajaDispositivo
);

// Actualizar dispositivo
router.put(
    "/:id",
    verificarToken,
    verificarCambioContrasena,
    verificarRol("Administrador", "Tecnico"),
    dispositivosController.actualizarDispositivo
);

module.exports = router;
