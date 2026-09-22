const express = require('express');
const router = express.Router();
const controllers = require('../controllers/appointments');

router.get('/appointments', controllers.getAll);
router.post('/appointments', controllers.create);
// router.get('/appointments/:id', controllers.getById);
// router.put('/appointments/:id', controllers.update);
// router.delete('/appointments/:id', controllers.delete);

module.exports = router;
