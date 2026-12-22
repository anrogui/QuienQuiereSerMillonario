import {randomBytes, scrypt, timingSafeEqual} from 'node:crypto';
import {promisify} from 'node:util';

const scryptAsync = promisify(scrypt);

export async function cifrarClave(clave) {
    const sal = randomBytes(16).toString('hex');
    const hash = await scryptAsync(clave, sal, 32);
    return `${sal}:${hash.toString('hex')}`;
}

export async function comprobarClave(clave, guardada) {
    if (!/^[a-f0-9]{32}:[a-f0-9]{64}$/.test(guardada)) return false;
    const [sal, hash] = guardada.split(':');
    const claveGuardada = Buffer.from(hash, 'hex');
    const claveRecibida = await scryptAsync(clave, sal, claveGuardada.length);
    return timingSafeEqual(claveGuardada, claveRecibida);
}
