import {validationResult} from 'express-validator';

// Esto hace que la ruta devuelva los errores antes de llamar al controlador.
export const validarCampos = (req, res, next) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
        return res.status(400).json({errors: errors.array().map(({path, msg}) => ({path, msg}))});
    }
    next();
};
