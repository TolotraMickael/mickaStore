window.MickaComponents = window.MickaComponents || {};
window.MickaComponents["account-modal"] = `
    <!-- Account Detail Modal -->
    <div id="account-modal" class="fixed inset-0 z-[95] hidden">
        <div class="absolute inset-0 bg-black/60 backdrop-blur-sm animate-modal-overlay" id="account-modal-overlay"></div>
        <div class="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-[calc(100%-1.5rem)] max-w-md mx-auto bg-white dark:bg-neutral-900 rounded-3xl shadow-2xl animate-modal-in modal-panel-centered max-h-[92vh] overflow-y-auto">
            <button id="btn-close-account" class="absolute top-3 right-3 z-10 w-9 h-9 rounded-full bg-black/50 backdrop-blur text-white flex items-center justify-center hover:bg-black/70 transition-colors">
                <i data-lucide="x" class="w-5 h-5"></i>
            </button>
            <div id="account-modal-body"></div>
        </div>
    </div>
`.trim();
