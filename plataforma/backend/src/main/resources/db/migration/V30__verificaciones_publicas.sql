-- DRA-88 (E10): cada verificación del portal público, para contarlas en los indicadores.
-- No se guarda nada de quien consulta: ni su IP, ni el navegador, ni el código o el token que
-- escribió. El documento se guarda solo si se encontró, para contar por área y por tipo.
CREATE TABLE verificacion_publica (
    id            BIGSERIAL    PRIMARY KEY,
    realizada_en  TIMESTAMPTZ  NOT NULL,
    medio         VARCHAR(10)  NOT NULL CHECK (medio IN ('QR', 'CODIGO')),
    resultado     VARCHAR(15)  NOT NULL
                  CHECK (resultado IN ('VALIDO', 'ANULADO', 'VENCIDO', 'NO_VALIDO', 'NO_DISPONIBLE')),
    documento_id  BIGINT       REFERENCES documento (id) ON DELETE SET NULL,
    -- Un "No válido" nunca apunta a un documento: no se revela cuál se intentó.
    CONSTRAINT verificacion_no_valida_sin_documento
        CHECK (resultado <> 'NO_VALIDO' OR documento_id IS NULL)
);

CREATE INDEX verificacion_publica_fecha_idx ON verificacion_publica (realizada_en);
CREATE INDEX verificacion_publica_documento_idx ON verificacion_publica (documento_id);
