const express = require("express");

const conexion = require("../db");
const { verificarToken, verificarRol } = require("../middleware/auth");

const router = express.Router();
const verificarVecino = verificarRol("vecino");

router.post("/", verificarToken, verificarVecino, async (req, res) => {
    const asunto = typeof req.body.asunto === "string" ? req.body.asunto.trim() : "";
    const mensaje = typeof req.body.mensaje === "string" ? req.body.mensaje.trim() : "";

    if (asunto.length < 5 || asunto.length > 100 || mensaje.length < 20 || mensaje.length > 1000) {
        return res.status(400).json({
            ok: false,
            mensaje: "El asunto debe tener 5–100 caracteres y el mensaje 20–1000 caracteres"
        });
    }

    let connection;
    let transactionStarted = false;
    try {
        connection = await conexion.getConnection();
        await connection.beginTransaction();
        transactionStarted = true;

        const [administradores] = await connection.query(
            `SELECT id_usuario
             FROM usuarios
             WHERE rol = 'administrador'`
        );
        if (administradores.length === 0) {
            throw new Error("No hay administradores para recibir la consulta de contacto");
        }

        const [usuarios] = await connection.query(
            `SELECT nombre, apellido, email
             FROM usuarios
             WHERE id_usuario = ?`,
            [req.usuario.id_usuario]
        );
        if (usuarios.length === 0) {
            throw new Error("No se encontró el usuario que envía la consulta");
        }

        const [consultaCreada] = await connection.query(
            `INSERT INTO contacto (id_usuario, asunto, mensaje)
             VALUES (?, ?, ?)`,
            [req.usuario.id_usuario, asunto, mensaje]
        );

        const usuario = usuarios[0];
        const nombreCompleto = `${usuario.nombre} ${usuario.apellido}`.trim();
        const mensajeNotificacion =
            `Nueva consulta de contacto de ${nombreCompleto} (${usuario.email}).\n` +
            `Asunto: ${asunto}\n\n${mensaje}`;
        const valoresNotificacion = administradores
            .map(() => "(?, NULL, ?, 'contacto', ?)")
            .join(", ");
        const parametrosNotificacion = administradores.flatMap((administrador) => [
            administrador.id_usuario,
            consultaCreada.insertId,
            mensajeNotificacion
        ]);

        await connection.query(
            `INSERT INTO notificaciones
                (id_usuario, id_reporte, id_contacto, tipo, mensaje)
             VALUES ${valoresNotificacion}`,
            parametrosNotificacion
        );
        await connection.commit();
        transactionStarted = false;

        return res.status(201).json({
            ok: true,
            mensaje: "Tu consulta fue enviada correctamente"
        });
    } catch (error) {
        console.error(error);
        if (connection && transactionStarted) {
            try {
                await connection.rollback();
            } catch (rollbackError) {
                console.error("No se pudo revertir la consulta de contacto.", rollbackError);
            }
        }
        return res.status(500).json({
            ok: false,
            mensaje: "No se pudo enviar tu consulta"
        });
    } finally {
        if (connection) connection.release();
    }
});

module.exports = router;
