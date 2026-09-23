<script setup>
import { computed, onMounted, ref, watch } from "vue";
import Button from "primevue/button";
import Dialog from "primevue/dialog";
import Toast from "primevue/toast";
import ProgressSpinner from "primevue/progressspinner";
import { useToast } from "primevue/usetoast";
import LoginView from "./views/LoginView.vue";
import ReceptionPatientsView from "./views/ReceptionPatientsView.vue";
import ReceptionDoctorsView from "./views/ReceptionDoctorsView.vue";
import ReceptionScheduleView from "./views/ReceptionScheduleView.vue";
import PatientBookingView from "./views/PatientBookingView.vue";
import { useSessionStore } from "./stores/session";
import { storeToRefs } from "pinia";
import { email as emailRule, required, useValidation } from "./composables/useValidation";
import { createHttpClient } from "./services/http";
import { createAuthApi } from "./api/auth";
import { createPatientApi } from "./api/patient";
import { createReceptionApi } from "./api/reception";
import { usePatientBooking } from "./composables/usePatientBooking";
import { useReceptionData } from "./composables/useReceptionData";
import { useReceptionSchedule } from "./composables/useReceptionSchedule";
import { useRoute, useRouter } from "vue-router";

const toast = useToast();
const router = useRouter();
const route = useRoute();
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

const sessionStore = useSessionStore();
const { session } = storeToRefs(sessionStore);
const api = createHttpClient({ getToken: () => session.value?.token });
const authApi = createAuthApi(api);
const patientApi = createPatientApi(api);
const receptionApi = createReceptionApi(api);
const patientBooking = usePatientBooking({ patientApi, session, toast, today });
const {
  doctors, selectedDoctor, fromDate, toDate, selectedDate, selectedSlot,
  doctorsPage, doctorsTotalPages, doctorsLoading, availabilityLoading, apiError,
  availabilityDays, patientSlots, maxAvailabilityDate, maxToDate,
  chooseDoctor, loadDoctors, loadAvailability, setSelectedDate,
} = patientBooking;
const loginForm = useValidation(
  { email: "patient@test.com", password: "password" },
  { email: [required("Email"), emailRule], password: [required("Password")] },
);
const loginError = ref("");
const signIn = async () => {
  if (!loginForm.validate()) {
    loginError.value = Object.values(loginForm.errors)[0];
    return;
  }
  try {
    const result = await authApi.login(loginForm.values.email, loginForm.values.password);
    const account = accounts[loginForm.values.email.toLowerCase()];
    const user = result.user || {};
    sessionStore.setSession({
      token: result.token,
      email: loginForm.values.email,
      role: user.role || account?.role,
      name: user.name || account?.name || loginForm.values.email,
      user,
    });
  } catch (error) {
    if (error.status === 401 || error.status === 400) {
      loginError.value = "The backend rejected these credentials.";
      toast.add({ severity: "error", summary: "Sign in failed", detail: loginError.value, life: 4000 });
      return;
    }
    loginError.value = "The backend could not be reached. Start the API and try again.";
    toast.add({ severity: "error", summary: "Connection failed", detail: loginError.value, life: 5000 });
    return;
  }
  const destination = session.value.role === "receptionist" ? "/reception/schedule" : "/patient/booking";
  screen.value = session.value.role === "receptionist" ? "schedule" : "booking";
  await router.push(destination);
  void Promise.allSettled([loadDoctors(), receptionData.load()]);
};
const signOut = () => {
  sessionStore.signOut();
  router.push({ name: "login" });
};

const screenForRoute = (path) => {
  if (path.includes("/reception/schedule")) return "schedule";
  if (path.includes("/reception/patients")) return "patients";
  if (path.includes("/reception/doctors")) return "doctors";
  return "booking";
};
const screen = ref(screenForRoute(route.path));
const navigateTo = (nextScreen) => {
  screen.value = nextScreen;
  const paths = {
    booking: "/patient/booking",
    schedule: "/reception/schedule",
    patients: "/reception/patients",
    doctors: "/reception/doctors",
  };
  router.push(paths[nextScreen]);
};
const updateBookingDateRange = (range) => {
  const [from, to] = range || [];
  if (!from || !to) return;
  const rangeLength = Math.floor((to - from) / 86400000) + 1;
  if (rangeLength > 30) {
    toast.add({ severity: "warn", summary: "Date range is too long", detail: "Choose a range of 30 days or less.", life: 4000 });
    return;
  }
  fromDate.value = from;
  toDate.value = to;
};
const receptionSchedule = useReceptionSchedule({ receptionApi, session, toast, today, key, addDays });
const receptionData = useReceptionData({ receptionApi, session, toast, onDoctorsLoaded: receptionSchedule.load });
const { users: receptionistUsers, doctors: receptionistDoctors, loading: receptionistLoading } = receptionData;
const { mode: scheduleMode, modes: scheduleModes, date: scheduleDate, doctorFilter: scheduleDoctorFilter, statusFilter: scheduleStatusFilter, statusOptions: scheduleStatusOptions, loading: scheduleLoading, selectedBooking, dates: scheduleDates, displaySlots: displayScheduleSlots, move: moveSchedule, load: loadScheduleData } = receptionSchedule;
const bookingReviewVisible = ref(false);
const bookingFailureVisible = ref(false);
const bookingFailureMessage = ref("");
const bookingError = ref("");
const bookingBusy = ref(false);
const handleDoctorScroll = (event) => {
  const element = event.currentTarget;
  if (element.scrollTop + element.clientHeight >= element.scrollHeight - 40)
    loadDoctors(true);
};
onMounted(() => {
  if (session.value) {
    if (session.value.role === "patient") loadDoctors();
    else receptionData.load();
    screen.value = screenForRoute(route.path);
  }
});
watch(() => route.path, (path) => {
  screen.value = screenForRoute(path);
});
const book = async () => {
  if (!selectedSlot.value) return;
  const bookingDoctorName = selectedDoctor.value.name;
  const bookingStartAt = selectedSlot.value.startAt;
  bookingReviewVisible.value = false;
  bookingBusy.value = true;
  bookingError.value = "";
  try {
    await patientApi.createAppointment({
        doctorId: selectedDoctor.value.id,
        startAt: selectedSlot.value.startAt,
        endAt: selectedSlot.value.endAt,
    });
    await loadAvailability();
    toast.add({ severity: "success", summary: "Appointment confirmed", detail: `${bookingDoctorName} · ${time(bookingStartAt)}`, life: 5000 });
  } catch (error) {
    if (error.status === 409) {
      showBookingFailure("That slot was just booked by someone else. Please choose another.");
      await loadAvailability();
      return;
    }
    if (error.status === 400) {
      showBookingFailure("You already have an active appointment. Complete or cancel it before booking another.");
      return;
    }
    showBookingFailure(
      error.status >= 500 || error.message === "Request failed with status 500."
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
</script>

<template>
  <LoginView v-if="!session" :form="loginForm" :error="loginError" @submit="signIn" />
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
          @click="navigateTo('booking')"
        >
          <i class="pi pi-calendar" />Find an appointment
        </button
        ><button
          v-if="session.role === 'receptionist'"
          :class="{ active: screen === 'schedule' }"
          @click="navigateTo('schedule')"
        >
          <i class="pi pi-th-large" />Schedule board
        </button>
        <button
          v-if="session.role === 'receptionist'"
          :class="{ active: screen === 'patients' }"
          @click="navigateTo('patients')"
        >
          <i class="pi pi-users" />Patients
        </button>
        <button
          v-if="session.role === 'receptionist'"
          :class="{ active: screen === 'doctors' }"
          @click="navigateTo('doctors')"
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
      <PatientBookingView
        v-if="screen === 'booking'"
        :doctors="doctors"
        :selected-doctor="selectedDoctor"
        :doctors-loading="doctorsLoading"
        :doctors-page="doctorsPage"
        :doctors-total-pages="doctorsTotalPages"
        :api-error="apiError"
        :availability-loading="availabilityLoading"
        :availability-days="availabilityDays"
        :selected-date="selectedDate"
        :selected-slot="selectedSlot"
        :from-date="fromDate"
        :to-date="toDate"
        :today="today"
        :max-availability-date="maxAvailabilityDate"
        :max-to-date="maxToDate"
        :booking-busy="bookingBusy"
        :booking-error="bookingError"
        :patient-slots="patientSlots"
        :format-date="formatDate"
        :time="time"
        @doctor-scroll="handleDoctorScroll"
        @choose-doctor="chooseDoctor"
        @update:date-range="updateBookingDateRange"
        @select-date="selectedDate = $event; selectedSlot = null"
        @select-slot="selectedSlot = $event"
        @book="reviewBooking"
      />
      <ReceptionPatientsView v-else-if="screen === 'patients'" :users="receptionistUsers" :loading="receptionistLoading" />
      <ReceptionDoctorsView v-else-if="screen === 'doctors'" :doctors="receptionistDoctors" :loading="receptionistLoading" />
      <ReceptionScheduleView
        v-else-if="screen === 'schedule'"
        :schedule-mode="scheduleMode"
        :schedule-modes="scheduleModes"
        :schedule-date="scheduleDate"
        :schedule-loading="scheduleLoading"
        :receptionist-doctors="receptionistDoctors"
        :schedule-doctor-filter="scheduleDoctorFilter"
        :schedule-status-filter="scheduleStatusFilter"
        :schedule-status-options="scheduleStatusOptions"
        :schedule-dates="scheduleDates"
        :schedule-slots="displayScheduleSlots"
        :selected-booking="selectedBooking"
        :format-date="formatDate"
        :add-days="addDays"
        :key-for-date="key"
        @update:schedule-mode="scheduleMode = $event"
        @update:schedule-date="scheduleDate = $event"
        @update:schedule-doctor-filter="scheduleDoctorFilter = $event"
        @update:schedule-status-filter="scheduleStatusFilter = $event"
        @move="moveSchedule"
        @select="selectScheduleSlot"
      />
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
