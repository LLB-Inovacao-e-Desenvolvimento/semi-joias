import { Outlet } from 'react-router-dom'
import { motion } from 'motion/react'
import { Header } from './Header'
import { Footer } from './Footer'
import { CartDrawer } from '../cart/CartDrawer'
import { QuickView } from '../product/QuickView'
import { Product3DModal } from '../product/Product3DModal'
import { Toaster } from '../ui/Toaster'
import { ScrollToTop } from './ScrollToTop'
import { WhatsAppFloat } from './WhatsAppFloat'
import { HAS_WHATSAPP } from '@/config/store'
import { BottomNav } from './BottomNav'
import { FloatingCartButton, FloatingActionMenu } from './FloatingCartButton'

export function Layout() {
  return (
    <div className="noise-overlay flex min-h-screen flex-col">
      <ScrollToTop />
      <Header className="hidden lg:block" />
      <motion.main
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.4, ease: 'easeOut' }}
        className="flex-1 pb-24 lg:pb-0"
      >
        <Outlet />
      </motion.main>
      <Footer />
      {HAS_WHATSAPP && <WhatsAppFloat />}
      <CartDrawer />
      <QuickView />
      <Product3DModal />
      <Toaster />
      <BottomNav />
      <FloatingCartButton />
      <FloatingActionMenu />
    </div>
  )
}