
const express = require('express');
const cors = require('cors');
const { poolPromise } = require('./config/db');

const usuariosRoutes = require('./routers/usuariosRoutes');
const docentesRoutes = require('./routers/docentesRoutes');
const estudiantesRoutes = require('./routers/estudiantesRoutes');

const app = express();
const PORT = process.env.PORT || 3000;

// Configuración de middleware
app.use(cors());
app.use(express.json());

// Archivos estáticos del frontend original
app.use(express.static('frontend'));

// Rutas de usuarios
app.use('/api/usuarios', usuariosRoutes);

// Rutas de docentes
app.use('/api/docentes', docentesRoutes);

// Rutas de estudiantes
app.use('/api/estudiantes', estudiantesRoutes);

// Ruta para comprobar el estado del servidor
app.get('/api/estado', (req, res) => {
    res.json({
        mensaje: 'Servidor funcionando correctamente',
        sistema: 'Gestión de Dispositivos TI'
    });
});

// Iniciar servidor
async function iniciarServidor() {
    try {
        await poolPromise;

        app.listen(PORT, () => {
            console.log(`Servidor iniciado en http://localhost:${PORT}`);
        });
    } catch (error) {
        console.error('No se pudo iniciar el servidor:', error.message);
        process.exit(1);
    }
}

iniciarServidor();
