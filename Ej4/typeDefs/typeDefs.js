import {gql} from 'graphql-tag';

const typeDefs = gql`
    type Concursante {
        concursante: String!
        puntuacion: Float
        premio_acumulado: Float
    }

    type Premios {
        total: Float!
    }

    type PreguntaFallada {
        enunciado: String!
        categoria: String!
    }

    type Estadisticas {
        partidas: Int!
        premio_acumulado: Float!
        respondidas: Int!
        aciertos: Int!
        porcentaje_acierto: Int!
        preguntas_falladas: [PreguntaFallada!]!
    }

    type Query {
        rankingUsuarios: [Concursante!]!
        premios: Premios!
        misEstadisticas: Estadisticas
    }
`;

export default typeDefs;
