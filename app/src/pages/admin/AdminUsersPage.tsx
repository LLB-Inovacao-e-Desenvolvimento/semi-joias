// @ts-nocheck
import { useState, useMemo } from 'react'
import { motion, AnimatePresence } from 'motion/react'
import {
  Search, User, Shield, Eye, EyeOff, X,
  CheckCircle, AlertCircle, AlertTriangle, Trash2, MoreVertical
} from 'lucide-react'
import { useAppStore } from '@/stores/app'
import { Button } from '@/components/ui/Button'
import { Badge } from '@/components/ui/Badge'
import { cn } from '@/utils/cn'

export function AdminUsersPage() {
  const { users, updateUser, deleteUser, usersHydrated, auth } = useAppStore()

  const [search, setSearch] = useState('')
  const [roleFilter, setRoleFilter] = useState<'all' | 'user' | 'admin'>('all')
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'inactive'>('all')
  const [page, setPage] = useState(1)
  const [selectedUser, setSelectedUser] = useState<typeof users[0] | null>(null)
  const [msg, setMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null)
  const [busyUserId, setBusyUserId] = useState<string | null>(null)
  /**
   * Usuario aguardando confirmacao de exclusao.
   *
   * Antes, a exclusao usava `window.confirm`, que abre o alert nativo do
   * navegador: sem estilo do painel, sem contexto e sem estado de
   * carregamento. Agora a confirmacao e um modal da propria aplicacao, que
   * explica o que acontece com a conta e so apaga depois do `200` do servidor.
   */
  const [userToDelete, setUserToDelete] = useState<typeof users[0] | null>(null)

  const ITEMS_PER_PAGE = 20

  const filteredUsers = useMemo(() => {
    let result = [...users]
    if (search) {
      const s = search.toLowerCase()
      result = result.filter(u =>
        u.name.toLowerCase().includes(s) ||
        u.email.toLowerCase().includes(s)
      )
    }
    if (roleFilter !== 'all') result = result.filter(u => u.role === roleFilter)
    if (statusFilter !== 'all') result = result.filter(u => statusFilter === 'active' ? u.active : !u.active)
    return result
  }, [users, search, roleFilter, statusFilter])

  const totalPages = Math.ceil(filteredUsers.length / ITEMS_PER_PAGE)
  const paginatedUsers = filteredUsers.slice((page - 1) * ITEMS_PER_PAGE, page * ITEMS_PER_PAGE)

  const showToast = (type: 'success' | 'error', text: string) => {
    setMsg({ type, text })
    setTimeout(() => setMsg(null), 3000)
  }

  /**
   * O admin logado nao pode desativar nem excluir a propria conta: o
   * servidor recusa (`self_lockout`) e a UI ja bloqueia o botao.
   */
  const isSelf = (user: typeof users[0]) => !!auth?.user && user.id === auth.user.id

  const toggleStatus = async (user: typeof users[0]) => {
    if (isSelf(user)) return
    setBusyUserId(user.id)
    try {
      await updateUser(user.id, { active: !user.active })
      showToast('success', `${user.active ? 'Desativado' : 'Ativado'} ${user.name}`)
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Erro ao atualizar usuário')
    } finally {
      setBusyUserId(null)
    }
  }

  /**
   * Abre o modal de confirmacao. A exclusao em si acontece em
   * `confirmDelete`, depois que o admin confirma.
   */
  const handleDelete = (user: typeof users[0]) => {
    if (isSelf(user)) return
    setUserToDelete(user)
  }

  /**
   * Executa a exclusao confirmada no modal.
   *
   * O `deleteUser` do store grava no servidor (`DELETE /api/admin/users`) e so
   * entao remove da lista. Se o servidor recusar, o modal continua aberto e o
   * erro aparece no toast — o usuario nunca e apagado da tela sem persistencia.
   */
  const confirmDelete = async () => {
    if (!userToDelete) return
    setBusyUserId(userToDelete.id)
    try {
      await deleteUser(userToDelete.id)
      showToast('success', `Usuário "${userToDelete.name}" excluído`)
      setUserToDelete(null)
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Erro ao excluir usuário')
    } finally {
      setBusyUserId(null)
    }
  }

  const openDetails = (user: typeof users[0]) => setSelectedUser(user)
  const closeDetails = () => setSelectedUser(null)

  const stats = [
    { label: 'Total', value: users.length, color: 'text-blue' },
    { label: 'Ativos', value: users.filter(u => u.active).length, color: 'text-green' },
    { label: 'Inativos', value: users.filter(u => !u.active).length, color: 'text-red' },
    { label: 'Admins', value: users.filter(u => u.role === 'admin').length, color: 'text-purple' },
    { label: 'Clientes', value: users.filter(u => u.role === 'user').length, color: 'text-orange' }
  ]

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
              msg.type === 'success'
                ? 'border-emerald-600/30 bg-emerald-600/10 text-emerald-600'
                : 'border-red-600/30 bg-red-600/10 text-red-600'
            )}
          >
            {msg.type === 'success' ? <CheckCircle className="h-5 w-5" strokeWidth={2} /> : <AlertCircle className="h-5 w-5" strokeWidth={2} />}
            <span className="text-sm font-medium">{msg.text}</span>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-semibold text-noir dark:text-ivory">Usuários</h1>
          <p className="text-sm text-stone-mid dark:text-stone-soft mt-1">Gerencie contas de clientes e administradores</p>
        </div>
      </div>

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5"
      >
        {stats.map((stat, i) => (
          <motion.div
            key={stat.label}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.05 }}
            className="rounded-xl border border-gold/15 bg-white/50 p-4 dark:border-gold/20 dark:bg-noir-2/50"
          >
            <p className="text-sm text-stone-mid dark:text-stone-soft">{stat.label}</p>
            <p className={cn('font-display text-2xl font-semibold', stat.color)}>{stat.value}</p>
          </motion.div>
        ))}
      </motion.div>

      <motion.section
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
        className="rounded-2xl border border-gold/15 bg-white/50 p-6 dark:border-gold/20 dark:bg-noir-2/50"
      >
        <div className="flex flex-col sm:flex-row gap-4 mb-6">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-stone-mid" strokeWidth={1.75} />
            <input
              type="search"
              placeholder="Buscar por nome ou email..."
              value={search}
              onChange={e => { setSearch(e.target.value); setPage(1) }}
              className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-gold/20 bg-white text-noir placeholder-stone-mid focus:border-gold focus:ring-2 focus:ring-gold/20 focus:outline-none dark:bg-noir-3 dark:border-gold/30 dark:text-ivory"
            />
          </div>
          <div className="flex gap-2">
            <select value={roleFilter} onChange={e => { setRoleFilter(e.target.value as any); setPage(1) }} className="px-4 py-2.5 rounded-xl border border-gold/20 bg-white text-noir focus:border-gold focus:ring-2 focus:ring-gold/20 focus:outline-none dark:bg-noir-3 dark:border-gold/30 dark:text-ivory">
              <option value="all">Todos os perfis</option>
              <option value="user">Clientes</option>
              <option value="admin">Administradores</option>
            </select>
            <select value={statusFilter} onChange={e => { setStatusFilter(e.target.value as any); setPage(1) }} className="px-4 py-2.5 rounded-xl border border-gold/20 bg-white text-noir focus:border-gold focus:ring-2 focus:ring-gold/20 focus:outline-none dark:bg-noir-3 dark:border-gold/30 dark:text-ivory">
              <option value="all">Todos os status</option>
              <option value="active">Ativos</option>
              <option value="inactive">Inativos</option>
            </select>
          </div>
        </div>

        <div className="rounded-xl border border-gold/15 overflow-hidden">
          <table className="w-full">
            <thead>
              <tr className="border-b border-gold/10 bg-gold/5 dark:bg-gold/10">
                <th className="px-4 py-3 text-left text-[11px] font-semibold uppercase tracking-wider text-gold">Usuário</th>
                <th className="px-4 py-3 text-left text-[11px] font-semibold uppercase tracking-wider text-gold">Email</th>
                <th className="px-4 py-3 text-left text-[11px] font-semibold uppercase tracking-wider text-gold">Perfil</th>
                <th className="px-4 py-3 text-left text-[11px] font-semibold uppercase tracking-wider text-gold">Status</th>
                <th className="px-4 py-3 text-left text-[11px] font-semibold uppercase tracking-wider text-gold">Cadastro</th>
                <th className="px-4 py-3 text-left text-[11px] font-semibold uppercase tracking-wider text-gold">Último Login</th>
                <th className="px-4 py-3 text-right text-[11px] font-semibold uppercase tracking-wider text-gold">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gold/10">
              {!usersHydrated ? (
                <tr><td colSpan={7} className="px-4 py-8 text-center text-sm text-stone-mid dark:text-stone-soft">Carregando usuários...</td></tr>
              ) : paginatedUsers.length === 0 ? (
                <tr><td colSpan={7} className="px-4 py-8 text-center text-sm text-stone-mid dark:text-stone-soft">Nenhum usuário encontrado</td></tr>
              ) : (
                paginatedUsers.map(user => (
                  <tr key={user.id}>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <div className="h-9 w-9 rounded-full border border-gold/50 bg-gold/10 flex items-center justify-center">
                          {user.role === 'admin' ? <Shield className="h-5 w-5 text-gold" strokeWidth={1.75} /> : <User className="h-5 w-5 text-gold" strokeWidth={1.75} />}
                        </div>
                        <span className="font-medium text-noir dark:text-ivory">{user.name}</span>
                        {isSelf(user) && <Badge variant="gold" size="xs">Você</Badge>}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-sm text-stone-mid dark:text-stone-soft">{user.email}</td>
                    <td className="px-4 py-3">
                      <Badge variant={user.role === 'admin' ? 'gold' : 'default'}>{user.role === 'admin' ? 'Admin' : 'Cliente'}</Badge>
                    </td>
                    <td className="px-4 py-3">
                      <Badge variant={user.active ? 'success' : 'secondary'}>{user.active ? 'Ativo' : 'Inativo'}</Badge>
                    </td>
                    <td className="px-4 py-3 text-sm text-stone-mid dark:text-stone-soft">{new Date(user.createdAt).toLocaleDateString('pt-BR')}</td>
                    <td className="px-4 py-3 text-sm text-stone-mid dark:text-stone-soft">{user.lastLoginAt ? new Date(user.lastLoginAt).toLocaleDateString('pt-BR') : '—'}</td>
                    <td className="px-4 py-3 text-right">
                      <div className="flex items-center justify-end gap-1">
                        <Button variant="ghost" size="sm" onClick={() => toggleStatus(user)} disabled={isSelf(user) || busyUserId === user.id} aria-label={user.active ? 'Desativar' : 'Ativar'}>
                          {user.active ? <EyeOff className="h-4 w-4" strokeWidth={1.75} /> : <Eye className="h-4 w-4" strokeWidth={1.75} />}
                        </Button>
                        <Button variant="ghost" size="sm" onClick={() => openDetails(user)} aria-label="Ver detalhes">
                          <MoreVertical className="h-4 w-4" strokeWidth={1.75} />
                        </Button>
                        <Button variant="ghost" size="sm" onClick={() => handleDelete(user)} disabled={isSelf(user) || busyUserId === user.id} className="text-red-600 hover:bg-red-600/10" aria-label="Excluir">
                          <Trash2 className="h-4 w-4" strokeWidth={1.75} />
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {totalPages > 1 && (
          <div className="mt-6 flex items-center justify-between">
            <p className="text-sm text-stone-mid dark:text-stone-soft">Página {page} de {totalPages} · {filteredUsers.length} usuários</p>
            <div className="flex gap-2">
              <Button variant="outline" size="sm" onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1}>Anterior</Button>
              <Button variant="outline" size="sm" onClick={() => setPage(p => Math.min(totalPages, p + 1))} disabled={page === totalPages}>Próxima</Button>
            </div>
          </div>
        )}
      </motion.section>

      {/* MODAL DE EXCLUISAO */}
      <AnimatePresence>
        {userToDelete && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-noir/60 p-4 backdrop-blur-sm"
            onClick={() => setUserToDelete(null)}
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              role="alertdialog"
              aria-modal="true"
              aria-labelledby="excluir-usuario-title"
              className="w-full max-w-md overflow-hidden rounded-2xl bg-white shadow-2xl dark:bg-noir-2"
              onClick={e => e.stopPropagation()}
            >
              <div className="flex items-start gap-4 p-6">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-red-600/10 text-red-600">
                  <AlertTriangle className="h-6 w-6" strokeWidth={1.75} />
                </div>
                <div className="min-w-0">
                  <h3
                    id="excluir-usuario-title"
                    className="font-display text-lg font-semibold text-noir dark:text-ivory"
                  >
                    Excluir conta
                  </h3>
                  <p className="mt-1 text-sm leading-relaxed text-stone-mid dark:text-stone-soft">
                    A conta de{' '}
                    <span className="font-medium text-noir dark:text-ivory">{userToDelete.name}</span>{' '}
                    <span className="break-all">({userToDelete.email})</span> será removida do
                    banco. Esta ação não pode ser desfeita.
                  </p>
                  <ul className="mt-4 space-y-1.5 text-sm text-stone-mid dark:text-stone-soft">
                    <li className="flex gap-2">
                      <span className="mt-2 h-1 w-1 shrink-0 rounded-full bg-gold" />
                      As sessões ativas deste usuário são encerradas imediatamente.
                    </li>
                    <li className="flex gap-2">
                      <span className="mt-2 h-1 w-1 shrink-0 rounded-full bg-gold" />
                      Pedidos e registros de auditoria continuam no banco, sem a referência ao
                      usuário.
                    </li>
                  </ul>
                </div>
              </div>
              <div className="flex flex-col-reverse gap-3 border-t border-gold/15 px-6 py-4 sm:flex-row sm:justify-end dark:border-gold/20">
                <Button
                  variant="outline"
                  onClick={() => setUserToDelete(null)}
                  disabled={busyUserId === userToDelete.id}
                >
                  Cancelar
                </Button>
                <button
                  type="button"
                  onClick={confirmDelete}
                  disabled={busyUserId === userToDelete.id}
                  className="inline-flex items-center justify-center gap-2 rounded-full bg-red-600 px-6 py-2.5 text-sm font-medium text-white transition-colors hover:bg-red-700 disabled:pointer-events-none disabled:opacity-60"
                >
                  {busyUserId === userToDelete.id ? (
                    <>
                      <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24" aria-hidden="true">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                      </svg>
                      Excluindo...
                    </>
                  ) : (
                    <>
                      <Trash2 className="h-4 w-4" strokeWidth={1.75} />
                      Excluir conta
                    </>
                  )}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {selectedUser && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-noir/60 p-4 backdrop-blur-sm"
            onClick={closeDetails}
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="max-h-[90vh] w-full max-w-md overflow-y-auto rounded-2xl bg-white shadow-2xl dark:bg-noir-2"
              onClick={e => e.stopPropagation()}
            >
              <div className="sticky top-0 flex items-center justify-between border-b border-gold/15 bg-white px-5 py-4 dark:border-gold/20 dark:bg-noir-2">
                <h3 className="font-display text-lg font-semibold text-noir dark:text-ivory">Detalhes do Usuário</h3>
                <button onClick={closeDetails} className="flex h-9 w-9 items-center justify-center rounded-full text-stone-mid hover:bg-gold/10 hover:text-gold"><X className="h-5 w-5" strokeWidth={1.75} /></button>
              </div>
              <div className="p-5 space-y-4">
                <div className="flex items-center gap-3">
                  <div className="h-14 w-14 rounded-full border border-gold/50 bg-gold/10 flex items-center justify-center">
                    {selectedUser.role === 'admin' ? <Shield className="h-7 w-7 text-gold" strokeWidth={1.75} /> : <User className="h-7 w-7 text-gold" strokeWidth={1.75} />}
                  </div>
                  <div>
                    <p className="font-medium text-noir dark:text-ivory">{selectedUser.name}</p>
                    <Badge variant={selectedUser.role === 'admin' ? 'gold' : 'default'}>{selectedUser.role === 'admin' ? 'Administrador' : 'Cliente'}</Badge>
                  </div>
                </div>
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between"><span className="text-stone-mid">Email</span><span className="font-medium text-noir dark:text-ivory">{selectedUser.email}</span></div>
                  <div className="flex justify-between"><span className="text-stone-mid">Status</span><Badge variant={selectedUser.active ? 'success' : 'secondary'}>{selectedUser.active ? 'Ativo' : 'Inativo'}</Badge></div>
                  <div className="flex justify-between"><span className="text-stone-mid">Cadastro</span><span className="font-medium text-noir dark:text-ivory">{new Date(selectedUser.createdAt).toLocaleString('pt-BR')}</span></div>
                  <div className="flex justify-between"><span className="text-stone-mid">Último Login</span><span className="font-medium text-noir dark:text-ivory">{selectedUser.lastLoginAt ? new Date(selectedUser.lastLoginAt).toLocaleString('pt-BR') : 'Nunca'}</span></div>
                  <div className="flex justify-between"><span className="text-stone-mid">Endereços</span><span className="font-medium text-noir dark:text-ivory">{selectedUser.addresses?.length || 0}</span></div>
                </div>
                <div className="flex gap-3 pt-2">
                  <Button variant="outline" className="flex-1" onClick={closeDetails}>Fechar</Button>
                  <Button variant={selectedUser.active ? 'outline' : 'default'} className="flex-1" onClick={() => { toggleStatus(selectedUser); closeDetails() }} disabled={isSelf(selectedUser)}>
                    {selectedUser.active ? 'Desativar' : 'Ativar'}
                  </Button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

