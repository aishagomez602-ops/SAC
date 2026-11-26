ALTER TABLE notificaciones
    MODIFY COLUMN tipo VARCHAR(50) NOT NULL,
    MODIFY COLUMN mensaje TEXT NOT NULL;

SET @tipo_id_reporte = (
    SELECT COLUMN_TYPE
    FROM INFORMATION_SCHEMA.COLUMNS
    WHERE TABLE_SCHEMA = DATABASE()
      AND TABLE_NAME = 'notificaciones'
      AND COLUMN_NAME = 'id_reporte'
);

SET @sql_id_reporte_nullable = CONCAT(
    'ALTER TABLE notificaciones MODIFY COLUMN id_reporte ',
    @tipo_id_reporte,
    ' NULL'
);

PREPARE statement_id_reporte_nullable FROM @sql_id_reporte_nullable;
EXECUTE statement_id_reporte_nullable;
DEALLOCATE PREPARE statement_id_reporte_nullable;
