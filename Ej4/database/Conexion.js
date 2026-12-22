import mysql from 'mysql2';
import kleur from 'kleur';
import {randomInt} from 'node:crypto';

const letras = ['A', 'B', 'C', 'D'];
const categoriasInformatica = ['Informática', 'Informática básica', 'Hardware', 'Redes', 'Web', 'Programación', 'Bases de datos'];
const camposComodin = {
    '50-50': 'comodin_50_50',
    publico: 'comodin_publico',
    'segunda-oportunidad': 'comodin_segunda_oportunidad'
};

class ErrorPartida extends Error {
    constructor(status, mensaje) {
        super(mensaje);
        this.status = status;
    }
}

class Conexion {

    constructor(options) {
        this.config = {
            host: process.env.DB_URL,
            user: process.env.DB_USER,
            password: process.env.DB_PASSWORD,
            database: process.env.DB_DATABASE,
            connectionLimit: process.env.DB_MAXCONNECTIONS,
            port: process.env.DB_PORT
        };
        try{
            this.pool = mysql.createPool(this.config)
            this.pool.getConnection((err, connection) => {
            if (err) {
                console.error(kleur.red().bold('❌ Error en la conexión de la bd: '), err);
            } else {
                console.log(kleur.blue().bold('🔵 Conexión con la BD establecida con éxito'));
                connection.release();
            }});
        } catch(error) {
            console.log(kleur.blue().bold('❌ Error en la conexión de la bd: '), error)
        }
        process.on('SIGINT', () => {
            this.pool.end((error) => {
                if (error) {
                    console.error(kleur.red().bold('Error al cerrar el pool:', error));
                    process.exit(1);
                }
                console.log(kleur.cyan().bold('✅ Conexiones con la BD cerradas correctamente.'));
                process.exit(0);
            });
        });
    }


    // Esto hace la consulta con los parámetros recibidos.
    query = ( sql, values ) => {
    return new Promise(( resolve, reject ) => {
        this.pool.query(sql, values, ( err, rows) => {
            if ( err ) {
                reject( err )
            } else {
                if (rows.length === 0) {
                    reject('NO_ROWS');
                } else {
                    resolve( rows )
                }
            }
            })
        })
    }

    getUsuarioRegistrado = async(dni) => {
        let resultado = [];
        try {
            resultado = await this.query('SELECT dni, clave, rol FROM usuarios WHERE dni = ?', [dni]);
        } catch (error) {
            throw error;
        }
        return resultado;
    }

    async getUsuarioGoogle(sub) {
        const [usuarios] = await this.pool.promise().query(
            'SELECT dni, rol FROM usuarios WHERE google_sub = ?', [sub]
        );
        return usuarios[0];
    }
    async createUsuarioGoogle(dni, sub) {
        await this.pool.promise().query(
            "INSERT INTO usuarios (dni, clave, rol, google_sub) VALUES (?, '', 'concursante', ?)", [dni, sub]
        );
    }

    async createUsuario(dni, clave, rol) {
        return this.query('INSERT INTO usuarios (dni, clave, rol) VALUES (?, ?, ?)', [dni, clave, rol]);
    }

    async getListaPartidas() {
        const [partidas] = await this.pool.promise().query('SELECT * FROM partidas');
        return partidas;
    }

    async getPartidaById(id) {
     let resultado = [];
     try {
        resultado = await this.query('SELECT * FROM partidas WHERE id = ?', [id]);
     } catch (error) {
        throw error;
     }
     return resultado;
    }
    
    async createPregunta(pregunta) {
        const sql = `INSERT INTO preguntas
            (enunciado, respuesta_a, respuesta_b, respuesta_c, respuesta_d, respuesta_correcta, categoria, dificultad)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?)`;
        const valores = [
            pregunta.enunciado,
            pregunta.respuesta_a,
            pregunta.respuesta_b,
            pregunta.respuesta_c,
            pregunta.respuesta_d,
            pregunta.respuesta_correcta,
            pregunta.categoria,
            pregunta.dificultad
        ];
        return this.query(sql, valores);
    }

    async createPartida(concursante, dni) {
        const [nivel] = await this.query('SELECT MIN(dificultad) AS dificultad FROM preguntas WHERE categoria IN (?)', [categoriasInformatica]);
        if (nivel.dificultad === null) {
            throw new ErrorPartida(409, 'Todavía no hay preguntas.');
        }

        const sql = 'INSERT INTO partidas (concursante, dni_usuario, dificultad_actual) VALUES (?, ?, ?)';
        return this.query(sql, [concursante, dni, nivel.dificultad]);
    }

    async updatePartida(id, dni, concursante) {
        return this.conPartida(id, dni, async (conexion) => {
            await conexion.query('UPDATE partidas SET concursante = ? WHERE id = ?', [concursante, id]);
            return {id, concursante};
        });
    }

    async getPreguntaAleatoria(conexion, idPartida, dificultad) {
        const sql = `SELECT * FROM preguntas 
                     WHERE dificultad = ? AND categoria IN (?) 
                     AND id NOT IN (SELECT id_pregunta FROM partida_preguntas WHERE id_partida = ?) 
                     ORDER BY RAND() LIMIT 1`;
        const [[pregunta]] = await conexion.query(sql, [dificultad, categoriasInformatica, idPartida]);
        return pregunta;
    }

    async registrarPreguntaEnPartida(conexion, idPartida, idPregunta) {
        await conexion.query('INSERT INTO partida_preguntas (id_partida, id_pregunta) VALUES (?, ?)', [idPartida, idPregunta]);
    }

    async getUltimaPreguntaSinResponder(conexion, idPartida) {
        const sql = `SELECT pp.id AS id_registro, pp.opciones_eliminadas, pp.respuesta_fallida, p.*
                     FROM partida_preguntas pp 
                     INNER JOIN preguntas p ON pp.id_pregunta = p.id 
                     WHERE pp.id_partida = ? AND pp.respondida = FALSE AND p.categoria IN (?) 
                     ORDER BY pp.id DESC LIMIT 1`;
        const [[pregunta]] = await conexion.query(sql, [idPartida, categoriasInformatica]);
        return pregunta;
    }

    async marcarPreguntaRespondida(conexion, idRegistro, acertada) {
        await conexion.query('UPDATE partida_preguntas SET respondida = TRUE, acertada = ? WHERE id = ?', [acertada, idRegistro]);
    }

    async conPartida(id, dni, accion) {
        const conexion = await this.pool.promise().getConnection();
        try {
            await conexion.beginTransaction();
            const [[partida]] = await conexion.query('SELECT * FROM partidas WHERE id = ? FOR UPDATE', [id]);
            if (!partida) throw new ErrorPartida(404, 'Partida no encontrada.');
            if (partida.dni_usuario !== dni) throw new ErrorPartida(403, 'La partida no pertenece a este usuario.');
            const resultado = await accion(conexion, partida);
            await conexion.commit();
            return resultado;
        } catch (error) {
            await conexion.rollback();
            throw error;
        } finally {
            conexion.release();
        }
    }

    comprobarPartidaEnCurso(partida) {
        if (partida.estado !== 'en_curso') throw new ErrorPartida(409, 'La partida ya ha finalizado.');
    }

    opcionesDisponibles(pregunta) {
        const eliminadas = pregunta.opciones_eliminadas ?? '';
        return letras.filter(letra => !eliminadas.includes(letra) && letra !== pregunta.respuesta_fallida);
    }

    async getPreguntaDePartida(id, dni) {
        return this.conPartida(id, dni, async (conexion, partida) => {
            this.comprobarPartidaEnCurso(partida);
            let pregunta = await this.getUltimaPreguntaSinResponder(conexion, id);
            if (!pregunta) {
                pregunta = await this.getPreguntaAleatoria(conexion, id, partida.dificultad_actual);
                if (!pregunta) throw new ErrorPartida(409, 'No hay preguntas disponibles para esta dificultad.');
                await this.registrarPreguntaEnPartida(conexion, id, pregunta.id);
            }
            const opciones = this.opcionesDisponibles(pregunta).map(letra => ({
                letra,
                texto: pregunta[`respuesta_${letra.toLowerCase()}`]
            }));
            return {id: pregunta.id, enunciado: pregunta.enunciado, categoria: pregunta.categoria, dificultad: pregunta.dificultad, opciones};
        });
    }

    async responderPregunta(id, dni, idPregunta, respuesta) {
        return this.conPartida(id, dni, async (conexion, partida) => {
            this.comprobarPartidaEnCurso(partida);
            const pregunta = await this.getUltimaPreguntaSinResponder(conexion, id);
            if (!pregunta || pregunta.id !== idPregunta) throw new ErrorPartida(409, 'La pregunta ya no está pendiente.');
            if (!this.opcionesDisponibles(pregunta).includes(respuesta)) throw new ErrorPartida(400, 'La opción no está disponible.');

            const acertada = respuesta === pregunta.respuesta_correcta;
            if (!acertada && partida.segunda_oportunidad_activa) {
                await conexion.query('UPDATE partida_preguntas SET respuesta_fallida = ? WHERE id = ?', [respuesta, pregunta.id_registro]);
                await conexion.query('UPDATE partidas SET segunda_oportunidad_activa = FALSE WHERE id = ?', [id]);
                return {acertada, segunda_oportunidad: true, estado: partida.estado};
            }

            await this.marcarPreguntaRespondida(conexion, pregunta.id_registro, acertada);
            let dificultad = partida.dificultad_actual;
            let puntuacion = partida.puntuacion ?? 0;
            let premio = partida.premio_acumulado ?? 0;
            let estado = 'finalizada';
            if (acertada) {
                puntuacion++;
                premio += dificultad * 100;
                const [[nivel]] = await conexion.query('SELECT MIN(dificultad) AS siguiente FROM preguntas WHERE dificultad > ? AND categoria IN (?)', [dificultad, categoriasInformatica]);
                if (nivel.siguiente !== null) {
                    dificultad = nivel.siguiente;
                    estado = 'en_curso';
                }
            }
            await conexion.query(`UPDATE partidas SET puntuacion = ?, premio_acumulado = ?, dificultad_actual = ?,
                estado = ?, segunda_oportunidad_activa = FALSE WHERE id = ?`, [puntuacion, premio, dificultad, estado, id]);
            return {acertada, puntuacion, premio_acumulado: premio, dificultad_actual: dificultad, estado};
        });
    }

    async usarComodin(id, dni, tipo) {
        if (!Object.hasOwn(camposComodin, tipo)) throw new ErrorPartida(400, 'Comodín desconocido.');
        const campo = camposComodin[tipo];
        return this.conPartida(id, dni, async (conexion, partida) => {
            this.comprobarPartidaEnCurso(partida);
            if (partida[campo]) throw new ErrorPartida(409, 'Este comodín ya se ha utilizado.');
            const pregunta = await this.getUltimaPreguntaSinResponder(conexion, id);
            if (!pregunta) throw new ErrorPartida(409, 'No hay una pregunta pendiente.');

            let resultado = {comodin: tipo};
            if (tipo === '50-50') {
                if (pregunta.respuesta_fallida) throw new ErrorPartida(409, 'El 50:50 se usa antes del primer intento.');
                const incorrectas = this.opcionesDisponibles(pregunta).filter(letra => letra !== pregunta.respuesta_correcta);
                const primera = incorrectas.splice(randomInt(incorrectas.length), 1)[0];
                const eliminadas = [primera, incorrectas[randomInt(incorrectas.length)]];
                await conexion.query('UPDATE partida_preguntas SET opciones_eliminadas = ? WHERE id = ?', [eliminadas.join(''), pregunta.id_registro]);
                resultado = {comodin: tipo, eliminadas};
            } else if (tipo === 'publico') {
                const opciones = this.opcionesDisponibles(pregunta);
                const correcta = pregunta.respuesta_correcta;
                const ventaja = Math.max(0, 6 - pregunta.dificultad) * 5;
                const porcentajes = opciones.map(letra => ({letra, porcentaje: 0}));
                for (let voto = 0; voto < 100; voto++) {
                    const indice = randomInt(opciones.length + 2);
                    const letra = indice >= opciones.length || randomInt(100) < ventaja
                        ? correcta : opciones[indice];
                    porcentajes.find(opcion => opcion.letra === letra).porcentaje++;
                }
                resultado = {comodin: tipo, porcentajes};
            } else {
                await conexion.query('UPDATE partidas SET segunda_oportunidad_activa = TRUE WHERE id = ?', [id]);
            }
            await conexion.query('UPDATE partidas SET ?? = TRUE WHERE id = ?', [campo, id]);
            return resultado;
        });
    }

    async finalizarPartida(id, dni) {
        return this.conPartida(id, dni, async (conexion, partida) => {
            this.comprobarPartidaEnCurso(partida);
            await conexion.query("UPDATE partidas SET estado = 'finalizada', segunda_oportunidad_activa = FALSE WHERE id = ?", [id]);
            return {estado: 'finalizada', puntuacion: partida.puntuacion, premio_acumulado: partida.premio_acumulado};
        });
    }

    async conLlamada(id, dni, accion) {
        return this.conPartida(id, dni, async (conexion, partida) => {
            this.comprobarPartidaEnCurso(partida);
            const pregunta = await this.getUltimaPreguntaSinResponder(conexion, id);
            if (!pregunta) throw new ErrorPartida(409, 'No hay una pregunta pendiente.');
            return accion(pregunta.enunciado);
        });
    }

    async getRankingUsuarios() {
        const [ranking] = await this.pool.promise().query(
            `SELECT nombre.concursante, SUM(p.premio_acumulado) AS premio_acumulado, SUM(p.puntuacion) AS puntuacion
             FROM partidas p
             INNER JOIN (SELECT MAX(id) AS id, dni_usuario FROM partidas
                         WHERE estado = 'finalizada' AND dni_usuario IS NOT NULL GROUP BY dni_usuario) ultima
                 ON p.dni_usuario = ultima.dni_usuario
             INNER JOIN partidas nombre ON nombre.id = ultima.id
             WHERE p.estado = 'finalizada'
             GROUP BY p.dni_usuario, nombre.concursante
             ORDER BY premio_acumulado DESC, puntuacion DESC`
        );
        return ranking;
    }

    async getPremios() {
        const [[premios]] = await this.pool.promise().query(
            "SELECT COALESCE(SUM(premio_acumulado), 0) AS total FROM partidas WHERE estado = 'finalizada'"
        );
        return premios;
    }

    // Esto hace el resumen de las partidas terminadas de un concursante.
    async getEstadisticas(dni) {
        const [[partidas]] = await this.pool.promise().query(
            'SELECT COUNT(*) AS partidas, COALESCE(SUM(premio_acumulado), 0) AS premio_acumulado FROM partidas WHERE dni_usuario = ? AND estado = ?',
            [dni, 'finalizada']
        );
        const [preguntas] = await this.pool.promise().query(
            `SELECT q.enunciado, q.categoria, pp.acertada
             FROM partida_preguntas pp JOIN preguntas q ON q.id = pp.id_pregunta
             JOIN partidas p ON p.id = pp.id_partida
             WHERE p.dni_usuario = ? AND p.estado = 'finalizada' AND pp.respondida = TRUE ORDER BY pp.id DESC`, [dni]
        );
        const aciertos = preguntas.filter(pregunta => pregunta.acertada).length;
        return {
            ...partidas, respondidas: preguntas.length, aciertos,
            porcentaje_acierto: preguntas.length ? Math.round(aciertos * 100 / preguntas.length) : 0,
            preguntas_falladas: preguntas.filter(pregunta => !pregunta.acertada)
        };
    }

    async getRanking() {
        const [ranking] = await this.pool.promise().query('SELECT id, concursante, puntuacion, premio_acumulado, estado FROM partidas ORDER BY premio_acumulado DESC, puntuacion DESC');
        return ranking;
    }


}

export {Conexion}
