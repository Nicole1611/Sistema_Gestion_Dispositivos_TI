
const mantenimientoService = require("../services/mantenimiento.service");

function esAdministradorOTecnico(req) {
    const roles = req.usuario?.roles || [];
    return roles.includes("Administrador") || roles.includes("Tecnico");
}

async function obtenerLaptopsParaMantenimiento(req, res) {
    try {
        if (!esAdministradorOTecnico(req)) {
            return res.status(403).json({ mensaje: "No tiene permisos para consultar esta información." });
        }

        const datos = await mantenimientoService.obtenerLaptopsParaMantenimiento();
        return res.status(200).json({ datos });
    } catch (error) {
        return res.status(500).json({ mensaje: error.message });
    }
}

async function obtenerTodosLosMantenimientos(req, res) {
    try {
        if (!esAdministradorOTecnico(req)) {
            return res.status(403).json({ mensaje: "No tiene permisos para consultar esta información." });
        }

        const datos = await mantenimientoService.obtenerTodosLosMantenimientos();
        return res.status(200).json({ datos });
    } catch (error) {
        return res.status(500).json({ mensaje: error.message });
    }
}

async function registrarMantenimiento(req, res) {
    try {
        if (!esAdministradorOTecnico(req)) {
            return res.status(403).json({ mensaje: "Solo el administrador o técnico puede registrar mantenimientos." });
        }

        const resultado = await mantenimientoService.registrarMantenimiento(
            req.body,
            req.usuario.id_usuario
        );

        return res.status(201).json(resultado);
    } catch (error) {
        return res.status(400).json({ mensaje: error.message });
    }
}

async function finalizarMantenimiento(req, res) {
    try {
        if (!esAdministradorOTecnico(req)) {
            return res.status(403).json({ mensaje: "Solo el administrador o técnico puede finalizar mantenimientos." });
        }

        const resultado = await mantenimientoService.finalizarMantenimiento(
            Number(req.params.id),
            req.body
        );

        return res.status(200).json(resultado);
    } catch (error) {
        return res.status(400).json({ mensaje: error.message });
    }
}

module.exports = {
    obtenerLaptopsParaMantenimiento,
    obtenerTodosLosMantenimientos,
    registrarMantenimiento,
    finalizarMantenimiento
};
