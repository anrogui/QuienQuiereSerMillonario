import {randomInt} from 'node:crypto';
import mongoose from 'mongoose';
import {verificarJWT} from '../middlewares/validarJWT.js';
import partidaController from './partidaController.js';
import Llamada from '../models/Llamada.js';

const llamadas = new Map();
const reservados = new Set();

export function validarSocket(socket, next) {
    try {
        const {uid, exp} = verificarJWT(socket.handshake.auth.token);
        socket.data.dni = uid;
        const desconectar = setTimeout(() => socket.disconnect(true), Math.max(0, exp * 1000 - Date.now()));
        socket.once('disconnect', () => clearTimeout(desconectar));
        next();
    } catch {
        next(new Error('Token no válido.'));
    }
}

function cerrarLlamada(io, llamada) {
    clearTimeout(llamada.temporizador);
    io.to(llamada.sala).emit('llamada-finalizada');
    io.in(llamada.sala).socketsLeave(llamada.sala);
    for (const id of llamada.sockets) llamadas.delete(id);
}

export const socketController = (socket, io) => {
    socket.on('solicitar-llamada', async (idPartida, responder) => {
        if (typeof responder !== 'function') return;
        if (!Number.isSafeInteger(idPartida) || idPartida < 1) return responder({msg: 'Partida inválida.'});
        if (mongoose.connection.readyState !== 1) return responder({msg: 'El servicio de chat no está disponible.'});
        if (llamadas.has(socket.id) || reservados.has(socket.id)) return responder({msg: 'Ya tienes una llamada.'});

        const disponibles = [...io.sockets.sockets.values()].filter(cliente =>
            cliente.data.dni !== socket.data.dni && !llamadas.has(cliente.id) && !reservados.has(cliente.id)
        );
        if (!disponibles.length) return responder({msg: 'No hay otro usuario disponible.'});

        const ayudante = disponibles[randomInt(disponibles.length)];
        reservados.add(socket.id);
        reservados.add(ayudante.id);
        try {
            const datos = await partidaController.conexion.conLlamada(idPartida, socket.data.dni, async pregunta => {
                if (!socket.connected || !ayudante.connected) throw new Error('Un participante se ha desconectado.');
                const inicio = Date.now();
                const limite = inicio + 30000;
                await Llamada.create({
                    _id: idPartida, concursante: socket.data.dni, ayudante: ayudante.data.dni, pregunta, inicio, limite
                });
                return {pregunta, limite};
            });
            if (!socket.connected || !ayudante.connected || Date.now() >= datos.limite) {
                return responder({msg: 'La llamada terminó antes de poder abrirse.'});
            }

            const sala = `llamada-${idPartida}`;
            socket.join(sala);
            ayudante.join(sala);
            const llamada = {idPartida, sala, limite: datos.limite, sockets: [socket.id, ayudante.id]};
            for (const id of llamada.sockets) llamadas.set(id, llamada);
            llamada.temporizador = setTimeout(() => cerrarLlamada(io, llamada), datos.limite - Date.now());
            io.to(sala).emit('llamada-iniciada', datos);
            responder({ok: true});
        } catch (error) {
            if (error.code === 11000) return responder({msg: 'El comodín de la llamada ya se ha utilizado.'});
            if (error.status) return responder({msg: error.message});
            responder({msg: 'No se ha podido iniciar la llamada.'});
        } finally {
            reservados.delete(socket.id);
            reservados.delete(ayudante.id);
        }
    });

    socket.on('mensaje-llamada', async (mensaje, responder) => {
        if (typeof responder !== 'function') return;
        const llamada = llamadas.get(socket.id);
        const texto = typeof mensaje === 'string' ? mensaje.trim() : '';
        const fecha = new Date();
        if (!llamada || fecha.getTime() >= llamada.limite) return responder({msg: 'La llamada ya terminó.'});
        if (!texto || texto.length > 300) return responder({msg: 'Escribe un mensaje de hasta 300 caracteres.'});

        try {
            const de = socket.id === llamada.sockets[0] ? 'Concursante' : 'Ayudante';
            await Llamada.updateOne({_id: llamada.idPartida}, {$push: {mensajes: {de, texto, fecha}}});
            if (llamadas.get(socket.id) === llamada && Date.now() < llamada.limite) {
                io.to(llamada.sala).emit('mensaje-llamada', {de, texto});
            }
            responder({ok: true});
        } catch {
            responder({msg: 'No se ha podido guardar el mensaje.'});
        }
    });

    socket.on('disconnect', () => {
        const llamada = llamadas.get(socket.id);
        if (llamada) cerrarLlamada(io, llamada);
    });
};
