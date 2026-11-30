# 🏛️ Presidency University - Room Booking System (WebFusion 2026)

A full-stack University Room Booking System built with Node.js, Express, and MongoDB to manage classrooms, labs, and seminar halls with real-time clash detection and Role-Based Access Control (RBAC).

## 🔗 Live Demo URL
- **Live Website (HTTPS):** https://onrender.com

## 🔑 Test Credentials (Pre-Seeded Data)
- **Admin Account:**
  - **Email:** `admin@pu.edu.bd`
  - **Password:** `123456`
- **Student Account 1:**
  - **Email:** `rahim@pu.edu.bd`
  - **Password:** `123456`
- **Student Account 2:**
  - **Email:** `karim@pu.edu.bd`
  - **Password:** `123456`

## ✨ Key Features
- **Guest View:** Browse all 10 available university rooms (Classrooms, Labs, Seminar Halls) and view the live booked schedule without logging in.
- **Server-Side Overlap Prevention:** Automatically blocks double-booking clashes for the same room and time slot.
- **Role-Based Access Control (RBAC):** JWT authentication and `bcrypt` password hashing ensure only admins can approve/reject requests or add new rooms.
- **Pre-Seeded Database:** Automatically populated with 10 rooms, 15 bookings, and 3 user accounts.
