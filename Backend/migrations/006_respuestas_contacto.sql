ALTER TABLE notificaciones
    ADD COLUMN id_contacto INT NULL AFTER id_reporte,
    ADD INDEX idx_notificaciones_contacto (id_contacto),
    ADD CONSTRAINT fk_notificaciones_contacto
        FOREIGN KEY (id_contacto)
        REFERENCES contacto (id_contacto)
        ON DELETE CASCADE;

CREATE TABLE IF NOT EXISTS respuestas_contacto (
    id_respuesta INT NOT NULL AUTO_INCREMENT,
    id_contacto INT NOT NULL,
    id_administrador INT NOT NULL,
    mensaje TEXT NOT NULL,
    fecha_respuesta DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id_respuesta),
    KEY idx_respuestas_contacto_contacto (id_contacto),
    KEY idx_respuestas_contacto_administrador (id_administrador),
    CONSTRAINT fk_respuestas_contacto_contacto
        FOREIGN KEY (id_contacto)
        REFERENCES contacto (id_contacto)
        ON DELETE CASCADE,
    CONSTRAINT fk_respuestas_contacto_administrador
        FOREIGN KEY (id_administrador)
        REFERENCES usuarios (id_usuario)
        ON DELETE CASCADE
) ENGINE=InnoDB;

UPDATE notificaciones n
INNER JOIN contacto c
    ON n.mensaje = CONCAT(
        'Nueva consulta de contacto de ',
        (SELECT CONCAT(u.nombre, ' ', u.apellido) FROM usuarios u WHERE u.id_usuario = c.id_usuario),
        ' (',
        (SELECT u.email FROM usuarios u WHERE u.id_usuario = c.id_usuario),
        ').\nAsunto: ',
        c.asunto,
        '\n\n',
        c.mensaje
    )
SET n.id_contacto = c.id_contacto
WHERE n.tipo = 'contacto'
  AND n.id_contacto IS NULL
  AND n.id_reporte IS NULL;

INSERT INTO notificaciones (id_usuario, id_reporte, id_contacto, tipo, mensaje)
SELECT
    a.id_usuario,
    NULL,
    c.id_contacto,
    'contacto',
    CONCAT(
        'Nueva consulta de contacto de ',
        CONCAT(u.nombre, ' ', u.apellido),
        ' (',
        u.email,
        ').\nAsunto: ',
        c.asunto,
        '\n\n',
        c.mensaje
    )
FROM contacto c
INNER JOIN usuarios u ON u.id_usuario = c.id_usuario
CROSS JOIN usuarios a
WHERE a.rol = 'administrador'
  AND NOT EXISTS (
      SELECT 1
      FROM notificaciones n
      WHERE n.id_usuario = a.id_usuario
        AND n.id_contacto = c.id_contacto
        AND n.tipo = 'contacto'
  );
