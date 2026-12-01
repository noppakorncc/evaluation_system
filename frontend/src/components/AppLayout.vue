<script setup>
import { ref } from 'vue';
import { RouterView } from 'vue-router';
import Sidebar from './Sidebar.vue';
import Navbar from './Navbar.vue';

const showMenu = ref(false);
</script>

<template>
    <div class="min-h-screen bg-slate-100">
        <Sidebar :open="showMenu" @close="showMenu = false" />

        <div class="lg:pl-64">
            <Navbar @toggle-menu="showMenu = true" />

            <main class="mx-auto w-full max-w-[1400px] p-4 lg:p-6">
                <RouterView />
            </main>
        </div>
    </div>
</template>
