window.MickaComponents = window.MickaComponents || {};
window.MickaComponents["history-page"] = `
        <!-- Page History -->
        <section class="page animate-fade-in" id="page-historique">
            <div class="pt-5 pb-4">
                <h2 class="text-2xl font-black tracking-tight mb-1">Historique</h2>
                <p class="text-sm text-instagram-textSecondary dark:text-neutral-400">Suivez vos commandes</p>
            </div>

            <div class="flex gap-2 mb-4 overflow-x-auto pb-1">
                <button class="filter-tab active" data-filter="all">Tout</button>
                <button class="filter-tab" data-filter="pending">En attente</button>
                <button class="filter-tab" data-filter="completed">Terminé</button>
                <button class="filter-tab" data-filter="cancelled">Annulé</button>
            </div>

            <div class="space-y-3" id="history-list">
                <!-- Dynamically injected -->
            </div>
        </section>
`.trim();
