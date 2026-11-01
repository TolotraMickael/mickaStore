window.MickaComponents = window.MickaComponents || {};
window.MickaComponents["admin-dashboard"] = `
    <div id="admin-dashboard" class="hidden min-h-screen">
        <header class="sticky top-0 z-40 bg-white/95 dark:bg-neutral-900/95 backdrop-blur border-b border-instagram-border dark:border-neutral-800 px-4 py-3">
            <div class="max-w-5xl mx-auto flex items-center justify-between gap-3">
                <div class="flex items-center gap-3 min-w-0">
                    <div class="w-10 h-10 rounded-xl bg-gradient-to-tr from-instagram-purple via-instagram-rose to-instagram-orange flex items-center justify-center shrink-0">
                        <i data-lucide="shield-half" class="w-5 h-5 text-white"></i>
                    </div>
                    <div class="min-w-0">
                        <h1 class="text-sm font-black truncate">Dashboard Administrateur</h1>
                        <p id="admin-session-label" class="text-[10px] text-instagram-textSecondary dark:text-neutral-400 truncate">-</p>
                    </div>
                </div>
                <div class="flex items-center gap-2">
                    <a href="./index.html" class="hidden sm:inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-instagram-border dark:border-neutral-800 text-xs font-bold hover:border-instagram-blue hover:text-instagram-blue transition-colors">
                        <i data-lucide="store" class="w-4 h-4"></i> Boutique
                    </a>
                    <button id="btn-admin-logout" class="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-instagram-red text-white text-xs font-bold">
                        <i data-lucide="log-out" class="w-4 h-4"></i> Quitter
                    </button>
                </div>
            </div>
        </header>

        <main class="max-w-5xl mx-auto px-4 py-5">
            <div class="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-5">
                <div class="rounded-2xl border border-instagram-border dark:border-neutral-800 bg-white dark:bg-neutral-900 p-3">
                    <div class="flex items-center gap-2 text-instagram-yellow mb-1"><i data-lucide="package-search" class="w-4 h-4"></i><span class="text-[10px] font-bold uppercase tracking-wider">Modération</span></div>
                    <p id="stat-moderation" class="text-2xl font-black">0</p>
                </div>
                <div class="rounded-2xl border border-instagram-border dark:border-neutral-800 bg-white dark:bg-neutral-900 p-3">
                    <div class="flex items-center gap-2 text-instagram-blue mb-1"><i data-lucide="receipt" class="w-4 h-4"></i><span class="text-[10px] font-bold uppercase tracking-wider">Paiements</span></div>
                    <p id="stat-payments" class="text-2xl font-black">0</p>
                </div>
                <div class="rounded-2xl border border-instagram-border dark:border-neutral-800 bg-white dark:bg-neutral-900 p-3">
                    <div class="flex items-center gap-2 text-instagram-green mb-1"><i data-lucide="store" class="w-4 h-4"></i><span class="text-[10px] font-bold uppercase tracking-wider">En ligne</span></div>
                    <p id="stat-online" class="text-2xl font-black">0</p>
                </div>
                <div class="rounded-2xl border border-instagram-border dark:border-neutral-800 bg-white dark:bg-neutral-900 p-3">
                    <div class="flex items-center gap-2 text-instagram-purple mb-1"><i data-lucide="banknote" class="w-4 h-4"></i><span class="text-[10px] font-bold uppercase tracking-wider">Validé</span></div>
                    <p id="stat-revenue" class="text-lg font-black">0 Ar</p>
                </div>
            </div>

            <div class="flex gap-2 overflow-x-auto pb-1 mb-4">
                <button class="tab-btn active px-4 py-2 rounded-xl border border-instagram-border dark:border-neutral-800 text-xs font-bold whitespace-nowrap transition-colors" data-tab="moderation">Modération</button>
                <button class="tab-btn px-4 py-2 rounded-xl border border-instagram-border dark:border-neutral-800 text-xs font-bold whitespace-nowrap transition-colors" data-tab="payments">Paiements</button>
                <button class="tab-btn px-4 py-2 rounded-xl border border-instagram-border dark:border-neutral-800 text-xs font-bold whitespace-nowrap transition-colors" data-tab="audit">Sécurité / Audit</button>
                <button class="tab-btn px-4 py-2 rounded-xl border border-instagram-border dark:border-neutral-800 text-xs font-bold whitespace-nowrap transition-colors" data-tab="sms">SMS simulés</button>
            </div>

            <div id="tab-moderation" class="tab-panel space-y-3"></div>
            <div id="tab-payments" class="tab-panel hidden space-y-3"></div>
            <div id="tab-audit" class="tab-panel hidden space-y-3"></div>
            <div id="tab-sms" class="tab-panel hidden space-y-3"></div>
        </main>
    </div>
`.trim();
