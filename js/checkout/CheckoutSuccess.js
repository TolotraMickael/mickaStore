window.MickaComponents = window.MickaComponents || {};
window.MickaComponents["checkout-success"] = `
        <div id="checkout-success" class="hidden rounded-2xl border border-green-200 dark:border-green-900 bg-white dark:bg-neutral-950 p-6 text-center">
            <div class="w-16 h-16 rounded-full bg-green-100 dark:bg-green-950/40 text-instagram-green flex items-center justify-center mx-auto mb-3">
                <i data-lucide="check-check" class="w-8 h-8"></i>
            </div>
            <h2 class="text-lg font-black mb-1">Paiement déclaré !</h2>
            <p class="text-sm text-instagram-textSecondary dark:text-neutral-400 mb-3">Votre transaction est en cours de vérification manuelle. Vous recevrez une notification dès validation.</p>
            <div id="success-details" class="rounded-xl bg-instagram-bgSecondary dark:bg-neutral-900 p-3 text-left text-xs space-y-1 mb-4"></div>
            <a href="./index.html" class="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-instagram-purple via-instagram-rose to-instagram-orange text-white text-sm font-bold">
                <i data-lucide="clock" class="w-4 h-4"></i> Voir mon historique
            </a>
        </div>
`.trim();
