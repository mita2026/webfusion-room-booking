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
const MONGO_URI = process.env.MONGO_URI || '';

let useMemoryDB = false;
let memUsers = [];
let memRooms = [
  { _id: 'r1', name: 'Room 101', type: 'Classroom', capacity: 50 },
  { _id: 'r2', name: 'Room 102', type: 'Classroom', capacity: 50 },
  { _id: 'r3', name: 'Room 201', type: 'Classroom', capacity: 60 },
  { _id: 'r4', name: 'Room 202', type: 'Classroom', capacity: 60 },
  { _id: 'r5', name: 'CSE Lab 1', type: 'Lab', capacity: 40 },
  { _id: 'r6', name: 'CSE Lab 2', type: 'Lab', capacity: 40 },
  { _id: 'r7', name: 'Networking Lab', type: 'Lab', capacity: 35 },
  { _id: 'r8', name: 'AI & Robotics Lab', type: 'Lab', capacity: 30 },
  { _id: 'r9', name: 'Auditorium 401', type: 'Seminar', capacity: 150 },
  { _id: 'r10', name: 'Mini Seminar Hall', type: 'Seminar', capacity: 80 }
];
let memBookings = [
  { _id: 'b1', userId: 'u2', userName: 'Rahim Student', roomId: 'r1', roomName: 'Room 101', purpose: 'CSE Extra Class', date: '2026-12-06', startTime: '10:00', endTime: '11:00', status: 'Approved' },
  { _id: 'b2', userId: 'u3', userName: 'Karim Club', roomId: 'r5', roomName: 'CSE Lab 1', purpose: 'Programming Contest', date: '2026-12-06', startTime: '11:00', endTime: '12:00', status: 'Pending' },
  { _id: 'b3', userId: 'u2', userName: 'Rahim Student', roomId: 'r9', roomName: 'Auditorium 401', purpose: 'Robotics Seminar', date: '2026-12-06', startTime: '14:00', endTime: '15:00', status: 'Approved' },
  { _id: 'b4', userId: 'u3', userName: 'Karim Club', roomId: 'r2', roomName: 'Room 102', purpose: 'Club Meeting', date: '2026-12-07', startTime: '10:00', endTime: '11:00', status: 'Approved' },
  { _id: 'b5', userId: 'u2', userName: 'Rahim Student', roomId: 'r6', roomName: 'CSE Lab 2', purpose: 'Thesis Defense', date: '2026-12-07', startTime: '12:00', endTime: '13:00', status: 'Pending' }
];

async function initMemoryUsers() {
  const hp = await bcrypt.hash('123456', 10);
  memUsers = [
    { _id: 'u1', name: 'Admin Staff', email: 'admin@pu.edu.bd', password: hp, role: 'admin' },
    { _id: 'u2', name: 'Rahim Student', email: 'rahim@pu.edu.bd', password: hp, role: 'user' },
    { _id: 'u3', name: 'Karim Club', email: 'karim@pu.edu.bd', password: hp, role: 'user' }
  ];
}
initMemoryUsers();

const userSchema = new mongoose.Schema({ name: String, email: { type: String, unique: true }, password: String, role: { type: String, default: 'user' } });
const roomSchema = new mongoose.Schema({ name: String, type: String, capacity: Number });
const bookingSchema = new mongoose.Schema({ userId: String, userName: String, roomId: String, roomName: String, purpose: String, date: String, startTime: String, endTime: String, status: { type: String, default: 'Pending' } });

const User = mongoose.model('User', userSchema);
const Room = mongoose.model('Room', roomSchema);
const Booking = mongoose.model('Booking', bookingSchema);

if (MONGO_URI) {
  mongoose.connect(MONGO_URI, { serverSelectionTimeoutMS: 5000 })
    .then(async () => {
      console.log('MongoDB Connected');
      const rCount = await Room.countDocuments();
      if (rCount === 0) await Room.insertMany(memRooms.map(({ _id, ...rest }) => rest));
      const uCount = await User.countDocuments();
      if (uCount === 0) await User.insertMany(memUsers.map(({ _id, ...rest }) => rest));
      const bCount = await Booking.countDocuments();
      if (bCount === 0) await Booking.insertMany(memBookings.map(({ _id, ...rest }) => rest));
    })
    .catch(() => {
      console.log('Using Fast Fallback Database');
      useMemoryDB = true;
    });
} else {
  useMemoryDB = true;
}

const isDBReady = () => !useMemoryDB && mongoose.connection.readyState === 1;

const authenticate = (req, res, next) => {
  const token = (req.headers.authorization || '').replace('Bearer ', '').trim();
  if (!token) return res.status(401).json({ message: 'Unauthorized' });
  try { req.user = jwt.verify(token, JWT_SECRET); next(); } catch { res.status(401).json({ message: 'Invalid Token' }); }
};

const isAdmin = (req, res, next) => {
  if (req.user.role !== 'admin') return res.status(403).json({ message: 'Admins Only (RBAC)' });
  next();
};

app.post('/api/register', async (req, res) => {
  const { name, email, password } = req.body;
  const hashedPassword = await bcrypt.hash(password, 10);
  if (isDBReady()) {
    try { await User.create({ name, email, password: hashedPassword, role: 'user' }); return res.json({ message: 'Registered!' }); }
    catch { return res.status(400).json({ message: 'Email already exists' }); }
  }
  if (memUsers.find(u => u.email === email)) return res.status(400).json({ message: 'Email already exists' });
  memUsers.push({ _id: 'u' + Date.now(), name, email, password: hashedPassword, role: 'user' });
  res.json({ message: 'Registered!' });
});

app.post('/api/login', async (req, res) => {
  const { email, password } = req.body;
  const user = isDBReady() ? await User.findOne({ email }) : memUsers.find(u => u.email === email);
  if (!user || !(await bcrypt.compare(password, user.password))) return res.status(401).json({ message: 'Invalid credentials' });
  const token = jwt.sign({ id: user._id, name: user.name, role: user.role }, JWT_SECRET, { expiresIn: '1d' });
  res.json({ token, user: { id: user._id, name: user.name, role: user.role } });
});

app.get('/api/rooms', async (req, res) => {
  res.json(isDBReady() ? await Room.find() : memRooms);
});

app.post('/api/admin/rooms', authenticate, isAdmin, async (req, res) => {
  const { name, type, capacity } = req.body;
  if (isDBReady()) { const r = await Room.create({ name, type, capacity }); return res.json(r); }
  const r = { _id: 'r' + Date.now(), name, type, capacity };
  memRooms.push(r); res.json(r);
});

app.get('/api/public-bookings', async (req, res) => {
  res.json(isDBReady() ? await Booking.find({ status: { $ne: 'Rejected' } }) : memBookings.filter(b => b.status !== 'Rejected'));
});

app.post('/api/bookings', authenticate, async (req, res) => {
  const { roomId, purpose, date, startTime, endTime } = req.body;
  if (startTime >= endTime) return res.status(400).json({ message: 'End time must be after start time' });

  if (isDBReady()) {
    const overlap = await Booking.findOne({ roomId, date, status: { $ne: 'Rejected' }, startTime: { $lt: endTime }, endTime: { $gt: startTime } });
    if (overlap) return res.status(409).json({ message: 'Clash Detected! Room already booked.' });
    const room = await Room.findById(roomId);
    const b = await Booking.create({ userId: req.user.id, userName: req.user.name, roomId, roomName: room.name, purpose: purpose || 'Academic Session', date, startTime, endTime });
    return res.json({ message: 'Booking requested successfully!', booking: b });
  }

  const overlap = memBookings.find(b => b.roomId === roomId && b.date === date && b.status !== 'Rejected' && b.startTime < endTime && b.endTime > startTime);
  if (overlap) return res.status(409).json({ message: 'Clash Detected! Room already booked.' });
  const room = memRooms.find(r => r._id === roomId);
  const b = { _id: 'b' + Date.now(), userId: req.user.id, userName: req.user.name, roomId, roomName: room ? room.name : 'Room', purpose: purpose || 'Academic Session', date, startTime, endTime, status: 'Pending' };
  memBookings.push(b);
  res.json({ message: 'Booking requested successfully!', booking: b });
});

app.get('/api/my-bookings', authenticate, async (req, res) => {
  res.json(isDBReady() ? await Booking.find({ userId: req.user.id }) : memBookings.filter(b => b.userId === req.user.id));
});

app.delete('/api/bookings/:id', authenticate, async (req, res) => {
  if (isDBReady()) await Booking.findByIdAndDelete(req.params.id);
  else memBookings = memBookings.filter(b => b._id !== req.params.id);
  res.json({ message: 'Cancelled!' });
});

app.get('/api/admin/bookings', authenticate, isAdmin, async (req, res) => {
  res.json(isDBReady() ? await Booking.find() : memBookings);
});

app.patch('/api/admin/bookings/:id', authenticate, isAdmin, async (req, res) => {
  const { status } = req.body;
  if (isDBReady()) await Booking.findByIdAndUpdate(req.params.id, { status });
  else { const b = memBookings.find(x => x._id === req.params.id); if (b) b.status = status; }
  res.json({ message: `Booking ${status}!` });
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
