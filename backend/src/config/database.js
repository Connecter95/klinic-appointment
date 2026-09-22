require('dotenv').config();

const baseConfig = {
    username: process.env.DB_USER,
    password: process.env.DB_PASSWORD || null,
    database: process.env.DB_NAME,
    host: process.env.DB_HOST,
    port: Number(process.env.DB_PORT || 3306),
    dialect: 'mysql'
};

module.exports = {
    development: baseConfig,
    test: {
        ...baseConfig,
        database: process.env.DB_TEST_NAME || `${process.env.DB_NAME}_test`
    },
    production: baseConfig
};
