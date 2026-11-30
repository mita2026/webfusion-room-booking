<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <title>PU Room Booking System</title>
  <style>
    body { font-family: Arial, sans-serif; max-width: 950px; margin: 20px auto; padding: 0 15px; background: #f4f6f9; }
    .card { background: white; padding: 20px; border-radius: 8px; box-shadow: 0 2px 5px rgba(0,0,0,0.1); margin-bottom: 20px; }
    input, select, button { padding: 8px; margin: 5px 0; border-radius: 4px; border: 1px solid #ccc; }
    button { background: #0056b3; color: white; border: none; cursor: pointer; }
    button:hover { background: #004494; }
    .danger { background: #dc3545; }
    .success { background: #28a745; }
    table { width: 100%; border-collapse: collapse; margin-top: 10px; }
    th, td { border: 1px solid #ddd; padding: 8px; text-align: left; }
    th { background-color: #f8f9fa; }
    .hidden { display: none; }
    .badge-approved { color: green; font-weight: bold; }
    .badge-pending { color: #d97706; font-weight: bold; }
  </style>
</head>
<body>
  <h2>Presidency University - Room Booking System</h2>

  <!-- Auth Section -->
  <div id="auth-section" class="card">
    <h3>Login / Register</h3>
    <input type="text" id="name" placeholder="Name (For Register)">
    <input type="email" id="email" placeholder="Email (e.g. admin@pu.edu.bd)">
    <input type="password" id="password" placeholder="Password (123456)">
    <button onclick="login()">Login</button>
    <button onclick="register()" class="success">Register as Student</button>
    <p id="auth-msg" style="color:red;"></p>
  </div>

  <!-- Dashboard Section -->
  <div id="dashboard" class="hidden">
    <div class="card">
      <strong id="welcome-text"></strong>
      <button onclick="logout()" class="danger" style="float:right;">Logout</button>
    </div>

    <!-- User View -->
    <div id="user-panel" class="hidden">
      <div class="card">
        <h3>Request a Room Booking</h3>
        <select id="room-select"></select>
        <input type="date" id="book-date" value="2026-12-06">
        <input type="time" id="start-time" value="10:00">
        <input type="time" id="end-time" value="11:00">
        <button onclick="requestBooking()">Book Room</button>
        <p id="book-msg" style="font-weight:bold;"></p>
      </div>

      <div class="card">
        <h3>My Bookings</h3>
        <table>
          <thead><tr><th>Room</th><th>Date</th><th>Time</th><th>Status</th><th>Action</th></tr></thead>
          <tbody id="my-bookings-list"></tbody>
        </table>
      </div>

      <div class="card">
        <h3>All Booked Rooms & Schedule (Check Availability Before Booking)</h3>
        <table>
          <thead><tr><th>Room</th><th>Date</th><th>Time</th><th>Booked By</th><th>Status</th></tr></thead>
          <tbody id="all-bookings-list"></tbody>
        </table>
      </div>
    </div>

    <!-- Admin View -->
    <div id="admin-panel" class="hidden card">
      <h3>Admin Panel - Manage All Requests (RBAC Secured)</h3>
      <table>
        <thead><tr><th>User</th><th>Room</th><th>Date</th><th>Time</th><th>Status</th><th>Action</th></tr></thead>
        <tbody id="admin-bookings-list"></tbody>
      </table>
    </div>
  </div>

  <script>
    let token = localStorage.getItem('token');
    let currentUser = JSON.parse(localStorage.getItem('user'));

    if (token && currentUser) showDashboard();

    async function register() {
      const name = document.getElementById('name').value;
      const email = document.getElementById('email').value;
      const password = document.getElementById('password').value;
      const res = await fetch('/api/register', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email, password })
      });
      const data = await res.json();
      alert(data.message);
    }

    async function login() {
      const email = document.getElementById('email').value;
      const password = document.getElementById('password').value;
      const res = await fetch('/api/login', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password })
      });
      const data = await res.json();
      if (res.ok) {
        token = data.token; currentUser = data.user;
        localStorage.setItem('token', token);
        localStorage.setItem('user', JSON.stringify(currentUser));
        showDashboard();
      } else {
        document.getElementById('auth-msg').innerText = data.message;
      }
    }

    function logout() {
      localStorage.clear(); location.reload();
    }

    async function showDashboard() {
      document.getElementById('auth-section').classList.add('hidden');
      document.getElementById('dashboard').classList.remove('hidden');
      document.getElementById('welcome-text').innerText = `Logged in as: ${currentUser.name} (${currentUser.role.toUpperCase()})`;

      if (currentUser.role === 'admin') {
        document.getElementById('admin-panel').classList.remove('hidden');
        loadAdminBookings();
      } else {
        document.getElementById('user-panel').classList.remove('hidden');
        loadRooms();
        loadMyBookings();
        loadAllBookedSlots();
      }
    }

    async function loadRooms() {
      const res = await fetch('/api/rooms');
      const rooms = await res.json();
      document.getElementById('room-select').innerHTML = rooms.map(r => 
        `<option value="${r._id}">${r.name} (${r.type} - Cap: ${r.capacity})</option>`
      ).join('');
    }

    async function requestBooking() {
      const roomId = document.getElementById('room-select').value;
      const date = document.getElementById('book-date').value;
      const startTime = document.getElementById('start-time').value;
      const endTime = document.getElementById('end-time').value;

      const res = await fetch('/api/bookings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        body: JSON.stringify({ roomId, date, startTime, endTime })
      });
      const data = await res.json();
      const msgEl = document.getElementById('book-msg');
      msgEl.style.color = res.ok ? 'green' : 'red';
      msgEl.innerText = data.message;
      if (res.ok) {
        loadMyBookings();
        loadAllBookedSlots();
      }
    }

    async function loadMyBookings() {
      const res = await fetch('/api/my-bookings', { headers: { 'Authorization': `Bearer ${token}` } });
      const bookings = await res.json();
      document.getElementById('my-bookings-list').innerHTML = bookings.map(b => `
        <tr>
          <td>${b.roomName}</td><td>${b.date}</td><td>${b.startTime} - ${b.endTime}</td>
          <td class="${b.status === 'Approved' ? 'badge-approved' : 'badge-pending'}">${b.status}</td>
          <td><button class="danger" onclick="cancelBooking('${b._id}')">Cancel</button></td>
        </tr>
      `).join('');
    }

    async function loadAllBookedSlots() {
      const res = await fetch('/api/public-bookings', { headers: { 'Authorization': `Bearer ${token}` } });
      const bookings = await res.json();
      document.getElementById('all-bookings-list').innerHTML = bookings.map(b => `
        <tr>
          <td>${b.roomName}</td><td>${b.date}</td><td>${b.startTime} - ${b.endTime}</td><td>${b.userName}</td>
          <td class="${b.status === 'Approved' ? 'badge-approved' : 'badge-pending'}">${b.status}</td>
        </tr>
      `).join('');
    }

    async function cancelBooking(id) {
      await fetch(`/api/bookings/${id}`, { method: 'DELETE', headers: { 'Authorization': `Bearer ${token}` } });
      loadMyBookings();
      loadAllBookedSlots();
    }

    async function loadAdminBookings() {
      const res = await fetch('/api/admin/bookings', { headers: { 'Authorization': `Bearer ${token}` } });
      const bookings = await res.json();
      document.getElementById('admin-bookings-list').innerHTML = bookings.map(b => `
        <tr>
          <td>${b.userName}</td><td>${b.roomName}</td><td>${b.date}</td><td>${b.startTime} - ${b.endTime}</td><td>${b.status}</td>
          <td>
            <button class="success" onclick="updateStatus('${b._id}', 'Approved')">Approve</button>
            <button class="danger" onclick="updateStatus('${b._id}', 'Rejected')">Reject</button>
          </td>
        </tr>
      `).join('');
    }

    async function updateStatus(id, status) {
      await fetch(`/api/admin/bookings/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        body: JSON.stringify({ status })
      });
      loadAdminBookings();
    }
  </script>
</body>
</html>
