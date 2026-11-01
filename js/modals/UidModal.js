window.MickaComponents = window.MickaComponents || {};
window.MickaComponents["uid-modal"] = `
    <!-- UID Modal -->
    <div id="uid-modal" class="fixed inset-0 z-[95] hidden">
        <div class="absolute inset-0 bg-black/60 backdrop-blur-sm animate-modal-overlay" id="uid-modal-overlay"></div>
        <div class="absolute bottom-0 left-0 right-0 sm:bottom-1/2 sm:translate-y-1/2 sm:left-1/2 sm:-translate-x-1/2 sm:max-w-sm mx-auto bg-white dark:bg-neutral-900 rounded-t-3xl sm:rounded-3xl shadow-2xl animate-modal-in modal-panel-sheet">
            <div class="flex items-center justify-between p-4 border-b border-instagram-border dark:border-neutral-800">
                <div class="flex items-center gap-3">
                    <div class="w-9 h-9 rounded-full bg-instagram-bgSecondary dark:bg-neutral-900 flex items-center justify-center">
                        <i data-lucide="id-card" class="w-5 h-5"></i>
                    </div>
                    <div>
                        <h3 class="font-extrabold text-sm">Renseigner votre UID</h3>
                        <p class="text-xs text-instagram-textSecondary dark:text-neutral-400" id="uid-modal-game">-</p>
                    </div>
                </div>
                <button id="btn-close-uid" class="w-8 h-8 rounded-full hover:bg-instagram-bgSecondary dark:hover:bg-neutral-900 flex items-center justify-center">
                    <i data-lucide="x" class="w-5 h-5"></i>
                </button>
            </div>
            <div class="p-4 space-y-3">
                <input type="text" id="uid-input" placeholder="Entrez votre UID/ID Joueur" class="w-full px-4 py-2.5 rounded-xl bg-instagram-bgSecondary dark:bg-neutral-900 border border-transparent focus:border-instagram-blue focus:bg-white dark:focus:bg-neutral-900 focus:ring-4 focus:ring-blue-500/10 outline-none text-sm" autocomplete="off">
                <button id="btn-save-uid" class="w-full py-2.5 rounded-xl bg-gradient-to-r from-instagram-blue to-cyan-500 text-white font-bold text-sm">Enregistrer</button>
            </div>
        </div>
    </div>
`.trim();
