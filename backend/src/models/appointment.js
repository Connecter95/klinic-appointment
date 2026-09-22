const baseMethods = require('./crud');

module.exports = (sequelize, DataTypes) => {
    const Appointment = sequelize.define('Appointment', {
        id: {
            type: DataTypes.UUID,
            defaultValue: DataTypes.UUIDV4,
            primaryKey: true
        },
        patientId: {
            type: DataTypes.UUID,
            allowNull: false
        },
        doctorId: {
            type: DataTypes.UUID,
            allowNull: true
        },
        requestedStartAt: {
            type: DataTypes.DATE,
            allowNull: false
        },
        requestedEndAt: {
            type: DataTypes.DATE,
            allowNull: false
        },
        startAt: {
            type: DataTypes.DATE,
            allowNull: true
        },
        endAt: {
            type: DataTypes.DATE,
            allowNull: true
        },
        status: {
            type: DataTypes.ENUM(
                'pending',
                'approved',
                'rejected',
                'cancelled',
                'completed'
            ),
            allowNull: false,
            defaultValue: 'pending'
        }
    }, {
        tableName: 'appointments',
        timestamps: true,
        paranoid: true,
        underscored: true
    });

    baseMethods(Appointment);

    Appointment.associate = (models) => {
        Appointment.belongsTo(models.Patient, {
            as: 'patient',
            foreignKey: {
                name: 'patientId',
                allowNull: false
            }
        });
        Appointment.belongsTo(models.Doctor, {
            as: 'doctor',
            foreignKey: 'doctorId'
        });
    };

    return Appointment;
};
