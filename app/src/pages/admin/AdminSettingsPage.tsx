import { useRef, useState } from 'react'
import { motion, AnimatePresence } from 'motion/react'
import {
  Store, Shield, Palette, Database, Download, Upload,
  Save, CheckCircle, AlertCircle, Eye, EyeOff,
  RefreshCw, Trash2, Mail
} from 'lucide-react'
import { useAppStore } from '@/stores/app'
import { AuthError } from '@/lib/auth-client'
import { Button } from '@/components/ui/Button'
import { cn } from '@/utils/cn'
import { compressImage, validateImage } from '@/lib/image-utils'

export function AdminSettingsPage() {
  const { storeConfig, updateStoreConfig, resetToDefaults, users, changePassword } = useAppStore()

  const [activeTab, setActiveTab] = useState(0)
  const [msg, setMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null)
  const [saving, setSaving] = useState(false)
  const [qrError, setQrError] = useState('')
  const [qrUploading, setQrUploading] = useState(false)

  const qrFileRef = useRef<HTMLInputElement | null>(null)

  // Store settings form
  const [storeForm, setStoreForm] = useState({
    name: storeConfig.name,
    slogan: storeConfig.slogan,
    description: storeConfig.description,
    whatsapp: storeConfig.whatsapp,
    instagram: storeConfig.instagram,
    facebook: storeConfig.facebook,
    tiktok: storeConfig.tiktok,
    email: storeConfig.email,
    address: storeConfig.address,
    hours: storeConfig.hours,
    currency: storeConfig.currency,
    installments: storeConfig.installments,
    promoBanner: storeConfig.promoBanner,
    lowStockThreshold: storeConfig.lowStockThreshold || 5,
    qrCodeUrl: storeConfig.qrCodeUrl || ''
  })

  // Form de troca de senha do administrador. Sem campo de email: `users.email`
  // e a identidade de login e mudar email por uma tela de configuracoes criaria
  // divergencia entre o que a tela mostra e o que o banco aceita.
  const [adminForm, setAdminForm] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: ''
  })
  const [showCurrentPassword, setShowCurrentPassword] = useState(false)
  const [showNewPassword, setShowNewPassword] = useState(false)

  // Appearance form
  const [appearanceForm, setAppearanceForm] = useState({
    primaryColor: '#D4AF37',
    secondaryColor: '#0D0D0D',
    accentColor: '#F5F1E8',
    borderRadius: 'xl',
    fontHeading: 'Playfair Display',
    fontBody: 'Inter'
  })

  const showToast = (type: 'success' | 'error', text: string) => {
    setMsg({ type, text })
    setTimeout(() => setMsg(null), 3000)
  }

  const handleQrCodeFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    setQrError('')
    setQrUploading(true)
    try {
      const validation = validateImage(file)
      if (!validation.valid) {
        setQrError(validation.error || 'Arquivo inválido')
        showToast('error', validation.error || 'Arquivo inválido')
        return
      }
      const compressed = await compressImage(file, { maxWidth: 512, maxHeight: 512, quality: 0.9, format: 'png' })
      setStoreForm(prev => ({ ...prev, qrCodeUrl: compressed.dataUrl }))
      showToast('success', 'QR Code atualizado. Clique em Salvar Configurações.')
    } catch {
      showToast('error', 'Erro ao processar imagem do QR Code')
    } finally {
      setQrUploading(false)
      if (qrFileRef.current) qrFileRef.current.value = ''
    }
  }

  const handleClearQrCode = () => {
    setQrError('')
    setStoreForm(prev => ({ ...prev, qrCodeUrl: '' }))
  }

  const handleStoreSave = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true)
    try {
      await updateStoreConfig(storeForm)
      showToast('success', 'Configurações da loja salvas')
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Erro ao salvar configurações da loja')
    } finally {
      setSaving(false)
    }
  }

  const handleAdminSave = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!adminForm.currentPassword || !adminForm.newPassword || !adminForm.confirmPassword) {
      showToast('error', 'Preencha todos os campos')
      return
    }
    if (adminForm.newPassword !== adminForm.confirmPassword) {
      showToast('error', 'Senhas não conferem')
      return
    }
    if (adminForm.newPassword.length < 8) {
      showToast('error', 'Nova senha deve ter pelo menos 8 caracteres')
      return
    }

    setSaving(true)
    try {
      // Troca real no servidor: `POST /api/auth/password`.
      //
      // O fluxo antigo verificava a senha contra a variavel `VITE_*` de hash
      // administrativo ou contra `joias-admin-credentials` e gravava o hash novo
      // localmente, exibindo sucesso. O login continuava usando a senha antiga,
      // porque o `loginAdmin` priorizava o hash do ambiente. Era F-01.
      //
      // Aqui o sucesso so aparece depois do `UPDATE` em `users.password_hash`,
      // e o endpoint ainda revoga as outras sessoes do administrador.
      await changePassword(adminForm.currentPassword, adminForm.newPassword)

      setAdminForm({ currentPassword: '', newPassword: '', confirmPassword: '' })
      setShowCurrentPassword(false)
      setShowNewPassword(false)
      showToast('success', 'Senha do administrador alterada. Outros dispositivos precisarão entrar novamente.')
    } catch (err) {
      if (err instanceof AuthError) showToast('error', err.message)
      else showToast('error', 'Erro ao atualizar')
    } finally {
      setSaving(false)
    }
  }

  const handleAppearanceSave = (e: React.FormEvent) => {
    e.preventDefault()
    // Appearance settings would be applied via CSS variables
    showToast('success', 'Aparência salva (aplicar via CSS custom properties)')
  }

  const handleReset = () => {
    if (!confirm('Restaurar TODAS as configurações para o padrão? Esta ação não pode ser desfeita.')) return
    if (!confirm('Tem certeza? Todos os produtos, categorias, usuários e configurações serão resetados.')) return
    resetToDefaults()
    showToast('success', 'Sistema restaurado para padrões de fábrica')
  }

  const handleExportAll = () => {
    const data = {
      storeConfig,
      products: useAppStore.getState().products,
      categories: useAppStore.getState().categories,
      homepage: useAppStore.getState().homepage,
      users: useAppStore.getState().users.filter(u => u.id !== 'admin'),
      finance: useAppStore.getState().finance,
      promotions: useAppStore.getState().promotions,
      stockMovements: useAppStore.getState().stockMovements,
      exportedAt: new Date().toISOString()
    }
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `backup-joias-${Date.now()}.json`
    a.click()
    URL.revokeObjectURL(url)
    showToast('success', 'Backup completo exportado')
  }

  const handleImportAll = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    try {
      const text = await file.text()
      const data = JSON.parse(text)
      
      if (data.storeConfig) updateStoreConfig(data.storeConfig)
      if (data.products) useAppStore.setState({ products: data.products })
      if (data.categories) useAppStore.setState({ categories: data.categories })
      if (data.homepage) useAppStore.setState({ homepage: data.homepage })
      if (data.users) useAppStore.setState({ users: data.users })
      if (data.finance) useAppStore.setState({ finance: data.finance })
      if (data.promotions) useAppStore.setState({ promotions: data.promotions })
      if (data.stockMovements) useAppStore.setState({ stockMovements: data.stockMovements })
      
      showToast('success', 'Backup importado com sucesso')
    } catch {
      showToast('error', 'Arquivo de backup inválido')
    }
    e.target.value = ''
  }

  const tabs = [
    { key: 'store', label: 'Loja', icon: Store },
    { key: 'admin', label: 'Admin', icon: Shield },
    { key: 'appearance', label: 'Aparência', icon: Palette },
    { key: 'backup', label: 'Backup', icon: Database }
  ]

  const inputCls = 'w-full px-4 py-2.5 rounded-xl border border-gold/20 bg-white text-noir placeholder-stone-mid focus:border-gold focus:ring-2 focus:ring-gold/20 focus:outline-none dark:bg-noir-3 dark:border-gold/30 dark:text-ivory'

  return (
    <div className="space-y-6">
      <AnimatePresence>
        {msg && (
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className={cn(
              'fixed top-20 right-6 z-50 flex items-center gap-2 rounded-xl border px-4 py-3 shadow-xl',
              msg.type === 'success' ? 'border-green/30 bg-green/10 text-green dark:bg-green/20' : 'border-red/30 bg-red/10 text-red dark:bg-red/20'
            )}
          >
            {msg.type === 'success' ? <CheckCircle className="h-5 w-5" strokeWidth={2} /> : <AlertCircle className="h-5 w-5" strokeWidth={2} />}
            <span className="text-sm font-medium">{msg.text}</span>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-semibold text-noir dark:text-ivory">Configurações</h1>
          <p className="text-sm text-stone-mid dark:text-stone-soft mt-1">Gerencie configurações globais do sistema</p>
        </div>
      </div>

      <div className="border-b border-gold/15 overflow-x-auto">
        <nav className="flex gap-1 px-4" role="tablist">
          {tabs.map((tab, i) => (
            <button
              key={tab.key}
              role="tab"
              aria-selected={activeTab === i}
              onClick={() => setActiveTab(i)}
              className={cn(
                'flex items-center gap-2 px-4 py-3 text-sm font-medium rounded-t-xl transition-colors -mb-px border-b-2',
                activeTab === i
                  ? 'border-gold text-gold bg-gold/5'
                  : 'border-transparent text-stone-mid hover:text-gold hover:bg-gold/5 dark:text-stone-soft'
              )}
            >
              <tab.icon className="h-4 w-4" strokeWidth={2} />
              {tab.label}
            </button>
          ))}
        </nav>
      </div>

      <AnimatePresence mode="wait">
        <motion.div
          key={activeTab}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -10 }}
          transition={{ duration: 0.2 }}
          className="p-6"
        >
          {/* ABA LOJA */}
          {activeTab === 0 && (
            <form onSubmit={handleStoreSave} className="max-w-3xl space-y-6">
              <div className="rounded-xl border border-gold/15 bg-white/50 p-6 dark:border-gold/20 dark:bg-noir-2/50">
                <h3 className="flex items-center gap-2 font-display text-lg font-semibold text-noir dark:text-ivory mb-6">
                  <Store className="h-5 w-5 text-gold" strokeWidth={1.75} />
                  Informações da Loja
                </h3>
                <div className="space-y-4">
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <label className="mb-1 block text-sm font-medium text-noir dark:text-ivory">Nome da Loja <span className="text-red">*</span></label>
                      <input required value={storeForm.name} onChange={e => setStoreForm({ ...storeForm, name: e.target.value })} className={inputCls} placeholder="Minha Joalheria" />
                    </div>
                    <div>
                      <label className="mb-1 block text-sm font-medium text-noir dark:text-ivory">Slogan</label>
                      <input value={storeForm.slogan} onChange={e => setStoreForm({ ...storeForm, slogan: e.target.value })} className={inputCls} placeholder="Elegância que acompanha você" />
                    </div>
                  </div>
                  <div>
                    <label className="mb-1 block text-sm font-medium text-noir dark:text-ivory">Descrição</label>
                    <textarea rows={3} value={storeForm.description} onChange={e => setStoreForm({ ...storeForm, description: e.target.value })} className={cn(inputCls, 'resize-none')} placeholder="Descrição para SEO e redes sociais" />
                  </div>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <label className="mb-1 block text-sm font-medium text-noir dark:text-ivory">WhatsApp</label>
                      <input value={storeForm.whatsapp} onChange={e => setStoreForm({ ...storeForm, whatsapp: e.target.value })} className={inputCls} placeholder="(11) 99999-9999" />
                    </div>
                    <div>
                      <label className="mb-1 block text-sm font-medium text-noir dark:text-ivory">Email</label>
                      <input value={storeForm.email} onChange={e => setStoreForm({ ...storeForm, email: e.target.value })} className={inputCls} placeholder="contato@loja.com" />
                    </div>
                  </div>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <label className="mb-1 block text-sm font-medium text-noir dark:text-ivory">Instagram</label>
                      <input value={storeForm.instagram} onChange={e => setStoreForm({ ...storeForm, instagram: e.target.value })} className={inputCls} placeholder="@minhaloja" />
                    </div>
                    <div>
                      <label className="mb-1 block text-sm font-medium text-noir dark:text-ivory">Facebook</label>
                      <input value={storeForm.facebook} onChange={e => setStoreForm({ ...storeForm, facebook: e.target.value })} className={inputCls} placeholder="facebook.com/minhaloja" />
                    </div>
                  </div>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <label className="mb-1 block text-sm font-medium text-noir dark:text-ivory">TikTok</label>
                      <input value={storeForm.tiktok} onChange={e => setStoreForm({ ...storeForm, tiktok: e.target.value })} className={inputCls} placeholder="@minhaloja" />
                    </div>
                  </div>
                  <div>
                    <label className="mb-1 block text-sm font-medium text-noir dark:text-ivory">Endereço</label>
                    <textarea rows={2} value={storeForm.address} onChange={e => setStoreForm({ ...storeForm, address: e.target.value })} className={cn(inputCls, 'resize-none')} placeholder="Rua, número, bairro, cidade, estado" />
                  </div>
                  <div>
                    <label className="mb-1 block text-sm font-medium text-noir dark:text-ivory">Horário de Atendimento</label>
                    <input value={storeForm.hours} onChange={e => setStoreForm({ ...storeForm, hours: e.target.value })} className={inputCls} placeholder="Seg-Sex: 9h-18h | Sáb: 9h-14h" />
                  </div>
                </div>
              </div>

              <div className="rounded-xl border border-gold/15 bg-white/50 p-6 dark:border-gold/20 dark:bg-noir-2/50">
                <h3 className="flex items-center gap-2 font-display text-lg font-semibold text-noir dark:text-ivory mb-4">
                  <Mail className="h-5 w-5 text-gold" strokeWidth={1.75} />
                  Configurações Comerciais
                </h3>
                <div className="grid gap-4 sm:grid-cols-3">
                  <div>
                    <label className="mb-1 block text-sm font-medium text-noir dark:text-ivory">Moeda</label>
                    <select value={storeForm.currency} onChange={e => setStoreForm({ ...storeForm, currency: e.target.value })} className={inputCls}>
                      <option value="BRL">BRL (R$)</option>
                      <option value="USD">USD ($)</option>
                      <option value="EUR">EUR (€)</option>
                    </select>
                  </div>
                  <div>
                    <label className="mb-1 block text-sm font-medium text-noir dark:text-ivory">Parcelas Máximas</label>
                    <input type="number" min="1" max="12" value={storeForm.installments} onChange={e => setStoreForm({ ...storeForm, installments: parseInt(e.target.value) || 1 })} className={inputCls} />
                  </div>
                  <div>
                    <label className="mb-1 block text-sm font-medium text-noir dark:text-ivory">Alerta Estoque Baixo</label>
                    <input type="number" min="1" max="50" value={storeForm.lowStockThreshold} onChange={e => setStoreForm({ ...storeForm, lowStockThreshold: parseInt(e.target.value) || 5 })} className={inputCls} />
                  </div>
                  <div>
                    <label className="mb-1 block text-sm font-medium text-noir dark:text-ivory">QR Code Pix</label>
                    <div className="space-y-2">
                      {storeForm.qrCodeUrl ? (
                        <div className="flex items-center gap-4">
                          <a href={storeForm.qrCodeUrl} target="_blank" rel="noopener noreferrer" className="block">
                            <img
                              src={storeForm.qrCodeUrl}
                              alt="QR Code Pix"
                              className="h-40 w-40 max-w-full rounded-lg object-contain border border-gold/20 bg-white"
                            />
                          </a>
                          <div className="space-y-2">
                            <p className="text-sm text-stone-mid dark:text-stone-soft">
                              Imagem configurada. Substituir altera a imagem imediatamente após salvar.
                            </p>
                            <div className="flex flex-wrap gap-2">
                              <Button type="button" variant="outline" size="sm" disabled={qrUploading} onClick={() => qrFileRef.current?.click()}>
                                Substituir
                              </Button>
                              <Button type="button" variant="outline" size="sm" disabled={qrUploading || !storeForm.qrCodeUrl} onClick={handleClearQrCode} className="text-red border-red/20 hover:bg-red/5">
                                Remover
                              </Button>
                            </div>
                          </div>
                        </div>
                      ) : (
                        <div
                          role="button"
                          tabIndex={0}
                          onClick={() => qrFileRef.current?.click()}
                          onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') qrFileRef.current?.click() }}
                          className="h-40 w-40 flex flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-gold/30 bg-white/50 dark:bg-noir-3/50 cursor-pointer hover:border-gold"
                        >
                          <Upload aria-hidden className="h-6 w-6 text-gold" />
                          <span className="text-xs text-stone-mid text-center px-2">Clique para enviar imagem (PNG/JPG/WebP)</span>
                        </div>
                      )}

                      <input ref={qrFileRef} type="file" accept="image/*" hidden onChange={handleQrCodeFile} />

                      <div className="grid gap-2">
                        <label className="text-xs text-stone-mid dark:text-stone-soft">Ou informe uma URL já hospedada</label>
                        <input
                          value={storeForm.qrCodeUrl}
                          onChange={(e) => setStoreForm({ ...storeForm, qrCodeUrl: e.target.value })}
                          className={inputCls}
                          placeholder="https://exemplo.com/qr-code.png"
                        />
                      </div>

                      {qrError && (
                        <p className="text-xs text-red-500">{qrError}</p>
                      )}
                    </div>
                  </div>
                </div>
                <div>
                  <label className="mb-1 block text-sm font-medium text-noir dark:text-ivory">Banner Promocional (topo do site)</label>
                  <input value={storeForm.promoBanner} onChange={e => setStoreForm({ ...storeForm, promoBanner: e.target.value })} className={inputCls} placeholder="Frete grátis acima de R$ 199..." />
                </div>
              </div>

              <div className="flex gap-3 justify-end">
                <Button type="submit" disabled={saving} loading={saving}><Save className="h-4 w-4" strokeWidth={1.75} /> Salvar Configurações</Button>
              </div>
            </form>
          )}

          {/* ABA ADMIN */}
          {activeTab === 1 && (
            <form onSubmit={handleAdminSave} className="max-w-xl space-y-6">
              <div className="rounded-xl border border-gold/15 bg-white/50 p-6 dark:border-gold/20 dark:bg-noir-2/50">
                <h3 className="flex items-center gap-2 font-display text-lg font-semibold text-noir dark:text-ivory mb-6">
                  <Shield className="h-5 w-5 text-gold" strokeWidth={1.75} />
                  Senha do Administrador
                </h3>
                <p className="text-sm text-stone-mid dark:text-stone-soft mb-6">
                  A senha é verificada e alterada no servidor (PBKDF2-SHA256, hash no banco). Após a troca,
                  as sessões abertas em outros dispositivos são revogadas e a senha antiga deixa de funcionar.
                  O email de acesso é definido no servidor, em <code className="px-1 bg-gold/10 rounded text-gold">users.email</code>.
                </p>
                <div className="space-y-4">
                  <div>
                    <label className="mb-1 block text-sm font-medium text-noir dark:text-ivory">Senha Atual <span className="text-red">*</span></label>
                    <div className="relative">
                      <input
                        type={showCurrentPassword ? 'text' : 'password'}
                        value={adminForm.currentPassword}
                        onChange={e => setAdminForm({ ...adminForm, currentPassword: e.target.value })}
                        className={cn(inputCls, 'pr-12')}
                        placeholder="••••••••"
                      />
                      <button type="button" onClick={() => setShowCurrentPassword(!showCurrentPassword)} className="absolute right-3 top-1/2 -translate-y-1/2 text-stone-mid">
                        {showCurrentPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                      </button>
                    </div>
                  </div>
                  <div>
                    <label className="mb-1 block text-sm font-medium text-noir dark:text-ivory">Nova Senha <span className="text-red">*</span></label>
                    <div className="relative">
                      <input
                        type={showNewPassword ? 'text' : 'password'}
                        value={adminForm.newPassword}
                        onChange={e => setAdminForm({ ...adminForm, newPassword: e.target.value })}
                        className={cn(inputCls, 'pr-12')}
                        placeholder="Mínimo 8 caracteres"
                      />
                      <button type="button" onClick={() => setShowNewPassword(!showNewPassword)} className="absolute right-3 top-1/2 -translate-y-1/2 text-stone-mid">
                        {showNewPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                      </button>
                    </div>
                  </div>
                  <div>
                    <label className="mb-1 block text-sm font-medium text-noir dark:text-ivory">Confirmar Nova Senha <span className="text-red">*</span></label>
                    <input type={showNewPassword ? 'text' : 'password'} value={adminForm.confirmPassword} onChange={e => setAdminForm({ ...adminForm, confirmPassword: e.target.value })} className={inputCls} placeholder="Repita a nova senha" />
                  </div>
                </div>
              </div>

              <div className="rounded-xl border border-red/20 bg-red/5 p-4">
                <h4 className="flex items-center gap-2 font-medium text-red mb-2">
                  <AlertCircle className="h-4 w-4" strokeWidth={2} />
                  Área de Perigo
                </h4>
                <p className="text-sm text-stone-mid dark:text-stone-soft mb-4">
                  A ação abaixo é irreversível. Todos os dados serão perdidos permanentemente.
                </p>
                <Button variant="outline" type="button" onClick={handleReset} className="text-red border-red/20 hover:bg-red/5">
                  <Trash2 className="h-4 w-4" strokeWidth={1.75} /> Restaurar Padrões de Fábrica
                </Button>
              </div>

              <div className="flex gap-3 justify-end">
                <Button type="submit" disabled={saving} loading={saving}><Save className="h-4 w-4" strokeWidth={1.75} /> Alterar Senha</Button>
              </div>
            </form>
          )}

          {/* ABA APARÊNCIA */}
          {activeTab === 2 && (
            <form onSubmit={handleAppearanceSave} className="max-w-2xl space-y-6">
              <div className="rounded-xl border border-gold/15 bg-white/50 p-6 dark:border-gold/20 dark:bg-noir-2/50">
                <h3 className="flex items-center gap-2 font-display text-lg font-semibold text-noir dark:text-ivory mb-6">
                  <Palette className="h-5 w-5 text-gold" strokeWidth={1.75} />
                  Personalização Visual
                </h3>
                <p className="text-sm text-stone-mid dark:text-stone-soft mb-6">
                  As cores abaixo definem a identidade visual. Requere rebuild para aplicar completamente.
                </p>
                <div className="grid gap-4 sm:grid-cols-3">
                  <div>
                    <label className="mb-1 block text-sm font-medium text-noir dark:text-ivory">Cor Primária (Dourado)</label>
                    <div className="flex items-center gap-3">
                      <input type="color" value={appearanceForm.primaryColor} onChange={e => setAppearanceForm({ ...appearanceForm, primaryColor: e.target.value })} className="h-12 w-16 rounded-xl border border-gold/20 cursor-pointer" />
                      <input value={appearanceForm.primaryColor} onChange={e => setAppearanceForm({ ...appearanceForm, primaryColor: e.target.value })} className={cn(inputCls, 'font-mono text-sm')} />
                    </div>
                  </div>
                  <div>
                    <label className="mb-1 block text-sm font-medium text-noir dark:text-ivory">Cor Secundária (Preto)</label>
                    <div className="flex items-center gap-3">
                      <input type="color" value={appearanceForm.secondaryColor} onChange={e => setAppearanceForm({ ...appearanceForm, secondaryColor: e.target.value })} className="h-12 w-16 rounded-xl border border-gold/20 cursor-pointer" />
                      <input value={appearanceForm.secondaryColor} onChange={e => setAppearanceForm({ ...appearanceForm, secondaryColor: e.target.value })} className={cn(inputCls, 'font-mono text-sm')} />
                    </div>
                  </div>
                  <div>
                    <label className="mb-1 block text-sm font-medium text-noir dark:text-ivory">Cor de Fundo (Off-white)</label>
                    <div className="flex items-center gap-3">
                      <input type="color" value={appearanceForm.accentColor} onChange={e => setAppearanceForm({ ...appearanceForm, accentColor: e.target.value })} className="h-12 w-16 rounded-xl border border-gold/20 cursor-pointer" />
                      <input value={appearanceForm.accentColor} onChange={e => setAppearanceForm({ ...appearanceForm, accentColor: e.target.value })} className={cn(inputCls, 'font-mono text-sm')} />
                    </div>
                  </div>
                </div>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-sm font-medium text-noir dark:text-ivory">Raio das Bordas</label>
                    <select value={appearanceForm.borderRadius} onChange={e => setAppearanceForm({ ...appearanceForm, borderRadius: e.target.value })} className={inputCls}>
                      <option value="none">Nenhum</option>
                      <option value="sm">Pequeno (sm)</option>
                      <option value="md">Médio (md)</option>
                      <option value="lg">Grande (lg)</option>
                      <option value="xl">Extra Grande (xl)</option>
                      <option value="2xl">2xl</option>
                      <option value="full">Arredondado (full)</option>
                    </select>
                  </div>
                  <div>
                    <label className="mb-1 block text-sm font-medium text-noir dark:text-ivory">Fonte dos Títulos</label>
                    <select value={appearanceForm.fontHeading} onChange={e => setAppearanceForm({ ...appearanceForm, fontHeading: e.target.value })} className={inputCls}>
                      <option value="Playfair Display">Playfair Display</option>
                      <option value="Cormorant Garamond">Cormorant Garamond</option>
                      <option value="Cinzel">Cinzel</option>
                      <option value="Inter">Inter</option>
                      <option value="Montserrat">Montserrat</option>
                    </select>
                  </div>
                  <div>
                    <label className="mb-1 block text-sm font-medium text-noir dark:text-ivory">Fonte do Corpo</label>
                    <select value={appearanceForm.fontBody} onChange={e => setAppearanceForm({ ...appearanceForm, fontBody: e.target.value })} className={inputCls}>
                      <option value="Inter">Inter</option>
                      <option value="Montserrat">Montserrat</option>
                      <option value="Lato">Lato</option>
                      <option value="Roboto">Roboto</option>
                      <option value="Open Sans">Open Sans</option>
                    </select>
                  </div>
                </div>
              </div>
              <div className="flex gap-3 justify-end">
                <Button type="submit"><Save className="h-4 w-4" strokeWidth={1.75} /> Salvar Aparência</Button>
              </div>
            </form>
          )}

          {/* ABA BACKUP */}
          {activeTab === 3 && (
            <div className="max-w-3xl space-y-6">
              <div className="rounded-xl border border-gold/15 bg-white/50 p-6 dark:border-gold/20 dark:bg-noir-2/50">
                <h3 className="flex items-center gap-2 font-display text-lg font-semibold text-noir dark:text-ivory mb-6">
                  <Database className="h-5 w-5 text-gold" strokeWidth={1.75} />
                  Backup e Restauração
                </h3>
                <p className="text-sm text-stone-mid dark:text-stone-soft mb-6">
                  Exporte todos os dados do sistema (produtos, categorias, usuários, configurações) para um arquivo JSON.
                  Use para backup manual ou migração entre instalações.
                </p>
                <div className="flex flex-wrap gap-3">
                  <Button onClick={handleExportAll}><Download className="h-4 w-4" strokeWidth={1.75} /> Exportar Backup Completo</Button>
                </div>
              </div>

              <div className="rounded-xl border border-gold/15 bg-white/50 p-6 dark:border-gold/20 dark:bg-noir-2/50">
                <h3 className="flex items-center gap-2 font-display text-lg font-semibold text-noir dark:text-ivory mb-4">
                  <Upload className="h-5 w-5 text-gold" strokeWidth={1.75} />
                  Importar Backup
                </h3>
                <p className="text-sm text-stone-mid dark:text-stone-soft mb-4">
                  Selecione um arquivo de backup JSON exportado anteriormente. <strong className="text-amber">Isso substituirá todos os dados atuais.</strong>
                </p>
                <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-gold/20 px-4 py-2 text-sm text-noir transition hover:bg-gold/10 dark:text-ivory">
                  <Upload className="h-4 w-4" strokeWidth={1.75} /> Selecionar Arquivo JSON
                  <input type="file" accept=".json" hidden onChange={handleImportAll} />
                </label>
              </div>

              <div className="rounded-xl border border-gold/15 bg-white/50 p-6 dark:border-gold/20 dark:bg-noir-2/50">
                <h3 className="flex items-center gap-2 font-display text-lg font-semibold text-noir dark:text-ivory mb-4">
                  <RefreshCw className="h-5 w-5 text-gold" strokeWidth={1.75} />
                  Reset do Sistema
                </h3>
                <p className="text-sm text-stone-mid dark:text-stone-soft mb-4">
                  Restaura o sistema para o estado inicial de fábrica. Remove todos os produtos personalizados, usuários, configurações e histórico.
                </p>
                <Button variant="outline" onClick={handleReset} className="text-red border-red/20 hover:bg-red/5">
                  <Trash2 className="h-4 w-4" strokeWidth={1.75} /> Restaurar Padrões de Fábrica
                </Button>
              </div>

              <div className="rounded-xl border border-gold/15 bg-white/50 p-6 dark:border-gold/20 dark:bg-noir-2/50">
                <h3 className="flex items-center gap-2 font-display text-lg font-semibold text-noir dark:text-ivory mb-4">
                  <Shield className="h-5 w-5 text-gold" strokeWidth={1.75} />
                  Informações do Sistema
                </h3>
                <div className="grid gap-4 sm:grid-cols-2 text-sm">
                  <div><span className="text-stone-mid">Usuários cadastrados</span><p className="font-medium text-noir dark:text-ivory">{users.filter(u => u.id !== 'admin').length}</p></div>
                  <div><span className="text-stone-mid">Produtos</span><p className="font-medium text-noir dark:text-ivory">{useAppStore.getState().products.length}</p></div>
                  <div><span className="text-stone-mid">Categorias</span><p className="font-medium text-noir dark:text-ivory">{useAppStore.getState().categories.length}</p></div>
                  <div><span className="text-stone-mid">Transações financeiras</span><p className="font-medium text-noir dark:text-ivory">{useAppStore.getState().finance.length}</p></div>
                  <div><span className="text-stone-mid">Promoções</span><p className="font-medium text-noir dark:text-ivory">{useAppStore.getState().promotions.length}</p></div>
                  <div><span className="text-stone-mid">Movimentações de estoque</span><p className="font-medium text-noir dark:text-ivory">{useAppStore.getState().stockMovements.length}</p></div>
                </div>
              </div>
            </div>
          )}
        </motion.div>
      </AnimatePresence>
    </div>
  )
}