window.MickaComponents = window.MickaComponents || {};
window.MickaComponents["ai-assistant"] = `
    <!-- AI Assistant Floating Button -->
    <button id="btn-ai-assistant" class="fixed bottom-24 right-4 z-50 w-12 h-12 rounded-full bg-gradient-to-tr from-instagram-purple via-instagram-rose to-instagram-orange text-white shadow-2xl shadow-instagram-rose/40 flex items-center justify-center" aria-label="Assistant IA">
        <i data-lucide="bot" class="w-7 h-7 absolute top-2"></i>
        <span class="absolute -top-1 right-0 w-4 h-4 bg-instagram-green rounded-full border-2 border-white dark:border-neutral-950"></span>
    </button>

    <!-- AI Assistant Modal -->
    <div id="ai-modal" class="fixed inset-0 z-[60] hidden">
        <div class="absolute inset-0 bg-black/60 backdrop-blur-sm animate-modal-overlay" id="ai-modal-overlay"></div>
        <div class="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-[calc(100%-2rem)] max-w-md mx-auto bg-white dark:bg-neutral-900 rounded-3xl shadow-2xl max-h-[80vh] flex flex-col animate-modal-in modal-panel-centered">
            <div class="flex items-center justify-between p-4 border-b border-instagram-border dark:border-neutral-800">
                <div class="flex items-center gap-3">
                    <div class="w-10 h-10 rounded-full bg-gradient-to-tr from-instagram-purple via-instagram-rose to-instagram-orange flex items-center justify-center">
                        <i data-lucide="bot" class="w-5 h-5 text-white"></i>
                    </div>
                    <div>
                        <h3 class="font-extrabold text-sm">Assistant IA MickaStore</h3>
                        <div class="flex items-center gap-1 text-[10px] text-instagram-green font-semibold">
                            <span class="w-1.5 h-1.5 rounded-full bg-instagram-green"></span>
                            En ligne
                        </div>
                    </div>
                </div>
                <button id="btn-close-ai" class="w-8 h-8 rounded-full hover:bg-instagram-bgSecondary dark:hover:bg-neutral-900 flex items-center justify-center">
                    <i data-lucide="x" class="w-5 h-5"></i>
                </button>
            </div>
            <div class="flex-1 overflow-y-auto p-4 space-y-3" id="ai-messages">
                <div class="flex gap-2">
                    <div class="w-8 h-8 rounded-full bg-gradient-to-tr from-instagram-purple via-instagram-rose to-instagram-orange flex items-center justify-center shrink-0">
                        <i data-lucide="bot" class="w-4 h-4 text-white"></i>
                    </div>
                    <div class="bg-instagram-bgSecondary dark:bg-neutral-900 rounded-2xl rounded-tl-sm px-4 py-2.5 max-w-[80%]">
                        <p class="text-sm">Bonjour ! Je suis l'assistant MickaStore. Je peux t'aider pour les recharges de diamants/UC, l'achat ou la vente de comptes, les paiements Mobile Money, le suivi de commande et les problèmes de compte. Pose-moi ta question comme à un conseiller.</p>
                    </div>
                </div>
            </div>
            <div class="px-3 pt-2">
                <div id="ai-suggestions" class="ai-suggestions flex gap-2 overflow-x-auto pb-1"></div>
            </div>
            <div class="p-3 border-t border-instagram-border dark:border-neutral-800">
                <div class="flex gap-2">
                    <input type="text" id="ai-input" placeholder="Ex: Je veux recharger 100 diamants Free Fire..." class="flex-1 px-4 py-2.5 rounded-full bg-instagram-bgSecondary dark:bg-neutral-900 border border-transparent focus:border-instagram-blue focus:bg-white dark:focus:bg-neutral-900 focus:ring-4 focus:ring-blue-500/10 outline-none text-sm" autocomplete="off">
                    <button id="btn-send-ai" class="w-10 h-10 rounded-full bg-gradient-to-tr from-instagram-purple via-instagram-rose to-instagram-orange text-white flex items-center justify-center hover:scale-105 active:scale-95 transition-transform">
                        <i data-lucide="send" class="w-4 h-4"></i>
                    </button>
                </div>
            </div>
        </div>
    </div>
`.trim();
