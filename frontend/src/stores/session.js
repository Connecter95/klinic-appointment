import { computed, ref } from "vue";
import { defineStore } from "pinia";

const storageKey = "klinic-session";
const readStoredSession = () => {
  try {
    return JSON.parse(localStorage.getItem(storageKey) || "null");
  } catch {
    return null;
  }
};

export const useSessionStore = defineStore("session", () => {
  const session = ref(readStoredSession());
  const isAuthenticated = computed(() => Boolean(session.value));
  const role = computed(() => session.value?.role || null);

  const setSession = (value) => {
    session.value = value;
    if (value) localStorage.setItem(storageKey, JSON.stringify(value));
    else localStorage.removeItem(storageKey);
  };

  const signOut = () => setSession(null);

  return { session, isAuthenticated, role, setSession, signOut };
});
