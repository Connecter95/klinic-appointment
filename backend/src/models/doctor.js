const baseMethods = require('./crud');

module.exports = (sequelize, DataTypes) => {
    const Doctor = sequelize.define('Doctor', {
        id: {
            type: DataTypes.UUID,
            defaultValue: DataTypes.UUIDV4,
            primaryKey: true
        },
        name: {
            type: DataTypes.STRING(150),
            allowNull: false,
            validate: {
                notEmpty: true
            }
        },
        specialization: {
            type: DataTypes.STRING(100),
            allowNull: false,
            validate: {
                notEmpty: true
            }
        },
        consultationMinutes: {
            type: DataTypes.INTEGER,
            allowNull: false,
            validate: {
                isIn: [[15, 30]]
            }
        }
    }, {
        tableName: 'doctors',
        timestamps: true,
        paranoid: true,
        underscored: true
    });

    baseMethods(Doctor);

    Doctor.associate = (models) => {
        Doctor.hasMany(models.DoctorSchedule, {
            as: 'schedules',
            foreignKey: 'doctorId'
        });
        Doctor.hasMany(models.DoctorScheduleException, {
            as: 'scheduleExceptions',
            foreignKey: 'doctorId'
        });
        Doctor.hasMany(models.Appointment, {
            as: 'appointments',
            foreignKey: 'doctorId'
        });
    };

    return Doctor;
};
