import { createApp } from 'vue';
import { createPinia } from 'pinia';
import PrimeVue from 'primevue/config';
import Aura from '@primevue/themes/aura';
import ToastService from 'primevue/toastservice';
import 'primeicons/primeicons.css';
import './styles.css';
import App from './App.vue';
import { router } from './router';

const app = createApp(App);
app
  .use(createPinia())
  .use(router)
  .use(PrimeVue, { theme: { preset: Aura } })
  .use(ToastService);

router.isReady()
  .catch((error) => console.error('Initial route resolution failed:', error))
  .finally(() => app.mount('#app'));
