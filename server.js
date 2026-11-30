const express = require('express');
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const cors = require('cors');
const path = require('path');

const app = express();
app.use(express.json());
app.use(cors());
app.use(express.static(path.join(__dirname, 'public')));

const JWT_SECRET = process.env.JWT_SECRET || 'webfusion_secret_key_2026';
const MONGO_URI = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/webfusion_db';

mongoose.connect(MONGO_URI)
  .then(async () => {
    console.log('MongoDB Connected');
    await seedDatabase();
  })
  .catch(err => console.error('DB Error:', err));

const userSchema = new mongoose.Schema({
  name: String,
  email: { type: String, unique: true },
  password: String,
  role: { type: String, default: 'user' }
});

const roomSchema = new mongoose.Schema({
  name: String,
  type: String,
  capacity: Number
});

const bookingSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  userName: String,
  roomId: { type: mongoose.Schema.Types.ObjectId, ref: 'Room' },
  roomName: String,
  purpose: { type: String, default: 'Academic Session' },
  date: String,
  startTime: String,
  endTime: String,
  status: { type: String, default: 'Pending' }
});

const User = mongoose.model('User', userSchema);
const Room = mongoose.model('Room', roomSchema);
const Booking = mongoose.model('Booking', bookingSchema);

async function seedDatabase() {
  try {
    const roomCount = await Room.countDocuments();
    if (roomCount === 0) {
      await Room.insertMany([
        { name: 'Room 101', type: 'Classroom', capacity: 50 },
        { name: 'Room 102', type: 'Classroom', capacity: 50 },
        { name: 'Room 201', type: 'Classroom', capacity: 60 },
        { name: 'Room 202', type: 'Classroom', capacity: 60 },
        { name: 'CSE Lab 1', type: 'Lab', capacity: 40 },
        { name: 'CSE Lab 2', type: 'Lab', capacity: 40 },
        { name: 'Networking Lab', type: 'Lab', capacity: 35 },
        { name: 'AI & Robotics Lab', type: 'Lab', capacity: 30 },
        { name: 'Auditorium 401', type: 'Seminar', capacity: 150 },
        { name: 'Mini Seminar Hall', type: 'Seminar', capacity: 80 }
      ]);
    }

    const userCount = await User.countDocuments();
    if (userCount === 0) {
      const hashedPassword = await bcrypt.hash('123456', 10);
      await User.insertMany([
        { name: 'Admin Staff', email: 'admin@pu.edu.bd', password: hashedPassword, role: 'admin' },
        { name: 'Rahim Student', email: 'rahim@pu.edu.bd', password: hashedPassword, role: 'user' },
        { name: 'Karim Club', email: 'karim@pu.edu.bd', password: hashedPassword, role: 'user' }
      ]);
    }

    const bookingCount = await Booking.countDocuments();
    if (bookingCount === 0) {
      const student = await User.findOne({ role: 'user' });
      const rooms = await Room.find();
      const purposes = ['CSE Extra Class', 'Programming Contest', 'Robotics Workshop', 'Club Meeting', 'Thesis Defense'];
      
      let idx = 0;
      for (const r of rooms) {
        await Booking.create({
          userId: student._id,
          userName: student.name,
          roomId: r._id,
          roomName: r.name,
          purpose: purposes.at(idx % 5),
          date: '2026-12-06',
          startTime: '10:00',
          endTime: '11:00',
          status: idx % 2 === 0 ? 'Approved' : 'Pending'
        });
        idx++;
      }
      for (let j = 0; j < 5; j++) {
        const r = rooms.at(j);
        await Booking.create({
          userId: student._id,
          userName: 'Karim Club',
          roomId: r._id,
          roomName: r.name,
          purpose: 'Seminar Prep',
          date: '2026-12-07',
          startTime: '14:00',
          endTime: '15:00',
          status: 'Approved'
        });
      }
    }
    console.log('Seed verified successfully!');
  } catch (err) {
    console.error('Seed Error:', err);
  }
}

const authenticate = (req, res, next) => {
  const authHeader = req.headers.authorization || '';
  const token = authHeader.replace('Bearer ', '').trim();
  if (!token) return res.status(401).json({ message: 'Unauthorized: No token' });
  try {
    req.user = jwt.verify(token, JWT_SECRET);
    next();
  } catch {
    res.status(401).json({ message: 'Invalid Token' });
  }
};

const isAdmin = (req, res, next) => {
  if (req.user.role !== 'admin') {
    return res.status(403).json({ message: 'Access Denied: Admins Only (RBAC)' });
  }
  next();
};

app.post('/api/register', async (req, res) => {
  try {
    const { name, email, password } = req.body;
    const hashedPassword = await bcrypt.hash(password, 10);
    await User.create({ name, email, password: hashedPassword, role: 'user' });
    res.json({ message: 'Registration successful! Now click Sign In.' });
  } catch (err) {
    res.status(400).json({ message: 'Email already exists' });
  }
});

app.post('/api/login', async (req, res) => {
  const { email, password } = req.body;
  const user = await User.findOne({ email });
  if (!user || !(await bcrypt.compare(password, user.password))) {
    return res.status(401).json({ message: 'Invalid credentials' });
  }
  const token = jwt.sign({ id: user._id, name: user.name, role: user.role }, JWT_SECRET, { expiresIn: '1d' });
  res.json({ token, user: { id: user._id, name: user.name, role: user.role } });
});

app.get('/api/rooms', async (req, res) => {
  const rooms = await Room.find();
  res.json(rooms);
});

app.post('/api/admin/rooms', authenticate, isAdmin, async (req, res) => {
  const { name, type, capacity } = req.body;
  const room = await Room.create({ name, type, capacity });
  res.json({ message: 'New Room Added!', room });
});

app.get('/api/public-bookings', async (req, res) => {
  const bookings = await Booking.find({ status: { $ne: 'Rejected' } }).select('roomName purpose date startTime endTime status userName');
  res.json(bookings);
});

app.post('/api/bookings', authenticate, async (req, res) => {
  const { roomId, purpose, date, startTime, endTime } = req.body;
  if (startTime >= endTime) return res.status(400).json({ message: 'End time must be after start time' });

  const overlap = await Booking.findOne({
    roomId,
    date,
    status: { $ne: 'Rejected' },
    startTime: { $lt: endTime },
    endTime: { $gt: startTime }
  });

  if (overlap) {
    return res.status(409).json({ message: 'Clash Detected! This room is already booked for this slot.' });
  }

  const room = await Room.findById(roomId);
  const booking = await Booking.create({
    userId: req.user.id,
    userName: req.user.name,
    roomId,
    roomName: room.name,
    purpose: purpose || 'Academic Session',
    date,
    startTime,
    endTime
  });
  res.json({ message: 'Booking requested successfully!', booking });
});

app.get('/api/my-bookings', authenticate, async (req, res) => {
  const bookings = await Booking.find({ userId: req.user.id });
  res.json(bookings);
});

app.delete('/api/bookings/:id', authenticate, async (req, res) => {
  await Booking.findOneAndDelete({ _id: req.params.id, userId: req.user.id });
  res.json({ message: 'Booking cancelled!' });
});

app.get('/api/admin/bookings', authenticate, isAdmin, async (req, res) => {
  const bookings = await Booking.find();
  res.json(bookings);
});

app.patch('/api/admin/bookings/:id', authenticate, isAdmin, async (req, res) => {
  const { status } = req.body;
  await Booking.findByIdAndUpdate(req.params.id, { status });
  res.json({ message: `Booking ${status}!` });
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
