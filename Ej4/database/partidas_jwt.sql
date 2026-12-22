ALTER TABLE partidas ADD COLUMN dni_usuario VARCHAR(20) NULL;

ALTER TABLE partida_preguntas
    ADD COLUMN opciones_eliminadas CHAR(2) NULL,
    ADD COLUMN respuesta_fallida CHAR(1) NULL;
