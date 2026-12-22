import jwt from 'jsonwebtoken';

export const verificarJWT = token => {
    const {uid, roles, exp} = jwt.verify(token, process.env.SECRETORPRIVATEKEY);
    if (typeof uid !== 'string' || !uid || uid.length > 20) throw new Error('Token no válido.');
    return {uid, roles, exp};
};

// Esto hace la comprobación del JWT antes de entrar en una ruta protegida.
export const validarJWT = (req , res , next) => {
    const token = req.header('x-token')

    if (!token){
        return res.status(401).json({'msg':'No hay token en la petición.'})
    }

    try {
        
        const {uid, roles} = verificarJWT(token);
        req.dniToken = uid
        req.roles = roles
        next()
        
    }catch(error){
        res.status(401).json({'msg':'Token no válido.'})
    }
}

