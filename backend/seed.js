const dns = require('dns');
dns.setServers(['8.8.8.8', '8.8.4.4']);
require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const User = require('./models/UserModel');
const Item = require('./models/ItemModel');

const seedSaiTrack = async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    await User.deleteMany();
    await Item.deleteMany();

    const pw = await bcrypt.hash('sai2026', 10);

    const warden = await User.create({
      name: 'Admin',
      email: 'warden@saiuniversity.edu.in',
      password: pw,
      role: 'admin'
    });

    const student = await User.create({
      name: 'phani',
      email: 'phanikumar.j1996@gmail.com',
      password: pw,
      role: 'student'
    });

    const items = [
      { title: 'Sony WH-1000XM4 Headphones', type: 'Lost', category: 'Electronics', description: 'Matte silver over-ear headphones in hard case', location: 'Central Library', date: '2026-11-18', reportedBy: student._id },
      { title: 'SanDisk 64GB USB-C Drive', type: 'Found', category: 'Electronics', description: 'Black dual-drive with blue lanyard loop', location: 'Tech Lab Wing', date: '2026-11-19', reportedBy: warden._id },
      { title: 'Student Smart Access Card', type: 'Found', category: 'Documents', description: 'B.Tech Data Science batch RFID badge', location: 'Main Reception', date: '2026-11-20', reportedBy: warden._id },
      { title: 'Kindle Paperwhite E-Reader', type: 'Lost', category: 'Electronics', description: 'Dark green magnetic flip cover', location: 'Dining Hall', date: '2026-11-21', reportedBy: student._id },
      { title: 'Titan Analog Wristwatch', type: 'Found', category: 'Accessories', description: 'Brown leather strap with silver dial', location: 'Indoor Arena', date: '2026-11-22', reportedBy: warden._id },
      { title: 'Spiral Lab Observation Notebook', type: 'Lost', category: 'Books', description: 'Operating Systems lab record with name on cover', location: 'Academic Block A', date: '2026-11-23', reportedBy: student._id },
      { title: 'Ray-Ban Prescription Glasses', type: 'Found', category: 'Accessories', description: 'Tortoiseshell frame inside black hard box', location: 'Seminar Hall', date: '2026-11-24', reportedBy: warden._id },
      { title: 'Navy Blue Windcheater Jacket', type: 'Lost', category: 'Clothing', description: 'Medium size Decathlon rain jacket', location: 'Student Lounge', date: '2026-11-25', reportedBy: student._id },
      { title: 'Boat Airdopes Charging Case', type: 'Found', category: 'Electronics', description: 'Black oval case with LED indicator', location: 'Dining Hall', date: '2026-11-26', reportedBy: warden._id },
      { title: 'Room 208 Almirah Key Ring', type: 'Found', category: 'Personal', description: 'Two brass keys attached to yellow tag', location: 'Residence Hall B', date: '2026-11-27', reportedBy: student._id }
    ];

    await Item.insertMany(items);
    console.log('✅ SaiTrack seeded with 2 accounts and 10 unique records!');
    process.exit();
  } catch (err) {
    console.error(err);
    process.exit(1);
  }
};

seedSaiTrack();