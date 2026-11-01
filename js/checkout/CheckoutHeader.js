window.MickaComponents = window.MickaComponents || {};
window.MickaComponents["checkout-header"] = `
    <header class="sticky top-0 z-40 bg-white/95 dark:bg-neutral-900/95 backdrop-blur border-b border-instagram-border dark:border-neutral-800 px-4 py-3">
        <div class="max-w-md mx-auto flex items-center justify-between">
            <a href="./index.html" class="w-9 h-9 rounded-xl border border-instagram-border dark:border-neutral-800 bg-instagram-bgSecondary dark:bg-neutral-950 flex items-center justify-center">
                <i data-lucide="arrow-left" class="w-5 h-5"></i>
            </a>
            <div class="text-center">
                <h1 class="text-base font-black">Paiement sécurisé</h1>
                <p class="text-[10px] text-instagram-textSecondary dark:text-neutral-400">Plaque tournante MickaStore</p>
            </div>
            <div class="w-9 h-9 rounded-xl bg-instagram-green/10 text-instagram-green flex items-center justify-center">
                <i data-lucide="shield-check" class="w-5 h-5"></i>
            </div>
        </div>
    </header>
`.trim();
