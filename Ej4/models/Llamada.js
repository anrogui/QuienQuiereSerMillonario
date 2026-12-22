import mongoose from 'mongoose';

const llamadaSchema = new mongoose.Schema({
    _id: Number,
    concursante: String,
    ayudante: String,
    pregunta: String,
    inicio: Date,
    limite: Date,
    mensajes: [{_id: false, de: String, texto: String, fecha: Date}]
}, {bufferCommands: false});

export default mongoose.model('Llamada', llamadaSchema);
