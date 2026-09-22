'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('doctor_schedules', {
      id: {
        type: Sequelize.UUID,
        allowNull: false,
        primaryKey: true,
        defaultValue: Sequelize.UUIDV4,
      },

      doctor_id: {
        type: Sequelize.UUID,
        allowNull: false,

        references: {
          model: 'doctors',
          key: 'id',
        },

        onUpdate: 'CASCADE',
        onDelete: 'CASCADE',
      },

      day_of_week: {
        type: Sequelize.TINYINT,
        allowNull: false,
      },

      created_at: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.literal('CURRENT_TIMESTAMP'),
      },

      updated_at: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.literal(
          'CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP'
        ),
      },

      deleted_at: {
        type: Sequelize.DATE,
        allowNull: true,
      },
    });

    await queryInterface.addIndex(
      'doctor_schedules',
      ['doctor_id', 'day_of_week'],
      {
        unique: true,
        name: 'uq_doctor_schedule_day',
      }
    );
  },

  async down(queryInterface) {
    await queryInterface.dropTable('doctor_schedules');
  },
};