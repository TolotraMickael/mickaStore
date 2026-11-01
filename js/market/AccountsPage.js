window.MickaComponents = window.MickaComponents || {};
window.MickaComponents["accounts-page"] = `
        <!-- Page Comptes (vente de comptes) -->
        <section class="page animate-fade-in" id="page-comptes">
            <div class="pt-5 pb-4 flex items-start justify-between gap-3">
                <div>
                    <h2 class="text-2xl font-black tracking-tight mb-1">Comptes à vendre</h2>
                    <p class="text-sm text-instagram-textSecondary dark:text-neutral-400">Achat sécurisé entre particuliers</p>
                </div>
                <button id="btn-open-sell" class="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-gradient-to-r from-instagram-purple via-instagram-rose to-instagram-orange text-white text-xs font-extrabold shadow-lg shadow-instagram-rose/20 shrink-0">
                    <i data-lucide="plus" class="w-4 h-4"></i>
                    Vendre
                </button>
            </div>

            <div class="rounded-2xl border border-blue-200 dark:border-blue-900 bg-blue-50 dark:bg-blue-950/30 p-3 mb-4 flex items-start gap-2.5">
                <div class="w-8 h-8 rounded-full bg-instagram-blue text-white flex items-center justify-center shrink-0">
                    <i data-lucide="shield-check" class="w-4 h-4"></i>
                </div>
                <div>
                    <p class="text-xs font-extrabold text-blue-900 dark:text-blue-200">Paiement plaque tournante</p>
                    <p class="text-[11px] text-blue-700 dark:text-blue-300 leading-relaxed">Les accès sont vérifiés par l'admin puis libérés après validation de votre paiement. Réservation automatique de 15 minutes.</p>
                </div>
            </div>

            <div class="relative mb-4 border rounded-xl border-instagram-border dark:border-neutral-800 bg-instagram-bgSecondary dark:bg-neutral-900">
                <i data-lucide="search" class="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-instagram-textSecondary dark:text-neutral-500"></i>
                <input type="text" id="accounts-search" placeholder="Rechercher un compte Free Fire, PUBG..." autocomplete="off" class="w-full pl-10 pr-4 py-2.5 rounded-xl bg-transparent border border-transparent focus:border-instagram-blue focus:bg-white dark:focus:bg-neutral-900 focus:ring-4 focus:ring-blue-500/10 outline-none transition-all text-sm">
            </div>

            <div class="flex items-center justify-between mb-3">
                <h3 class="text-base font-extrabold flex items-center gap-2">
                    <i data-lucide="store" class="w-4 h-4 text-instagram-rose"></i>
                    Annonces en ligne
                </h3>
                <button id="btn-toggle-seller-list" class="text-[11px] font-bold text-instagram-blue flex items-center gap-1">
                    <i data-lucide="list" class="w-3.5 h-3.5"></i>
                    Mes annonces
                </button>
            </div>
            <div class="grid grid-cols-2 sm:grid-cols-3 gap-3 mb-5" id="accounts-grid"></div>

            <div id="seller-panel" class="hidden mb-6">
                <div class="flex items-center justify-between mb-3">
                    <h3 class="text-base font-extrabold flex items-center gap-2">
                        <i data-lucide="tag" class="w-4 h-4 text-instagram-purple"></i>
                        Mes annonces
                    </h3>
                    <button id="btn-open-sell-empty" class="text-[11px] font-bold text-instagram-blue flex items-center gap-1">
                        <i data-lucide="plus" class="w-3.5 h-3.5"></i>
                        Nouvelle annonce
                    </button>
                </div>
                <div class="space-y-3" id="seller-accounts-list"></div>
            </div>
        </section>
`.trim();
