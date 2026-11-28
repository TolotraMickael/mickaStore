// @ts-nocheck

export class HomeController {
  static init() {
    HomeCarousel.init();
    const grid = document.getElementById("games-grid");
    if (grid) {
      grid.addEventListener("click", (e) => {
        if (e.target.closest("[data-whatsapp-game]")) return;
        const card = e.target.closest(".game-card");
        if (card) {
          NavigationController.showDetail(card.dataset.gameId);
        }
      });
    }

    const searchInput = document.getElementById("search-input");
    if (searchInput) {
      searchInput.addEventListener("input", (e) => {
        const query = e.target.value;
        HomeView.render(GameModel.getFilteredGames(query, "all"));
      });
    }

    document
      .getElementById("games-show-more")
      ?.addEventListener("click", () => {
        HomeView.toggleMoreGames();
      });

    const appUrl =
      window.MICKASTORE_APP_URL || window.location.href.split("#")[0];
    const qr = document.getElementById("app-download-qr");
    if (qr) {
      qr.src = `https://api.qrserver.com/v1/create-qr-code/?size=180x180&margin=8&data=${encodeURIComponent(appUrl)}`;
    }
  }
}

export class HomeCarousel {
  static currentIndex = 0;
  static timer = null;

  static init() {
    const carousel = document.querySelector(".home-carousel");
    if (!carousel) return;
    const slides = [...carousel.querySelectorAll(".home-slide")];
    const dots = [...carousel.querySelectorAll("[data-carousel-dot]")];
    if (slides.length < 2) return;

    const showSlide = (index) => {
      this.currentIndex = (index + slides.length) % slides.length;
      slides.forEach((slide, slideIndex) => {
        const active = slideIndex === this.currentIndex;
        slide.classList.toggle("is-active", active);
        slide.setAttribute("aria-hidden", String(!active));
        slide.inert = !active;
      });
      dots.forEach((dot, dotIndex) => {
        const active = dotIndex === this.currentIndex;
        dot.classList.toggle("is-active", active);
        dot.setAttribute("aria-current", String(active));
      });
    };
    const stop = () => window.clearInterval(this.timer);
    const start = () => {
      stop();
      if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
        this.timer = window.setInterval(
          () => showSlide(this.currentIndex + 1),
          5000,
        );
      }
    };

    carousel.addEventListener("click", (event) => {
      const gameButton = event.target.closest(".home-slide-cta");
      if (gameButton) {
        NavigationController.showDetail(gameButton.dataset.gameId);
        return;
      }
      if (event.target.closest("[data-carousel-prev]"))
        showSlide(this.currentIndex - 1);
      if (event.target.closest("[data-carousel-next]"))
        showSlide(this.currentIndex + 1);
      const dot = event.target.closest("[data-carousel-dot]");
      if (dot) showSlide(Number(dot.dataset.carouselDot));
      start();
    });
    carousel.addEventListener("mouseenter", stop);
    carousel.addEventListener("mouseleave", start);
    carousel.addEventListener("focusin", stop);
    carousel.addEventListener("focusout", start);
    showSlide(0);
    start();
  }
}

globalThis.HomeController = HomeController;
globalThis.HomeCarousel = HomeCarousel;
