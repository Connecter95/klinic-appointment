const baseMethods = require('./crud');

module.exports = (sequelize, DataTypes) => {
    const DoctorSchedulePeriod = sequelize.define('DoctorSchedulePeriod', {
        id: {
            type: DataTypes.UUID,
            defaultValue: DataTypes.UUIDV4,
            primaryKey: true
        },
        doctorScheduleId: {
            type: DataTypes.UUID,
            allowNull: false
        },
        startTime: {
            type: DataTypes.TIME,
            allowNull: false
        },
        endTime: {
            type: DataTypes.TIME,
            allowNull: false
        }
    }, {
        tableName: 'doctor_schedule_periods',
        timestamps: true,
        paranoid: true,
        underscored: true
    });

    baseMethods(DoctorSchedulePeriod);

    DoctorSchedulePeriod.associate = (models) => {
        DoctorSchedulePeriod.belongsTo(models.DoctorSchedule, {
            as: 'schedule',
            foreignKey: {
                name: 'doctorScheduleId',
                allowNull: false
            }
        });
    };

    return DoctorSchedulePeriod;
};
