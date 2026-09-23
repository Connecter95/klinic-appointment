# Frontend Architecture

The frontend uses Vue 3 Composition API and PrimeVue. The existing visual language remains in `src/styles.css`; new feature code should preserve those tokens and component patterns.

## 1. Architectural Pattern and Folder Structure

The application follows a feature-oriented layered structure:

```text
src/
  api/             Feature API factories. No UI or Pinia imports.
  components/      Reusable visual primitives such as SlotGrid.
  composables/     Feature behavior and reusable stateful behavior.
  config/          Runtime configuration and environment mapping.
  router/          Named routes, lazy route records, and guards.
  services/        Cross-feature infrastructure such as HTTP and errors.
  stores/          Shared client state owned by Pinia.
  views/           Route-level feature boundaries.
  App.vue          Current visual shell during the incremental migration.
  main.js          Application composition root.
```

Dependency direction is one way: views/components use composables, stores, and API modules; API modules use services; infrastructure does not import UI components.

The current `App.vue` remains the design-preserving shell while route-level views are introduced. Login, patients, doctors, the patient booking flow, and the schedule board are extracted into `views/`. Patient behavior lives in `usePatientBooking.js`; receptionist collection loading lives in `useReceptionData.js`; schedule filters, loading, grouping, and navigation live in `useReceptionSchedule.js`.

## 2. State Management and Data Flow

Pinia owns cross-screen state. `stores/session.js` is the source of truth for the authenticated session and persists it under `klinic-session`.

Use this flow for server data:

```text
View -> feature API factory -> HTTP service -> backend
View <- feature composable <- response
Shared auth -> session store -> HTTP auth header and router guard
```

Keep server collections local to the feature that displays them unless multiple routes genuinely need the same collection. Do not put transient dialog state or form fields in Pinia.

## 3. Component Architecture and PrimeVue

`SlotGrid` is a reusable domain primitive. It receives records through props and emits `select`; it does not fetch data or own dialogs. Feature views decide how to load, group, and interpret slots.

PrimeVue is configured once in `main.js`. Use PrimeVue for controls, dialogs, messages, data tables, and feedback. Keep feature-specific styling in `styles.css` and use existing CSS variables before introducing new colors.

Prefer small components with one reason to change:


## 4. Routing, Guards, and Code Splitting

`src/router/index.js` defines named routes and role metadata. Route components use dynamic imports, producing separate chunks for login, patient booking, and receptionist screens.

The global guard:


Navigation should use route names or centralized path mapping rather than manually managing URL strings in multiple components.

## 5. Form Handling and Validation

`src/composables/useValidation.js` provides a small synchronous validation contract:

```js
const form = useValidation(values, rules);
if (!form.validate()) return;
```

Validation belongs at the form boundary. API errors remain separate from field errors and should be shown through the existing PrimeVue `Message` or toast patterns. Add async validators only when the backend contract requires them.

The login form already uses `useValidation` for required email/password fields while keeping the existing PrimeVue controls and visual design.

## Adding a Feature

1. Add endpoint functions to `src/api/<feature>.js`.
2. Add shared state to a Pinia store only if more than one route needs it.
3. Add a lazy route with role metadata.
4. Build the route view from existing PrimeVue and local components.
5. Add composables for repeated behavior, not for one-off template logic.
6. Run `npm run build` before committing.
