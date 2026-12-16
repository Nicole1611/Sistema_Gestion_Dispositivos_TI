
const express = require("express");
const router = express.Router();

const dashboardController = require("../controllers/dashboard.controller");
const { verificarRol } = require("../middlewares/verificarRol");
const {
    verificarToken,
    verificarCambioContrasena,
    verificarAdministrador
} = require("../middlewares/auth.middleware");

router.get(
    "/estadisticas",
    verificarToken,
    verificarCambioContrasena,
    verificarAdministrador,
    dashboardController.consultarEstadisticas
);
// Estadísticas para Administrador y Técnico
router.get(
    "/estadisticas-tecnico",
    verificarToken,
    verificarCambioContrasena,
    verificarRol("Administrador", "Tecnico"),
    dashboardController.consultarEstadisticasTecnico
);
module.exports = router;
