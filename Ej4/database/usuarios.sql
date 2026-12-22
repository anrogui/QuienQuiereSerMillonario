CREATE TABLE IF NOT EXISTS usuarios (
    dni VARCHAR(20) PRIMARY KEY,
    clave CHAR(97) NOT NULL,
    google_sub VARCHAR(255) CHARACTER SET ascii COLLATE ascii_bin UNIQUE,
    rol ENUM('administrador', 'concursante') NOT NULL DEFAULT 'concursante'
);
