window.MickaComponents = window.MickaComponents || {};
window.MickaComponents["home-page"] = `
        <!-- Page Home -->
        <section class="page active animate-fade-in" id="page-home">
            <div class="pt-5 pb-4">
                <h2 class="text-2xl font-black tracking-tight mb-1">Boutique</h2>
                <p class="text-sm text-instagram-textSecondary dark:text-neutral-400">Rechargez vos jeux ou achetez un compte vérifié</p>
            </div>

            <div class="relative mb-4 border rounded-xl border-instagram-border dark:border-neutral-800 bg-instagram-bgSecondary dark:bg-neutral-900 hover:border-instagram-blue hover:bg-blue-50 dark:hover:bg-blue-950/30 transition-all">
                <i data-lucide="search" class="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-instagram-textSecondary dark:text-neutral-500"></i>
                <input type="text" id="search-input" placeholder="Rechercher un jeu..." autocomplete="off" class="w-full pl-10 pr-4 py-2.5 rounded-xl bg-instagram-bgSecondary dark:bg-neutral-900 border border-transparent focus:border-instagram-blue focus:bg-white dark:focus:bg-neutral-900 focus:ring-4 focus:ring-blue-500/10 outline-none transition-all text-sm">
            </div>

            <div class="mb-4"></div>

            <h3 class="text-base font-extrabold mb-3 flex items-center gap-2">
                <i data-lucide="flame" class="w-4 h-4 text-instagram-rose"></i>
                Jeux populaires
            </h3>
            <div class="grid grid-cols-2 sm:grid-cols-3 gap-3" id="games-grid">
                <!-- Dynamically injected -->
            </div>
        </section>
`.trim();
