-- DRA-87 (E10): la pantalla de indicadores de gestión y tiempos, solo para el Director y el
-- Administrador.
INSERT INTO permiso (codigo, descripcion) VALUES
    ('INDICADORES_VER', 'Ver los indicadores de gestión, tiempos y verificaciones (DRA-87)');

INSERT INTO rol_permiso (rol_id, permiso_id)
SELECT r.id, p.id FROM rol r JOIN permiso p ON p.codigo = 'INDICADORES_VER'
WHERE r.codigo IN ('DIRECTOR', 'ADMINISTRADOR');

-- Los tiempos de corrección y la calidad buscan eventos por tipo y fecha.
CREATE INDEX documento_historial_evento_idx ON documento_historial (evento, realizado_en);
