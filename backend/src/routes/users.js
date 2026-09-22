const express = require('express');
const router = express.Router();
const controllers = require('../controllers/users');

router.get('/users', controllers.getAll);

// router.post('/users', controllers.create); 

router.get('/users/:id', controllers.getById); 

// router.put('/users/:id', controllers.update);

// router.delete('/users/:id', controllers.delete);

module.exports = router;
