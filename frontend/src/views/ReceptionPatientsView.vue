<script setup>
import DataTable from "primevue/datatable";
import Column from "primevue/column";
import ProgressSpinner from "primevue/progressspinner";

defineProps({ users: { type: Array, default: () => [] }, loading: { type: Boolean, default: false } });
</script>

<template>
	<section class="page">
		<header class="page-header"><div><span class="kicker">Front desk</span><h1>Patients</h1><p>Searchable patient records from the backend.</p></div></header>
		<div class="data-panel">
			<ProgressSpinner v-if="loading" strokeWidth="4" />
			<DataTable v-else :value="users" paginator :rows="15" stripedRows responsiveLayout="scroll">
				<Column field="name" header="Name" sortable /><Column field="email" header="Email" sortable /><Column field="role" header="Role" sortable />
				<Column header="Phone"><template #body="{ data }">{{ data.patient?.phone || "—" }}</template></Column>
			</DataTable>
		</div>
	</section>
</template>
