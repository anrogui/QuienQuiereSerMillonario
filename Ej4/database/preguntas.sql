SET NAMES utf8mb4;

INSERT INTO preguntas
  (id, enunciado, respuesta_a, respuesta_b, respuesta_c, respuesta_d, respuesta_correcta, categoria, dificultad)
VALUES
  (1, '¿Cuál es el planeta más grande del sistema solar?', 'Tierra', 'Marte', 'Júpiter', 'Saturno', 'C', 'Ciencia', 1),
  (2, '¿En qué año llegó el ser humano a la Luna?', '1965', '1969', '1972', '1959', 'B', 'Historia', 1),
  (3, '¿Cuál es el río más largo de España?', 'Tajo', 'Ebro', 'Guadalquivir', 'Duero', 'A', 'Geografía', 1),
  (4, '¿Qué lenguaje de programación se ejecuta de forma nativa en el navegador?', 'Python', 'Java', 'C++', 'JavaScript', 'D', 'Tecnología', 1),
  (5, '¿Quién pintó El jardín de las delicias?', 'Velázquez', 'El Bosco', 'Goya', 'Murillo', 'B', 'Arte', 2),
  (6, '¿Cuál es el elemento químico con símbolo W?', 'Wolframio', 'Osmio', 'Talio', 'Bismuto', 'A', 'Ciencia', 2),
  (7, '¿Qué protocolo se utiliza principalmente para transferir páginas web de forma segura?', 'FTP', 'SMTP', 'HTTPS', 'SSH', 'C', 'Tecnología', 2),
  (8, '¿En qué país se encuentra la ciudad de Petra?', 'Egipto', 'Siria', 'Jordania', 'Líbano', 'C', 'Geografía', 2),
  (9, '¿En qué año cayó Constantinopla en manos del Imperio otomano?', '1492', '1453', '1398', '1517', 'B', 'Historia', 3),
  (10, '¿Cuál es la constante de Planck aproximada en J·s?', '6.626 × 10^-34', '9.81 × 10^-12', '3.141 × 10^-19', '1.602 × 10^-27', 'A', 'Ciencia', 3),
  (11, '¿Qué código de estado HTTP indica que el servidor es una tetera (broma del RFC 2324)?', '404', '503', '418', '429', 'C', 'Tecnología', 3),
  (12, '¿Quién escribió la novela Rayuela?', 'Gabriel García Márquez', 'Mario Vargas Llosa', 'Jorge Luis Borges', 'Julio Cortázar', 'D', 'Literatura', 3),
  (17, 'Si empieza a llover al salir a la calle, ¿qué objeto te protege de la lluvia?', 'Una linterna', 'Un reloj', 'Un peine', 'Un paraguas', 'D', 'Día a día', 1),
  (26, '¿Qué atajo se usa habitualmente para pegar texto en Windows?', 'Ctrl + X', 'Ctrl + Z', 'Ctrl + V', 'Ctrl + S', 'C', 'Informática básica', 1),
  (27, '¿Qué componente guarda temporalmente los datos que usan los programas abiertos?', 'Memoria RAM', 'Fuente de alimentación', 'Monitor', 'Tarjeta de sonido', 'A', 'Hardware', 1),
  (28, '¿Qué extensión identifica habitualmente un documento HTML?', '.mp3', '.xlsx', '.exe', '.html', 'D', 'Web', 1),
  (29, '¿Qué dispositivo se usa normalmente para conectar la red doméstica a Internet?', 'Teclado', 'Router', 'Escáner', 'Proyector', 'B', 'Redes', 1),
  (30, '¿Qué método HTTP se usa normalmente para consultar un recurso de una API?', 'GET', 'POST', 'DELETE', 'PATCH', 'A', 'Web', 2),
  (31, '¿Qué cláusula SQL permite ordenar los resultados de una consulta?', 'GROUP BY', 'HAVING', 'ORDER BY', 'DISTINCT', 'C', 'Bases de datos', 2),
  (32, 'En JavaScript, ¿qué tipo de dato devuelve typeof al aplicarlo a false?', 'number', 'boolean', 'object', 'string', 'B', 'Programación', 2),
  (33, '¿Qué servicio traduce un nombre de dominio a una dirección IP?', 'DHCP', 'FTP', 'SMTP', 'DNS', 'D', 'Redes', 2),
  (34, 'En una API REST, ¿qué código HTTP indica que se ha creado un recurso?', '200', '204', '201', '301', 'C', 'Web', 3),
  (35, '¿Qué método de JavaScript crea un nuevo array con los elementos que cumplen una condición?', 'map', 'filter', 'reduce', 'forEach', 'B', 'Programación', 3),
  (36, 'En SQL, ¿qué JOIN conserva todas las filas de la tabla de la izquierda aunque no tengan coincidencia a la derecha?', 'INNER JOIN', 'CROSS JOIN', 'RIGHT JOIN', 'LEFT JOIN', 'D', 'Bases de datos', 3),
  (37, '¿Qué instrucción revierte los cambios pendientes de una transacción SQL?', 'ROLLBACK', 'COMMIT', 'SELECT', 'GRANT', 'A', 'Bases de datos', 3);
