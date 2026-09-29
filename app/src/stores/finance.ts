import { create } from 'zustand'
import { persist } from 'zustand/middleware'

export type TransactionType = 'income' | 'expense'

export interface FinancialRecord {
  id: string
  type: TransactionType
  description: string
  amount: number
  category: string
  date: string
  createdAt: string
}

interface FinanceState {
  records: FinancialRecord[]
  addRecord: (record: Omit<FinancialRecord, 'id' | 'createdAt'>) => FinancialRecord
  deleteRecord: (id: string) => void
  updateRecord: (id: string, updates: Partial<FinancialRecord>) => void
  getTotalIncome: () => number
  getTotalExpenses: () => number
  getProfit: () => number
  getRecordsByType: (type: TransactionType) => FinancialRecord[]
  getRecordsByCategory: (category: string) => FinancialRecord[]
}

const CATEGORIES = {
  income: ['Vendas', 'Outras Receitas'],
  expense: ['Fornecedores', 'Marketing', 'Operacional', 'Impostos', 'Outros Gastos'],
}

function generateId(): string {
  return 'f' + Date.now().toString(36) + Math.random().toString(36).substr(2, 5)
}

function nowStr(): string {
  return new Date().toISOString()
}

export const useFinanceStore = create<FinanceState>()(
  persist(
    (set, get) => ({
      records: [],

      addRecord: (recordData) => {
        const newRecord: FinancialRecord = {
          ...recordData,
          id: generateId(),
          createdAt: nowStr(),
        }
        set((state) => ({ records: [...state.records, newRecord] }))
        return newRecord
      },

      deleteRecord: (id) => {
        set((state) => ({
          records: state.records.filter((r) => r.id !== id),
        }))
      },

      updateRecord: (id, updates) => {
        set((state) => ({
          records: state.records.map((r) =>
            r.id === id ? { ...r, ...updates } : r
          ),
        }))
      },

      getTotalIncome: () => {
        const { records } = get()
        return records
          .filter((r) => r.type === 'income')
          .reduce((sum, r) => sum + r.amount, 0)
      },

      getTotalExpenses: () => {
        const { records } = get()
        return records
          .filter((r) => r.type === 'expense')
          .reduce((sum, r) => sum + r.amount, 0)
      },

      getProfit: () => {
        return get().getTotalIncome() - get().getTotalExpenses()
      },

      getRecordsByType: (type: TransactionType) => {
        return get().records.filter((r) => r.type === type)
      },

      getRecordsByCategory: (category: string) => {
        return get().records.filter((r) => r.category === category)
      },
    }),
    {
      name: 'joias-finance',
      partialize: (state) => ({ records: state.records }),
    }
  )
)

export { CATEGORIES }