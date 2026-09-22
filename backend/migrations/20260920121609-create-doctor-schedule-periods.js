'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable(
      'doctor_schedule_periods',
      {
        id: {
          type: Sequelize.UUID,
          allowNull: false,
          primaryKey: true,
          defaultValue: Sequelize.UUIDV4,
        },

        doctor_schedule_id: {
          type: Sequelize.UUID,
          allowNull: false,

          references: {
            model: 'doctor_schedules',
            key: 'id',
          },

          onUpdate: 'CASCADE',
          onDelete: 'CASCADE',
        },

        start_time: {
          type: Sequelize.TIME,
          allowNull: false,
        },

        end_time: {
          type: Sequelize.TIME,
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
      }
    );

    await queryInterface.addIndex(
      'doctor_schedule_periods',
      ['doctor_schedule_id', 'start_time'],
      {
        name: 'idx_schedule_period_start',
      }
    );
  },

  async down(queryInterface) {
    await queryInterface.dropTable(
      'doctor_schedule_periods'
    );
  },
};