const baseMethods = require('./crud');

module.exports = (sequelize, DataTypes) => {
    const Patient = sequelize.define('Patient',   {
        id: {
            type: DataTypes.UUID,
            defaultValue: DataTypes.UUIDV4,
            primaryKey: true,
        },

        userId: {
            type: DataTypes.UUID,
            allowNull: false,
            unique: true,
        },

        name: {
            type: DataTypes.STRING(150),
            allowNull: false,
        },

        email: {
            type: DataTypes.STRING(255),
            allowNull: false,

            validate: {
                isEmail: true,
            },
        },

        phone: {
            type: DataTypes.STRING(30),
            allowNull: false,
        },

        createdAt: {
            type: DataTypes.DATE,
            allowNull: false,
        },

        updatedAt: {
            type: DataTypes.DATE,
            allowNull: false,
        },

        deletedAt: {
            type: DataTypes.DATE,
            allowNull: true,
        },
    },
    {
        sequelize,
        tableName: 'patients',
        timestamps: true,
        paranoid: true,
        underscored: true,
    });

    baseMethods(Patient);

    Patient.associate = (models) => {
        Patient.belongsTo(models.User, {
            as: 'user',
            foreignKey: {
                name: 'userId',
                allowNull: false
            }
        });
        Patient.hasMany(models.Appointment, {
            as: 'appointments',
            foreignKey: 'patientId'
        });
    };

    return Patient;
};