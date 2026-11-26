const express = require("express");

const conexion = require("../db");
const { verificarToken, verificarRol } =
    require("../middleware/auth");

const router = express.Router();
const verificarUsuarioNotificaciones = verificarRol("vecino", "administrador");


// Obtener notificaciones
router.get("/", verificarToken, verificarUsuarioNotificaciones, async (req, res) => {

    try {
        const filtroConsultasContacto =
            req.usuario.rol === "administrador" ? "AND tipo = 'contacto'" : "";

        const [notificaciones] =
            await conexion.query(
                `SELECT *
                 FROM notificaciones
                 WHERE id_usuario = ? ${filtroConsultasContacto}
                 ORDER BY fecha_notificacion DESC`,
                [req.usuario.id_usuario]
            );

        res.json({
            ok: true,
            notificaciones
        });

    } catch (error) {

        console.error(error);

        res.status(500).json({
            ok: false,
            mensaje:
                "No se pudieron obtener las notificaciones"
        });
    }
});


// Marcar todas como leídas
router.put("/leer", verificarToken, verificarUsuarioNotificaciones, async (req, res) => {

    try {
        const filtroConsultasContacto =
            req.usuario.rol === "administrador" ? "AND tipo = 'contacto'" : "";

        await conexion.query(
            `UPDATE notificaciones
             SET leida = TRUE
             WHERE id_usuario = ? ${filtroConsultasContacto}`,
            [req.usuario.id_usuario]
        );

        res.json({
            ok: true,
            mensaje:
                "Notificaciones marcadas como leídas"
        });

    } catch (error) {

        console.error(error);

        res.status(500).json({
            ok: false,
            mensaje:
                "No se pudieron actualizar"
        });
    }
});


module.exports = router;