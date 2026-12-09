
const express = require("express");
const router = express.Router();

const prestamosController = require("../controllers/prestamos.controller");

const {
    verificarToken,
    verificarCambioContrasena
} = require("../middlewares/auth.middleware");

const { verificarRol } = require("../middlewares/verificarRol");

// Consultar laptops disponibles para préstamo
router.get(
    "/disponibles",
    verificarToken,
    verificarCambioContrasena,
    verificarRol("Docente"),
    prestamosController.obtenerLaptopsDisponibles
);

// Consultar estudiantes del PAO de una laptop
router.get(
    "/estudiantes/:id_laptop_asignacion",
    verificarToken,
    verificarCambioContrasena,
    verificarRol("Docente"),
    prestamosController.obtenerEstudiantesParaPrestamo
);

// Registrar préstamo de laptop
router.post(
    "/",
    verificarToken,
    verificarCambioContrasena,
    verificarRol("Docente"),
    prestamosController.registrarPrestamo
);

// Consultar estudiantes con préstamos del docente
router.get(
    "/mis-estudiantes",
    verificarToken,
    verificarCambioContrasena,
    verificarRol("Docente"),
    prestamosController.obtenerMisEstudiantes
);

// Registrar devolución de una laptop
router.patch(
    "/:id_prestamo/devolucion",
    verificarToken,
    verificarCambioContrasena,
    verificarRol("Docente"),
    prestamosController.registrarDevolucion
);

module.exports = router;
