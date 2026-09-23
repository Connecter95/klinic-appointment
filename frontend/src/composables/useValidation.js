import { computed, reactive } from "vue";

export const useValidation = (initialValues, rules) => {
  const values = reactive({ ...initialValues });
  const errors = reactive({});
  const validate = () => {
    Object.keys(errors).forEach((field) => delete errors[field]);
    Object.entries(rules).forEach(([field, validators]) => {
      const message = validators.map((validator) => validator(values[field], values)).find(Boolean);
      if (message) errors[field] = message;
    });
    return Object.keys(errors).length === 0;
  };
  return { values, errors, isValid: computed(() => Object.keys(errors).length === 0), validate };
};

export const required = (label) => (value) => value?.trim() ? "" : `${label} is required.`;
export const email = (value) => /\S+@\S+\.\S+/.test(value || "") ? "" : "Enter a valid email address.";
