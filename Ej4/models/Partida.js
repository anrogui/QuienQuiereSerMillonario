import {DataTypes, Model} from 'sequelize';
import db from '../database/connection.js';

class Partida extends Model {}

Partida.init({
    id: {type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true},
    concursante: {type: DataTypes.STRING(100), allowNull: false},
    puntuacion: DataTypes.INTEGER,
    premio_acumulado: DataTypes.INTEGER,
    estado: DataTypes.ENUM('en_curso', 'finalizada')
}, {
    sequelize: db,
    tableName: 'partidas',
    modelName: 'Partida',
    timestamps: false
});

export default Partida;
