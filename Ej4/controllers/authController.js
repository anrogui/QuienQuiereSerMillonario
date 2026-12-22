import {randomBytes} from 'node:crypto';
import {googleVerify} from '../helpers/google-verify.js';
import {response} from 'express';
import {Conexion} from '../database/Conexion.js';
import {generarJWT_Roles} from '../helpers/generate_jwt.js';
import {cifrarClave, comprobarClave} from '../helpers/claves.js';

const conx = new Conexion();

export const registro = async (req, res = response) => {
    const {dni, clave} = req.body ?? {};
    if (typeof dni !== 'string' || !/^[a-z0-9]{1,20}$/i.test(dni)
        || typeof clave !== 'string' || clave.length < 8 || clave.length > 128) {
        return res.status(400).json({msg: 'Usa un DNI alfanumérico de hasta 20 caracteres y una clave de 8 a 128 caracteres.'});
    }

    try {
        await conx.createUsuario(dni.toUpperCase(), await cifrarClave(clave), 'concursante');
        res.status(201).json({msg: 'Usuario registrado.'});
    } catch (error) {
        if (error.code === 'ER_DUP_ENTRY') return res.status(409).json({msg: 'Ese DNI ya está registrado.'});
        console.error(error);
        res.status(500).json({msg: 'No se ha podido registrar el usuario.'});
    }
};

export const login = async (req, res = response) => {
    const {dni, clave} = req.body ?? {};
    if (typeof dni !== 'string' || typeof clave !== 'string' || !dni.trim() || !clave || clave.length > 128) {
        return res.status(400).json({'msg':'DNI y clave obligatorios.'});
    }

    try {
        const [usuario] = await conx.getUsuarioRegistrado(dni.trim());
        if (!await comprobarClave(clave, usuario.clave)) {
            return res.status(401).json({'msg':'Login incorrecto.'});
        }

        const token = generarJWT_Roles(usuario.dni, [usuario.rol]);
        const usu = [{dni: usuario.dni, rol: usuario.rol}];
        res.status(200).json({usu, token});
    } catch (error) {
        if (error === 'NO_ROWS') {
            return res.status(401).json({'msg':'Login incorrecto.'});
        }
        console.error(error);
        res.status(500).json({'msg':'Error en el servidor.'});
    }
};

 
// Esto hace el registro en la primera entrada y abre la sesión con Google.
export const googleSignin = async (req, res = response) => {
    const {id_token: idToken} = req.body ?? {};
    if (!process.env.GOOGLE_CLIENT_ID) return res.status(503).json({msg: 'Google no está configurado.'});
    if (typeof idToken !== 'string' || !idToken) return res.status(400).json({msg: 'Falta id_token en la petición.'});

    let sub;
    try {
        sub = await googleVerify(idToken);
    } catch (error) {
        return res.status(401).json({msg: 'Token de Google no válido.'});
    }

    try {
        let usuario = await conx.getUsuarioGoogle(sub);
        if (!usuario) {
            const dni = 'G-' + randomBytes(9).toString('hex');
            try {
                await conx.createUsuarioGoogle(dni, sub);
            } catch (error) {
                if (error.code !== 'ER_DUP_ENTRY') throw error;
            }
            usuario = await conx.getUsuarioGoogle(sub);
            if (!usuario) throw new Error('No se pudo guardar la cuenta de Google.');
        }

        const token = generarJWT_Roles(usuario.dni, [usuario.rol]);
        res.json({usu: [usuario], token});
    } catch (error) {
        console.error(error.message);
        res.status(500).json({msg: 'No se ha podido iniciar sesión con Google.'});
    }
};

// Esto hace accesible el identificador público que usa el botón de Google.
export const configGoogle = (req, res) => {
    res.json({clientId: process.env.GOOGLE_CLIENT_ID || ''});
};
