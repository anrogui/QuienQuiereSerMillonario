import express from 'express';
import cors from 'cors';
import {router as userRoutes} from '../routes/userRoutes.js';
import kleur from 'kleur';
import {router as authRoutes} from '../routes/authRoutes.js';
import {createServer} from 'node:http';
import {fileURLToPath} from 'node:url';
import {Server as SocketServer} from 'socket.io';
import mongoose from 'mongoose';
import {socketController, validarSocket} from '../controllers/websocket-controller.js';


class Server {
    constructor() {
        this.app = express();
        this.server = createServer(this.app);
        this.io = new SocketServer(this.server, {transports: ['websocket']});
        this.defaultPath = '/api';
        this.authPath = '/api/auth';        this.middlewares();        this.routes();
        this.sockets();
        
    }

    // Esto hace la carga de los middlewares y del cliente.
    middlewares() {        this.app.use(cors());        this.app.use(express.json());
        this.app.use(express.static(fileURLToPath(new URL('../public/', import.meta.url))));
    }

    // Esto hace el montaje de las rutas bajo /api.
    routes(){
        this.app.use(this.authPath, authRoutes);
        this.app.use(this.defaultPath, userRoutes);
    
    }

    // Esto hace la conexión de Socket.IO y MongoDB.
    sockets() {
        this.io.use(validarSocket);
        this.io.on('connection', socket => socketController(socket, this.io));
        mongoose.connect(process.env.MONGO_URL || 'mongodb://127.0.0.1:27017/ej4', {
            serverSelectionTimeoutMS: 5000
        }).catch(() => console.error('MongoDB no disponible para el comodín de la llamada.'));
    }    listen() {
        this.server.listen(process.env.PORT, () => {
            console.log(kleur.green().bold(`🟢 Servidor escuchando en: ${process.env.PORT}`));
        })
    }
}

export {Server}
