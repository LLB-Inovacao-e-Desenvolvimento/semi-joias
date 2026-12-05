import { Routes, Route } from 'react-router-dom'
import { Layout } from '@/components/layout/Layout'
import { AdminLayout } from '@/components/admin/AdminLayout'
import { ProtectedRoute, AdminRoute, PublicOnlyRoute, AuthLayout } from '@/components/auth/ProtectedRoute'
import HomePage from '@/pages/HomePage'
import CatalogPage from '@/pages/CatalogPage'
import CategoryPage from '@/pages/CategoryPage'
import ProductPage from '@/pages/ProductPage'
import FavoritesPage from '@/pages/FavoritesPage'
import CartPage from '@/pages/CartPage'
import AboutPage from '@/pages/AboutPage'
import ContactPage from '@/pages/ContactPage'
import PolicyPage from '@/pages/PolicyPage'
import { ForgotPasswordPage } from '@/pages/ForgotPasswordPage'
import { ResetPasswordPage } from '@/pages/ResetPasswordPage'
import { NewsPage, OffersPage } from '@/pages/CollectionsPages'
import { NotFoundPage } from '@/pages/NotFoundPage'
import { AdminDashboardPage } from '@/pages/AdminDashboardPage'
import { AdminQRCodePage } from '@/pages/AdminQRCodePage'
import { AdminProductsPage } from '@/pages/admin/AdminProductsPage'
import { AdminProductFormPage } from '@/pages/admin/AdminProductFormPage'
import { AdminCategoriesPage } from '@/pages/admin/AdminCategoriesPage'
import { AdminUsersPage } from '@/pages/admin/AdminUsersPage'
import { AdminMediaPage } from '@/pages/admin/AdminMediaPage'
import { AdminHomepagePage } from '@/pages/admin/AdminHomepagePage'
import { AdminPromotionsPage } from '@/pages/admin/AdminPromotionsPage'
import { AdminStockPage } from '@/pages/admin/AdminStockPage'
import { AdminSettingsPage } from '@/pages/admin/AdminSettingsPage'
import { LoginPage } from '@/pages/LoginPage'
import { RegisterPage } from '@/pages/RegisterPage'
import { ProfilePage } from '@/pages/ProfilePage'
import { OrdersPage } from '@/pages/OrdersPage'
import { PaymentPage } from '@/pages/PaymentPage'

export default function App() {
  return (
    <Routes>
      <Route element={<AuthLayout />}>
        <Route element={<Layout />}>
          <Route path="/" element={<HomePage />} />
          <Route path="/sobre" element={<AboutPage />} />
          <Route path="/contato" element={<ContactPage />} />
          <Route path="/politica-de-privacidade" element={<PolicyPage page="politica-de-privacidade" />} />
          <Route path="/termos" element={<PolicyPage page="termos" />} />
          <Route path="/trocas-e-garantia" element={<PolicyPage page="trocas-e-garantia" />} />
          <Route path="/carrinho" element={<CartPage />} />
          <Route path="/pagamento" element={<PaymentPage />} />
          <Route path="/catalogo" element={<CatalogPage />} />
          <Route path="/joias" element={<CategoryPage initialCategory="joias" />} />
          <Route path="/semi-joias" element={<CategoryPage initialCategory="semi-joias" />} />
          <Route path="/perfumes" element={<CategoryPage initialCategory="perfumes" />} />
          <Route path="/novidades" element={<NewsPage />} />
          <Route path="/ofertas" element={<OffersPage />} />
          <Route path="/produto/:slug" element={<ProductPage />} />
        </Route>

        <Route element={<PublicOnlyRoute />}>
          <Route path="/login" element={<LoginPage />} />
        </Route>

        <Route path="/register" element={<RegisterPage />} />

        <Route path="/forgot-password" element={<ForgotPasswordPage />} />
        <Route path="/reset-password" element={<ResetPasswordPage />} />

        <Route element={<ProtectedRoute />}>
          <Route path="/favoritos" element={<FavoritesPage />} />
          <Route path="/minha-conta" element={<ProfilePage />} />
          <Route path="/meus-pedidos" element={<OrdersPage />} />
        </Route>

        <Route element={<AdminRoute />}>
          <Route element={<AdminLayout />}>
            <Route path="/admin" element={<AdminDashboardPage />} />
            <Route path="/admin/qrcode" element={<AdminQRCodePage />} />
            <Route path="/admin/produtos" element={<AdminProductsPage />} />
            <Route path="/admin/produtos/novo" element={<AdminProductFormPage />} />
            <Route path="/admin/produtos/:id/editar" element={<AdminProductFormPage />} />
            <Route path="/admin/categorias" element={<AdminCategoriesPage />} />
            <Route path="/admin/usuarios" element={<AdminUsersPage />} />
            <Route path="/admin/midia" element={<AdminMediaPage />} />
            <Route path="/admin/homepage" element={<AdminHomepagePage />} />
            <Route path="/admin/promocoes" element={<AdminPromotionsPage />} />
            <Route path="/admin/estoque" element={<AdminStockPage />} />
            <Route path="/admin/configuracoes" element={<AdminSettingsPage />} />
          </Route>
        </Route>
      </Route>
    </Routes>
  )
}