
const express = require("express");
const router = express.Router();

const asignacionesController = require("../controllers/asignaciones.controller");

const {
    verificarToken,
    verificarCambioContrasena
} = require("../middlewares/auth.middleware");

const { verificarRol } = require("../middlewares/verificarRol");

// Consultar datos para realizar asignaciones
router.get(
    "/datos",
    verificarToken,
    verificarCambioContrasena,
    verificarRol("Administrador"),
    asignacionesController.obtenerDatosAsignacion
);

// Transferir laptop entre docentes tutores
router.post(
    "/transferir",
    verificarToken,
    verificarCambioContrasena,
    verificarRol("Administrador"),
    asignacionesController.transferirLaptop
);

// Registrar laptop asignada a un tutor
router.post(
    "/",
    verificarToken,
    verificarCambioContrasena,
    verificarRol("Administrador"),
    asignacionesController.registrarAsignacion
);

// Consultar asignaciones registradas
router.get(
    "/",
    verificarToken,
    verificarCambioContrasena,
    verificarRol("Administrador"),
    asignacionesController.obtenerAsignaciones
);

// Consultar las laptops asignadas al docente que inició sesión
router.get(
    "/mis-asignaciones",
    verificarToken,
    verificarCambioContrasena,
    verificarRol("Docente"),
    asignacionesController.obtenerAsignacionesDocente
);

module.exports = router;
