import {Conexion} from '../database/Conexion.js';

function responderError(res, error) {
    if (error === 'NO_ROWS') return res.status(404).json({msg: 'Partida no encontrada.'});
    if (error.status) return res.status(error.status).json({msg: error.message});
    console.error(error);
    return res.status(500).json({msg: 'Error en el servidor.'});
}

class PartidaController {
    constructor() {
        this.conexion = new Conexion();
    }

    async getListaPartidas(req, res) {
        try {
            const partidas = await this.conexion.getListaPartidas();
            res.json(partidas.map(({dni_usuario, ...partida}) => partida));
        } catch (error) {
            responderError(res, error);
        }
    }

    async getPartidaById(req, res) {
        try {
            const partidas = await this.conexion.getPartidaById(req.params.id);
            res.json(partidas.map(({dni_usuario, ...partida}) => partida));
        } catch (error) {
            responderError(res, error);
        }
    }

    async createPartida(req, res) {
        const {concursante} = req.body;
        try {
            const partida = await this.conexion.createPartida(concursante, req.dniToken);
            res.json(partida);
        } catch (error) {
            responderError(res, error);
        }
    }
    
    async updatePartida(req, res) {
        const {concursante} = req.body;
        try {
            const partida = await this.conexion.updatePartida(req.params.id, req.dniToken, concursante);
            res.json(partida);
        } catch (error) {
            responderError(res, error);
        }
    }
    async getRanking(req, res) {
        try {
            const ranking = await this.conexion.getRanking();
            res.json(ranking);
        } catch (error) {
            responderError(res, error);
        }
    }

    async getPregunta(req, res) {
        try {
            const pregunta = await this.conexion.getPreguntaDePartida(req.params.id, req.dniToken);
            res.set('Cache-Control', 'no-store').json(pregunta);
        } catch (error) {
            responderError(res, error);
        }
    }

    async getRankingUsuarios(req, res) {
        try {
            res.json(await this.conexion.getRankingUsuarios());
        } catch (error) {
            responderError(res, error);
        }
    }

    async getPremios(req, res) {
        try {
            res.json(await this.conexion.getPremios());
        } catch (error) {
            responderError(res, error);
        }
    }

    async getEstadisticas(req, res) {
        try {
            res.json(await this.conexion.getEstadisticas(req.dniToken));
        } catch (error) {
            responderError(res, error);
        }
    }

    async responderPregunta(req, res) {
        const {id_pregunta, respuesta} = req.body ?? {};
        try {
            const resultado = await this.conexion.responderPregunta(req.params.id, req.dniToken, id_pregunta, respuesta);
            res.json(resultado);
        } catch (error) {
            responderError(res, error);
        }
    }

    async usarComodin(req, res) {
        try {
            const resultado = await this.conexion.usarComodin(req.params.id, req.dniToken, req.params.tipo);
            res.json(resultado);
        } catch (error) {
            responderError(res, error);
        }
    }

    async finalizarPartida(req, res) {
        try {
            const partida = await this.conexion.finalizarPartida(req.params.id, req.dniToken);
            res.json(partida);
        } catch (error) {
            responderError(res, error);
        }
    }
    
    

    



}

export default new PartidaController();
