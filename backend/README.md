# Klinic Appointment Backend

Express and Sequelize backend for users, patients, doctors, schedules, and appointments.

## Setup

Prerequisites: Node.js 20+, MySQL 8+, and npm.

Install dependencies:

```bash
npm install
```

Create `.env` from `.env.example` and configure the MySQL connection:

```env
NODE_ENV=development
PORT=3000
DB_HOST=127.0.0.1
DB_PORT=3306
DB_NAME=appointment_booking
DB_USER=root
DB_PASSWORD=
```

Create the database named by `DB_NAME` before migrating. The API listens on `PORT` (3000 by default).

Start the server:

```bash
npm start
```

## Database Commands

Run migrations:

```bash
npm run db:migrate
```

Check migration status:

```bash
npm run db:migrate:status
```

Undo the latest migration:

```bash
npm run db:migrate:undo
```

Run seed data:

```bash
npm run db:seed
```

The seeder generates random users, patients, doctors, schedules, schedule periods, exceptions, and appointments across the next twelve months.

## Demo Accounts

These accounts are created by the seeder:

| Role | Email | Password |
| --- | --- | --- |
| Patient | `patient@test.com` | `password` |
| Receptionist | `receptionist@test.com` | `password` |

These credentials are for local development only.

## Tests

Run the concurrency integration test against a migrated test database:

```bash
# Run once in MySQL if the test database does not exist:
# CREATE DATABASE appointment_booking_test;
NODE_ENV=test npm run db:migrate
npm test -- --runInBand
```

The test creates two temporary patients, sends two simultaneous booking requests for the same doctor/start time, and expects one `201 Created` and one `409 Conflict`. Configure `DB_TEST_NAME` and run migrations against that database before testing.

## API Documentation

After starting the server, open Swagger UI:

```text
http://localhost:3000/api-docs
```

## Authentication

Sign in with:

```http
POST /auth/login
Content-Type: application/json

{
  "email": "patient@test.com",
  "password": "password"
}
```

The response contains a JWT. Send it on protected requests:

```http
Authorization: Bearer <token>
```

Patient booking routes require the `patient` role. Receptionist assignment and schedule routes require the `receptionist` role.

Receptionist schedule data can be loaded for a visible day or week with:

```http
GET /schedule?from=2026-09-23&to=2026-09-29&doctorId=<optional>&status=all
Authorization: Bearer <receptionist-token>
```

The `from` and `to` filters are inclusive. The optional `doctorId` and `status` filters are applied by the endpoint, which returns one merged `slots` array containing patient and doctor details for bookings and open consultation slots. This keeps the receptionist schedule to one frontend request per range or filter change.

## Appointment Workflow

Get available slots for a doctor:

```http
GET /doctors/:doctorId/available-slots?from=2026-09-23&to=2026-10-10
```

The range is inclusive and cannot exceed 30 days. The response contains a `days` array with bookable slots for each date.

A patient books one available slot:

```http
POST /appointments
Content-Type: application/json

{
  "patientId": "patient-uuid",
  "doctorId": "doctor-uuid",
  "startAt": "2026-09-23T09:00:00.000Z",
  "endAt": "2026-09-23T09:30:00.000Z"
}
```

Booking validates the doctor schedule, exceptions, consultation duration, and existing appointments. Conflicting requests receive `409 Conflict`.

A receptionist assigns an available doctor slot:

```http
PATCH /appointments/:appointmentId/assign
Content-Type: application/json

{
  "doctorId": "doctor-uuid",
  "startAt": "2026-09-23T09:00:00.000Z",
  "endAt": "2026-09-23T09:30:00.000Z"
}
```

The patient confirms the assigned appointment:

```http
PATCH /appointments/:appointmentId/confirm
```

Appointment status changes from `pending` to `approved` after confirmation.

### Double-booking protection

Booking and receptionist assignment are protected by the database unique index `uq_appointment_doctor_slot` on `appointments(doctor_id, start_at)`. The availability service performs the user-friendly pre-check, but the database is the final authority: if simultaneous requests target the same doctor and slot, only one insert/update can succeed and the other receives `409 Conflict`. This belongs at the database layer because it remains effective across multiple API processes and concurrent transactions. A future cancellation design should also release the unique slot without deleting appointment history.

## Small Linux VM Deployment

Build the frontend and serve `frontend/dist` from Nginx. Run the API with a process manager such as PM2, with MySQL on the VM or a managed database:

```text
Internet -> Nginx/HTTPS -> frontend static files
                       -> Node/Express on localhost:3000 -> MySQL
```

On release, install dependencies, run `npm run db:migrate`, build the frontend, then restart the API. Keep environment variables outside the repository, back up MySQL, and do not run the development seeder automatically in production.
