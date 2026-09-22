const express = require('express');
const router = express.Router();
const controllers = require('../controllers/doctors');
const {requireAuth} = require('../middlewares/auth');

router.get('/doctors', requireAuth, controllers.getAll);
router.get('/doctors/:id/available-slots', requireAuth, controllers.getAvailableSlots);
// router.post('/doctors', controllers.create);
router.get('/doctors/:id', requireAuth, controllers.getById);
// router.put('/doctors/:id', controllers.update);
// router.delete('/doctors/:id', controllers.delete);

module.exports = router;
