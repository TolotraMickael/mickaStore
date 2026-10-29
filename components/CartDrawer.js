window.MickaComponents = window.MickaComponents || {};
window.MickaComponents["cart-drawer"] = `
    <!-- Cart Drawer -->
    <div id="cart-overlay" class="fixed inset-0 bg-black/60 backdrop-blur-sm z-[70] hidden opacity-0 transition-opacity duration-300"></div>
    <div id="cart-drawer" class="fixed top-0 right-0 h-full w-full max-w-sm bg-white dark:bg-neutral-900 z-[80] transform translate-x-full transition-transform duration-300 flex flex-col shadow-2xl">
        <div class="flex items-center justify-between p-4 border-b border-instagram-border dark:border-neutral-800">
            <h3 class="font-extrabold text-lg flex items-center gap-2">
                <i data-lucide="shopping-cart" class="w-5 h-5"></i>
                Panier
            </h3>
            <button id="btn-close-cart" class="w-8 h-8 rounded-full hover:bg-instagram-bgSecondary dark:hover:bg-neutral-900 flex items-center justify-center">
                <i data-lucide="x" class="w-5 h-5"></i>
            </button>
        </div>
        <div class="flex-1 overflow-y-auto p-4 space-y-2" id="cart-items">
            <!-- Dynamically injected -->
        </div>
        <div class="p-4 border-t border-instagram-border dark:border-neutral-800 space-y-3">
            <div class="flex items-center justify-between">
                <span class="text-sm text-instagram-textSecondary dark:text-neutral-400">Total</span>
                <span class="text-xl font-black text-instagram-blue" id="cart-total">0 Ar</span>
            </div>
            <div class="flex items-center justify-between text-xs">
                <button id="btn-clear-cart" class="flex items-center gap-1 text-instagram-textSecondary dark:text-neutral-400 hover:text-instagram-red transition-colors">
                    <i data-lucide="trash-2" class="w-3.5 h-3.5"></i>
                    Vider le panier
                </button>
                <span id="cart-count" class="text-instagram-textSecondary dark:text-neutral-400">0 article(s)</span>
            </div>
            <button id="btn-checkout" class="w-full py-3 rounded-xl bg-gradient-to-r from-instagram-purple via-instagram-rose to-instagram-orange text-white font-extrabold text-sm flex items-center justify-center gap-2 hover:shadow-lg hover:shadow-instagram-rose/30 transition-all">
                <i data-lucide="credit-card" class="w-4 h-4"></i>
                VALIDER LA COMMANDE
            </button>
        </div>
    </div>
`.trim();
