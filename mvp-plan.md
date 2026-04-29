# MVP Plan: BarberFlow — Secure Booking & Staff Portal

## Description
A three-role barbershop platform demoing server-enforced RBAC, Stripe deposit capture, and restricted barber views — proving the exact security model the client requires.

## Tech Stack
- **frontend**: React + Vite + Tailwind CSS
- **backend**: Node.js + Express
- **database**: SQLite (better-sqlite3)
- **testing**: Playwright

## Features
1. Server-side RBAC — Owner/Barber/Client roles enforced via JWT middleware; barber tokens are structurally denied client contact fields at the API layer, not just hidden in the UI
2. Barber portal — Today-only appointment view returning only first name + service; direct API calls with a barber token to /api/clients or /api/appointments?full=true return 403
3. Owner dashboard — Full calendar across all barbers, complete client profiles (phone, email, visit history), revenue summary, and appointment reassignment UI
4. Stripe deposit flow — Client booking page creates a Stripe Checkout session for a configurable deposit amount; webhook marks appointment as deposit-paid on success
5. Barber offboarding — Owner deactivates a barber account and bulk-reassigns all upcoming appointments to another barber in a single action; deactivated barber session is immediately invalidated

## Pages
- BookingPage
- LoginPage
- OwnerDashboard
- OwnerClientProfile
- BarberPortal

## API Endpoints
- POST /api/auth/login
- GET /api/appointments (role-filtered: owner sees all, barber sees today-only with no contact fields)
- POST /api/appointments
- GET /api/clients (owner only — 403 for barber tokens)
- GET /api/clients/:id (owner only — 403 for barber tokens)
- GET /api/barbers (owner only)
- POST /api/barbers/:id/deactivate (owner only — invalidates sessions)
- POST /api/barbers/:id/reassign (owner only — bulk future appointment transfer)
- POST /api/stripe/create-checkout-session (public)
- POST /api/stripe/webhook (Stripe signature verified)

## Data Models
### User
Fields: id, name, email, passwordHash, role, isActive, createdAt

### Client
Fields: id, name, email, phone, servicePreferences, createdAt

### Appointment
Fields: id, clientId, barberId, service, startTime, status, depositPaid, stripeSessionId, createdAt

### Service
Fields: id, name, durationMinutes, depositAmount
