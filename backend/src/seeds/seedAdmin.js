require('dotenv').config();
const bcrypt = require('bcryptjs');
const mongoose = require('mongoose');
const User = require('../models/User');

async function run() {
  const email = String(process.env.ADMIN_EMAIL || '').trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD || '';
  const name = (process.env.ADMIN_NAME || 'Administrator').trim();

  if (!email || password.length < 8) {
    console.error('Set ADMIN_EMAIL and ADMIN_PASSWORD (at least 8 characters) in .env first.');
    process.exit(1);
  }

  await mongoose.connect(process.env.MONGO_URI);

  const existing = await User.findOne({ email });
  if (existing) {
    existing.role = 'admin';
    existing.adminRequest = 'none';
    await existing.save();
    console.log(`Existing user ${email} is now an admin (password unchanged).`);
  } else {
    await User.create({
      name,
      email,
      passwordHash: await bcrypt.hash(password, 10),
      role: 'admin',
      adminRequest: 'none',
    });
    console.log(`Admin ${email} created.`);
  }

  await mongoose.disconnect();
}

run().catch((err) => {
  console.error('Seeding admin failed:', err.message);
  process.exit(1);
});