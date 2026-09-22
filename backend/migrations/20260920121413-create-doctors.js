'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('doctors', {
      id: {
        type: Sequelize.UUID,
        allowNull: false,
        primaryKey: true,
        defaultValue: Sequelize.UUIDV4,
      },

      name: {
        type: Sequelize.STRING(150),
        allowNull: false,
      },

      specialization: {
        type: Sequelize.STRING(100),
        allowNull: false,
      },

      consultation_minutes: {
        type: Sequelize.INTEGER,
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

    await queryInterface.addConstraint('doctors', {
      fields: ['consultation_minutes'],
      type: 'check',
      name: 'chk_doctor_consultation_minutes',
      where: {
        consultation_minutes: {
          [Sequelize.Op.in]: [15, 30],
        },
      },
    });
  },

  async down(queryInterface) {
    await queryInterface.dropTable('doctors');
  },
};