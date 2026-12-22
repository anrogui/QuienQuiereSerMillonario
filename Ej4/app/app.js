import 'dotenv/config';
import {Server} from './server.js';

const server = new Server();
await server.start();
