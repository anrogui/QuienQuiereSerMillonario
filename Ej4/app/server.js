import express from 'express';
import {ApolloServer} from '@apollo/server';
import {expressMiddleware} from '@as-integrations/express5';
import typeDefs from '../typeDefs/typeDefs.js';
import resolvers from '../resolvers/resolvers.js';
import {createClient} from '@redis/client';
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
        this.graphQLPath = '/graphql';
        this.serverGraphQL = new ApolloServer({typeDefs, resolvers});
        this.authPath = '/api/auth';        this.middlewares();        this.routes();
        this.sockets();
        this.conectarRedis();
        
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
    // Esto hace la conexion opcional con Redis para guardar el ranking.
    async conectarRedis() {
        if (!process.env.REDIS_URL) return;
        try {
            const redisClient = createClient({
                url: process.env.REDIS_URL,
                disableOfflineQueue: true,
                socket: {connectTimeout: 1500, reconnectStrategy: false}
            });
            redisClient.on('error', error => console.error('Redis:', error.message));
            await redisClient.connect();
            this.app.locals.redisClient = redisClient;
        } catch (error) {
            console.error('No se pudo conectar a Redis:', error.message);
        }
    }

    sockets() {
        this.io.use(validarSocket);
        this.io.on('connection', socket => socketController(socket, this.io));
        mongoose.connect(process.env.MONGO_URL || 'mongodb://127.0.0.1:27017/ej4', {
            serverSelectionTimeoutMS: 5000
        }).catch(() => console.error('MongoDB no disponible para el comodín de la llamada.'));
    }    // Esto hace que Apollo comparta el servidor HTTP con Express.
    async start() {
        await this.serverGraphQL.start();
        this.applyGraphQLMiddleware();
        this.listen();
    }

    applyGraphQLMiddleware() {
        this.app.use(this.graphQLPath, expressMiddleware(this.serverGraphQL, {
            context: async ({req}) => ({req})
        }));
    }

    listen() {
        this.server.listen(process.env.PORT, () => {
            console.log(kleur.green().bold(`🟢 Servidor escuchando en: ${process.env.PORT}`));
        })
    }
}

export {Server}
