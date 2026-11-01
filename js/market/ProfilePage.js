window.MickaComponents = window.MickaComponents || {};
window.MickaComponents["profile-page"] = `
        <!-- Page Profile -->
        <section class="page animate-fade-in" id="page-profil">
            <div class="pt-5 pb-4">
                <h2 class="text-2xl font-black tracking-tight mb-1">Mon Compte</h2>
                <p class="text-sm text-instagram-textSecondary dark:text-neutral-400">Gérez votre profil et solde</p>
            </div>

            <div class="relative rounded-2xl overflow-hidden mb-5 bg-gradient-to-br from-neutral-900 via-blue-950 to-purple-950 p-5 text-white">
                <div class="absolute top-0 right-0 w-40 h-40 bg-purple-500/20 rounded-full blur-3xl"></div>
                <div class="absolute bottom-0 left-0 w-32 h-32 bg-rose-500/20 rounded-full blur-3xl"></div>
                <div class="relative z-10">
                    <div class="flex items-start gap-4 mb-4">
                        <div class="w-14 h-14 rounded-full bg-white/10 backdrop-blur flex items-center justify-center text-xl font-black shrink-0">TM</div>
                        <div class="flex-1 min-w-0">
                            <h3 class="text-lg font-extrabold mb-0.5">Tolotra Michaël</h3>
                            <div class="flex items-center gap-1.5 text-xs text-instagram-green">
                                <i data-lucide="shield-check" class="w-3.5 h-3.5"></i>
                                <span class="font-semibold">Compte Vérifié</span>
                            </div>
                            <div class="flex gap-2 mt-2">
                                <span class="px-2 py-0.5 rounded-md bg-green-500/20 text-instagram-green text-[10px] font-bold flex items-center gap-1">
                                    <span class="w-1 h-1 rounded-full bg-instagram-green"></span>
                                    Actif
                                </span>
                                <span class="px-2 py-0.5 rounded-md bg-rose-500/20 text-instagram-rose text-[10px] font-bold flex items-center gap-1">
                                    <i data-lucide="gem" class="w-2.5 h-2.5"></i>
                                    <span id="profile-diamonds">15</span> Diamants
                                </span>
                            </div>
                        </div>
                    </div>
                    <div class="flex gap-2">
                        <button id="btn-wallet-recharge" class="flex-1 py-2.5 rounded-xl bg-white text-neutral-900 font-bold text-sm flex items-center justify-center gap-2 hover:bg-neutral-100 transition-colors">
                            <i data-lucide="plus-circle" class="w-4 h-4"></i>
                            Dépôt
                        </button>
                        <button id="btn-wallet-withdraw" class="flex-1 py-2.5 rounded-xl bg-white/10 backdrop-blur border border-white/20 font-bold text-sm flex items-center justify-center gap-2 hover:bg-white/20 transition-colors">
                            <i data-lucide="arrow-down-to-line" class="w-4 h-4"></i>
                            Retrait
                        </button>
                    </div>
                </div>
            </div>

            <h3 class="text-base font-extrabold mb-3 flex items-center gap-2">
                <i data-lucide="gamepad-2" class="w-4 h-4 text-instagram-blue"></i>
                Mes Jeux / UIDs
            </h3>
            <div class="grid grid-cols-2 gap-2 mb-5" id="wallet-games-grid">
                <!-- Dynamically injected -->
            </div>

            <div class="rounded-2xl border border-instagram-border dark:border-neutral-800 overflow-hidden mb-5 divide-y divide-instagram-border dark:divide-neutral-800">
                <div class="px-4 py-3 bg-instagram-bgSecondary/60 dark:bg-neutral-900/60 flex items-center justify-between">
                    <div class="flex items-center gap-2">
                        <i data-lucide="id-card" class="w-4 h-4"></i>
                        <span class="text-sm font-semibold">Mes identifiants</span>
                    </div>
                    <span class="text-xs text-instagram-textSecondary dark:text-neutral-400">Cliquez sur un jeu pour le modifier</span>
                </div>
                <div id="uids-list" class="divide-y divide-instagram-border dark:divide-neutral-800">
                    <!-- Dynamically injected -->
                </div>
            </div>

            <h3 class="text-base font-extrabold mb-3 flex items-center gap-2">
                <i data-lucide="settings" class="w-4 h-4"></i>
                Paramètres
            </h3>
            <div class="rounded-2xl border border-instagram-border dark:border-neutral-800 overflow-hidden divide-y divide-instagram-border dark:divide-neutral-800">
                <button class="menu-item w-full flex items-center gap-3 px-4 py-3 hover:bg-instagram-bgSecondary dark:hover:bg-neutral-900 transition-colors text-left" data-action="settings">
                    <div class="w-8 h-8 rounded-lg bg-neutral-100 dark:bg-neutral-900 flex items-center justify-center">
                        <i data-lucide="settings" class="w-4 h-4"></i>
                    </div>
                    <span class="flex-1 text-sm font-medium">Paramètres</span>
                    <i data-lucide="chevron-right" class="w-4 h-4 text-instagram-textSecondary dark:text-neutral-500"></i>
                </button>
                <button class="menu-item w-full flex items-center gap-3 px-4 py-3 hover:bg-instagram-bgSecondary dark:hover:bg-neutral-900 transition-colors text-left" data-action="notifications">
                    <div class="w-8 h-8 rounded-lg bg-neutral-100 dark:bg-neutral-900 flex items-center justify-center">
                        <i data-lucide="bell" class="w-4 h-4"></i>
                    </div>
                    <span class="flex-1 text-sm font-medium">Notifications</span>
                    <i data-lucide="chevron-right" class="w-4 h-4 text-instagram-textSecondary dark:text-neutral-500"></i>
                </button>
                <button class="menu-item w-full flex items-center gap-3 px-4 py-3 hover:bg-instagram-bgSecondary dark:hover:bg-neutral-900 transition-colors text-left" data-action="sell">
                    <div class="w-8 h-8 rounded-lg bg-neutral-100 dark:bg-neutral-900 flex items-center justify-center">
                        <i data-lucide="store" class="w-4 h-4"></i>
                    </div>
                    <span class="flex-1 text-sm font-medium">Vendre un compte</span>
                    <i data-lucide="chevron-right" class="w-4 h-4 text-instagram-textSecondary dark:text-neutral-500"></i>
                </button>
                <button class="menu-item w-full flex items-center gap-3 px-4 py-3 hover:bg-instagram-bgSecondary dark:hover:bg-neutral-900 transition-colors text-left" data-action="logout">
                    <div class="w-8 h-8 rounded-lg bg-neutral-100 dark:bg-neutral-900 flex items-center justify-center">
                        <i data-lucide="log-out" class="w-4 h-4"></i>
                    </div>
                    <span class="flex-1 text-sm font-bold">Déconnexion</span>
                    <i data-lucide="chevron-right" class="w-4 h-4 text-instagram-textSecondary dark:text-neutral-500"></i>
                </button>
            </div>
        </section>
`.trim();
