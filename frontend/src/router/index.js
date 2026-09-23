import { createRouter, createWebHistory } from "vue-router";
import LoginView from "../views/LoginView.vue";
import ReceptionDoctorsView from "../views/ReceptionDoctorsView.vue";
import ReceptionPatientsView from "../views/ReceptionPatientsView.vue";
import ReceptionScheduleView from "../views/ReceptionScheduleView.vue";
import PatientBookingView from "../views/PatientBookingView.vue";

const roleHome = (role) => role === "receptionist" ? "/reception/schedule" : "/patient/booking";

export const routes = [
  { path: "/", redirect: "/patient/booking" },
  { path: "/login", name: "login", component: LoginView, meta: { public: true } },
  { path: "/patient/booking", name: "patient-booking", component: PatientBookingView, meta: { roles: ["patient"] } },
  { path: "/reception/schedule", name: "reception-schedule", component: ReceptionScheduleView, meta: { roles: ["receptionist"] } },
  { path: "/reception/patients", name: "reception-patients", component: ReceptionPatientsView, meta: { roles: ["receptionist"] } },
  { path: "/reception/doctors", name: "reception-doctors", component: ReceptionDoctorsView, meta: { roles: ["receptionist"] } },
  { path: "/:pathMatch(.*)*", redirect: "/login" },
];

const readSession = () => {
  try {
    return JSON.parse(localStorage.getItem("klinic-session") || "null");
  } catch {
    return null;
  }
};

export const router = createRouter({
  history: createWebHistory(),
  routes,
  scrollBehavior: () => ({ top: 0 }),
});

router.beforeEach((to) => {
  const session = readSession();
  if (to.meta.public && session) return roleHome(session.role);
  if (!to.meta.public && !session) return { name: "login", query: { redirect: to.fullPath } };
  if (to.meta.roles && !to.meta.roles.includes(session.role)) return roleHome(session.role);
  return true;
});
