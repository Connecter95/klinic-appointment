const express = require('express');
const cookieParser = require('cookie-parser');
const logger = require('morgan');
const cors = require('cors');
const swaggerUi = require('swagger-ui-express');
const {dev: corsSettings} = require('./config/cors');
const openapi = require('./config/openapi');
const db = require('./models');
const routes = require('./routes');
const errorHandler = require('./middlewares/handleError');
const errors = require('./errors');

const app = express();
//db.sequelize.sync({'alter': true});

app.use(cors(corsSettings));
app.use(logger('dev'));
app.use(express.json());
app.use(cookieParser());

app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(openapi));
app.use(routes); 
app.use((req, res, next) => next(errors.routeNotFound())); //If the request has got here, it found no suitable router
app.use(errorHandler);

module.exports = app;
