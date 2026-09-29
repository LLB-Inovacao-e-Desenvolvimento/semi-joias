import { useEffect, useCallback } from 'react'
import { useAppStore } from '@/stores/app'
import { subscribe } from '@/lib/sync'

export function useSync() {
  const setState = useAppStore.setState

  const handleProductsChange = useCallback((payload: any) => {
    const { action, product, productId } = payload
    setState((state: any) => {
      let newProducts = state.products
      if (action === 'add' && product) {
        if (!newProducts.some((p: any) => p.id === product.id)) {
          newProducts = [...newProducts, product]
        }
      } else if (action === 'update' && product) {
        newProducts = newProducts.map((p: any) => (p.id === product.id ? product : p))
      } else if (action === 'delete' && productId) {
        newProducts = newProducts.filter((p: any) => p.id !== productId)
      } else if (action === 'reorder') {
        newProducts = [...state.products].sort((a: any, b: any) => {
          const aIdx = payload.products?.findIndex?.((p: any) => p.id === a.id) ?? -1
          const bIdx = payload.products?.findIndex?.((p: any) => p.id === b.id) ?? -1
          return aIdx - bIdx
        })
      }
      return { ...state, products: newProducts }
    })
  }, [setState])

  const handleCategoriesChange = useCallback((payload: any) => {
    const { action, category, categoryId } = payload
    setState((state: any) => {
      let newCategories = state.categories
      if (action === 'add' && category) {
        if (!newCategories.some((c: any) => c.id === category.id)) {
          newCategories = [...newCategories, category].sort((a: any, b: any) => a.order - b.order)
        }
      } else if (action === 'update' && category) {
        newCategories = newCategories.map((c: any) => (c.id === category.id ? category : c)).sort((a: any, b: any) => a.order - b.order)
      } else if (action === 'delete' && categoryId) {
        newCategories = newCategories.filter((c: any) => c.id !== categoryId)
      } else if (action === 'reorder' && payload.categories) {
        newCategories = payload.categories
      } else if (action === 'subcategory:add' && payload.subcategory) {
        newCategories = newCategories.map((c: any) =>
          c.id === payload.categoryId
            ? { ...c, subcategories: [...c.subcategories, payload.subcategory].sort((a: any, b: any) => a.order - b.order) }
            : c
        )
      } else if (action === 'subcategory:update' && payload.subcategory) {
        newCategories = newCategories.map((c: any) =>
          c.id === payload.categoryId
            ? { ...c, subcategories: c.subcategories.map((sc: any) => (sc.id === payload.subcategory.id ? payload.subcategory : sc)) }
            : c
        )
      } else if (action === 'subcategory:delete' && payload.subcategoryId) {
        newCategories = newCategories.map((c: any) =>
          c.id === payload.categoryId ? { ...c, subcategories: c.subcategories.filter((sc: any) => sc.id !== payload.subcategoryId) } : c
        )
      }
      return { ...state, categories: newCategories }
    })
  }, [setState])

  const handleHomepageChange = useCallback((payload: any) => {
    const { action, homepage: newHomepage, banner, bannerId } = payload
    setState((state: any) => {
      let newHomepageConfig = state.homepage
      if (action === 'update' && newHomepage) {
        newHomepageConfig = { ...state.homepage, ...newHomepage }
      } else if (action === 'reorder' && newHomepage) {
        newHomepageConfig = newHomepage
      } else if (action === 'banner:add' && banner) {
        newHomepageConfig = {
          ...state.homepage,
          banners: [...state.homepage.banners, banner].sort((a: any, b: any) => a.order - b.order),
        }
      } else if (action === 'banner:update' && banner) {
        newHomepageConfig = {
          ...state.homepage,
          banners: state.homepage.banners.map((b: any) => (b.id === banner.id ? banner : b)).sort((a: any, b: any) => a.order - b.order),
        }
      } else if (action === 'banner:delete' && bannerId) {
        newHomepageConfig = {
          ...state.homepage,
          banners: state.homepage.banners.filter((b: any) => b.id !== bannerId),
        }
      }
      return { ...state, homepage: newHomepageConfig }
    })
  }, [setState])

  const handleUsersChange = useCallback((payload: any) => {
    const { action, user, userId } = payload
    setState((state: any) => {
      let newUsers = state.users
      if (action === 'add' && user) {
        if (!newUsers.some((u: any) => u.id === user.id)) {
          newUsers = [...newUsers, user]
        }
      } else if (action === 'update' && user) {
        newUsers = newUsers.map((u: any) => (u.id === user.id ? user : u))
      } else if (action === 'delete' && userId) {
        newUsers = newUsers.filter((u: any) => u.id !== userId)
      } else if (action === 'login' && user) {
        newUsers = newUsers.map((u: any) => (u.id === user.id ? user : u))
      }
      return { ...state, users: newUsers }
    })
  }, [setState])

  const handleMediaChange = useCallback((payload: any) => {
    const { action, media: newMedia, mediaId } = payload
    setState((state: any) => {
      let newMediaList = state.media
      if (action === 'add' && newMedia) {
        if (!newMediaList.some((m: any) => m.id === newMedia.id)) {
          newMediaList = [...newMediaList, newMedia]
        }
      } else if (action === 'update' && newMedia) {
        newMediaList = newMediaList.map((m: any) => (m.id === newMedia.id ? newMedia : m))
      } else if (action === 'delete' && mediaId) {
        newMediaList = newMediaList.filter((m: any) => m.id !== mediaId)
      }
      return { ...state, media: newMediaList }
    })
  }, [setState])

  const handleFinanceChange = useCallback((payload: any) => {
    const { action, record, recordId } = payload
    setState((state: any) => {
      let newFinance = state.finance
      if (action === 'add' && record) {
        if (!newFinance.some((r: any) => r.id === record.id)) {
          newFinance = [...newFinance, record]
        }
      } else if (action === 'delete' && recordId) {
        newFinance = newFinance.filter((r: any) => r.id !== recordId)
      }
      return { ...state, finance: newFinance }
    })
  }, [setState])

  const handleSettingsChange = useCallback((payload: any) => {
    const { config } = payload
    if (config) {
      setState((state: any) => ({ ...state, storeConfig: config }))
    }
  }, [setState])

  const handlePromotionsChange = useCallback((payload: any) => {
    const { action, promotion, promotionId } = payload
    setState((state: any) => {
      let newPromotions = state.promotions
      if (action === 'add' && promotion) {
        if (!newPromotions.some((p: any) => p.id === promotion.id)) {
          newPromotions = [...newPromotions, promotion]
        }
      } else if (action === 'update' && promotion) {
        newPromotions = newPromotions.map((p: any) => (p.id === promotion.id ? promotion : p))
      } else if (action === 'delete' && promotionId) {
        newPromotions = newPromotions.filter((p: any) => p.id !== promotionId)
      }
      return { ...state, promotions: newPromotions }
    })
  }, [setState])

  const handleFullSync = useCallback((payload: any) => {
    if (payload.action === 'reset') {
      useAppStore.getState().resetToDefaults()
    }
  }, [])

  useEffect(() => {
    const unsubProducts = subscribe('products:changed', handleProductsChange)
    const unsubCategories = subscribe('categories:changed', handleCategoriesChange)
    const unsubHomepage = subscribe('homepage:changed', handleHomepageChange)
    const unsubUsers = subscribe('users:changed', handleUsersChange)
    const unsubMedia = subscribe('media:changed', handleMediaChange)
    const unsubFinance = subscribe('finance:changed', handleFinanceChange)
    const unsubSettings = subscribe('settings:changed', handleSettingsChange)
    const unsubPromotions = subscribe('promotions:changed', handlePromotionsChange)
    const unsubFullSync = subscribe('full:sync', handleFullSync)

    return () => {
      unsubProducts()
      unsubCategories()
      unsubHomepage()
      unsubUsers()
      unsubMedia()
      unsubFinance()
      unsubSettings()
      unsubPromotions()
      unsubFullSync()
    }
  }, [
    handleProductsChange,
    handleCategoriesChange,
    handleHomepageChange,
    handleUsersChange,
    handleMediaChange,
    handleFinanceChange,
    handleSettingsChange,
    handlePromotionsChange,
    handleFullSync,
  ])
}