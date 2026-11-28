window.MickaComponents = window.MickaComponents || {};
window.MickaComponents["bottom-nav"] = `
    <!-- Bottom Navigation -->
    <nav id="bottom-nav" class="header-menu-resp fixed bottom-1 left-3 right-3 z-40 bg-white/95 dark:bg-neutral-900/95 backdrop-blur-sm border border-instagram-border dark:border-neutral-800 rounded-3xl p-2">
        <div class="flex items-center justify-around">
            <button class="nav-item flex flex-col items-center gap-1 px-3 py-2 active" data-page="home">
                <div class="nav-icon">
                    <i data-lucide="home" class="w-5 h-5"></i>
                </div>
                <span class="text-[10px] font-semibold">Accueil</span>
            </button>
            <button class="nav-item flex flex-col items-center gap-1 px-3 py-2" data-page="historique">
                <div class="nav-icon relative">
                    <i data-lucide="clock" class="w-5 h-5"></i>
                    <span id="nav-history-badge" class="hidden absolute -top-1 -right-1 bg-instagram-yellow text-white text-[8px] font-extrabold w-3.5 h-3.5 rounded-full items-center justify-center border-2 border-white dark:border-neutral-950">0</span>
                </div>
                <span class="text-[10px] font-semibold">Historique</span>
            </button>
            <button class="nav-item flex flex-col items-center gap-1 px-3 py-2" data-page="comptes">
                <div class="nav-icon">
                    <i data-lucide="store" class="w-5 h-5"></i>
                </div>
                <span class="text-[10px] font-semibold">Boutique</span>
            </button>
            <button id="nav-cart-btn" class="nav-item flex flex-col items-center gap-1 px-3 py-2">
                <div class="nav-icon relative">
                    <i data-lucide="shopping-cart" class="w-5 h-5"></i>
                    <span id="nav-cart-badge" class="hidden absolute -top-1 -right-1 bg-instagram-rose text-white text-[8px] font-extrabold w-3.5 h-3.5 rounded-full items-center justify-center border-2 border-white dark:border-neutral-950">0</span>
                </div>
                <span class="text-[10px] font-semibold">Panier</span>
            </button>
            <button class="nav-item flex flex-col items-center gap-1 px-3 py-2" data-page="profil">
                <div class="nav-icon">
                    <i data-lucide="user" class="w-5 h-5"></i>
                </div>
                <span class="text-[10px] font-semibold">Profile</span>
            </button>
        </div>
    </nav>
`.trim();
