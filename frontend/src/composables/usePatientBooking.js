import { computed, ref, watch } from "vue";

export const usePatientBooking = ({ patientApi, session, toast, today }) => {
  const doctors = ref([]);
  const selectedDoctor = ref(null);
  const fromDate = ref(new Date(today));
  const toDate = ref(new Date(today.getTime() + 7 * 86400000));
  const selectedDate = ref(formatDateKey(fromDate.value));
  const selectedSlot = ref(null);
  const doctorsPage = ref(0);
  const doctorsTotalPages = ref(1);
  const doctorsLoading = ref(false);
  const availabilityLoading = ref(false);
  const apiError = ref("");
  const availabilityDays = ref([]);

  const maxAvailabilityDate = computed(() => addDays(today, 30));
  const maxToDate = computed(() => {
    const rangeLimit = addDays(fromDate.value, 29);
    return rangeLimit < maxAvailabilityDate.value ? rangeLimit : maxAvailabilityDate.value;
  });
  const patientSlots = computed(() =>
    availabilityDays.value.find((day) => day.date === selectedDate.value)?.slots || [],
  );

  const chooseDoctor = (doctor) => {
    selectedDoctor.value = doctor;
    selectedSlot.value = null;
  };

  const loadDoctors = async (append = false) => {
    if (doctorsLoading.value || (append && doctorsPage.value >= doctorsTotalPages.value)) return;
    doctorsLoading.value = true;
    apiError.value = "";
    try {
      const nextPage = append ? doctorsPage.value + 1 : 1;
      const result = await patientApi.getDoctors({ page: nextPage, limit: 10 });
      const rows = result.rows || result;
      doctors.value = append ? [...doctors.value, ...rows] : rows;
      doctorsPage.value = result.page || nextPage;
      doctorsTotalPages.value = result.totalPages || 1;
      if (!selectedDoctor.value && doctors.value.length) selectedDoctor.value = doctors.value[0];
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
      const from = formatDateKey(fromDate.value);
      const to = formatDateKey(toDate.value);
      const rangeLength = Math.floor((toDate.value - fromDate.value) / 86400000) + 1;
      if (rangeLength < 1 || rangeLength > 30) throw new Error("Choose a date range between 1 and 30 days.");
      selectedDate.value = from;
      const result = await patientApi.getAvailability(selectedDoctor.value.id, from, to);
      availabilityDays.value = result.days || [];
    } catch (error) {
      apiError.value = error.message;
      availabilityDays.value = [];
      toast.add({ severity: "error", summary: "Availability unavailable", detail: error.message, life: 5000 });
    } finally {
      availabilityLoading.value = false;
    }
  };

  watch([selectedDoctor, fromDate, toDate], loadAvailability);
  watch(fromDate, (value) => {
    if (toDate.value < value) toDate.value = value;
    if (toDate.value > maxToDate.value) toDate.value = maxToDate.value;
  });

  return {
    doctors, selectedDoctor, fromDate, toDate, selectedDate, selectedSlot,
    doctorsPage, doctorsTotalPages, doctorsLoading, availabilityLoading, apiError,
    availabilityDays, patientSlots, maxAvailabilityDate, maxToDate,
    chooseDoctor, loadDoctors, loadAvailability,
    setSelectedDate: (date) => { selectedDate.value = date; selectedSlot.value = null; },
  };
};

const formatDateKey = (date) => {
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
