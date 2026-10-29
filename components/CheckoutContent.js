window.MickaComponents = window.MickaComponents || {};
window.MickaComponents["checkout-content"] = `
        <div id="checkout-content" class="hidden space-y-4">
            <div id="reservation-banner" class="rounded-2xl border border-yellow-200 dark:border-yellow-900 bg-yellow-50 dark:bg-yellow-950/30 p-3 flex items-center justify-between gap-3">
                <div class="flex items-center gap-2">
                    <div class="w-9 h-9 rounded-full bg-instagram-yellow text-white flex items-center justify-center">
                        <i data-lucide="timer" class="w-5 h-5"></i>
                    </div>
                    <div>
                        <p class="text-[10px] font-bold uppercase tracking-wider text-instagram-yellow">Réservation en cours</p>
                        <p class="text-[11px] text-yellow-700 dark:text-yellow-300">Finalisez avant expiration.</p>
                    </div>
                </div>
                <span id="checkout-countdown" class="text-2xl font-black text-instagram-yellow">15:00</span>
            </div>

            <div id="reservation-expired" class="hidden rounded-2xl border border-red-200 dark:border-red-900 bg-red-50 dark:bg-red-950/30 p-4 text-center">
                <i data-lucide="timer-off" class="w-8 h-8 mx-auto mb-1 text-instagram-red"></i>
                <p class="text-sm font-extrabold text-instagram-red">Réservation expirée</p>
                <p class="text-xs text-instagram-textSecondary dark:text-neutral-400 mt-1">Le compte est de nouveau disponible. Retournez à la boutique pour le réserver.</p>
                <a href="./index.html" class="inline-flex items-center gap-2 mt-3 px-4 py-2 rounded-xl bg-instagram-red text-white text-xs font-bold">Retour à la boutique</a>
            </div>

            <section class="rounded-2xl border border-instagram-border dark:border-neutral-800 bg-white dark:bg-neutral-950 overflow-hidden">
                <div class="flex items-center gap-2 px-4 py-3 border-b border-instagram-border dark:border-neutral-800">
                    <div class="w-6 h-6 rounded-full bg-instagram-green text-white flex items-center justify-center"><i data-lucide="check" class="w-4 h-4"></i></div>
                    <h2 class="text-sm font-extrabold">Comptes réservés</h2>
                </div>
                <div id="checkout-accounts" class="p-3 space-y-2"></div>
            </section>

            <section class="rounded-2xl border border-instagram-border dark:border-neutral-800 bg-white dark:bg-neutral-950 overflow-hidden">
                <div class="flex items-center gap-2 px-4 py-3 border-b border-instagram-border dark:border-neutral-800">
                    <div class="w-6 h-6 rounded-full bg-instagram-blue text-white flex items-center justify-center"><i data-lucide="smartphone" class="w-4 h-4"></i></div>
                    <div>
                        <h2 class="text-sm font-extrabold">1. Effectuez le transfert</h2>
                        <p class="text-[10px] text-instagram-textSecondary dark:text-neutral-400">Choisissez un opérateur et envoyez le montant exact.</p>
                    </div>
                </div>
                <div id="operator-list" class="p-3 space-y-2"></div>
            </section>

            <section class="rounded-2xl border border-instagram-border dark:border-neutral-800 bg-white dark:bg-neutral-950 overflow-hidden">
                <div class="flex items-center gap-2 px-4 py-3 border-b border-instagram-border dark:border-neutral-800">
                    <div class="w-6 h-6 rounded-full bg-instagram-purple text-white flex items-center justify-center"><i data-lucide="file-check" class="w-4 h-4"></i></div>
                    <div>
                        <h2 class="text-sm font-extrabold">2. Déclarez votre paiement</h2>
                        <p class="text-[10px] text-instagram-textSecondary dark:text-neutral-400">Ces informations permettent à l'admin de vérifier le transfert.</p>
                    </div>
                </div>
                <form id="payment-form" class="p-4 space-y-3">
                    <div id="payment-error" class="hidden items-center gap-2 px-3 py-2 rounded-xl bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900 text-xs font-semibold text-instagram-red"></div>
                    <div>
                        <label class="block text-xs font-semibold mb-1">Nom complet expéditeur</label>
                        <input id="buyer-name" type="text" placeholder="Votre nom complet" class="w-full px-4 py-2.5 rounded-xl bg-instagram-bgSecondary dark:bg-neutral-900 border border-instagram-border dark:border-neutral-800 outline-none text-sm">
                    </div>
                    <div>
                        <label class="block text-xs font-semibold mb-1">Numéro de téléphone expéditeur</label>
                        <input id="buyer-phone" type="tel" inputmode="numeric" placeholder="034 12 345 67" class="w-full px-4 py-2.5 rounded-xl bg-instagram-bgSecondary dark:bg-neutral-900 border border-instagram-border dark:border-neutral-800 outline-none text-sm">
                    </div>
                    <div>
                        <label class="block text-xs font-semibold mb-1">Code de référence du SMS opérateur</label>
                        <input id="sms-reference" type="text" placeholder="Ex: TRX2026102900123" class="w-full px-4 py-2.5 rounded-xl bg-instagram-bgSecondary dark:bg-neutral-900 border border-instagram-border dark:border-neutral-800 outline-none text-sm font-mono">
                        <p class="text-[10px] text-instagram-textSecondary dark:text-neutral-400 mt-1">Copiez la référence unique reçue par SMS après le transfert.</p>
                    </div>
                    <div>
                        <label class="block text-xs font-semibold mb-1">Capture d'écran du ticket</label>
                        <input id="screenshot-input" type="file" accept="image/*" class="block w-full text-xs text-instagram-textSecondary dark:text-neutral-400 file:mr-3 file:px-3 file:py-2 file:rounded-lg file:border-0 file:bg-instagram-blue file:text-white file:text-xs file:font-bold"/>
                        <div id="screenshot-preview" class="hidden mt-2 relative rounded-xl overflow-hidden border border-instagram-border dark:border-neutral-800">
                            <img id="screenshot-img" alt="Ticket" class="w-full max-h-64 object-contain bg-neutral-100 dark:bg-neutral-900"/>
                            <button type="button" id="btn-remove-screenshot" class="absolute top-2 right-2 w-7 h-7 rounded-full bg-black/60 text-white flex items-center justify-center">
                                <i data-lucide="x" class="w-4 h-4"></i>
                            </button>
                        </div>
                    </div>
                    <div class="rounded-xl bg-instagram-bgSecondary dark:bg-neutral-900 p-3 flex items-start gap-2">
                        <i data-lucide="info" class="w-4 h-4 text-instagram-blue shrink-0 mt-0.5"></i>
                        <p class="text-[10px] text-instagram-textSecondary dark:text-neutral-400 leading-relaxed">Après validation par l'administrateur, les identifiants secrets du compte seront automatiquement disponibles dans votre historique.</p>
                    </div>
                </form>
            </section>
        </div>
`.trim();
