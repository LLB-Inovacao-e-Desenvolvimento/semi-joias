// @ts-nocheck
import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'motion/react'
import { useNavigate } from 'react-router-dom'
import {
  User, Mail, Lock, Eye, EyeOff, AlertCircle, CheckCircle,
  MapPin, Heart, LogOut, Settings, Save, X, Bell,
  Shield
} from 'lucide-react'
import { useAppStore } from '@/stores/app'
import { AuthError } from '@/lib/auth-client'
import { Button } from '@/components/ui/Button'
import { Badge } from '@/components/ui/Badge'
import { cn } from '@/utils/cn'

interface AddressForm {
  id?: string
  label: string
  street: string
  number: string
  complement: string
  neighborhood: string
  city: string
  state: string
  zipCode: string
  isDefault: boolean
}

const emptyAddress: AddressForm = {
  label: '',
  street: '',
  number: '',
  complement: '',
  neighborhood: '',
  city: '',
  state: '',
  zipCode: '',
  isDefault: false
}

const STATES = [
  'AC', 'AL', 'AP', 'AM', 'BA', 'CE', 'DF', 'ES', 'GO', 'MA',
  'MT', 'MS', 'MG', 'PA', 'PB', 'PR', 'PE', 'PI', 'RJ', 'RN',
  'RS', 'RO', 'RR', 'SC', 'SP', 'SE', 'TO'
]

export function ProfilePage() {
  const navigate = useNavigate()
  const { auth, updateUser, logout, users, storeConfig, changePassword } = useAppStore()
  const user = auth.user

  const [activeTab, setActiveTab] = useState(0)
  const [msg, setMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null)
  const [saving, setSaving] = useState(false)

  // Profile form
  const [profileForm, setProfileForm] = useState({
    name: user?.name || '',
    email: user?.email || ''
  })

  // Password form
  const [passwordForm, setPasswordForm] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: ''
  })
  const [showCurrentPwd, setShowCurrentPwd] = useState(false)
  const [showNewPwd, setShowNewPwd] = useState(false)

  // Addresses
  const [addresses, setAddresses] = useState<AddressForm[]>(user?.addresses || [])
  const [editingAddress, setEditingAddress] = useState<AddressForm | null>(null)
  const [addressForm, setAddressForm] = useState<AddressForm>(emptyAddress)

  const showToast = (type: 'success' | 'error', text: string) => {
    setMsg({ type, text })
    setTimeout(() => setMsg(null), 3000)
  }

  useEffect(() => {
    if (!user) navigate('/login')
  }, [user, navigate])

  const handleProfileSave = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true)
    try {
      await updateUser(user!.id, { name: profileForm.name })
      showToast('success', 'Perfil atualizado')
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Erro ao salvar')
    } finally {
      setSaving(false)
    }
  }

  const handlePasswordSave = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!passwordForm.currentPassword || !passwordForm.newPassword || !passwordForm.confirmPassword) {
      showToast('error', 'Preencha todos os campos')
      return
    }
    if (passwordForm.newPassword !== passwordForm.confirmPassword) {
      showToast('error', 'As senhas não conferem')
      return
    }
    if (passwordForm.newPassword.length < 8) {
      showToast('error', 'Nova senha deve ter pelo menos 8 caracteres')
      return
    }

    setSaving(true)
    try {
      // Troca real no servidor. O `user` do store nao tem `passwordHash` e nao
      // precisa ter: quem verifica a senha atual e quem persiste a nova e o
      // backend, lendo `users.password_hash`.
      await changePassword(passwordForm.currentPassword, passwordForm.newPassword)
      setPasswordForm({ currentPassword: '', newPassword: '', confirmPassword: '' })
      setShowCurrentPwd(false)
      setShowNewPwd(false)
      showToast('success', 'Senha alterada. Outros dispositivos precisarão entrar novamente.')
    } catch (err) {
      if (err instanceof AuthError) showToast('error', err.message)
      else showToast('error', 'Erro ao alterar senha')
    } finally {
      setSaving(false)
    }
  }

  const openAddressEdit = (addr?: AddressForm) => {
    setEditingAddress(addr ? { ...addr } : emptyAddress)
    setAddressForm(addr ? { ...addr } : emptyAddress)
  }

  const closeAddressEdit = () => {
    setEditingAddress(null)
    setAddressForm(emptyAddress)
  }

  const handleAddressSave = (e: React.FormEvent) => {
    e.preventDefault()
    if (!addressForm.label || !addressForm.street || !addressForm.number || !addressForm.neighborhood || !addressForm.city || !addressForm.state || !addressForm.zipCode) {
      showToast('error', 'Preencha todos os campos obrigatórios')
      return
    }

    let newAddresses: AddressForm[]
    if (addressForm.isDefault) {
      newAddresses = addresses.map(a => ({ ...a, isDefault: false }))
    } else {
      newAddresses = [...addresses]
    }

    if (editingAddress?.id) {
      newAddresses = newAddresses.map(a => a.id === editingAddress.id ? { ...addressForm, id: editingAddress.id } : a)
    } else {
      newAddresses = [...newAddresses, { ...addressForm, id: `addr_${Date.now()}` }]
    }

    updateUser(user!.id, { addresses: newAddresses })
    setAddresses(newAddresses)
    closeAddressEdit()
    showToast('success', editingAddress ? 'Endereço atualizado' : 'Endereço adicionado')
  }

  const handleAddressDelete = (id: string) => {
    if (!confirm('Excluir este endereço?')) return
    const newAddresses = addresses.filter(a => a.id !== id)
    updateUser(user!.id, { addresses: newAddresses })
    setAddresses(newAddresses)
    showToast('success', 'Endereço excluído')
  }

  // Revoga no servidor e so entao limpa o estado local.
  const handleLogout = async () => {
    await logout()
    navigate('/')
  }

  const tabs = [
    { key: 'profile', label: 'Perfil', icon: User },
    { key: 'security', label: 'Segurança', icon: Shield },
    { key: 'addresses', label: 'Endereços', icon: MapPin },
    { key: 'preferences', label: 'Preferências', icon: Settings }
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
          <h1 className="font-display text-2xl font-semibold text-noir dark:text-ivory">Minha Conta</h1>
          <p className="text-sm text-stone-mid dark:text-stone-soft mt-1">Gerencie seu perfil, endereços e preferências</p>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[280px_1fr]">
        {/* SIDEBAR */}
        <motion.div
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          className="lg:sticky lg:top-24"
        >
          <div className="rounded-2xl border border-gold/15 bg-white/50 p-6 dark:border-gold/20 dark:bg-noir-2/50">
            <div className="flex items-center gap-4 mb-4">
              <div className="h-16 w-16 rounded-full border border-gold/50 bg-gold/10 flex items-center justify-center">
                <User className="h-8 w-8 text-gold" strokeWidth={1.75} />
              </div>
              <div>
                <p className="font-medium text-noir dark:text-ivory">{user?.name}</p>
                <p className="text-sm text-stone-mid dark:text-stone-soft">{user?.email}</p>
              </div>
            </div>
            <Badge variant={user?.role === 'admin' ? 'gold' : 'default'} className="mb-4">
              {user?.role === 'admin' ? 'Administrador' : 'Cliente'}
            </Badge>
            <p className="text-[11px] text-stone-mid dark:text-stone-soft">
              Membro desde {new Date(user?.createdAt || '').toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' })}
            </p>

            <nav className="mt-6 space-y-1" role="navigation" aria-label="Menu da conta">
              {tabs.map((tab, i) => (
                <button
                  key={tab.key}
                  onClick={() => setActiveTab(i)}
                  className={cn(
                    'w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors text-left',
                    activeTab === i
                      ? 'bg-gold/10 text-gold'
                      : 'text-stone-mid hover:bg-gold/5 hover:text-gold dark:text-stone-soft'
                  )}
                >
                  <tab.icon className="h-5 w-5 flex-shrink-0" strokeWidth={1.75} />
                  {tab.label}
                </button>
              ))}
            </nav>

            <div className="mt-6 pt-4 border-t border-gold/10">
              <Button variant="outline" className="w-full text-red" onClick={handleLogout}>
                <LogOut className="h-4 w-4" strokeWidth={1.75} /> Sair da conta
              </Button>
            </div>
          </div>
        </motion.div>

        {/* CONTENT */}
        <AnimatePresence mode="wait">
          <motion.div
            key={activeTab}
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            transition={{ duration: 0.2 }}
          >
            {/* PERFIL */}
            {activeTab === 0 && (
              <form onSubmit={handleProfileSave} className="space-y-6">
                <div className="rounded-2xl border border-gold/15 bg-white/50 p-6 dark:border-gold/20 dark:bg-noir-2/50">
                  <h3 className="flex items-center gap-2 font-display text-lg font-semibold text-noir dark:text-ivory mb-6">
                    <User className="h-5 w-5 text-gold" strokeWidth={1.75} />
                    Dados Pessoais
                  </h3>
                  <div className="space-y-4">
                    <div>
                      <label className="mb-1 block text-sm font-medium text-noir dark:text-ivory">Nome completo <span className="text-red">*</span></label>
                      <input required value={profileForm.name} onChange={e => setProfileForm({ ...profileForm, name: e.target.value })} className={inputCls} />
                    </div>
                    <div>
                      <label className="mb-1 block text-sm font-medium text-noir dark:text-ivory">Email <span className="text-red">*</span></label>
                      <input required type="email" value={profileForm.email} onChange={e => setProfileForm({ ...profileForm, email: e.target.value })} className={inputCls} />
                    </div>
                  </div>
                  <div className="pt-4 border-t border-gold/15 flex justify-end">
                    <Button type="submit" disabled={saving} loading={saving}><Save className="h-4 w-4" strokeWidth={1.75} /> Salvar Alterações</Button>
                  </div>
                </div>
              </form>
            )}

            {/* SEGURANÇA */}
            {activeTab === 1 && (
              <form onSubmit={handlePasswordSave} className="space-y-6">
                <div className="rounded-2xl border border-gold/15 bg-white/50 p-6 dark:border-gold/20 dark:bg-noir-2/50">
                  <h3 className="flex items-center gap-2 font-display text-lg font-semibold text-noir dark:text-ivory mb-6">
                    <Shield className="h-5 w-5 text-gold" strokeWidth={1.75} />
                    Alterar Senha
                  </h3>
                  <p className="text-sm text-stone-mid dark:text-stone-soft mb-6">Sua senha é verificada e alterada no servidor (PBKDF2-SHA256, hash no banco). Não fica em nenhum momento acessível pelo navegador.</p>
                  <div className="space-y-4">
                    <div>
                      <label className="mb-1 block text-sm font-medium text-noir dark:text-ivory">Senha Atual <span className="text-red">*</span></label>
                      <div className="relative">
                        <input type={showCurrentPwd ? 'text' : 'password'} value={passwordForm.currentPassword} onChange={e => setPasswordForm({ ...passwordForm, currentPassword: e.target.value })} className={cn(inputCls, 'pr-12')} placeholder="••••••••" />
                        <button type="button" onClick={() => setShowCurrentPwd(!showCurrentPwd)} className="absolute right-3 top-1/2 -translate-y-1/2 text-stone-mid">{showCurrentPwd ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}</button>
                      </div>
                    </div>
                    <div>
                      <label className="mb-1 block text-sm font-medium text-noir dark:text-ivory">Nova Senha <span className="text-red">*</span></label>
                      <div className="relative">
                        <input type={showNewPwd ? 'text' : 'password'} value={passwordForm.newPassword} onChange={e => setPasswordForm({ ...passwordForm, newPassword: e.target.value })} className={cn(inputCls, 'pr-12')} placeholder="Mínimo 8 caracteres" />
                        <button type="button" onClick={() => setShowNewPwd(!showNewPwd)} className="absolute right-3 top-1/2 -translate-y-1/2 text-stone-mid">{showNewPwd ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}</button>
                      </div>
                    </div>
                    <div>
                      <label className="mb-1 block text-sm font-medium text-noir dark:text-ivory">Confirmar Nova Senha <span className="text-red">*</span></label>
                      <input type={showNewPwd ? 'text' : 'password'} value={passwordForm.confirmPassword} onChange={e => setPasswordForm({ ...passwordForm, confirmPassword: e.target.value })} className={inputCls} placeholder="Repita a nova senha" />
                    </div>
                  </div>
                  <div className="pt-4 border-t border-gold/15 flex justify-end">
                    <Button type="submit" disabled={saving} loading={saving}><Save className="h-4 w-4" strokeWidth={1.75} /> Alterar Senha</Button>
                  </div>
                </div>
              </form>
            )}

            {/* ENDEREÇOS */}
            {activeTab === 2 && (
              <div className="space-y-6">
                <div className="rounded-2xl border border-gold/15 bg-white/50 p-6 dark:border-gold/20 dark:bg-noir-2/50">
                  <div className="flex items-center justify-between mb-6">
                    <h3 className="flex items-center gap-2 font-display text-lg font-semibold text-noir dark:text-ivory">
                      <MapPin className="h-5 w-5 text-gold" strokeWidth={1.75} />
                      Meus Endereços
                    </h3>
                    <Button onClick={() => openAddressEdit()}>
                      <MapPin className="h-4 w-4" strokeWidth={1.75} /> Novo Endereço
                    </Button>
                  </div>

                  {addresses.length === 0 ? (
                    <div className="py-12 text-center border-2 border-dashed border-gold/20 rounded-xl">
                      <MapPin className="mx-auto mb-3 h-10 w-10 text-stone-mid/40" strokeWidth={1.25} />
                      <p className="text-sm text-stone-mid dark:text-stone-soft">Nenhum endereço cadastrado</p>
                      <Button variant="outline" className="mt-3" onClick={() => openAddressEdit()}>
                        <MapPin className="h-4 w-4" strokeWidth={1.75} /> Adicionar primeiro endereço
                      </Button>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {addresses.map(addr => (
                        <motion.div
                          key={addr.id}
                          initial={{ opacity: 0, y: 10 }}
                          animate={{ opacity: 1, y: 0 }}
                          className="flex items-start gap-4 p-4 rounded-xl border border-gold/10 hover:bg-gold/5"
                        >
                          <div className={cn('h-10 w-10 rounded-lg flex items-center justify-center flex-shrink-0', addr.isDefault ? 'bg-gold/10 text-gold' : 'bg-gold/5 text-stone-mid')}>
                            {addr.isDefault ? <Shield className="h-5 w-5" strokeWidth={2} /> : <MapPin className="h-5 w-5" strokeWidth={1.75} />}
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2">
                              <p className="font-medium text-noir dark:text-ivory">{addr.label}</p>
                              {addr.isDefault && <Badge variant="gold" size="xs">Principal</Badge>}
                            </div>
                            <p className="text-sm text-stone-mid dark:text-stone-soft">{addr.street}, {addr.number}{addr.complement ? `, ${addr.complement}` : ''}</p>
                            <p className="text-sm text-stone-mid dark:text-stone-soft">{addr.neighborhood} - {addr.city}/{addr.state}</p>
                            <p className="text-sm text-stone-mid dark:text-stone-soft font-mono">{addr.zipCode}</p>
                          </div>
                          <div className="flex items-center gap-1">
                            <Button variant="ghost" size="sm" onClick={() => openAddressEdit(addr)}><Settings className="h-4 w-4" strokeWidth={1.75} /></Button>
                            <Button variant="ghost" size="sm" onClick={() => handleAddressDelete(addr.id!)} className="text-red"><AlertCircle className="h-4 w-4" strokeWidth={1.75} /></Button>
                          </div>
                        </motion.div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* PREFERÊNCIAS */}
            {activeTab === 3 && (
              <div className="space-y-6">
                <div className="rounded-2xl border border-gold/15 bg-white/50 p-6 dark:border-gold/20 dark:bg-noir-2/50">
                  <h3 className="flex items-center gap-2 font-display text-lg font-semibold text-noir dark:text-ivory mb-6">
                    <Settings className="h-5 w-5 text-gold" strokeWidth={1.75} />
                    Preferências de Comunicação
                  </h3>
                  <div className="space-y-4">
                    <label className="flex items-center gap-3 cursor-pointer">
                      <input type="checkbox" defaultChecked className="rounded border-gold/30" />
                      <div>
                        <p className="font-medium text-noir dark:text-ivory">Receber novidades por email</p>
                        <p className="text-sm text-stone-mid dark:text-stone-soft">Promoções, lançamentos e ofertas exclusivas</p>
                      </div>
                    </label>
                    <label className="flex items-center gap-3 cursor-pointer">
                      <input type="checkbox" defaultChecked className="rounded border-gold/30" />
                      <div>
                        <p className="font-medium text-noir dark:text-ivory">Notificações de pedidos</p>
                        <p className="text-sm text-stone-mid dark:text-stone-soft">Status do pedido, envio e entrega</p>
                      </div>
                    </label>
                    <label className="flex items-center gap-3 cursor-pointer">
                      <input type="checkbox" className="rounded border-gold/30" />
                      <div>
                        <p className="font-medium text-noir dark:text-ivory">Newsletter semanal</p>
                        <p className="text-sm text-stone-mid dark:text-stone-soft">Dicas de estilo, cuidados e tendências</p>
                      </div>
                    </label>
                  </div>
                </div>

                <div className="rounded-2xl border border-gold/15 bg-white/50 p-6 dark:border-gold/20 dark:bg-noir-2/50">
                  <h3 className="flex items-center gap-2 font-display text-lg font-semibold text-noir dark:text-ivory mb-6">
                    <Bell className="h-5 w-5 text-gold" strokeWidth={1.75} />
                    Privacidade
                  </h3>
                  <p className="text-sm text-stone-mid dark:text-stone-soft">
                    Seus dados são protegidos conforme nossa Política de Privacidade.
                    Você pode solicitar a exclusão dos seus dados a qualquer momento.
                  </p>
                  <Button variant="outline" className="mt-4 text-red border-red/20 hover:bg-red/5">Solicitar exclusão de conta</Button>
                </div>
              </div>
            )}
          </motion.div>
        </AnimatePresence>

        {/* ADDRESS MODAL */}
        <AnimatePresence>
          {editingAddress && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-50 flex items-center justify-center bg-noir/60 p-4 backdrop-blur-sm"
              onClick={closeAddressEdit}
            >
              <motion.div
                initial={{ scale: 0.95, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0.95, opacity: 0 }}
                className="max-h-[90vh] w-full max-w-md overflow-y-auto rounded-2xl bg-white shadow-2xl dark:bg-noir-2"
                onClick={e => e.stopPropagation()}
              >
                <div className="sticky top-0 flex items-center justify-between border-b border-gold/15 bg-white px-5 py-4 dark:border-gold/20 dark:bg-noir-2">
                  <h3 className="font-display text-lg font-semibold text-noir dark:text-ivory">{editingAddress.id ? 'Editar Endereço' : 'Novo Endereço'}</h3>
                  <button onClick={closeAddressEdit} className="flex h-9 w-9 items-center justify-center rounded-full text-stone-mid hover:bg-gold/10 hover:text-gold"><X className="h-5 w-5" strokeWidth={1.75} /></button>
                </div>
                <form onSubmit={handleAddressSave} className="space-y-3 p-5">
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div>
                      <label className="mb-1 block text-sm font-medium text-noir dark:text-ivory">Rótulo <span className="text-red">*</span></label>
                      <input required value={addressForm.label} onChange={e => setAddressForm({ ...addressForm, label: e.target.value })} className={inputCls} placeholder="Casa, Trabalho, Apartamento..." />
                    </div>
                    <div className="flex items-center gap-2">
                      <input type="checkbox" id="isDefault" checked={addressForm.isDefault} onChange={e => setAddressForm({ ...addressForm, isDefault: e.target.checked })} className="rounded border-gold/30" />
                      <label htmlFor="isDefault" className="text-sm text-noir dark:text-ivory">Endereço principal</label>
                    </div>
                  </div>
                  <div>
                    <label className="mb-1 block text-sm font-medium text-noir dark:text-ivory">CEP <span className="text-red">*</span></label>
                    <input required value={addressForm.zipCode} onChange={e => setAddressForm({ ...addressForm, zipCode: e.target.value })} className={inputCls} placeholder="00000-000" maxLength={9} />
                  </div>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div>
                      <label className="mb-1 block text-sm font-medium text-noir dark:text-ivory">Rua <span className="text-red">*</span></label>
                      <input required value={addressForm.street} onChange={e => setAddressForm({ ...addressForm, street: e.target.value })} className={inputCls} placeholder="Nome da rua" />
                    </div>
                    <div>
                      <label className="mb-1 block text-sm font-medium text-noir dark:text-ivory">Número <span className="text-red">*</span></label>
                      <input required value={addressForm.number} onChange={e => setAddressForm({ ...addressForm, number: e.target.value })} className={inputCls} placeholder="123" />
                    </div>
                  </div>
                  <div>
                    <label className="mb-1 block text-sm font-medium text-noir dark:text-ivory">Complemento</label>
                    <input value={addressForm.complement} onChange={e => setAddressForm({ ...addressForm, complement: e.target.value })} className={inputCls} placeholder="Apto, Bloco, Casa..." />
                  </div>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div>
                      <label className="mb-1 block text-sm font-medium text-noir dark:text-ivory">Bairro <span className="text-red">*</span></label>
                      <input required value={addressForm.neighborhood} onChange={e => setAddressForm({ ...addressForm, neighborhood: e.target.value })} className={inputCls} placeholder="Centro" />
                    </div>
                    <div>
                      <label className="mb-1 block text-sm font-medium text-noir dark:text-ivory">Cidade <span className="text-red">*</span></label>
                      <input required value={addressForm.city} onChange={e => setAddressForm({ ...addressForm, city: e.target.value })} className={inputCls} placeholder="São Paulo" />
                    </div>
                  </div>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div>
                      <label className="mb-1 block text-sm font-medium text-noir dark:text-ivory">Estado <span className="text-red">*</span></label>
                      <select required value={addressForm.state} onChange={e => setAddressForm({ ...addressForm, state: e.target.value })} className={inputCls}>
                        <option value="">Selecione</option>
                        {STATES.map(s => <option key={s} value={s}>{s}</option>)}
                      </select>
                    </div>
                  </div>
                  <div className="pt-4 border-t border-gold/15 flex gap-3">
                    <Button type="button" variant="outline" className="flex-1" onClick={closeAddressEdit}>Cancelar</Button>
                    <Button type="submit" className="flex-1"><Save className="h-4 w-4" strokeWidth={1.75} /> {editingAddress.id ? 'Salvar' : 'Adicionar'}</Button>
                  </div>
                </form>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  )
}

