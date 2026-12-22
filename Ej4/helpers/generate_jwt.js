import jwt from 'jsonwebtoken'
import dotenv from 'dotenv';
dotenv.config();

// Esto hace el JWT que identifica al usuario y su rol durante cuatro horas.
export const generarJWT_Roles = (uid = '', roles = []) => {
    let token = jwt.sign({ uid, roles }, process.env.SECRETORPRIVATEKEY, {
        expiresIn: '4h' 
      });
    return token;
}
