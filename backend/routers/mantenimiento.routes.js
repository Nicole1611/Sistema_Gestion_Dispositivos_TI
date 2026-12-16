
const express = require("express");
const router = express.Router();

const mantenimientoController = require("../controllers/mantenimiento.controller");
const { verificarToken } = require("../middlewares/auth.middleware");

router.get(
    "/laptops-disponibles",
    verificarToken,
    mantenimientoController.obtenerLaptopsParaMantenimiento
);

router.get(
    "/",
    verificarToken,
    mantenimientoController.obtenerTodosLosMantenimientos
);

router.post(
    "/",
    verificarToken,
    mantenimientoController.registrarMantenimiento
);

router.put(
    "/:id/finalizar",
    verificarToken,
    mantenimientoController.finalizarMantenimiento
);

module.exports = router;
