import { computed, ref, watch } from "vue";

export const useReceptionSchedule = ({ receptionApi, session, toast, today, key, addDays }) => {
  const mode = ref("day");
  const modes = [{ label: "Day", value: "day" }, { label: "Week", value: "week" }];
  const date = ref(new Date(today));
  const doctorFilter = ref("all");
  const statusFilter = ref("all");
  const statusOptions = [
    { label: "All statuses", value: "all" },
    { label: "Open", value: "open" },
    { label: "Pending", value: "pending" },
    { label: "Approved", value: "approved" },
  ];
  const slots = ref([]);
  const loading = ref(false);
  const selectedBooking = ref(null);
  const dates = computed(() => mode.value === "day" ? [date.value] : Array.from({ length: 7 }, (_, index) => addDays(date.value, index)));
  const displaySlots = computed(() => {
    const grouped = new Map();
    const result = [];
    for (const slot of slots.value) {
      if (doctorFilter.value !== "all") {
        result.push(slot.status === "open" ? { ...slot, compactOpen: true } : slot);
        continue;
      }
      const groupKey = `${slot.date}|${slot.startAt}`;
      const existing = grouped.get(groupKey);
      if (existing) {
        if (slot.status === "open") {
          existing.openSlots.push(slot);
          existing.availableDoctors.push({ id: slot.doctorId, name: slot.doctorName, durationMinutes: slot.durationMinutes });
        } else existing.bookedSlots.push(slot);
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
        availableDoctors: slot.status === "open" ? [{ id: slot.doctorId, name: slot.doctorName, durationMinutes: slot.durationMinutes }] : [],
      });
    }
    for (const group of grouped.values()) {
      if (group.bookedSlots.length && group.openSlots.length) group.status = "mixed";
      result.push(group);
    }
    return result.sort((left, right) => new Date(left.startAt) - new Date(right.startAt));
  });

  const load = async () => {
    if (session.value?.role !== "receptionist") return;
    loading.value = true;
    try {
      const from = key(dates.value[0]);
      const to = key(dates.value[dates.value.length - 1]);
      const params = new URLSearchParams({ from, to, status: statusFilter.value });
      if (doctorFilter.value !== "all") params.set("doctorId", doctorFilter.value);
      const result = await receptionApi.getSchedule({ from, to, status: statusFilter.value, ...(doctorFilter.value !== "all" ? { doctorId: doctorFilter.value } : {}) });
      slots.value = result.slots || [];
    } catch (error) {
      toast.add({ severity: "error", summary: "Could not load schedule", detail: error.message, life: 5000 });
    } finally {
      loading.value = false;
    }
  };

  watch([date, mode, doctorFilter, statusFilter], load);
  return { mode, modes, date, doctorFilter, statusFilter, statusOptions, slots, loading, selectedBooking, dates, displaySlots, load, move: (amount) => { date.value = addDays(date.value, mode.value === "day" ? amount : amount * 7); } };
};
