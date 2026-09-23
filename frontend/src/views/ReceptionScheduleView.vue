<script setup>
import Button from "primevue/button";
import Select from "primevue/select";
import SelectButton from "primevue/selectbutton";
import ProgressSpinner from "primevue/progressspinner";
import SlotGrid from "../components/SlotGrid.vue";

defineProps({
	scheduleMode: { type: String, required: true },
	scheduleModes: { type: Array, required: true },
	scheduleDate: { type: Date, required: true },
	scheduleLoading: { type: Boolean, default: false },
	receptionistDoctors: { type: Array, default: () => [] },
	scheduleDoctorFilter: { type: String, required: true },
	scheduleStatusFilter: { type: String, required: true },
	scheduleStatusOptions: { type: Array, required: true },
	scheduleDates: { type: Array, required: true },
	scheduleSlots: { type: Array, default: () => [] },
	selectedBooking: { type: Object, default: null },
	formatDate: { type: Function, required: true },
	addDays: { type: Function, required: true },
	keyForDate: { type: Function, required: true },
});

defineEmits(["update:scheduleMode", "update:scheduleDate", "update:scheduleDoctorFilter", "update:scheduleStatusFilter", "move", "select"]);
</script>

<template>
	<section class="page">
		<header class="page-header">
			<div>
				<span class="kicker">Front desk</span>
				<h1>Keep the day in rhythm.</h1>
				<p>See every doctor, every opening, and every patient in one quiet view.</p>
			</div>
			<div class="mode-switch">
				<SelectButton :modelValue="scheduleMode" :options="scheduleModes" optionLabel="label" optionValue="value" @update:modelValue="$emit('update:scheduleMode', $event)" />
			</div>
		</header>
		<div class="schedule-toolbar">
			<Button text icon="pi pi-chevron-left" aria-label="Previous" @click="$emit('move', -1)" />
			<strong>{{ scheduleMode === "day" ? formatDate(scheduleDate) : `${formatDate(scheduleDate)} – ${formatDate(addDays(scheduleDate, 6))}` }}</strong>
			<Button text icon="pi pi-chevron-right" aria-label="Next" @click="$emit('move', 1)" />
			<Button text label="Today" @click="$emit('update:scheduleDate', new Date())" />
			<span class="toolbar-spacer" />
			<label class="schedule-filter">Doctor<Select :modelValue="scheduleDoctorFilter" :options="[{ label: 'All doctors', value: 'all' }, ...receptionistDoctors.map((doctor) => ({ label: doctor.name, value: doctor.id }))]" optionLabel="label" optionValue="value" aria-label="Filter schedule by doctor" @update:modelValue="$emit('update:scheduleDoctorFilter', $event)" /></label>
			<label class="schedule-filter">Status<Select :modelValue="scheduleStatusFilter" :options="scheduleStatusOptions" optionLabel="label" optionValue="value" aria-label="Filter schedule by status" @update:modelValue="$emit('update:scheduleStatusFilter', $event)" /></label>
			<span class="legend"><span><b class="booked-dot" />Booked</span><span><b class="open-dot" />Open</span></span>
		</div>
		<div v-if="scheduleLoading" class="schedule-loading" role="status" aria-live="polite">
			<ProgressSpinner strokeWidth="4" />
			<strong>Loading the schedule</strong>
			<span>Gathering appointments and availability for {{ receptionistDoctors.length }} doctors…</span>
		</div>
		<template v-else>
			<SlotGrid :slots="scheduleSlots" :days="scheduleDates.map(keyForDate)" :mode="scheduleMode" :selected-id="selectedBooking?.id" @select="$emit('select', $event)" />
			<div class="schedule-note"><i class="pi pi-info-circle" /> Click any booking to see patient, doctor, status, and notes.</div>
		</template>
	</section>
</template>
