require('dotenv').config();
const bcrypt = require('bcrypt');
const mongoose = require('mongoose');
const connectDB = require('./config/db');
const Doctor = require('./models/Doctor');
const User = require('./models/User');

const SEED_DOCTORS = [
  {
    name: 'Dr. Ananya Sharma',
    specialization: 'Cardiology',
    consultationFee: 1200,
    isAvailable: true,
    accountEmail: 'doctor@medislot.com',
    accountPhone: '9876543210',
  },
  {
    name: 'Dr. Vikram Mehta',
    specialization: 'Dermatology',
    consultationFee: 800,
    isAvailable: true,
    accountEmail: 'vikram@medislot.com',
    accountPhone: '9876543211',
  },
  {
    name: 'Dr. Priya Nair',
    specialization: 'Orthopedics',
    consultationFee: 1000,
    isAvailable: true,
  },
  {
    name: 'Dr. Rajesh Kulkarni',
    specialization: 'Neurology',
    consultationFee: 1500,
    isAvailable: false,
  },
];

const SEED_ADMIN_ACCOUNT = {
  name: 'Clinic Admin',
  email: 'admin@medislot.com',
  phone: '9000000001',
  role: 'admin',
};

const SEED_PATIENT_ACCOUNT = {
  name: 'Rohan Verma',
  email: 'patient@medislot.com',
  phone: '9123456789',
  role: 'patient',
};

const seedDatabase = async () => {
  try {
    await connectDB();

    const demoPassword = process.env.SEED_DEFAULT_PASSWORD || 'MediSlot123!';
    const hashedPassword = await bcrypt.hash(demoPassword, 10);

    for (const docData of SEED_DOCTORS) {
      let linkedUserId = null;

      if (docData.accountEmail) {
        const doctorUser = await User.findOneAndUpdate(
          { email: docData.accountEmail },
          {
            $set: {
              name: docData.name,
              email: docData.accountEmail,
              phone: docData.accountPhone,
              role: 'doctor',
              password: hashedPassword,
            },
          },
          { upsert: true, new: true, runValidators: true }
        );
        linkedUserId = doctorUser._id;
      }

      await Doctor.findOneAndUpdate(
        { name: docData.name, specialization: docData.specialization },
        {
          $set: {
            name: docData.name,
            specialization: docData.specialization,
            consultationFee: docData.consultationFee,
            isAvailable: docData.isAvailable,
            ...(linkedUserId ? { userId: linkedUserId } : {}),
          },
        },
        { upsert: true, new: true, runValidators: true }
      );
    }

    await User.findOneAndUpdate(
      { email: SEED_ADMIN_ACCOUNT.email },
      { $set: { ...SEED_ADMIN_ACCOUNT, password: hashedPassword } },
      { upsert: true, new: true, runValidators: true }
    );

    await User.findOneAndUpdate(
      { email: SEED_PATIENT_ACCOUNT.email },
      { $set: { ...SEED_PATIENT_ACCOUNT, password: hashedPassword } },
      { upsert: true, new: true, runValidators: true }
    );

    console.log('Seed completed successfully:');
    console.log(`- Doctors seeded: ${SEED_DOCTORS.length} (including 1 unavailable)`);
    console.log('- Test doctor account 1: doctor@medislot.com (Dr. Ananya Sharma)');
    console.log('- Test doctor account 2: vikram@medislot.com (Dr. Vikram Mehta)');
    console.log(`- Test admin account: ${SEED_ADMIN_ACCOUNT.email}`);
    console.log(`- Test patient account: ${SEED_PATIENT_ACCOUNT.email}`);
  } catch (err) {
    console.error('Seed failed:', err.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
};

seedDatabase();
