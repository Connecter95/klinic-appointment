const baseMethods = require('./crud');

module.exports = (sequelize, DataTypes) => {
    const User = sequelize.define('User', {
        id: {
            type: DataTypes.UUID,
            defaultValue: DataTypes.UUIDV4,
            primaryKey: true
        },
        name: {
            type: DataTypes.STRING(100),
            allowNull: false
        },
        email: {
            type: DataTypes.STRING(255),
            allowNull: false,
            unique: true,
            validate: {
                isEmail: true
            }
        },
        passwordHash: {
            type: DataTypes.STRING(255),
            allowNull: false
        },
        role: {
            type: DataTypes.ENUM('patient', 'receptionist'),
            allowNull: false
        }
    }, {
        tableName: 'users',
        timestamps: true,
        paranoid: true,
        underscored: true,
        defaultScope: {
            attributes: {
                exclude: ['passwordHash']
            }
        },
        scopes: {
            withPasswordHash: {
                attributes: {
                    include: ['passwordHash']
                }
            }
        }
    });

    baseMethods(User);

    User.associate = (models) => {
        User.hasOne(models.Patient, {
            as: 'patient',
            foreignKey: {
                name: 'userId',
                allowNull: false
            }
        });
    };

    return User;
};
