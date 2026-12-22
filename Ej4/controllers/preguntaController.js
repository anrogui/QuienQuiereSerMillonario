import {Conexion} from '../database/Conexion.js';

class PreguntaController {
    constructor() {
        this.conexion = new Conexion();
    }

    // Esto hace la validación y el alta de una pregunta.
    async createPregunta(req, res) {
        const pregunta = req.body;
        try {
            const resultado = await this.conexion.createPregunta(pregunta);
            res.status(201).json({id: resultado.insertId});
        } catch (error) {
            console.error(error);
            res.status(500).json({msg: 'No se ha podido crear la pregunta.'});
        }
    }

}

export default new PreguntaController();
