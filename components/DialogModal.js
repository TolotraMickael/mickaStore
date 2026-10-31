window.MickaComponents = window.MickaComponents || {};
window.MickaComponents["dialog-modal"] = `
    <div id="micka-dialog" class="fixed inset-0 z-[200] hidden items-center justify-center p-4" role="dialog" aria-modal="true" aria-labelledby="micka-dialog-title">
        <div id="micka-dialog-overlay" class="absolute inset-0 bg-black/60 backdrop-blur-sm"></div>
        <div class="relative w-full max-w-sm rounded-2xl bg-white dark:bg-neutral-900 border border-instagram-border dark:border-neutral-800 p-5 shadow-2xl animate-scale-in">
            <h3 id="micka-dialog-title" class="text-base font-extrabold"></h3>
            <p id="micka-dialog-message" class="text-sm text-instagram-textSecondary dark:text-neutral-400 mt-1 leading-relaxed"></p>
            <input id="micka-dialog-input" type="text" class="hidden w-full mt-3 px-4 py-2.5 rounded-xl bg-white dark:bg-neutral-950 border border-instagram-border dark:border-neutral-700 focus:border-instagram-blue focus:ring-2 focus:ring-instagram-blue/20 outline-none transition-all text-sm" autocomplete="off">
            <p id="micka-dialog-error" class="hidden text-[11px] text-instagram-red mt-1.5"></p>
            <div class="flex gap-2 mt-5">
                <button type="button" id="micka-dialog-cancel" class="flex-1 py-2.5 rounded-xl border border-instagram-border dark:border-neutral-700 text-sm font-bold hover:bg-instagram-bgSecondary dark:hover:bg-neutral-800 transition-colors">Annuler</button>
                <button type="button" id="micka-dialog-confirm" class="flex-1 py-2.5 rounded-xl bg-instagram-blue text-white text-sm font-bold hover:bg-blue-600 transition-colors">Confirmer</button>
            </div>
        </div>
    </div>
`.trim();
