const bcrypt = require('bcrypt');
const NodeCache = require('node-cache');
const Doctor = require('../models/Doctor');
const User = require('../models/User');

const DOCTORS_CACHE_KEY = 'doctors:all';
const doctorCache = new NodeCache({ stdTTL: 60 });
const SALT_ROUNDS = 10;

const getAllDoctors = async (_req, res, next) => {
  try {
    const cachedDoctors = doctorCache.get(DOCTORS_CACHE_KEY);
    if (cachedDoctors !== undefined) {
      res.set('X-Cache', 'HIT');
      return res.status(200).json({
        success: true,
        doctors: cachedDoctors,
      });
    }

    const doctors = await Doctor.find().sort({ name: 1 }).lean();
    doctorCache.set(DOCTORS_CACHE_KEY, doctors);
    res.set('X-Cache', 'MISS');

    return res.status(200).json({
      success: true,
      doctors,
    });
  } catch (err) {
    return next(err);
  }
};

const getMyDoctorProfile = async (req, res, next) => {
  try {
    const doctor = await Doctor.findOne({ userId: req.user.id });
    if (!doctor) {
      return res.status(404).json({
        success: false,
        message: 'Doctor profile not found for this account',
      });
    }

    return res.status(200).json({
      success: true,
      doctor,
    });
  } catch (err) {
    return next(err);
  }
};

const toggleDoctorAvailability = async (req, res, next) => {
  try {
    const doctor = await Doctor.findById(req.params.id);
    if (!doctor) {
      return res.status(404).json({
        success: false,
        message: 'Doctor not found',
      });
    }

    if (
      req.user.role === 'doctor' &&
      (!doctor.userId || doctor.userId.toString() !== req.user.id)
    ) {
      return res.status(403).json({
        success: false,
        message: 'Forbidden: you can only update your own availability',
      });
    }

    doctor.isAvailable = !doctor.isAvailable;
    await doctor.save();

    doctorCache.del(DOCTORS_CACHE_KEY);

    return res.status(200).json({
      success: true,
      doctor,
    });
  } catch (err) {
    return next(err);
  }
};

const createDoctor = async (req, res, next) => {
  let createdUser = null;

  try {
    const { name, specialization, consultationFee, email, password } = req.body || {};

    if (!name || !specialization || consultationFee === undefined || !email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Name, speciality, fee, email, and password are required',
      });
    }

    if (typeof password !== 'string' || password.length < 6) {
      return res.status(400).json({
        success: false,
        message: 'Password must be at least 6 characters long',
      });
    }

    const numericFee = Number(consultationFee);
    if (Number.isNaN(numericFee) || numericFee < 100 || numericFee > 5000) {
      return res.status(400).json({
        success: false,
        message: 'Consultation fee must be between 100 and 5000',
      });
    }

    const normalizedEmail = String(email).toLowerCase().trim();
    const existingUser = await User.findOne({ email: normalizedEmail });
    if (existingUser) {
      return res.status(409).json({
        success: false,
        message: 'A user with this email already exists',
      });
    }

    const hashedPassword = await bcrypt.hash(password, SALT_ROUNDS);
    createdUser = await User.create({
      name: String(name).trim(),
      email: normalizedEmail,
      password: hashedPassword,
      role: 'doctor',
    });

    const doctor = await Doctor.create({
      name: String(name).trim(),
      specialization: String(specialization).trim(),
      consultationFee: numericFee,
      isAvailable: true,
      userId: createdUser._id,
    });

    doctorCache.del(DOCTORS_CACHE_KEY);

    return res.status(201).json({
      success: true,
      doctor,
    });
  } catch (err) {
    if (createdUser) {
      await User.findByIdAndDelete(createdUser._id).catch(() => {});
    }
    return next(err);
  }
};

const removeDoctor = async (req, res, next) => {
  try {
    const doctor = await Doctor.findById(req.params.id);
    if (!doctor) {
      return res.status(404).json({
        success: false,
        message: 'Doctor not found',
      });
    }

    if (doctor.userId) {
      await User.findByIdAndDelete(doctor.userId);
    }

    await Doctor.findByIdAndDelete(doctor._id);
    doctorCache.del(DOCTORS_CACHE_KEY);

    return res.status(200).json({
      success: true,
      message: 'Doctor removed successfully',
      deletedId: doctor._id,
    });
  } catch (err) {
    return next(err);
  }
};

module.exports = {
  getAllDoctors,
  getMyDoctorProfile,
  createDoctor,
  removeDoctor,
  toggleDoctorAvailability,
};
