import 'dotenv/config';
import {createInterface} from 'node:readline';
import {Conexion} from './Conexion.js';
import {cifrarClave} from '../helpers/claves.js';

const dni = process.argv[2]?.toUpperCase();
if (!dni || !/^[A-Z0-9]{1,20}$/.test(dni) || process.stdin.isTTY) {
    console.error('Indica el DNI y pasa la clave por la entrada estándar.');
    process.exit(1);
}

const entrada = createInterface({input: process.stdin});
const {value: clave} = await entrada[Symbol.asyncIterator]().next();
entrada.close();
if (!clave || clave.length < 8 || clave.length > 128) {
    console.error('La clave debe tener de 8 a 128 caracteres.');
    process.exit(1);
}

const conexion = new Conexion();
try {
    await conexion.createUsuario(dni, await cifrarClave(clave), 'administrador');
    console.log('Administrador creado.');
} catch (error) {
    console.error(error.code === 'ER_DUP_ENTRY' ? 'Ese DNI ya está registrado.' : 'No se ha podido crear el administrador.');
    process.exitCode = 1;
} finally {
    await conexion.pool.promise().end();
}
