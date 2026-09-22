# Klinic Frontend

Vue 3 + PrimeVue interface for the patient and receptionist workflows.

## Run

```bash
npm install
npm run dev
```

The Vite dev server runs at `http://localhost:5173` and proxies `/api` to the backend. Set `VITE_API_URL` when the backend is hosted elsewhere.

## Demo Login

| Role | Email | Password |
| --- | --- | --- |
| Patient | `patient@test.com` | `password` |
| Receptionist | `receptionist@test.com` | `password` |

The frontend calls `POST /auth/login`, stores the returned JWT session in `localStorage`, and sends it as a Bearer token to protected API routes. The two accounts are seeded development accounts.

## Shared SlotGrid Contract

`src/components/SlotGrid.vue` is used by both patient booking and receptionist schedule views.

### Props

| Prop | Type | Default | Purpose |
| --- | --- | --- | --- |
| `slots` | `Array` | `[]` | Slot records with `id`, `date`, `startAt`, `endAt`, `status`, and optional `patientName`. |
| `mode` | `'patient' \| 'day' \| 'week'` | `'patient'` | Configures selection behavior and layout. `patient` renders a compact single-day picker; `day` renders one schedule; `week` renders seven columns. |
| `selectedId` | `String` | `''` | Highlights the selected slot. |

### Events

| Event | Payload | Purpose |
| --- | --- | --- |
| `select` | Slot object | Emitted when a user selects a slot or booking. Patient mode disables booked slots; receptionist modes allow clicking bookings for details. |

One component covers these views because the primitive is the same: a time slot with status, selection, and click behavior. The component owns only slot rendering. The patient and receptionist screens own different surrounding workflows, API calls, and dialogs, so those remain separate.

## Screens

- Patient: choose a doctor, search an inclusive availability range from 1 to 30 days, select a returned day and open slot, book it, and see confirmation. A backend `409 Conflict` is shown as a recoverable “slot was just booked” message.
- Receptionist: switch between dense day and week schedule views, then click any booking for patient, doctor, time, status, and note details.

When the backend is offline, the patient screen keeps a demo fallback so the interaction can still be explored. With the backend running, booking calls `POST /appointments` and respects its conflict response.

Availability calls `GET /doctors/:id/available-slots?from=YYYY-MM-DD&to=YYYY-MM-DD`. The date pickers are limited to 30 days from today, and the API response supplies the selectable days and slots.
