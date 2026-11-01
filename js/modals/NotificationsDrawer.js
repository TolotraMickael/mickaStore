window.MickaComponents = window.MickaComponents || {};
window.MickaComponents["notifications-drawer"] = `
    <!-- Notifications Drawer -->
    <div id="notifications-overlay" class="fixed inset-0 bg-black/60 backdrop-blur-sm z-[85] hidden"></div>
    <div id="notifications-drawer" class="fixed top-0 right-0 h-full w-full max-w-sm bg-white dark:bg-neutral-900 z-[86] transform translate-x-full transition-transform duration-300 flex flex-col shadow-2xl">
        <div class="flex items-center justify-between p-4 border-b border-instagram-border dark:border-neutral-800">
            <h3 class="font-extrabold text-lg flex items-center gap-2">
                <i data-lucide="bell" class="w-5 h-5"></i>
                Notifications
            </h3>
            <div class="flex items-center gap-1">
                <button id="btn-mark-notifications-read" class="px-2 py-1 rounded-lg text-[10px] font-bold text-instagram-blue hover:bg-blue-50 dark:hover:bg-blue-950/30 transition-colors">Tout lire</button>
                <button id="btn-close-notifications" class="w-8 h-8 rounded-full hover:bg-instagram-bgSecondary dark:hover:bg-neutral-800 flex items-center justify-center">
                    <i data-lucide="x" class="w-5 h-5"></i>
                </button>
            </div>
        </div>
        <div class="flex-1 overflow-y-auto p-4 space-y-2" id="notifications-list"></div>
    </div>
`.trim();
