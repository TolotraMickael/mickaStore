window.MickaComponents = window.MickaComponents || {};
window.MickaComponents["home-page"] = `
        <!-- Page Home -->
        <section class="page active animate-fade-in" id="page-home">
            <section class="home-carousel" aria-label="Offres MickaStore" aria-roledescription="carrousel">
                <article class="home-slide is-active" data-slide="0" aria-hidden="false">
                    <img class="home-slide-bg" src="./images/games/freefire-bg.png" alt="" fetchpriority="high">
                    <div class="home-slide-content">
                        <span class="home-slide-eyebrow">MickaStore · Free Fire</span>
                        <h1>Vos diamants, en quelques instants.</h1>
                        <p>Recharge rapide et sécurisée pour vos jeux favoris.</p>
                        <button class="home-slide-cta" type="button" data-game-id="freefire">Découvrir Free Fire <i data-lucide="arrow-up-right"></i></button>
                    </div>
                </article>
                <article class="home-slide" data-slide="1" aria-hidden="true">
                    <img class="home-slide-bg" src="./images/games/pubg-bg.png" alt="" loading="lazy">
                    <div class="home-slide-content">
                        <span class="home-slide-eyebrow">MickaStore · PUBG Mobile</span>
                        <h2>Préparez votre prochaine partie.</h2>
                        <p>Retrouvez vos UC et reprenez le contrôle du champ de bataille.</p>
                        <button class="home-slide-cta" type="button" data-game-id="pubg">Voir les offres PUBG <i data-lucide="arrow-up-right"></i></button>
                    </div>
                </article>
                <article class="home-slide" data-slide="2" aria-hidden="true">
                    <img class="home-slide-bg" src="./images/games/mlbb-bg.png" alt="" loading="lazy">
                    <div class="home-slide-content">
                        <span class="home-slide-eyebrow">MickaStore · Mobile Legends</span>
                        <h2>À vous de jouer, héros.</h2>
                        <p>Rechargez vos diamants Mobile Legends en toute simplicité.</p>
                        <button class="home-slide-cta" type="button" data-game-id="mlbb">Découvrir Mobile Legends <i data-lucide="arrow-up-right"></i></button>
                    </div>
                </article>
                <button class="home-carousel-control home-carousel-prev" type="button" aria-label="Diapositive précédente" data-carousel-prev><i data-lucide="chevron-left"></i></button>
                <button class="home-carousel-control home-carousel-next" type="button" aria-label="Diapositive suivante" data-carousel-next><i data-lucide="chevron-right"></i></button>
                <div class="home-carousel-dots" role="group" aria-label="Choisir une diapositive">
                    <button class="is-active" type="button" aria-label="Diapositive 1" aria-current="true" data-carousel-dot="0"></button>
                    <button type="button" aria-label="Diapositive 2" aria-current="false" data-carousel-dot="1"></button>
                    <button type="button" aria-label="Diapositive 3" aria-current="false" data-carousel-dot="2"></button>
                </div>
            </section>

            <div class="relative my-6 border rounded-xl border-instagram-border dark:border-neutral-800 bg-instagram-bgSecondary dark:bg-neutral-900 hover:border-instagram-blue hover:bg-blue-50 dark:hover:bg-blue-950/30 transition-all">
                <i data-lucide="search" class="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-instagram-textSecondary dark:text-neutral-500"></i>
                <input type="text" id="search-input" placeholder="Rechercher un jeu..." autocomplete="off" class="w-full pl-10 pr-4 py-2.5 rounded-xl bg-instagram-bgSecondary dark:bg-neutral-900 border border-transparent focus:border-instagram-blue focus:bg-white dark:focus:bg-neutral-900 focus:ring-4 focus:ring-blue-500/10 outline-none transition-all text-sm">
            </div>

            <div class="home-section-heading">
                <div>
                    <span class="home-section-kicker">À découvrir</span>
                    <h2 class="text-xl font-extrabold">Jeux populaires</h2>
                </div>
                <span class="home-section-caption">Rechargez en quelques clics</span>
            </div>
            <div class="grid grid-cols-2 sm:grid-cols-3 gap-3" id="games-grid">
                <!-- Dynamically injected -->
            </div>
            <div class="home-games-more-wrap"><button id="games-show-more" class="home-games-more" type="button" hidden>Voir plus de jeux <i data-lucide="chevron-down"></i></button></div>

            <section class="home-benefits" aria-labelledby="home-benefits-title">
                <div class="home-benefits-heading">
                    <h2 id="home-benefits-title">Pourquoi choisir MickaStore ?</h2>
                </div>
                <div class="home-benefits-grid">
                    <article class="home-benefit">
                        <span class="home-benefit-icon"><i data-lucide="shield-check"></i></span>
                        <div class="home-items">
                            <h3>Transaction 100% Sécurisée</h3>
                            <p>Nous garantissons des transactions efficaces, professionnelles et hautement sécurisées avec une protection totale de vos données — 100% fiable.</p>
                        </div>
                        </article>
                    <article class="home-benefit">
                        <span class="home-benefit-icon"><i data-lucide="headphones"></i></span>
                        <div class="home-items">
                            <h3>Service Client 24/7</h3>
                            <p>Notre équipe d'assistance fiable est disponible à tout moment, vous offrant une aide rapide et pratique avant, pendant et après votre achat.</p>
                        </div>
                        </article>
                    <article class="home-benefit">
                        <span class="home-benefit-icon"><i data-lucide="credit-card"></i></span>
                        <div class="home-items">
                            <h3>Garantie de Remboursement Intégral</h3>
                            <p>MickaStore propose les prix les plus compétitifs et une livraison ultra-rapide. Si vos produits ne sont pas livrés ou inutilisables, nous promettons un remboursement à 100%.</p>
                        </div>
                    </article>
                </div>
            </section>

            <section class="home-download" id="download-app" aria-labelledby="download-app-title">
                <div class="home-download-copy">
                    <span class="text-white">Partout avec vous</span>
                    <h2 id="download-app-title">Download App</h2>
                    <p>Retrouvez MickaStore sur votre téléphone.</p>
                    <div class="home-store-badges">
                        <a class="home-store-badge" href="https://apps.apple.com/us/search?term=MickaStore" target="_blank" rel="noopener noreferrer" aria-label="Rechercher MickaStore sur l’App Store">
                            <svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M16.37 12.35c.02 2.16 1.9 2.88 1.92 2.89-.02.05-.3 1.04-.98 2.06-.59.88-1.2 1.75-2.16 1.77-.94.02-1.24-.57-2.31-.57-1.06 0-1.4.55-2.29.59-.92.04-1.62-.95-2.22-1.82-1.22-1.78-2.16-5.03-.9-7.22.63-1.09 1.76-1.78 2.98-1.8.93-.02 1.8.63 2.37.63.57 0 1.64-.78 2.77-.67.47.02 1.8.19 2.66 1.43-.07.04-1.59.93-1.57 2.71ZM14.55 5.94c.48-.58.8-1.38.71-2.18-.69.03-1.52.46-2.02 1.04-.44.51-.83 1.32-.72 2.1.77.06 1.55-.39 2.03-.96Z"/></svg>
                            <span><small>Télécharger sur</small><strong>App Store</strong></span>
                        </a>
                        <a class="home-store-badge" href="https://play.google.com/store/search?q=MickaStore&c=apps" target="_blank" rel="noopener noreferrer" aria-label="Rechercher MickaStore sur Google Play">
                            <svg viewBox="0 0 24 24" aria-hidden="true"><path fill="#34A853" d="M3.3 2.6c-.2.3-.3.7-.3 1.2v16.4c0 .5.1.9.3 1.2L12.2 12 3.3 2.6Z"/><path fill="#4285F4" d="m15.1 8.9-3-1.7L3.3 2.6l8.9 9.4 2.9-3.1Z"/><path fill="#FBBC04" d="m21 10.5-3.1-1.8-2.8 3.3 2.8 3.2 3.1-1.8c1-.6 1-2.3 0-2.9Z"/><path fill="#EA4335" d="m3.3 21.4 8.8-4.9 3-1.7-2.9-3.1-8.9 9.7Z"/></svg>
                            <span><small>Disponible sur</small><strong>Google Play</strong></span>
                        </a>
                    </div>
                </div>
                <div class="home-download-qr-wrap">
                    <img id="app-download-qr" class="home-download-qr" alt="QR code pour ouvrir MickaStore sur mobile" loading="lazy">
                    <span>Scannez pour ouvrir MickaStore</span>
                </div>
            </section>
        </section>
`.trim();
