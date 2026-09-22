const baseMethods = require('./crud');

module.exports = (sequelize, DataTypes) => {
    const DoctorSchedule = sequelize.define('DoctorSchedule', {
        id: {
            type: DataTypes.UUID,
            defaultValue: DataTypes.UUIDV4,
            primaryKey: true
        },
        doctorId: {
            type: DataTypes.UUID,
            allowNull: false
        },
        dayOfWeek: {
            type: DataTypes.TINYINT,
            allowNull: false,
            validate: {
                min: 0,
                max: 6
            }
        }
    }, {
        tableName: 'doctor_schedules',
        timestamps: true,
        paranoid: true,
        underscored: true
    });

    baseMethods(DoctorSchedule);

    DoctorSchedule.associate = (models) => {
        DoctorSchedule.belongsTo(models.Doctor, {
            as: 'doctor',
            foreignKey: {
                name: 'doctorId',
                allowNull: false
            }
        });
        DoctorSchedule.hasMany(models.DoctorSchedulePeriod, {
            as: 'periods',
            foreignKey: 'doctorScheduleId'
        });
    };

    return DoctorSchedule;
};
