window.MickaComponents = window.MickaComponents || {};
window.MickaComponents["sell-modal"] = `
    <!-- Sell Account Modal -->
    <div id="sell-modal" class="fixed inset-0 z-[96] hidden">
        <div class="absolute inset-0 bg-black/60 backdrop-blur-sm animate-modal-overlay" id="sell-modal-overlay"></div>
        <div class="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-[calc(100%-1.5rem)] max-w-md mx-auto bg-white dark:bg-neutral-900 rounded-3xl shadow-2xl animate-modal-in modal-panel-centered max-h-[92vh] flex flex-col">
            <div class="flex items-center justify-between p-4 border-b border-instagram-border dark:border-neutral-800 shrink-0">
                <div>
                    <h3 class="font-extrabold text-sm flex items-center gap-2"><i data-lucide="store" class="w-4 h-4 text-instagram-purple"></i> Déposer une annonce</h3>
                    <p class="text-[10px] text-instagram-textSecondary dark:text-neutral-400">Données publiques + accès secrets (admin uniquement)</p>
                </div>
                <button id="btn-close-sell" class="w-8 h-8 rounded-full hover:bg-instagram-bgSecondary dark:hover:bg-neutral-800 flex items-center justify-center">
                    <i data-lucide="x" class="w-5 h-5"></i>
                </button>
            </div>
            <form id="sell-form" class="flex-1 overflow-y-auto p-4 space-y-4">
                <div id="sell-error" class="hidden items-center gap-2 px-3 py-2 rounded-xl bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900 text-xs font-semibold text-instagram-red"></div>

                <div class="space-y-3">
                    <p class="text-[10px] font-extrabold uppercase tracking-wider text-instagram-textSecondary dark:text-neutral-400 flex items-center gap-1.5"><i data-lucide="globe" class="w-3.5 h-3.5"></i> Données publiques</p>
                    <div>
                        <label class="block text-xs font-semibold mb-1">Type de jeu</label>
                        <select id="sell-game-type" class="w-full px-4 py-2.5 rounded-xl bg-instagram-bgSecondary dark:bg-neutral-950 border border-instagram-border dark:border-neutral-800 outline-none text-sm">
                            <option value="Free Fire">Free Fire</option>
                            <option value="PUBG">PUBG Mobile</option>
                        </select>
                    </div>
                    <div>
                        <label class="block text-xs font-semibold mb-1">Titre de l'annonce</label>
                        <input id="sell-title" type="text" maxlength="80" placeholder="Ex: Compte FF niveau 65 — skins rares" class="w-full px-4 py-2.5 rounded-xl bg-instagram-bgSecondary dark:bg-neutral-950 border border-instagram-border dark:border-neutral-800 outline-none text-sm"/>
                        <p id="sell-title-error" class="sell-field-error text-[11px] font-semibold text-instagram-red mt-1 hidden"></p>
                    </div>
                    <div>
                        <label class="block text-xs font-semibold mb-1">Description</label>
                        <textarea id="sell-description" rows="3" maxlength="1200" placeholder="Détaillez le contenu du compte, les skins, le niveau..." class="w-full px-4 py-2.5 rounded-xl bg-instagram-bgSecondary dark:bg-neutral-950 border border-instagram-border dark:border-neutral-800 outline-none text-sm resize-none"></textarea>
                        <p id="sell-description-error" class="sell-field-error text-[11px] font-semibold text-instagram-red mt-1 hidden"></p>
                    </div>
                    <div class="grid grid-cols-2 gap-2">
                        <div>
                            <label class="block text-xs font-semibold mb-1">Prix (Ar)</label>
                            <input id="sell-price" type="number" min="1000" step="500" placeholder="85000" class="w-full px-4 py-2.5 rounded-xl bg-instagram-bgSecondary dark:bg-neutral-950 border border-instagram-border dark:border-neutral-800 outline-none text-sm"/>
                            <p id="sell-price-error" class="sell-field-error text-[11px] font-semibold text-instagram-red mt-1 hidden"></p>
                        </div>
                        <div>
                            <label class="block text-xs font-semibold mb-1">Téléphone vendeur</label>
                            <input id="sell-phone" type="tel" placeholder="034 12 345 67" class="w-full px-4 py-2.5 rounded-xl bg-instagram-bgSecondary dark:bg-neutral-950 border border-instagram-border dark:border-neutral-800 outline-none text-sm"/>
                            <p id="sell-phone-error" class="sell-field-error text-[11px] font-semibold text-instagram-red mt-1 hidden"></p>
                        </div>
                    </div>
                    <div>
                        <div class="flex items-center justify-between mb-1">
                            <label class="block text-xs font-semibold">Captures d'écran (preuves)</label>
                            <span id="sell-images-count" class="text-[10px] font-bold text-instagram-textSecondary dark:text-neutral-400">0/50</span>
                        </div>
                        <input id="sell-images-input" type="file" accept="image/*" multiple class="block w-full text-xs text-instagram-textSecondary dark:text-neutral-400 rounded-xl border border-transparent file:mr-3 file:px-3 file:py-2 file:rounded-lg file:border-0 file:bg-instagram-blue file:text-white file:text-xs file:font-bold"/>
                        <div id="sell-images-preview" class="flex flex-wrap gap-2 mt-2"></div>
                        <p id="sell-images-input-error" class="sell-field-error text-[11px] font-semibold text-instagram-red mt-1 hidden"></p>
                    </div>
                </div>

                <div class="space-y-3 pt-3 border-t border-instagram-border dark:border-neutral-800">
                    <p class="text-[10px] font-extrabold uppercase tracking-wider text-instagram-red flex items-center gap-1.5"><i data-lucide="lock" class="w-3.5 h-3.5"></i> Données secrètes — admin uniquement</p>
                    <div>
                        <label class="block text-xs font-semibold mb-1">Méthode de connexion</label>
                        <select id="sell-login-method" class="w-full px-4 py-2.5 rounded-xl bg-instagram-bgSecondary dark:bg-neutral-950 border border-instagram-border dark:border-neutral-800 outline-none text-sm">
                            <option value="Facebook">Facebook</option>
                            <option value="Google">Google</option>
                            <option value="VK">VK</option>
                        </select>
                    </div>
                    <div>
                        <label class="block text-xs font-semibold mb-1">Email principal</label>
                        <input id="sell-account-email" type="email" placeholder="compte@email.com" class="w-full px-4 py-2.5 rounded-xl bg-instagram-bgSecondary dark:bg-neutral-950 border border-instagram-border dark:border-neutral-800 outline-none text-sm"/>
                        <p id="sell-account-email-error" class="sell-field-error text-[11px] font-semibold text-instagram-red mt-1 hidden"></p>
                    </div>
                    <div>
                        <label class="block text-xs font-semibold mb-1">Mot de passe</label>
                        <input id="sell-account-password" type="text" placeholder="Mot de passe du compte" class="w-full px-4 py-2.5 rounded-xl bg-instagram-bgSecondary dark:bg-neutral-950 border border-instagram-border dark:border-neutral-800 outline-none text-sm"/>
                        <p id="sell-account-password-error" class="sell-field-error text-[11px] font-semibold text-instagram-red mt-1 hidden"></p>
                    </div>
                    <div class="grid grid-cols-1 gap-2">
                        <div>
                            <label class="block text-xs font-semibold mb-1">Email de récupération</label>
                            <input id="sell-recovery-email" type="email" placeholder="Optionnel" class="w-full px-4 py-2.5 rounded-xl bg-instagram-bgSecondary dark:bg-neutral-950 border border-instagram-border dark:border-neutral-800 outline-none text-sm"/>
                        </div>
                        <div>
                            <label class="block text-xs font-semibold mb-1">Email de secours</label>
                            <input id="sell-backup-email" type="email" placeholder="Optionnel" class="w-full px-4 py-2.5 rounded-xl bg-instagram-bgSecondary dark:bg-neutral-950 border border-instagram-border dark:border-neutral-800 outline-none text-sm"/>
                        </div>
                    </div>
                    <p class="text-[10px] text-instagram-textSecondary dark:text-neutral-400 leading-relaxed">Ces informations ne sont jamais affichées publiquement. L'admin les utilise pour tester le compte avant publication, puis les libère à l'acheteur après validation.</p>
                </div>

                <button type="submit" class="w-full py-3 rounded-xl bg-gradient-to-r from-instagram-purple via-instagram-rose to-instagram-orange text-white font-extrabold text-sm flex items-center justify-center gap-2">
                    <i data-lucide="send" class="w-4 h-4"></i>
                    Envoyer en modération
                </button>
            </form>
        </div>
    </div>
`.trim();
