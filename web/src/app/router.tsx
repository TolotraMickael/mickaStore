import { createBrowserRouter } from "react-router-dom";
import { AdminShell } from "@/components/layout/admin-shell";
import { AppShell } from "@/components/layout/app-shell";
import AdminAnalyticsPage from "@/pages/admin/admin-analytics-page";
import AdminCatalogPage from "@/pages/admin/admin-catalog-page";
import AdminClientsPage from "@/pages/admin/admin-clients-page";
import AdminConfigPage from "@/pages/admin/admin-config-page";
import AdminPage from "@/pages/admin/admin-page";
import AuthActionPage from "@/pages/auth/action-page";
import CartPage from "@/pages/cart/cart-page";
import CheckoutPage from "@/pages/checkout/checkout-page";
import GamePage from "@/pages/game/game-page";
import GiftCardsPage from "@/pages/gift-cards/gift-cards-page";
import HomePage from "@/pages/home/home-page";
import AppDownloadPage from "@/pages/info/app-page";
import {
  AboutPage,
  PrivacyPage,
  TermsPage,
} from "@/pages/info/info-pages";
import NotFoundPage from "@/pages/not-found-page";
import OrderDetailPage from "@/pages/orders/order-detail-page";
import OrdersPage from "@/pages/orders/orders-page";
import TrackOrderPage from "@/pages/orders/track-order-page";
import ProfilePage from "@/pages/profile/profile-page";
import WalletPage from "@/pages/wallet/wallet-page";
import WalletTopupPage from "@/pages/wallet/wallet-topup-page";

export const router = createBrowserRouter([
  {
    element: <AppShell />,
    children: [
      { path: "/", element: <HomePage /> },
      { path: "/jeu/:slug", element: <GamePage /> },
      { path: "/cartes-cadeaux", element: <GiftCardsPage /> },
      { path: "/panier", element: <CartPage /> },
      { path: "/commander", element: <CheckoutPage /> },
      { path: "/commande/:id", element: <OrderDetailPage /> },
      { path: "/portefeuille", element: <WalletPage /> },
      { path: "/recharger", element: <WalletTopupPage /> },
      { path: "/commandes", element: <OrdersPage /> },
      { path: "/suivi", element: <TrackOrderPage /> },
      { path: "/profile", element: <ProfilePage /> },
      { path: "/a-propos", element: <AboutPage /> },
      { path: "/application", element: <AppDownloadPage /> },
      { path: "/auth/action", element: <AuthActionPage /> },
      { path: "/mentions-legales", element: <TermsPage /> },
      { path: "/confidentialite", element: <PrivacyPage /> },
      { path: "*", element: <NotFoundPage /> },
    ],
  },
  {
    element: <AdminShell />,
    children: [
      { path: "/admin", element: <AdminPage /> },
      { path: "/admin/catalogue", element: <AdminCatalogPage /> },
      { path: "/admin/clients", element: <AdminClientsPage /> },
      { path: "/admin/analytics", element: <AdminAnalyticsPage /> },
      { path: "/admin/configuration", element: <AdminConfigPage /> },
    ],
  },
]);
