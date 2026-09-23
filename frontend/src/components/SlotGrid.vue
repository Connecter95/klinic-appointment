<script setup>
defineProps({
  slots: { type: Array, default: () => [] },
  days: { type: Array, default: () => [] },
  mode: { type: String, default: 'patient' },
  selectedId: { type: String, default: '' }
});

defineEmits(['select']);

const time = (value) => new Intl.DateTimeFormat('en-US', { hour: 'numeric', minute: '2-digit' }).format(new Date(value));
const dayLabel = (value) => new Intl.DateTimeFormat('en-US', { weekday: 'short' }).format(new Date(`${value}T12:00:00`));
const dayNumber = (value) => new Date(`${value}T12:00:00`).getDate();
const slotLabel = (slot, currentMode) => {
  if (slot.status === 'mixed') return `${slot.bookedSlots.length} booked · ${slot.availableDoctors.length} open`;
  if (slot.timeGroup && slot.status === 'booked') return `${slot.bookedSlots.length} booked`;
  if (slot.status === 'booked') return slot.patientName;
  if (slot.compactOpen) return 'Open';
  if (currentMode === 'patient') return 'Open';
  return `${slot.availableDoctors?.length || 1} doctor${(slot.availableDoctors?.length || 1) === 1 ? '' : 's'} open`;
};
</script>

<template>
  <div class="slot-grid" :class="`mode-${mode}`">
    <div v-if="mode === 'week'" v-for="day in (days.length ? days : [...new Set(slots.map((slot) => slot.date))])" :key="day" class="slot-day-column">
      <div class="slot-day-heading"><span>{{ dayLabel(day) }}</span><strong>{{ dayNumber(day) }}</strong></div>
      <button v-for="slot in slots.filter((item) => item.date === day)" :key="slot.id" class="slot-tile" :class="[slot.status, { selected: selectedId === slot.id }]" @click="$emit('select', slot)">
        <span>{{ time(slot.startAt) }}</span><small>{{ slotLabel(slot, mode) }}</small>
      </button>
      <span v-if="!slots.some((slot) => slot.date === day)" class="empty-day">No scheduled slots</span>
    </div>
    <div v-else class="slot-day-list">
      <button v-for="slot in slots" :key="slot.id" class="slot-tile" :class="[slot.status, { selected: selectedId === slot.id }]" :disabled="mode === 'patient' && slot.status === 'booked'" @click="$emit('select', slot)">
        <span>{{ time(slot.startAt) }}</span><small>{{ slotLabel(slot, mode) }}</small>
      </button>
    </div>
  </div>
</template>
