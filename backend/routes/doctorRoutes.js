const express = require('express');
const authGuard = require('../middleware/authGuard');
const authorize = require('../middleware/authorize');
const {
  getAllDoctors,
  getMyDoctorProfile,
  createDoctor,
  removeDoctor,
  toggleDoctorAvailability,
} = require('../controllers/doctorController');

const router = express.Router();

router.get('/', getAllDoctors);
router.get('/me', authGuard, authorize('doctor'), getMyDoctorProfile);
router.post('/', authGuard, authorize('admin'), createDoctor);
router.patch('/:id', authGuard, authorize('doctor', 'admin'), toggleDoctorAvailability);
router.delete('/:id', authGuard, authorize('admin'), removeDoctor);

module.exports = router;
