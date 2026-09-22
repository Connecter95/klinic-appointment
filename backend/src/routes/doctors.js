const express = require('express');
const router = express.Router();
const controllers = require('../controllers/doctors');

router.get('/doctors', controllers.getAll);
router.get('/doctors/:id/available-slots', controllers.getAvailableSlots);
// router.post('/doctors', controllers.create);
router.get('/doctors/:id', controllers.getById);
// router.put('/doctors/:id', controllers.update);
// router.delete('/doctors/:id', controllers.delete);

module.exports = router;
