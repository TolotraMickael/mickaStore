window.MickaComponents = window.MickaComponents || {};
window.MickaComponents["auth-modal"] = `
    <!-- Auth Modal -->
    <div id="auth-gate" class="fixed inset-0 z-[200] hidden">
        <div class="absolute inset-0 bg-black/70 backdrop-blur-sm animate-modal-overlay" id="auth-modal-overlay"></div>
        <div class="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-[calc(100%-2rem)] max-w-sm mx-auto bg-white dark:bg-neutral-900 rounded-3xl shadow-2xl animate-modal-in modal-panel-centered max-h-[90vh] overflow-y-auto">
            <div class="flex items-center justify-between p-4 border-b border-instagram-border dark:border-neutral-800">
                <div class="flex items-center gap-3">
                    <!-- <div class="w-10 h-10 rounded-xl overflow-hidden">
                        <img src="./images/ui/logo.svg" alt="MickaStore" class="w-full h-full object-cover">
                    </div> -->
                    <div>
                        <h3 class="font-extrabold text-sm">
                            <span class="text-instagram-text dark:text-neutral-100">Micka</span><span class="bg-gradient-to-r from-instagram-purple via-instagram-rose to-instagram-orange bg-clip-text text-transparent">Store</span>
                        </h3>
                        <p class="text-xs text-instagram-textSecondary dark:text-neutral-400">Connexion requise</p>
                    </div>
                </div>
                <button id="btn-close-auth" class="w-8 h-8 rounded-full hover:bg-instagram-bgSecondary dark:hover:bg-neutral-900 flex items-center justify-center">
                    <i data-lucide="x" class="w-5 h-5"></i>
                </button>
            </div>
            <div class="p-4">
                <div class="flex border border-instagram-border dark:border-neutral-800 rounded-xl p-1 mb-4 bg-instagram-bgSecondary dark:bg-neutral-900">
                    <button class="auth-tab flex-1 py-2 rounded-lg text-sm font-semibold active transition-all" data-tab="login">Connexion</button>
                    <button class="auth-tab flex-1 py-2 rounded-lg text-sm font-semibold transition-all" data-tab="register">Inscription</button>
                </div>

                <div id="auth-error" class="hidden items-center gap-2 mb-3 px-3 py-2 rounded-xl bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900 text-xs font-semibold text-instagram-red">
                    <i data-lucide="alert-circle" class="w-4 h-4 shrink-0"></i>
                    <span id="auth-error-message"></span>
                </div>

                <div id="auth-login" class="space-y-3 animate-fade-in">
                    <div class="relative">
                        <input id="login-email" type="email" placeholder=" " class="peer w-full px-4 py-2.5 rounded-xl bg-transparent border border-instagram-border dark:border-neutral-700 focus:border-instagram-blue dark:focus:border-instagram-blue focus:ring-2 focus:ring-instagram-blue/20 outline-none text-sm transition-all">
                        <label for="login-email" class="absolute -top-2 left-3 px-1 text-[10px] bg-white dark:bg-neutral-900 text-instagram-textSecondary dark:text-neutral-400 transition-all duration-300 peer-placeholder-shown:top-2.5 peer-placeholder-shown:left-4 peer-placeholder-shown:text-sm peer-placeholder-shown:bg-transparent peer-focus:-top-2 peer-focus:left-3 peer-focus:text-[10px] peer-focus:text-instagram-blue peer-focus:bg-white dark:peer-focus:bg-neutral-900">Email</label>
                        <p id="login-email-error" class="text-[10px] text-instagram-red mt-1 hidden">Veuillez saisir votre adresse email.</p>
                    </div>
                    <div class="relative">
                        <input id="login-password" type="password" placeholder=" " autocomplete="current-password" class="peer w-full pl-4 pr-11 py-2.5 rounded-xl bg-transparent border border-instagram-border dark:border-neutral-700 focus:border-instagram-blue dark:focus:border-instagram-blue focus:ring-2 focus:ring-instagram-blue/20 outline-none text-sm transition-all">
                        <label for="login-password" class="absolute -top-2 left-3 px-1 text-[10px] bg-white dark:bg-neutral-900 text-instagram-textSecondary dark:text-neutral-400 transition-all duration-300 peer-placeholder-shown:top-2.5 peer-placeholder-shown:left-4 peer-placeholder-shown:text-sm peer-placeholder-shown:bg-transparent peer-focus:-top-2 peer-focus:left-3 peer-focus:text-[10px] peer-focus:text-instagram-blue peer-focus:bg-white dark:peer-focus:bg-neutral-900">Mot de passe</label>
                        <button type="button" id="toggle-login-password" aria-label="Afficher le mot de passe" aria-pressed="false" class="absolute right-2 top-5 -translate-y-1/2 w-8 h-8 rounded-lg flex items-center justify-center text-instagram-textSecondary dark:text-neutral-400 hover:bg-instagram-bgSecondary dark:hover:bg-neutral-800 transition-colors">
                            <i data-lucide="eye" class="w-4 h-4"></i>
                        </button>
                        <p id="login-password-error" class="text-[10px] text-instagram-red mt-1 hidden">Veuillez saisir votre mot de passe.</p>
                    </div>
                    <button id="btn-login" class="w-full py-2.5 rounded-xl bg-gradient-to-r from-instagram-purple via-instagram-rose to-instagram-orange text-white font-bold text-sm inline-flex items-center justify-center gap-2 hover:shadow-lg hover:shadow-instagram-rose/30 transition-all hover:scale-[1.01] active:scale-[0.99] disabled:opacity-70 disabled:cursor-not-allowed disabled:hover:scale-100 disabled:hover:shadow-none">
                        <span data-auth-spinner class="hidden w-4 h-4 rounded-full border-2 border-white/40 border-t-white animate-spin"></span>
                        <span data-auth-label data-loading-label="Connexion…">Se connecter</span>
                    </button>
                </div>

                <div id="auth-register" class="space-y-3 hidden animate-fade-in">
                    <div class="relative">
                        <input id="register-name" type="text" placeholder=" " class="peer w-full px-4 py-2.5 rounded-xl bg-transparent border border-instagram-border dark:border-neutral-700 focus:border-instagram-blue dark:focus:border-instagram-blue focus:ring-2 focus:ring-instagram-blue/20 outline-none text-sm transition-all">
                        <label for="register-name" class="absolute -top-2 left-3 px-1 text-[10px] bg-white dark:bg-neutral-900 text-instagram-textSecondary dark:text-neutral-400 transition-all duration-300 peer-placeholder-shown:top-2.5 peer-placeholder-shown:left-4 peer-placeholder-shown:text-sm peer-placeholder-shown:bg-transparent peer-focus:-top-2 peer-focus:left-3 peer-focus:text-[10px] peer-focus:text-instagram-blue peer-focus:bg-white dark:peer-focus:bg-neutral-900">Nom complet</label>
                        <p id="register-name-error" class="text-[10px] text-instagram-red mt-1 hidden">Veuillez saisir votre nom complet.</p>
                    </div>
                    <div class="relative">
                        <input id="register-email" type="email" placeholder=" " class="peer w-full px-4 py-2.5 rounded-xl bg-transparent border border-instagram-border dark:border-neutral-700 focus:border-instagram-blue dark:focus:border-instagram-blue focus:ring-2 focus:ring-instagram-blue/20 outline-none text-sm transition-all">
                        <label for="register-email" class="absolute -top-2 left-3 px-1 text-[10px] bg-white dark:bg-neutral-900 text-instagram-textSecondary dark:text-neutral-400 transition-all duration-300 peer-placeholder-shown:top-2.5 peer-placeholder-shown:left-4 peer-placeholder-shown:text-sm peer-placeholder-shown:bg-transparent peer-focus:-top-2 peer-focus:left-3 peer-focus:text-[10px] peer-focus:text-instagram-blue peer-focus:bg-white dark:peer-focus:bg-neutral-900">Email</label>
                        <p id="register-email-error" class="text-[10px] text-instagram-red mt-1 hidden">Veuillez saisir votre adresse email.</p>
                    </div>
                    <div class="relative">
                        <input id="register-password" type="password" placeholder=" " autocomplete="new-password" class="peer w-full pl-4 pr-11 py-2.5 rounded-xl bg-transparent border border-instagram-border dark:border-neutral-700 focus:border-instagram-blue dark:focus:border-instagram-blue focus:ring-2 focus:ring-instagram-blue/20 outline-none text-sm transition-all">
                        <label for="register-password" class="absolute -top-2 left-3 px-1 text-[10px] bg-white dark:bg-neutral-900 text-instagram-textSecondary dark:text-neutral-400 transition-all duration-300 peer-placeholder-shown:top-2.5 peer-placeholder-shown:left-4 peer-placeholder-shown:text-sm peer-placeholder-shown:bg-transparent peer-focus:-top-2 peer-focus:left-3 peer-focus:text-[10px] peer-focus:text-instagram-blue peer-focus:bg-white dark:peer-focus:bg-neutral-900">Mot de passe</label>
                        <button type="button" id="toggle-register-password" aria-label="Afficher le mot de passe" aria-pressed="false" class="absolute right-2 top-5 -translate-y-1/2 w-8 h-8 rounded-lg flex items-center justify-center text-instagram-textSecondary dark:text-neutral-400 hover:bg-instagram-bgSecondary dark:hover:bg-neutral-800 transition-colors">
                            <i data-lucide="eye" class="w-4 h-4"></i>
                        </button>
                        <p id="register-password-error" class="text-[10px] text-instagram-red mt-1 hidden">Veuillez saisir votre mot de passe.</p>
                    </div>
                    <button id="btn-register" class="w-full py-2.5 rounded-xl bg-gradient-to-r from-instagram-purple via-instagram-rose to-instagram-orange text-white font-bold text-sm inline-flex items-center justify-center gap-2 hover:shadow-lg hover:shadow-instagram-rose/30 transition-all hover:scale-[1.01] active:scale-[0.99] disabled:opacity-70 disabled:cursor-not-allowed disabled:hover:scale-100 disabled:hover:shadow-none">
                        <span data-auth-spinner class="hidden w-4 h-4 rounded-full border-2 border-white/40 border-t-white animate-spin"></span>
                        <span data-auth-label data-loading-label="Inscription…">S'inscrire</span>
                    </button>
                </div>

                <div class="flex items-center gap-3 mt-4 mb-3">
                    <div class="flex-1 h-px bg-instagram-border dark:bg-neutral-800"></div>
                    <span class="text-xs text-instagram-textSecondary dark:text-neutral-400">ou</span>
                    <div class="flex-1 h-px bg-instagram-border dark:bg-neutral-800"></div>
                </div>

                <button id="btn-google-login" class="w-full py-2.5 rounded-xl border border-instagram-border dark:border-neutral-800 flex items-center justify-center gap-2 text-sm font-semibold hover:bg-instagram-bgSecondary dark:hover:bg-neutral-900 transition-all hover:scale-[1.01] active:scale-[0.99]">
                    <svg class="w-5 h-5" viewBox="0 0 48 48"><path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"/><path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"/><path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"/><path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"/><path fill="none" d="M0 0h48v48H0z"/></svg>
                    Continuer avec Google
                </button>
            </div>
        </div>
    </div>
`.trim();
