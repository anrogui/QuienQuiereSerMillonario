import {GraphQLError} from 'graphql';
import controlador from '../controllers/partidaController.js';
import {verificarJWT} from '../middlewares/validarJWT.js';

const resolvers = {
    Query: {
        rankingUsuarios: () => controlador.conexion.getRankingUsuarios(),
        premios: () => controlador.conexion.getPremios(),
        misEstadisticas: (_, args, {req}) => {
            let uid;
            try {
                ({uid} = verificarJWT(req.header('x-token')));
            } catch {
                throw new GraphQLError('Token no valido.', {extensions: {code: 'UNAUTHENTICATED'}});
            }
            return controlador.conexion.getEstadisticas(uid);
        }
    }
};

export default resolvers;
