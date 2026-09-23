export const createAuthApi = (http) => ({
  login: (email, password) => http.post("/auth/login", { email, password }),
});
