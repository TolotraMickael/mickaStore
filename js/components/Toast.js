window.MickaComponents = window.MickaComponents || {};
window.MickaComponents["toast"] = `
    <!-- Toast -->
    <div id="toast" class="fixed top-16 left-1/2 -translate-x-1/2 z-[100] px-6 py-3 rounded-xl bg-neutral-900 text-white text-sm font-semibold shadow-2xl opacity-0 pointer-events-none transition-all duration-300">
        <span id="toast-message"></span>
    </div>
`.trim();
