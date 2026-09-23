<script setup>
import Button from "primevue/button";
import InputText from "primevue/inputtext";
import Password from "primevue/password";
import Message from "primevue/message";

defineProps({
  form: { type: Object, required: true },
  error: { type: String, default: "" },
});

defineEmits(["submit"]);
</script>

<template>
  <div class="login-page">
    <div class="login-visual">
      <div class="stamp">KLINIC <small>care / in rhythm</small></div>
      <div>
        <span class="kicker">A calmer care desk</span>
        <h1>Good care starts with a clear next step.</h1>
        <p>One place for patients to find time, and teams to keep the day moving.</p>
      </div>
    </div>
    <form class="login-card" @submit.prevent="$emit('submit')">
      <div class="wordmark"><span>k.</span> Klinic</div>
      <span class="kicker">Welcome back</span>
      <h2>Sign in to your care desk.</h2>
      <p class="muted">Explore the patient or receptionist experience.</p>
      <label>Email<InputText v-model="form.values.email" type="email" /></label>
      <label>Password<Password v-model="form.values.password" :feedback="false" toggleMask /></label>
      <Message v-if="error" severity="error" :closable="false">{{ error }}</Message>
      <Button type="submit" label="Sign in" icon="pi pi-arrow-right" iconPos="right" />
      <div class="demo-accounts">
        <button type="button" @click="form.values.email = 'patient@test.com'">Patient · patient@test.com</button>
        <button type="button" @click="form.values.email = 'receptionist@test.com'">Reception · receptionist@test.com</button>
      </div>
    </form>
  </div>
</template>
