<script setup>
import { ref, watch } from "vue";
import Button from "primevue/button";
import DatePicker from "primevue/datepicker";
import Message from "primevue/message";
import ProgressSpinner from "primevue/progressspinner";
import SlotGrid from "../components/SlotGrid.vue";

const props = defineProps({
	doctors: { type: Array, default: () => [] }, selectedDoctor: { type: Object, default: null },
	doctorsLoading: Boolean, doctorsPage: Number, doctorsTotalPages: Number,
	apiError: { type: String, default: "" }, availabilityLoading: Boolean, availabilityDays: { type: Array, default: () => [] },
	selectedDate: { type: String, required: true }, selectedSlot: { type: Object, default: null }, fromDate: { type: Date, required: true }, toDate: { type: Date, required: true },
	today: { type: Date, required: true }, maxAvailabilityDate: { type: Date, required: true }, maxToDate: { type: Date, required: true }, bookingBusy: Boolean, bookingError: { type: String, default: "" },
	patientSlots: { type: Array, default: () => [] }, formatDate: { type: Function, required: true }, time: { type: Function, required: true },
});
const emit = defineEmits(["doctor-scroll", "choose-doctor", "update:date-range", "select-date", "select-slot", "book"]);
const dateRange = ref([props.fromDate, props.toDate]);
watch(() => [props.fromDate, props.toDate], ([from, to]) => {
	dateRange.value = [from, to];
});
const commitDateRange = (range) => {
	dateRange.value = range || [];
	if (range?.[0] && range?.[1]) emit("update:date-range", range);
};
</script>

<template>
	<section class="page">
		<header class="page-header"><div><span class="kicker">Patient portal</span><h1>Find your next appointment.</h1><p>Choose a doctor, find a moment that works, and leave the rest to us.</p></div></header>
		<Message v-if="apiError" severity="error" :closable="false">{{ apiError }}</Message>
		<div class="booking-layout">
			<div class="doctor-panel" @scroll="$emit('doctor-scroll', $event)">
				<div class="section-label"><span>Care team</span><small>{{ doctors.length }} doctors</small></div>
				<small v-if="doctorsLoading">Loading doctors…</small>
				<button v-for="doctor in doctors" :key="doctor.id" class="doctor-card" :class="{ selected: selectedDoctor?.id === doctor.id }" @click="$emit('choose-doctor', doctor)">
					<span class="avatar">{{ doctor.name.split(" ").slice(1).map((part) => part[0]).join("") }}</span><span><strong>{{ doctor.name }}</strong><small>{{ doctor.specialization }}</small></span><i class="pi pi-chevron-right" />
				</button>
				<small v-if="!doctorsLoading && doctorsPage < doctorsTotalPages" class="scroll-hint">Scroll for more doctors</small>
			</div>
			<div class="availability-panel">
				<div v-if="selectedDoctor">
					<div class="panel-head"><div><span class="kicker">Availability</span><h2>{{ selectedDoctor.name }}</h2></div><span class="live-pill"><b />{{ availabilityLoading ? "Loading…" : "Open slots" }}</span></div>
					<div v-if="availabilityLoading" class="availability-loading"><ProgressSpinner strokeWidth="4" /><span>Refreshing open slots…</span></div>
					<div class="availability-range">
						<label>Date range<DatePicker v-model="dateRange" selectionMode="range" dateFormat="yy-mm-dd" :minDate="today" :maxDate="maxAvailabilityDate" :manualInput="false" @update:modelValue="commitDateRange" /></label>
					</div>
					<div class="date-strip"><button v-for="day in availabilityDays" :key="day.date" :class="{ selected: selectedDate === day.date }" @click="$emit('select-date', day.date)"><small>{{ new Intl.DateTimeFormat("en-US", { weekday: "short" }).format(new Date(`${day.date}T12:00:00`)) }}</small><strong>{{ new Date(`${day.date}T12:00:00`).getDate() }}</strong></button></div>
					<SlotGrid :slots="patientSlots" mode="patient" :selected-id="selectedSlot?.id" @select="$emit('select-slot', $event)" />
					<div class="booking-bar"><div><span class="kicker">Selected time</span><strong>{{ selectedSlot ? `${formatDate(selectedSlot.startAt)}, ${time(selectedSlot.startAt)}` : "Choose a slot above" }}</strong></div><Button label="Book this time" icon="pi pi-arrow-right" iconPos="right" :disabled="!selectedSlot || bookingBusy" :loading="bookingBusy" @click="$emit('book')" /></div>
					<Message v-if="bookingError" severity="warn" :closable="false">{{ bookingError }}</Message>
				</div>
				<div v-else class="empty-state"><i class="pi pi-user" /><h2>Choose a doctor</h2><p>Select a doctor to load live availability.</p></div>
			</div>
		</div>
	</section>
</template>
