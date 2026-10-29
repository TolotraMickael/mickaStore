window.MickaComponents = window.MickaComponents || {};
window.MickaComponents["checkout-blocked"] = `
        <div id="checkout-blocked" class="hidden rounded-2xl border border-red-200 dark:border-red-900 bg-red-50 dark:bg-red-950/30 p-5 text-center">
            <i data-lucide="lock" class="w-10 h-10 mx-auto mb-2 text-instagram-red"></i>
            <h2 class="font-extrabold mb-1">Connexion requise</h2>
            <p class="text-sm text-instagram-textSecondary dark:text-neutral-400 mb-4">Connectez-vous pour finaliser l'achat de votre compte.</p>
            <a href="./index.html" class="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-instagram-blue text-white text-sm font-bold">
                Retour à la boutique
            </a>
        </div>
`.trim();
