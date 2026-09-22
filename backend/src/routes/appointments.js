const express = require('express');
const router = express.Router();
const controllers = require('../controllers/appointments');

router.get('/appointments', controllers.getAll);
router.post('/appointments', controllers.create);
router.patch('/appointments/:id/assign', controllers.assign);
router.patch('/appointments/:id/confirm', controllers.confirm);
// router.get('/appointments/:id', controllers.getById);
// router.put('/appointments/:id', controllers.update);
// router.delete('/appointments/:id', controllers.delete);

module.exports = router;
