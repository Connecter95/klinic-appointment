'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable(
      'doctor_schedule_exceptions',
      {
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

        type: {
          type: Sequelize.ENUM(
            'LEAVE',
            'EMERGENCY'
          ),
          allowNull: false,
        },

        start_at: {
          type: Sequelize.DATE,
          allowNull: false,
        },

        end_at: {
          type: Sequelize.DATE,
          allowNull: false,
        },

        reason: {
          type: Sequelize.STRING(255),
          allowNull: true,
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
      'doctor_schedule_exceptions',
      ['doctor_id', 'start_at', 'end_at'],
      {
        name: 'idx_doctor_exception_period',
      }
    );
  },

  async down(queryInterface) {
    await queryInterface.dropTable(
      'doctor_schedule_exceptions'
    );
  },
};