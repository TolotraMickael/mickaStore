window.MickaComponents = window.MickaComponents || {};
window.MickaComponents["detail-page"] = `
        <!-- Page Detail -->
        <section class="page animate-fade-in" id="page-detail">
            <div class="fixed right-0 w-full z-40 bg-white border border-b border-instagram-border dark:border-neutral-800 dark:bg-neutral-900">
                <button id="btn-back" class="relative left-4 mt-4 mb-3 w-9 h-9 rounded-full border border-instagram-border dark:border-neutral-800 hover:bg-instagram-bgSecondary dark:hover:bg-neutral-900 flex items-center justify-center transition-colors">
                    <i data-lucide="arrow-left" class="w-5 h-5"></i>
                </button>

                <div class="relative mb-5 bg-gradient-to-br from-neutral-900 via-blue-950 to-purple-950 min-h-[200px] flex items-center">
                    <div class="absolute inset-0 bg-gradient-to-t from-black/80 via-black/40 to-transparent"></div>
                    <div class="relative z-10 p-5 w-full">
                        <div class="inline-flex items-center gap-1.5 px-2 py-1 rounded-md bg-blue-500/20 text-instagram-blue text-[10px] font-extrabold uppercase tracking-wider mb-2">
                            <i data-lucide="badge-check" class="w-3 h-3"></i>
                            Officiel
                        </div>
                        <h2 id="detail-game-title" class="text-2xl font-black text-white mb-1">-</h2>
                        <p id="detail-game-desc" class="text-xs text-white/70">-</p>
                    </div>
                </div>
            </div>
    
            <div class="pt-[19em] flex gap-2 mb-5 pb-1 overflow-auto" id="service-tabs">
                <button class="service-tab flex items-center gap-1.5 px-4 py-2 rounded-full border border-instagram-border dark:border-neutral-500 bg-white dark:bg-neutral-900 dark:text-neutral-800 text-sm font-semibold whitespace-nowrap transition-all active" data-service="topup">
                    <i data-lucide="zap" class="w-4 h-4"></i>
                    Top Up
                </button>
                <button class="service-tab flex items-center gap-1.5 px-4 py-2 rounded-full border border-instagram-border dark:border-neutral-500 bg-white dark:bg-neutral-900 dark:text-neutral-800 text-sm font-semibold whitespace-nowrap transition-all" data-service="weekly">
                    <i data-lucide="calendar" class="w-4 h-4"></i>
                    Hebdomadaire
                </button>
                <button class="service-tab flex items-center gap-1.5 px-4 py-2 rounded-full border border-instagram-border dark:border-neutral-500 bg-white dark:bg-neutral-900 dark:text-neutral-800 text-sm font-semibold whitespace-nowrap transition-all" data-service="monthly">
                    <i data-lucide="calendar-range" class="w-4 h-4"></i>
                    Mensuel
                </button>
            </div>
            <div class="grid grid-cols-2 sm:grid-cols-3 gap-3" id="products-grid">
                <!-- Dynamically injected -->
            </div>
        </section>
`.trim();
