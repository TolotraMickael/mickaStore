window.MickaComponents = window.MickaComponents || {};
window.MickaComponents["shop-tabs"] = `
    <div id="shop-tabs" class="hidden sticky top-16 z-30 px-4 py-2">
        <div class="max-w-md mx-auto flex items-center gap-2 rounded-2xl border border-instagram-border dark:border-neutral-800 bg-white/95 dark:bg-neutral-900/95 p-1 shadow-lg backdrop-blur">
            <button type="button" data-shop-tab="recharges" class="shop-tab active flex-1 px-3 py-2 rounded-xl text-xs font-extrabold bg-gradient-to-r from-instagram-purple via-instagram-rose to-instagram-orange text-white">
                Recharges par ID
            </button>
            <button type="button" data-shop-tab="comptes" class="shop-tab flex-1 px-3 py-2 rounded-xl text-xs font-extrabold text-instagram-textSecondary dark:text-neutral-400">
                Comptes prêts
            </button>
        </div>
    </div>
`.trim();
