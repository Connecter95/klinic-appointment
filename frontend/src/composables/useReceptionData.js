import { ref } from "vue";

export const useReceptionData = ({ receptionApi, session, toast, onDoctorsLoaded }) => {
  const users = ref([]);
  const doctors = ref([]);
  const loading = ref(false);

  const fetchAllPages = async (resource) => {
    const rows = [];
    let page = 1;
    let totalPages = 1;
    do {
      const result = await (resource === "users"
        ? receptionApi.getUsers({ page, limit: 100 })
        : receptionApi.getDoctors({ page, limit: 100 }));
      rows.push(...(result.rows || result));
      totalPages = result.totalPages || 1;
      page += 1;
    } while (page <= totalPages);
    return rows;
  };

  const load = async () => {
    if (session.value?.role !== "receptionist") return;
    loading.value = true;
    try {
      const [userRows, doctorRows] = await Promise.all([fetchAllPages("users"), fetchAllPages("doctors")]);
      users.value = userRows;
      doctors.value = doctorRows;
      await onDoctorsLoaded?.();
    } catch (error) {
      toast.add({ severity: "error", summary: "Could not load front desk data", detail: error.message, life: 5000 });
    } finally {
      loading.value = false;
    }
  };

  return { users, doctors, loading, fetchAllPages, load };
};
