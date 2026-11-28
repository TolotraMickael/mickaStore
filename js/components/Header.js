window.MickaComponents = window.MickaComponents || {};
window.MickaComponents["header"] = `
    <!-- Header -->
    <header class="header-nav sticky top-0 z-40 bg-white/95 dark:bg-neutral-900/95 backdrop-blur-md border-b border-instagram-border dark:border-neutral-800 flex items-center justify-between gap-3">
        <div class="flex items-center gap-3 flex-1 min-w-0">
            <div class="flex items-center gap-3 flex-1 min-w-0">
                <!-- <div class="w-9 h-9 rounded-xl overflow-hidden shadow-lg shadow-instagram-purple/30 shrink-0">
                    <img src="./images/ui/logo.svg" alt="MickaStore" class="w-full h-full object-cover">
                </div> -->
                <div class="flex flex-col min-w-0">
                    <h1 class="text-lg font-black leading-tight">
                        <span class="text-instagram-text dark:text-neutral-100">Micka</span><span class="bg-gradient-to-r from-instagram-purple via-instagram-rose to-instagram-orange bg-clip-text text-transparent">Store</span>
                    </h1>
                    <div class="flex items-center gap-1 text-[9px] text-instagram-green font-bold uppercase tracking-wider">
                        <span class="w-1.5 h-1.5 rounded-full bg-instagram-green animate-pulse-slow"></span>
                        <span>EN LIGNE</span>
                    </div>
                </div>
                <nav id="bottom-nav" class="header-menu">
                    <div class="ml-4 flex items-center gap-4 justify-around">
                        <button class="nav-item text-[10px] font-semibold flex flex-col items-center gap-1 px-3 py-2 active" data-page="home">
                            Accueil
                        </button>
                        <button class="nav-item text-[10px] font-semibold flex flex-col items-center gap-1 px-3 py-2" data-page="historique">
                            Historique
                        </button>
                        <button class="nav-item text-[10px] font-semibold flex flex-col items-center gap-1 px-3 py-2" data-page="comptes">
                            Boutique
                        </button>
                        <button id="nav-cart-btn" class="nav-item relative text-[10px] font-semibold flex flex-col items-center gap-1 px-3 py-2">
                            Panier
                        </button>
                        <button class="nav-item text-[10px] font-semibold flex flex-col items-center gap-1 px-3 py-2" data-page="profil">
                            Profile
                        </button>
                    </div>
                </nav>
            </div>
        </div>
        <div class="flex items-center gap-2 shrink-0">
            <button id="btn-theme-toggle" class="w-9 h-9 flex items-center justify-center rounded-xl border border-instagram-border dark:border-neutral-800 bg-instagram-bgSecondary dark:bg-neutral-900 hover:border-instagram-blue hover:bg-blue-50 dark:hover:bg-blue-950/30 transition-all" aria-label="Toggle theme">
                <i data-lucide="sun" class="w-5 h-5 hidden dark:block"></i>
                <i data-lucide="moon" class="w-5 h-5 dark:hidden"></i>
            </button>

            <button id="btn-notification-toggle" class="relative w-9 h-9 flex items-center justify-center rounded-xl border border-instagram-border dark:border-neutral-800 bg-instagram-bgSecondary dark:bg-neutral-900 hover:border-instagram-blue hover:bg-blue-50 dark:hover:bg-blue-950/30 transition-all" aria-label="Notifications">
                <i data-lucide="bell" class="w-5 h-5"></i>
                <span id="nav-notif-badge" class="hidden absolute -top-1 -right-1 bg-instagram-rose text-white text-[8px] font-extrabold w-3.5 h-3.5 rounded-full items-center justify-center border-2 border-white dark:border-neutral-900">0</span>
            </button>

            <button id="btn-balance-ar" class="flex items-center gap-1 px-2.5 py-1.5 rounded-full border border-instagram-border dark:border-neutral-800 bg-instagram-bgSecondary dark:bg-neutral-900 hover:border-instagram-blue hover:bg-blue-50 dark:hover:bg-blue-950/30 transition-all text-sm font-bold">
                <span id="balance-ar">0</span>
                <span class="text-xs text-instagram-textSecondary dark:text-neutral-400 font-medium">Ar</span>
            </button>
        </div>
    </header>
`.trim();
