import {Router} from 'express';
import {body} from 'express-validator';
import {validarCampos} from '../middlewares/validar-campos.js';
import controlador from '../controllers/partidaController.js';

import preguntaController from '../controllers/preguntaController.js';
import {validarJWT} from '../middlewares/validarJWT.js';
import {esAdministrador} from '../middlewares/validarRoles.js';

const router = Router();

const texto = (campo, maximo) => body(campo).isString().withMessage('Revisa el campo ' + campo + '.').bail().trim()
    .isLength({min: 1, max: maximo}).withMessage('Revisa el campo ' + campo + '.');

router.post('/preguntas', [
    validarJWT,
    esAdministrador,
    texto('enunciado', 255),
    texto('respuesta_a', 150),
    texto('respuesta_b', 150),
    texto('respuesta_c', 150),
    texto('respuesta_d', 150),
    texto('categoria', 100),
    body('respuesta_correcta').custom(letra => ['A', 'B', 'C', 'D'].includes(letra)).withMessage('Indica la respuesta correcta de A a D.'),
    body('dificultad').custom(valor => Number.isInteger(valor) && valor >= 1 && valor <= 100)
        .withMessage('Indica una dificultad de 1 a 100.'),
    validarCampos
], preguntaController.createPregunta.bind(preguntaController));

router.get('/partidas', controlador.getListaPartidas.bind(controlador));
router.get('/partidas/:id', controlador.getPartidaById.bind(controlador));
router.post('/partidas', [validarJWT, texto('concursante', 100), validarCampos], controlador.createPartida.bind(controlador));
router.put('/partidas/:id', [
    validarJWT,
    texto('concursante', 100),
    body().custom(datos => Object.keys(datos || {}).every(campo => campo === 'concursante'))
        .withMessage('Solo se puede cambiar el nombre del concursante.'),
    validarCampos
], controlador.updatePartida.bind(controlador));
router.get('/partidas/:id/pregunta', validarJWT, controlador.getPregunta.bind(controlador));
router.post('/partidas/:id/respuesta', [
    validarJWT,
    body('id_pregunta').custom(id => Number.isSafeInteger(id) && id > 0).withMessage('Indica el ID de la pregunta.'),
    body('respuesta').custom(letra => ['A', 'B', 'C', 'D'].includes(letra)).withMessage('Indica una respuesta de A a D.'),
    validarCampos
], controlador.responderPregunta.bind(controlador));
router.post('/partidas/:id/comodines/:tipo', validarJWT, controlador.usarComodin.bind(controlador));
router.post('/partidas/:id/finalizar', validarJWT, controlador.finalizarPartida.bind(controlador));
router.get('/ranking', controlador.getRanking.bind(controlador));
router.get('/ranking/usuarios', controlador.getRankingUsuarios.bind(controlador));
router.get('/premios', controlador.getPremios.bind(controlador));
router.get('/estadisticas', validarJWT, controlador.getEstadisticas.bind(controlador));



export {router};
