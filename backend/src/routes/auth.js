const express = require('express');
const controllers = require('../controllers/auth');

const router = express.Router();

router.post('/auth/login', controllers.login);

module.exports = router;
