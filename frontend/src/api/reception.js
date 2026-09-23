export const createReceptionApi = (http) => ({
  getSchedule: (params) => http.get(`/schedule?${new URLSearchParams(params)}`),
  getUsers: ({ page = 1, limit = 100 } = {}) => http.get(`/users?page=${page}&limit=${limit}`),
  getDoctors: ({ page = 1, limit = 100 } = {}) => http.get(`/doctors?page=${page}&limit=${limit}`),
});
