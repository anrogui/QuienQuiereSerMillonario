CREATE TABLE IF NOT EXISTS usuarios (
    dni VARCHAR(20) PRIMARY KEY,
    clave CHAR(97) NOT NULL,
    google_sub VARCHAR(255) CHARACTER SET ascii COLLATE ascii_bin UNIQUE,
    rol ENUM('administrador', 'concursante') NOT NULL DEFAULT 'concursante'
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS preguntas (
    id INT AUTO_INCREMENT PRIMARY KEY,
    enunciado VARCHAR(255) NOT NULL,
    respuesta_a VARCHAR(150) NOT NULL,
    respuesta_b VARCHAR(150) NOT NULL,
    respuesta_c VARCHAR(150) NOT NULL,
    respuesta_d VARCHAR(150) NOT NULL,
    respuesta_correcta ENUM('A', 'B', 'C', 'D') NOT NULL,
    categoria VARCHAR(100) NOT NULL,
    dificultad INT NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS partidas (
    id INT AUTO_INCREMENT PRIMARY KEY,
    concursante VARCHAR(100) NOT NULL,
    puntuacion INT DEFAULT 0,
    premio_acumulado INT DEFAULT 0,
    dificultad_actual INT DEFAULT 1,
    estado ENUM('en_curso', 'finalizada') DEFAULT 'en_curso',
    comodin_50_50 BOOLEAN DEFAULT FALSE,
    comodin_publico BOOLEAN DEFAULT FALSE,
    comodin_segunda_oportunidad BOOLEAN DEFAULT FALSE,
    segunda_oportunidad_activa BOOLEAN DEFAULT FALSE,
    fecha_inicio DATETIME DEFAULT CURRENT_TIMESTAMP,
    dni_usuario VARCHAR(20)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS partida_preguntas (
    id INT AUTO_INCREMENT PRIMARY KEY,
    id_partida INT NOT NULL,
    id_pregunta INT NOT NULL,
    respondida BOOLEAN DEFAULT FALSE,
    acertada BOOLEAN,
    opciones_eliminadas CHAR(2),
    respuesta_fallida CHAR(1),
    FOREIGN KEY (id_partida) REFERENCES partidas(id) ON DELETE CASCADE,
    FOREIGN KEY (id_pregunta) REFERENCES preguntas(id) ON DELETE CASCADE,
    UNIQUE (id_partida, id_pregunta)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
