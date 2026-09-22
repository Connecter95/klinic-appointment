'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable(
      'appointments',
      {
        id: {
          type: Sequelize.UUID,
          allowNull: false,
          primaryKey: true,
          defaultValue: Sequelize.UUIDV4,
        },

        patient_id: {
          type: Sequelize.UUID,
          allowNull: false,

          references: {
            model: 'patients',
            key: 'id',
          },

          onUpdate: 'CASCADE',
          onDelete: 'RESTRICT',
        },

        doctor_id: {
          type: Sequelize.UUID,
          allowNull: true,

          references: {
            model: 'doctors',
            key: 'id',
          },

          onUpdate: 'CASCADE',
          onDelete: 'RESTRICT',
        },

        requested_start_at: {
          type: Sequelize.DATE,
          allowNull: false,
        },

        requested_end_at: {
          type: Sequelize.DATE,
          allowNull: false,
        },

        start_at: {
          type: Sequelize.DATE,
          allowNull: true,
        },

        end_at: {
          type: Sequelize.DATE,
          allowNull: true,
        },

        status: {
          type: Sequelize.ENUM(
            'pending',
            'approved',
            'rejected',
            'cancelled',
            'completed'
          ),
          allowNull: false,
          defaultValue: 'pending',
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
      'appointments',
      ['patient_id', 'requested_start_at'],
      {
        name: 'idx_appointment_patient_request',
      }
    );

    await queryInterface.addIndex(
      'appointments',
      ['doctor_id', 'start_at'],
      {
        name: 'idx_appointment_doctor_start',
      }
    );

    await queryInterface.addIndex(
      'appointments',
      ['status'],
      {
        name: 'idx_appointment_status',
      }
    );
  },

  async down(queryInterface) {
    await queryInterface.dropTable(
      'appointments'
    );
  },
};