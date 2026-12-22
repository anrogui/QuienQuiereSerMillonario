
// Esto hace que solo un administrador pueda crear preguntas.
export const esAdministrador = (req, res, next) => {
    if (!Array.isArray(req.roles) || !req.roles.includes('administrador')){
        return res.status(403).json({'msg':'No es posible el acceso como administrador.'})
    }
    next()
}

