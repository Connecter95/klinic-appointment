const express = require('express');
const router = express.Router();
const controllers = require('../controllers/appointments');
const {requireAuth, requireRole} = require('../middlewares/auth');

router.get('/appointments', requireAuth, controllers.getAll);
router.get('/schedule', requireAuth, requireRole('receptionist'), controllers.getSchedule);
router.post('/appointments', requireAuth, requireRole('patient'), controllers.create);
router.patch('/appointments/:id/assign', requireAuth, requireRole('receptionist'), controllers.assign);
router.patch('/appointments/:id/confirm', requireAuth, requireRole('patient'), controllers.confirm);
// router.get('/appointments/:id', controllers.getById);
// router.put('/appointments/:id', controllers.update);
// router.delete('/appointments/:id', controllers.delete);

module.exports = router;
