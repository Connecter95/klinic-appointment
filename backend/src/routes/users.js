const express = require('express');
const router = express.Router();
const controllers = require('../controllers/users');
const {requireAuth, requireRole} = require('../middlewares/auth');

router.get('/users', requireAuth, requireRole('receptionist'), controllers.getAll);

// router.post('/users', controllers.create); 

router.get('/users/:id', requireAuth, requireRole('receptionist'), controllers.getById);

// router.put('/users/:id', controllers.update);

// router.delete('/users/:id', controllers.delete);

module.exports = router;
