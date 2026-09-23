export const createPatientApi = (http) => ({
  getDoctors: ({ page = 1, limit = 10 } = {}) => http.get(`/doctors?page=${page}&limit=${limit}`),
  getAvailability: (doctorId, from, to) => http.get(`/doctors/${doctorId}/available-slots?from=${from}&to=${to}`),
  createAppointment: (body) => http.post("/appointments", body),
});
