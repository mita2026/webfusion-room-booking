# 🏛️ Presidency University - Room Booking System (WebFusion 2026)

A full-stack University Room Booking System built with Node.js, Express, and MongoDB to manage classrooms, labs, and seminar halls with real-time clash detection and Role-Based Access Control (RBAC).

## 🔗 Live Demo & Repository
- **Live Website (HTTPS):** https://onrender.com
- **GitHub Repository:** https://github.com

## 🔑 Test Credentials (Pre-Seeded Data)
- **Admin Account:** `admin@pu.edu.bd` | **Password:** `123456`
- **Student Account 1:** `rahim@pu.edu.bd` | **Password:** `123456`
- **Student Account 2:** `karim@pu.edu.bd` | **Password:** `123456`

## ✨ Key Features
- **Guest View & Live Availability:** Browse all 10 available university rooms (Classrooms, Labs, Seminar Halls) with category filters and search the live booked schedule without logging in.
- **Overlap & Clash Prevention:** Automatically detects and blocks double-booking clashes for the same room and time slot.
- **Role-Based Access Control (RBAC):** Secured with JWT authentication and `bcrypt` password hashing so only admins can approve/reject requests or add new facilities.
- **User Booking Management:** Students can register, log in, filter rooms, request bookings with event purposes, and cancel their own reservations.
