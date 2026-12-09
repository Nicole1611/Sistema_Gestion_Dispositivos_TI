
const express = require("express");
const router = express.Router();

const {
    listarPaos,
    registrarPao,
    actualizarPao,
    finalizarPao
} = require("../controllers/paos.controller");

const { verificarToken } = require("../middlewares/auth.middleware");
const { verificarRol } = require("../middlewares/verificarRol");

// Todas las rutas requieren autenticación y rol Administrador
router.use(verificarToken);
router.use(verificarRol("Administrador"));

// Consultar períodos académicos
router.get("/", listarPaos);

// Registrar un período académico
router.post("/", registrarPao);

// Actualizar un período académico
router.put("/:id", actualizarPao);

// Finalizar un período académico
router.patch("/:id/finalizar", finalizarPao);

module.exports = router;
