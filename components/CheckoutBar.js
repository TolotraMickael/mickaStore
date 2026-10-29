window.MickaComponents = window.MickaComponents || {};
window.MickaComponents["checkout-bar"] = `
    <div id="checkout-bar" class="fixed bottom-0 left-0 right-0 bg-white dark:bg-neutral-900 border-t border-instagram-border dark:border-neutral-800 p-4 z-50 hidden">
        <div class="max-w-md mx-auto space-y-2">
            <div class="flex items-center justify-between">
                <div>
                    <p class="text-[10px] font-bold text-instagram-textSecondary dark:text-neutral-400 uppercase tracking-wider">Total à transférer</p>
                    <p id="checkout-total" class="text-xl font-black text-instagram-blue">0 Ar</p>
                </div>
                <div id="selected-operator-label" class="text-[11px] font-bold text-right text-instagram-textSecondary dark:text-neutral-400">Aucun opérateur</div>
            </div>
            <button id="btn-submit-payment" class="w-full py-3 rounded-xl bg-gradient-to-r from-instagram-purple via-instagram-rose to-instagram-orange text-white font-extrabold text-sm flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed">
                <i data-lucide="shield-check" class="w-4 h-4"></i>
                J'AI EFFECTUÉ LE TRANSFERT
            </button>
        </div>
    </div>
`.trim();
