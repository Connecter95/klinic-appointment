const baseMethods = require('./crud');

module.exports = (sequelize, DataTypes) => {
    const DoctorScheduleException = sequelize.define('DoctorScheduleException', {
        id: {
            type: DataTypes.UUID,
            defaultValue: DataTypes.UUIDV4,
            primaryKey: true
        },
        doctorId: {
            type: DataTypes.UUID,
            allowNull: false
        },
        type: {
            type: DataTypes.ENUM('LEAVE', 'EMERGENCY'),
            allowNull: false
        },
        startAt: {
            type: DataTypes.DATE,
            allowNull: false
        },
        endAt: {
            type: DataTypes.DATE,
            allowNull: false
        },
        reason: {
            type: DataTypes.STRING(255),
            allowNull: true
        }
    }, {
        tableName: 'doctor_schedule_exceptions',
        timestamps: true,
        paranoid: true,
        underscored: true
    });

    baseMethods(DoctorScheduleException);

    DoctorScheduleException.associate = (models) => {
        DoctorScheduleException.belongsTo(models.Doctor, {
            as: 'doctor',
            foreignKey: {
                name: 'doctorId',
                allowNull: false
            }
        });
    };

    return DoctorScheduleException;
};
