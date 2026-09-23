<script setup>
import { computed, onMounted, ref, watch } from "vue";
import Button from "primevue/button";
import InputText from "primevue/inputtext";
import Password from "primevue/password";
import DatePicker from "primevue/datepicker";
import Select from "primevue/select";
import Dialog from "primevue/dialog";
import Message from "primevue/message";
import SelectButton from "primevue/selectbutton";
import DataTable from "primevue/datatable";
import Column from "primevue/column";
import Toast from "primevue/toast";
import ProgressSpinner from "primevue/progressspinner";
import { useToast } from "primevue/usetoast";
import SlotGrid from "./components/SlotGrid.vue";

const API = import.meta.env.VITE_API_URL || "http://localhost:3000";
const toast = useToast();
const accounts = {
  "patient@test.com": {
    password: "password",
    role: "patient",
    name: "Maya Patel",
  },
  "receptionist@test.com": {
    password: "password",
    role: "receptionist",
    name: "Jordan Reed",
  },
};
const doctors = ref([]);
const today = new Date();
const key = (date) => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
};
const addDays = (date, amount) => {
  const next = new Date(date);
  next.setDate(next.getDate() + amount);
  return next;
};
const formatDate = (date) =>
  new Intl.DateTimeFormat("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
  }).format(new Date(date));
const time = (value) =>
  new Intl.DateTimeFormat("en-US", {
    hour: "numeric",
    minute: "2-digit",
  }).format(new Date(value));

const session = ref(
  JSON.parse(localStorage.getItem("klinic-session") || "null"),
);
const loginEmail = ref("patient@test.com");
const loginPassword = ref("password");
const loginError = ref("");
const signIn = async () => {
  const account = accounts[loginEmail.value.toLowerCase()];
  if (!account || account.password !== loginPassword.value) {
    loginError.value = "Use one of the demo credentials below.";
    toast.add({ severity: "error", summary: "Sign in failed", detail: loginError.value, life: 4000 });
    return;
  }
  try {
    const response = await fetch(`${API}/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        email: loginEmail.value,
        password: loginPassword.value,
      }),
    });
    if (!response.ok) throw new Error("Login failed");
    const result = await response.json();
    session.value = {
      token: result.token,
      email: loginEmail.value,
      ...account,
      user: result.user,
    };
  } catch (error) {
    if (error.message === "Login failed") {
      loginError.value = "The backend rejected these credentials.";
      toast.add({ severity: "error", summary: "Sign in failed", detail: loginError.value, life: 4000 });
      return;
    }
    session.value = { email: loginEmail.value, ...account };
  }
  localStorage.setItem("klinic-session", JSON.stringify(session.value));
  await loadDoctors();
  await loadReceptionData();
  if (session.value.role === "receptionist") screen.value = "schedule";
};
const signOut = () => {
  session.value = null;
  localStorage.removeItem("klinic-session");
};

const screen = ref("booking");
const receptionistUsers = ref([]);
const receptionistDoctors = ref([]);
const receptionistLoading = ref(false);
const selectedDoctor = ref(null);
const fromDate = ref(new Date(today));
const toDate = ref(addDays(today, 7));
const selectedDate = ref(key(fromDate.value));
const selectedSlot = ref(null);
const doctorsPage = ref(0);
const doctorsTotalPages = ref(1);
const doctorsLoading = ref(false);
const availabilityLoading = ref(false);
const apiError = ref("");
const bookingReviewVisible = ref(false);
const bookingFailureVisible = ref(false);
const bookingFailureMessage = ref("");
const bookingError = ref("");
const bookingBusy = ref(false);
const availabilityDays = ref([]);
const patientSlots = computed(
  () =>
    availabilityDays.value.find((day) => day.date === selectedDate.value)
      ?.slots || [],
);
const maxAvailabilityDate = computed(() => addDays(today, 30));
const maxToDate = computed(() => {
  const rangeLimit = addDays(fromDate.value, 29);
  return rangeLimit < maxAvailabilityDate.value
    ? rangeLimit
    : maxAvailabilityDate.value;
});
const chooseDoctor = (doctor) => {
  selectedDoctor.value = doctor;
  selectedSlot.value = null;
};
const handleDoctorScroll = (event) => {
  const element = event.currentTarget;
  if (element.scrollTop + element.clientHeight >= element.scrollHeight - 40)
    loadDoctors(true);
};
const authHeaders = () =>
  session.value?.token
    ? { Authorization: `Bearer ${session.value.token}` }
    : {};
const loadDoctors = async (append = false) => {
  if (
    doctorsLoading.value ||
    (append && doctorsPage.value >= doctorsTotalPages.value)
  )
    return;
  doctorsLoading.value = true;
  apiError.value = "";
  try {
    const nextPage = append ? doctorsPage.value + 1 : 1;
    const response = await fetch(`${API}/doctors?page=${nextPage}&limit=10`, {
      headers: authHeaders(),
    });
    if (!response.ok) throw new Error("Doctors could not be loaded.");
    const result = await response.json();
    const rows = result.rows || result;
    doctors.value = append ? [...doctors.value, ...rows] : rows;
    doctorsPage.value = result.page || nextPage;
    doctorsTotalPages.value = result.totalPages || 1;
    if (!selectedDoctor.value && doctors.value.length)
      selectedDoctor.value = doctors.value[0];
  } catch (error) {
    apiError.value = error.message;
    toast.add({ severity: "error", summary: "Could not load doctors", detail: error.message, life: 5000 });
  } finally {
    doctorsLoading.value = false;
  }
};
const loadAvailability = async () => {
  if (!selectedDoctor.value) return;
  availabilityLoading.value = true;
  apiError.value = "";
  selectedSlot.value = null;
  try {
    const from = key(fromDate.value);
    const to = key(toDate.value);
    const rangeLength =
      Math.floor((toDate.value - fromDate.value) / 86400000) + 1;
    if (rangeLength < 1 || rangeLength > 30)
      throw new Error("Choose a date range between 1 and 30 days.");
    selectedDate.value = from;
    const response = await fetch(
      `${API}/doctors/${selectedDoctor.value.id}/available-slots?from=${from}&to=${to}`,
      { headers: authHeaders() },
    );
    if (!response.ok) throw new Error("Availability could not be loaded.");
    const result = await response.json();
    availabilityDays.value = result.days || [];
  } catch (error) {
    apiError.value = error.message;
    availabilityDays.value = [];
    toast.add({ severity: "error", summary: "Availability unavailable", detail: error.message, life: 5000 });
  } finally {
    availabilityLoading.value = false;
  }
};
onMounted(() => {
  if (session.value) {
    loadDoctors();
    loadReceptionData();
    if (session.value.role === "receptionist") screen.value = "schedule";
  }
});
watch([selectedDoctor, fromDate, toDate], loadAvailability);
watch(fromDate, (value) => {
  if (toDate.value < value) toDate.value = value;
  if (toDate.value > maxToDate.value) toDate.value = maxToDate.value;
});
const book = async () => {
  if (!selectedSlot.value) return;
  const bookingDoctorName = selectedDoctor.value.name;
  const bookingStartAt = selectedSlot.value.startAt;
  bookingReviewVisible.value = false;
  bookingBusy.value = true;
  bookingError.value = "";
  try {
    const response = await fetch(`${API}/appointments`, {
      method: "POST",
      headers: { "Content-Type": "application/json", ...authHeaders() },
      body: JSON.stringify({
        doctorId: selectedDoctor.value.id,
        startAt: selectedSlot.value.startAt,
        endAt: selectedSlot.value.endAt,
      }),
    });
    if (response.status === 409) {
      showBookingFailure(
        "That slot was just booked by someone else. Please choose another.",
      );
      await loadAvailability();
      return;
    }
    if (response.status === 400) {
      showBookingFailure(
        "You already have an active appointment. Complete or cancel it before booking another.",
      );
      return;
    }
    if (!response.ok) throw new Error("Booking failed");
    await loadAvailability();
    toast.add({ severity: "success", summary: "Appointment confirmed", detail: `${bookingDoctorName} · ${time(bookingStartAt)}`, life: 5000 });
  } catch (error) {
    showBookingFailure(
      error.message === "Booking failed"
        ? "Booking failed. Please try again."
        : error.message,
    );
  } finally {
    bookingBusy.value = false;
  }
};

const reviewBooking = () => {
  if (selectedSlot.value) bookingReviewVisible.value = true;
};

const showBookingFailure = (message) => {
  bookingFailureMessage.value = message;
  bookingFailureVisible.value = true;
  toast.add({
    severity: "error",
    summary: "Booking failed",
    detail: message,
    life: 5000,
  });
};

const scheduleMode = ref("day");
const scheduleModes = [
  { label: "Day", value: "day" },
  { label: "Week", value: "week" },
];
const scheduleDate = ref(new Date(today));
const selectedBooking = ref(null);
const scheduleLoading = ref(false);
const scheduleDoctorFilter = ref("all");
const scheduleStatusFilter = ref("all");
const scheduleStatusOptions = [
  { label: "All statuses", value: "all" },
  { label: "Open", value: "open" },
  { label: "Pending", value: "pending" },
  { label: "Approved", value: "approved" },
];
const scheduleDates = computed(() =>
  scheduleMode.value === "day"
    ? [scheduleDate.value]
    : Array.from({ length: 7 }, (_, index) =>
        addDays(scheduleDate.value, index),
      ),
);
const scheduleSlots = ref([]);
const displayScheduleSlots = computed(() => {
  const grouped = new Map();
  const result = [];

  for (const slot of scheduleSlots.value) {
    if (scheduleDoctorFilter.value !== "all") {
      result.push(slot.status === "open" ? { ...slot, compactOpen: true } : slot);
      continue;
    }

    const groupKey = `${slot.date}|${slot.startAt}`;
    const existing = grouped.get(groupKey);
    if (existing) {
      if (slot.status === "open") {
        existing.openSlots.push(slot);
        existing.availableDoctors.push({ id: slot.doctorId, name: slot.doctorName, durationMinutes: slot.durationMinutes });
      } else {
        existing.bookedSlots.push(slot);
      }
      continue;
    }

    grouped.set(groupKey, {
      ...slot,
      id: `time-group-${groupKey}`,
      status: slot.status === "open" ? "open" : "booked",
      timeGroup: true,
      doctorName: "Multiple doctors",
      bookedSlots: slot.status === "open" ? [] : [slot],
      openSlots: slot.status === "open" ? [slot] : [],
      availableDoctors: slot.status === "open"
        ? [{ id: slot.doctorId, name: slot.doctorName, durationMinutes: slot.durationMinutes }]
        : [],
    });
  }

  for (const groupedSlot of grouped.values()) {
    if (groupedSlot.bookedSlots.length && groupedSlot.openSlots.length) groupedSlot.status = "mixed";
    result.push(groupedSlot);
  }

  return result.sort((left, right) => new Date(left.startAt) - new Date(right.startAt));
});
const selectedOpenDurationGroups = computed(() => {
  if (!selectedBooking.value?.openSlots) return [];
  const groups = new Map();
  for (const slot of selectedBooking.value.openSlots) {
    const duration = slot.durationMinutes || Math.round((new Date(slot.endAt) - new Date(slot.startAt)) / 60000);
    if (!groups.has(duration)) groups.set(duration, []);
    groups.get(duration).push({ id: slot.doctorId, name: slot.doctorName });
  }
  return [...groups.entries()].sort(([left], [right]) => left - right).map(([duration, doctors]) => ({ duration, doctors }));
});
const selectedBookedSlots = computed(() => selectedBooking.value?.bookedSlots || []);
const selectScheduleSlot = (slot) => {
  selectedBooking.value = slot;
};
const moveSchedule = (amount) => {
  scheduleDate.value = addDays(
    scheduleDate.value,
    scheduleMode.value === "day" ? amount : amount * 7,
  );
};

const fetchAllPages = async (path) => {
  const rows = [];
  let page = 1;
  let totalPages = 1;
  do {
    const response = await fetch(`${API}${path}${path.includes("?") ? "&" : "?"}page=${page}&limit=100`, { headers: authHeaders() });
    if (!response.ok) throw new Error("Reception data could not be loaded.");
    const result = await response.json();
    rows.push(...(result.rows || result));
    totalPages = result.totalPages || 1;
    page += 1;
  } while (page <= totalPages);
  return rows;
};

const loadScheduleData = async () => {
  if (session.value?.role !== "receptionist") return;
  scheduleLoading.value = true;
  try {
    const from = key(scheduleDates.value[0]);
    const to = key(scheduleDates.value[scheduleDates.value.length - 1]);
    const params = new URLSearchParams({ from, to, status: scheduleStatusFilter.value });
    if (scheduleDoctorFilter.value !== "all") params.set("doctorId", scheduleDoctorFilter.value);
    const response = await fetch(`${API}/schedule?${params}`, { headers: authHeaders() });
    if (!response.ok) throw new Error("Schedule could not be loaded.");
    const result = await response.json();
    scheduleSlots.value = result.slots || [];
  } catch (error) {
    toast.add({ severity: "error", summary: "Could not load schedule", detail: error.message, life: 5000 });
  } finally {
    scheduleLoading.value = false;
  }
};

const loadReceptionData = async () => {
  if (session.value?.role !== "receptionist") return;
  receptionistLoading.value = true;
  try {
    const [users, doctors] = await Promise.all([
      fetchAllPages("/users"),
      fetchAllPages("/doctors"),
    ]);
    receptionistUsers.value = users;
    receptionistDoctors.value = doctors;
    await loadScheduleData();
  } catch (error) {
    toast.add({ severity: "error", summary: "Could not load front desk data", detail: error.message, life: 5000 });
  } finally {
    receptionistLoading.value = false;
  }
};
watch([scheduleDate, scheduleMode, scheduleDoctorFilter, scheduleStatusFilter], loadScheduleData);
</script>

<template>
  <div v-if="!session" class="login-page">
    <div class="login-visual">
      <div class="stamp">KLINIC <small>care / in rhythm</small></div>
      <div>
        <span class="kicker">A calmer care desk</span>
        <h1>Good care starts with a clear next step.</h1>
        <p>
          One place for patients to find time, and teams to keep the day moving.
        </p>
      </div>
    </div>
    <form class="login-card" @submit.prevent="signIn">
      <div class="wordmark"><span>k.</span> Klinic</div>
      <span class="kicker">Welcome back</span>
      <h2>Sign in to your care desk.</h2>
      <p class="muted">Explore the patient or receptionist experience.</p>
      <label>Email<InputText v-model="loginEmail" type="email" /></label
      ><label
        >Password<Password
          v-model="loginPassword"
          :feedback="false"
          toggleMask /></label
      ><Message v-if="loginError" severity="error" :closable="false">{{
        loginError
      }}</Message
      ><Button
        type="submit"
        label="Sign in"
        icon="pi pi-arrow-right"
        iconPos="right"
      />
      <div class="demo-accounts">
        <button type="button" @click="loginEmail = 'patient@test.com'">
          Patient · patient@test.com</button
        ><button type="button" @click="loginEmail = 'receptionist@test.com'">
          Reception · receptionist@test.com
        </button>
      </div>
    </form>
  </div>
  <div v-else-if="doctorsLoading && !doctors.length" class="page-loading">
    <ProgressSpinner strokeWidth="4" />
    <span class="kicker">Preparing your care desk</span>
    <h2>Finding the care team…</h2>
    <p>Loading doctors and their availability.</p>
  </div>
  <div v-else class="shell">
    <aside class="sidebar">
      <div class="wordmark"><span>k.</span> Klinic</div>
      <div class="profile">
        <span class="kicker">{{
          session.role === "patient" ? "Patient portal" : "Front desk"
        }}</span
        ><strong>{{ session.name }}</strong>
      </div>
      <nav>
        <button
          v-if="session.role === 'patient'"
          :class="{ active: screen === 'booking' }"
          @click="screen = 'booking'"
        >
          <i class="pi pi-calendar" />Find an appointment
        </button
        ><button
          v-if="session.role === 'receptionist'"
          :class="{ active: screen === 'schedule' }"
          @click="screen = 'schedule'"
        >
          <i class="pi pi-th-large" />Schedule board
        </button>
        <button
          v-if="session.role === 'receptionist'"
          :class="{ active: screen === 'patients' }"
          @click="screen = 'patients'"
        >
          <i class="pi pi-users" />Patients
        </button>
        <button
          v-if="session.role === 'receptionist'"
          :class="{ active: screen === 'doctors' }"
          @click="screen = 'doctors'"
        >
          <i class="pi pi-user-md" />Doctors
        </button>
      </nav>
      <div class="sidebar-bottom">
        <small><i class="pi pi-shield" /> Private local session</small
        ><button @click="signOut"><i class="pi pi-sign-out" />Sign out</button>
      </div>
    </aside>
    <main class="content">
      <section v-if="screen === 'booking'" class="page">
        <header class="page-header">
          <div>
            <span class="kicker">Patient portal</span>
            <h1>Find your next appointment.</h1>
            <p>
              Choose a doctor, find a moment that works, and leave the rest to
              us.
            </p>
          </div>
        </header>
        <Message v-if="apiError" severity="error" :closable="false">{{
          apiError
        }}</Message>
        <div class="booking-layout">
          <div class="doctor-panel" @scroll="handleDoctorScroll">
            <div class="section-label">
              <span>Care team</span><small>{{ doctors.length }} doctors</small>
            </div>
            <small v-if="doctorsLoading">Loading doctors…</small
            ><button
              v-for="doctor in doctors"
              :key="doctor.id"
              class="doctor-card"
              :class="{
                selected: selectedDoctor && selectedDoctor.id === doctor.id,
              }"
              @click="chooseDoctor(doctor)"
            >
              <span class="avatar">{{
                doctor.name
                  .split(" ")
                  .slice(1)
                  .map((part) => part[0])
                  .join("")
              }}</span
              ><span
                ><strong>{{ doctor.name }}</strong
                ><small>{{ doctor.specialization }}</small></span
              ><i class="pi pi-chevron-right" /></button
            ><small
              v-if="!doctorsLoading && doctorsPage < doctorsTotalPages"
              class="scroll-hint"
              >Scroll for more doctors</small
            >
          </div>
          <div class="availability-panel">
            <div v-if="selectedDoctor">
              <div class="panel-head">
                <div>
                  <span class="kicker">Availability</span>
                  <h2>{{ selectedDoctor.name }}</h2>
                </div>
                <span class="live-pill"
                  ><b />
                  {{ availabilityLoading ? "Loading…" : "Open slots" }}</span
                >
              </div>
              <div v-if="availabilityLoading" class="availability-loading">
                <ProgressSpinner strokeWidth="4" />
                <span>Refreshing open slots…</span>
              </div>
              <div class="availability-range">
                <label
                  >From<DatePicker
                    v-model="fromDate"
                    dateFormat="yy-mm-dd"
                    :minDate="today"
                    :maxDate="maxAvailabilityDate" /></label
                ><label
                  >To<DatePicker
                    v-model="toDate"
                    dateFormat="yy-mm-dd"
                    :minDate="fromDate"
                    :maxDate="maxToDate" /></label
                >
              </div>
              <div class="date-strip">
                <button
                  v-for="day in availabilityDays"
                  :key="day.date"
                  :class="{ selected: selectedDate === day.date }"
                  @click="
                    selectedDate = day.date;
                    selectedSlot = null;
                  "
                >
                  <small>{{
                    new Intl.DateTimeFormat("en-US", {
                      weekday: "short",
                    }).format(new Date(`${day.date}T12:00:00`))
                  }}</small
                  ><strong>{{
                    new Date(`${day.date}T12:00:00`).getDate()
                  }}</strong>
                </button>
              </div>
              <SlotGrid
                :slots="patientSlots"
                mode="patient"
                :selected-id="selectedSlot?.id"
                @select="selectedSlot = $event"
              />
              <div class="booking-bar">
                <div>
                  <span class="kicker">Selected time</span
                  ><strong>{{
                    selectedSlot
                      ? `${formatDate(selectedSlot.startAt)}, ${time(selectedSlot.startAt)}`
                      : "Choose a slot above"
                  }}</strong>
                </div>
                <Button
                  label="Book this time"
                  icon="pi pi-arrow-right"
                  iconPos="right"
                  :disabled="!selectedSlot || bookingBusy"
                  :loading="bookingBusy"
                  @click="reviewBooking"
                />
              </div>
              <Message v-if="bookingError" severity="warn" :closable="false">{{
                bookingError
              }}</Message>
            </div>
            <div v-else class="empty-state">
              <i class="pi pi-user" />
              <h2>Choose a doctor</h2>
              <p>Select a doctor to load live availability.</p>
            </div>
          </div>
        </div>
      </section>
      <section v-else-if="screen === 'patients'" class="page">
        <header class="page-header">
          <div><span class="kicker">Front desk</span><h1>Patients</h1><p>Searchable patient records from the backend.</p></div>
        </header>
        <div class="data-panel">
          <ProgressSpinner v-if="receptionistLoading" strokeWidth="4" />
          <DataTable v-else :value="receptionistUsers" paginator :rows="15" stripedRows responsiveLayout="scroll">
            <Column field="name" header="Name" sortable />
            <Column field="email" header="Email" sortable />
            <Column field="role" header="Role" sortable />
            <Column header="Phone"><template #body="{ data }">{{ data.patient?.phone || "—" }}</template></Column>
          </DataTable>
        </div>
      </section>
      <section v-else-if="screen === 'doctors'" class="page">
        <header class="page-header">
          <div><span class="kicker">Front desk</span><h1>Doctors</h1><p>Care team records and consultation settings.</p></div>
        </header>
        <div class="data-panel">
          <ProgressSpinner v-if="receptionistLoading" strokeWidth="4" />
          <DataTable v-else :value="receptionistDoctors" paginator :rows="15" stripedRows responsiveLayout="scroll">
            <Column field="name" header="Doctor" sortable />
            <Column field="specialization" header="Specialization" sortable />
            <Column field="consultationMinutes" header="Minutes" sortable />
          </DataTable>
        </div>
      </section>
      <section v-else-if="screen === 'schedule'" class="page">
        <header class="page-header">
          <div>
            <span class="kicker">Front desk</span>
            <h1>Keep the day in rhythm.</h1>
            <p>
              See every doctor, every opening, and every patient in one quiet
              view.
            </p>
          </div>
          <div class="mode-switch">
            <SelectButton
              v-model="scheduleMode"
              :options="scheduleModes"
              optionLabel="label"
              optionValue="value"
            />
          </div>
        </header>
        <div class="schedule-toolbar">
          <Button
            text
            icon="pi pi-chevron-left"
            aria-label="Previous"
            @click="moveSchedule(-1)"
          /><strong>{{
            scheduleMode === "day"
              ? formatDate(scheduleDate)
              : `${formatDate(scheduleDate)} – ${formatDate(addDays(scheduleDate, 6))}`
          }}</strong
          ><Button
            text
            icon="pi pi-chevron-right"
            aria-label="Next"
            @click="moveSchedule(1)"
          /><Button
            text
            label="Today"
            @click="scheduleDate = new Date(today)"
          /><span class="toolbar-spacer" /><label class="schedule-filter"
            >Doctor<Select
              v-model="scheduleDoctorFilter"
              :options="[{ label: 'All doctors', value: 'all' }, ...receptionistDoctors.map((doctor) => ({ label: doctor.name, value: doctor.id }))]"
              optionLabel="label"
              optionValue="value"
              aria-label="Filter schedule by doctor"
            /></label
          ><label class="schedule-filter"
            >Status<Select
              v-model="scheduleStatusFilter"
              :options="scheduleStatusOptions"
              optionLabel="label"
              optionValue="value"
              aria-label="Filter schedule by status"
            /></label
          ><span class="legend"
            ><span><b class="booked-dot" />Booked</span
            ><span><b class="open-dot" />Open</span></span
          >
        </div>
        <div v-if="scheduleLoading" class="schedule-loading" role="status" aria-live="polite">
          <ProgressSpinner strokeWidth="4" />
          <strong>Loading the schedule</strong>
          <span>Gathering appointments and availability for {{ receptionistDoctors.length }} doctors…</span>
        </div>
        <template v-else>
          <SlotGrid
            :slots="displayScheduleSlots"
            :days="scheduleDates.map(key)"
            :mode="scheduleMode"
            :selected-id="selectedBooking?.id"
            @select="selectScheduleSlot"
          />
          <div class="schedule-note">
            <i class="pi pi-info-circle" /> Click any booking to see patient,
            doctor, status, and notes.
          </div>
        </template>
      </section>
    </main>
  </div>
  <Dialog
    v-model:visible="bookingReviewVisible"
    modal
    header="Confirm your appointment"
    :style="{ width: 'min(92vw, 460px)' }"
  >
    <div class="booking-review" v-if="selectedSlot && selectedDoctor">
      <span class="review-icon pi pi-calendar" />
      <span class="kicker">Ready to book</span>
      <h2>Do you want to proceed?</h2>
      <p>Check the details before confirming your appointment.</p>
      <div class="review-summary">
        <div><span>Doctor</span><strong>{{ selectedDoctor.name }}</strong></div>
        <div><span>Date</span><strong>{{ formatDate(selectedSlot.startAt) }}</strong></div>
        <div><span>Time</span><strong>{{ time(selectedSlot.startAt) }} – {{ time(selectedSlot.endAt) }}</strong></div>
      </div>
      <div class="review-actions">
        <Button label="Not now" severity="secondary" outlined @click="bookingReviewVisible = false" />
        <Button label="Yes, book this time" icon="pi pi-check" iconPos="right" :loading="bookingBusy" @click="book" />
      </div>
    </div>
  </Dialog>

  <Dialog
    :visible="Boolean(selectedBooking)"
    modal
    :header="selectedBooking?.timeGroup ? 'Schedule details' : (selectedBooking?.status === 'open' ? 'Open doctors' : 'Booking details')"
    :style="{ width: 'min(92vw, 430px)' }"
    @update:visible="selectedBooking = null"
    ><div v-if="selectedBooking?.timeGroup" class="booking-details">
      <span class="kicker">Time group</span>
      <h2>{{ time(selectedBooking.startAt) }}</h2>
      <p class="slot-dialog-time">
        {{ formatDate(selectedBooking.startAt) }},
        {{ time(selectedBooking.startAt) }} – {{ time(selectedBooking.endAt) }}
      </p>
      <div v-if="selectedBookedSlots.length" class="duration-group">
        <div class="duration-group-heading"><strong>Booked</strong><span>{{ selectedBookedSlots.length }}</span></div>
        <ul class="available-doctor-list booked-list">
          <li v-for="booking in selectedBookedSlots" :key="booking.id">
            <span class="avatar">{{ booking.doctorName.split(" ").map((part) => part[0]).join("") }}</span>
            <span><strong>{{ booking.doctorName }}</strong><small>{{ booking.patientName }} · {{ booking.statusLabel }}</small><small class="booking-time">{{ time(booking.startAt) }} – {{ time(booking.endAt) }}</small></span>
          </li>
        </ul>
      </div>
      <div v-for="group in selectedOpenDurationGroups" :key="group.duration" class="duration-group">
        <div class="duration-group-heading"><strong>{{ group.duration }} minutes</strong><span>{{ group.doctors.length }} open</span></div>
        <ul class="available-doctor-list">
          <li v-for="doctor in group.doctors" :key="doctor.id">
            <span class="avatar">{{ doctor.name.split(" ").map((part) => part[0]).join("") }}</span>
            <strong>{{ doctor.name }}</strong>
          </li>
        </ul>
      </div>
    </div><div v-else-if="selectedBooking?.status === 'open'" class="booking-details">
      <span class="kicker">Open slot</span>
      <h2>{{ selectedBooking.doctorName }}</h2>
      <dl>
        <dt>Time</dt>
        <dd>
          {{ formatDate(selectedBooking.startAt) }},
          {{ time(selectedBooking.startAt) }} –
          {{ time(selectedBooking.endAt) }}
        </dd>
        <dt>Note</dt>
        <dd>{{ selectedBooking.note }}</dd>
      </dl>
    </div><div v-else-if="selectedBooking" class="booking-details">
      <span class="kicker">{{ selectedBooking.statusLabel }}</span>
      <h2>{{ selectedBooking.patientName }}</h2>
      <dl>
        <dt>Doctor</dt>
        <dd>{{ selectedBooking.doctorName }}</dd>
        <dt>Time</dt>
        <dd>
          {{ formatDate(selectedBooking.startAt) }},
          {{ time(selectedBooking.startAt) }} –
          {{ time(selectedBooking.endAt) }}
        </dd>
        <dt>Note</dt>
        <dd>{{ selectedBooking.note }}</dd>
      </dl>
    </div></Dialog
  >
  <Toast position="top-right" />
</template>
