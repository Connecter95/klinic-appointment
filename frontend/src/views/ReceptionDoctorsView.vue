<script setup>
import DataTable from "primevue/datatable";
import Column from "primevue/column";
import ProgressSpinner from "primevue/progressspinner";

defineProps({ doctors: { type: Array, default: () => [] }, loading: { type: Boolean, default: false } });
</script>

<template>
	<section class="page">
		<header class="page-header"><div><span class="kicker">Front desk</span><h1>Doctors</h1><p>Care team records and consultation settings.</p></div></header>
		<div class="data-panel">
			<ProgressSpinner v-if="loading" strokeWidth="4" />
			<DataTable v-else :value="doctors" paginator :rows="15" stripedRows responsiveLayout="scroll">
				<Column field="name" header="Doctor" sortable /><Column field="specialization" header="Specialization" sortable /><Column field="consultationMinutes" header="Minutes" sortable />
			</DataTable>
		</div>
	</section>
</template>
