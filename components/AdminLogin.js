window.MickaComponents = window.MickaComponents || {};
window.MickaComponents["admin-login"] = `
    <div id="admin-login" class="min-h-screen flex items-center justify-center p-4">
        <div class="w-full max-w-sm">
            <div class="text-center mb-6">
                <div class="w-16 h-16 rounded-2xl bg-gradient-to-tr from-instagram-purple via-instagram-rose to-instagram-orange flex items-center justify-center mx-auto mb-3 shadow-2xl shadow-instagram-rose/30">
                    <i data-lucide="shield-half" class="w-8 h-8 text-white"></i>
                </div>
                <h1 class="text-2xl font-black">
                    <span class="text-instagram-text dark:text-neutral-100">Micka</span><span class="bg-gradient-to-r from-instagram-purple via-instagram-rose to-instagram-orange bg-clip-text text-transparent">Store</span>
                </h1>
                <p class="text-xs text-instagram-textSecondary dark:text-neutral-400 mt-1">Espace administrateur confidentiel</p>
            </div>
            <form id="admin-login-form" class="bg-white dark:bg-neutral-900 rounded-3xl border border-instagram-border dark:border-neutral-800 p-5 space-y-3 shadow-xl">
                <div id="admin-login-error" class="hidden items-center gap-2 px-3 py-2 rounded-xl bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900 text-xs font-semibold text-instagram-red"></div>
                <div>
                    <label class="block text-xs font-semibold mb-1">Email administrateur</label>
                    <input id="admin-email" type="email" autocomplete="username" placeholder="admin@mickastore.mg" class="w-full px-4 py-2.5 rounded-xl bg-instagram-bgSecondary dark:bg-neutral-950 border border-instagram-border dark:border-neutral-800 outline-none text-sm">
                </div>
                <div>
                    <label class="block text-xs font-semibold mb-1">Mot de passe</label>
                    <div class="relative">
                        <input id="admin-password" type="password" autocomplete="current-password" placeholder="••••••••" class="w-full px-4 py-2.5 pr-11 rounded-xl bg-instagram-bgSecondary dark:bg-neutral-950 border border-instagram-border dark:border-neutral-800 outline-none text-sm">
                        <button type="button" id="toggle-admin-password" class="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-lg flex items-center justify-center hover:bg-neutral-100 dark:hover:bg-neutral-800">
                            <i data-lucide="eye" class="w-4 h-4"></i>
                        </button>
                    </div>
                </div>
                <button type="submit" class="w-full py-3 rounded-xl bg-gradient-to-r from-instagram-purple via-instagram-rose to-instagram-orange text-white font-extrabold text-sm flex items-center justify-center gap-2">
                    <i data-lucide="lock-open" class="w-4 h-4"></i>
                    Accéder au dashboard
                </button>
                <p class="text-[10px] text-center text-instagram-textSecondary dark:text-neutral-500">Toute connexion est enregistrée dans le journal d'audit.</p>
            </form>
            <p class="text-center text-[10px] text-instagram-textSecondary dark:text-neutral-500 mt-4">
                <a href="./index.html" class="hover:text-instagram-blue inline-flex items-center gap-1"><i data-lucide="arrow-left" class="w-3 h-3"></i> Retour à la boutique</a>
            </p>
        </div>
    </div>
`.trim();
