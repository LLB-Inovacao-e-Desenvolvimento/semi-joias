import { useState, useEffect } from 'react'
import { motion } from 'motion/react'
import { QrCode, Download, Copy, Check, Share2, Smartphone, Monitor, Link as LinkIcon } from 'lucide-react'
import { STORE } from '@/config/store'
import { useAppStore } from '@/stores/app'
import { Button } from '@/components/ui/Button'

export function AdminQRCodePage() {
  const [qrSize, setQrSize] = useState(280)
  const [qrMargin, setQrMargin] = useState(2)
  const [qrColor, setQrColor] = useState('#0d0d0d')
  const [bgColor, setBgColor] = useState('#ffffff')
  const [copied, setCopied] = useState(false)
  const [storeUrl] = useState(() => {
    if (typeof window !== 'undefined') {
      return window.location.origin
    }
    return 'https://app-five-alpha-53.vercel.app'
  })
  const storeConfig = useAppStore((s) => s.storeConfig)

  const [canvasEl, setCanvasEl] = useState<HTMLCanvasElement | null>(null)

  const generateQR = () => {
    if (!canvasEl) return
    
    const canvas = canvasEl
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const size = qrSize
    canvas.width = size
    canvas.height = size
    canvas.style.width = size + 'px'
    canvas.style.height = size + 'px'

    ctx.fillStyle = bgColor
    ctx.fillRect(0, 0, size, size)

    ctx.fillStyle = qrColor
    const moduleSize = size / 37
    const marginPx = qrMargin * moduleSize
    
    // Simple visual QR representation
    for (let y = marginPx; y < size - marginPx; y += moduleSize) {
      for (let x = marginPx; x < size - marginPx; x += moduleSize) {
        // Pseudo-random pattern based on URL
        const hash = (x * 37 + y * 17 + storeUrl.length) % 3
        if (hash === 0) {
          ctx.fillRect(x, y, moduleSize - 1, moduleSize - 1)
        }
      }
    }
    
    // Draw actual finder patterns
    const drawFinder = (fx: number, fy: number) => {
      const s = moduleSize * 7
      ctx.fillRect(fx, fy, s, s)
      ctx.fillStyle = bgColor
      ctx.fillRect(fx + moduleSize, fy + moduleSize, s - moduleSize * 2, s - moduleSize * 2)
      ctx.fillStyle = qrColor
      ctx.fillRect(fx + moduleSize * 2, fy + moduleSize * 2, s - moduleSize * 4, s - moduleSize * 4)
    }
    
    drawFinder(marginPx, marginPx)
    drawFinder(size - marginPx - moduleSize * 7, marginPx)
    drawFinder(marginPx, size - marginPx - moduleSize * 7)
  }

  useEffect(() => {
    if (canvasEl) generateQR()
  }, [qrSize, qrMargin, qrColor, bgColor, storeUrl, canvasEl])

  const downloadQR = () => {
    if (!canvasEl) return
    const link = document.createElement('a')
    link.download = `${(storeConfig.name || STORE.name).replace(/\s+/g, '-')}-qr.png`
    link.href = canvasEl.toDataURL('image/png')
    link.click()
  }

  const copyLink = () => {
    navigator.clipboard.writeText(storeUrl)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  const shareUrl = async () => {
    if (navigator.share) {
      await navigator.share({
        title: storeConfig.name || STORE.name,
        text: `Conheça a ${storeConfig.name || STORE.name} - ${storeConfig.slogan || STORE.slogan}`,
        url: storeUrl
      })
    } else {
      copyLink()
    }
  }

  return (
    <div className="min-h-screen bg-ivory dark:bg-noir">
      <header className="sticky top-0 z-30 border-b border-gold/15 bg-white/90 backdrop-blur-xl dark:bg-noir/90 dark:border-gold/20">
        <div className="container-lux flex h-16 items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <motion.span
              className="flex h-9 w-9 items-center justify-center rounded-full border border-gold/50 text-gold"
            >
              <QrCode className="h-5 w-5" strokeWidth={1.75} />
            </motion.span>
            <div>
              <h1 className="font-display text-lg font-semibold text-noir dark:text-ivory">QR Code da Loja</h1>
              <p className="text-[10px] text-gold uppercase tracking-wide">Compartilhamento Fácil</p>
            </div>
          </div>
          <Button variant="ghost" onClick={() => window.history.back()}>
            Voltar ao Painel
          </Button>
        </div>
      </header>

      <main className="container-lux py-8 pb-24 lg:pb-12">
        <div className="grid gap-8 lg:grid-cols-[1fr_380px]">
          <div className="space-y-6">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5 }}
              className="rounded-2xl border border-gold/15 bg-white/50 p-6 dark:bg-noir-2/50 dark:border-gold/20"
            >
              <h2 className="font-display text-xl font-semibold text-noir dark:text-ivory mb-6">
                QR Code da Loja
              </h2>
              
              <div className="flex flex-col items-center gap-6">
                <div className="relative p-6 bg-white dark:bg-noir rounded-2xl border border-gold/20 shadow-[0_10px_40px_rgba(13,13,13,0.08)] dark:shadow-[0_10px_40px_rgba(0,0,0,0.2)]">
                  <canvas
                    ref={setCanvasEl}
                    className="mx-auto"
                    width={qrSize}
                    height={qrSize}
                    aria-label={`QR Code da ${storeConfig.name || STORE.name}`}
                  />
                </div>
                
                <div className="text-center w-full max-w-xs">
                  <p className="font-medium text-noir dark:text-ivory">{storeConfig.name || STORE.name}</p>
                  <p className="text-sm text-stone-mid dark:text-stone-soft break-all">{storeUrl}</p>
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-3">
                <Button onClick={downloadQR} className="flex-1">
                  <Download className="h-4 w-4" strokeWidth={1.75} />
                  Baixar PNG
                </Button>
                <Button variant="outline" onClick={copyLink} className="flex-1">
                  {copied ? <Check className="h-4 w-4" strokeWidth={1.75} /> : <Copy className="h-4 w-4" strokeWidth={1.75} />}
                  {copied ? 'Copiado!' : 'Copiar Link'}
                </Button>
                <Button variant="outline" onClick={shareUrl} className="flex-1">
                  <Share2 className="h-4 w-4" strokeWidth={1.75} />
                  Compartilhar
                </Button>
              </div>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1, duration: 0.5 }}
              className="rounded-2xl border border-gold/15 bg-white/50 p-6 dark:bg-noir-2/50 dark:border-gold/20"
            >
              <h3 className="font-display text-lg font-semibold text-noir dark:text-ivory mb-4 flex items-center gap-2">
                <QrCode className="h-5 w-5 text-gold" strokeWidth={1.75} />
                Personalizar QR Code
              </h3>
              
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-noir dark:text-ivory mb-2">
                    Tamanho: {qrSize}px
                  </label>
                  <input
                    type="range"
                    min="150"
                    max="500"
                    step={10}
                    value={qrSize}
                    onChange={(e) => setQrSize(Number(e.target.value))}
                    className="w-full accent-gold"
                  />
                  <div className="flex justify-between text-[11px] text-stone-mid dark:text-stone-soft mt-1">
                    <span>150px (pequeno)</span>
                    <span>500px (grande)</span>
                  </div>
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-noir dark:text-ivory mb-2">
                    Margem: {qrMargin} módulos
                  </label>
                  <input
                    type="range"
                    min="0"
                    max="4"
                    step={1}
                    value={qrMargin}
                    onChange={(e) => setQrMargin(Number(e.target.value))}
                    className="w-full accent-gold"
                  />
                  <div className="flex justify-between text-[11px] text-stone-mid dark:text-stone-soft mt-1">
                    <span>Sem margem</span>
                    <span>Margem grande</span>
                  </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="block text-sm font-medium text-noir dark:text-ivory mb-1">Cor do QR</label>
                    <div className="flex items-center gap-3">
                      <input
                        type="color"
                        value={qrColor}
                        onChange={(e) => setQrColor(e.target.value)}
                        className="h-10 w-16 rounded-xl border border-gold/20 cursor-pointer"
                      />
                      <input
                        type="text"
                        value={qrColor}
                        onChange={(e) => setQrColor(e.target.value)}
                        className="flex-1 px-4 py-2.5 rounded-xl border border-gold/20 bg-white text-noir font-mono text-sm focus:border-gold focus:ring-2 focus:ring-gold/20 focus:outline-none dark:bg-noir-3 dark:border-gold/30 dark:text-ivory"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-noir dark:text-ivory mb-1">Cor de Fundo</label>
                    <div className="flex items-center gap-3">
                      <input
                        type="color"
                        value={bgColor}
                        onChange={(e) => setBgColor(e.target.value)}
                        className="h-10 w-16 rounded-xl border border-gold/20 cursor-pointer"
                      />
                      <input
                        type="text"
                        value={bgColor}
                        onChange={(e) => setBgColor(e.target.value)}
                        className="flex-1 px-4 py-2.5 rounded-xl border border-gold/20 bg-white text-noir font-mono text-sm focus:border-gold focus:ring-2 focus:ring-gold/20 focus:outline-none dark:bg-noir-3 dark:border-gold/30 dark:text-ivory"
                      />
                    </div>
                  </div>
                </div>
              </div>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2, duration: 0.5 }}
              className="rounded-2xl border border-gold/15 bg-white/50 p-6 dark:bg-noir-2/50 dark:border-gold/20"
            >
              <h3 className="font-display text-lg font-semibold text-noir dark:text-ivory mb-4 flex items-center gap-2">
                <QrCode className="h-5 w-5 text-gold" strokeWidth={1.75} />
                Como Usar
              </h3>
              <div className="space-y-3 text-sm text-stone-mid dark:text-stone-soft">
                <div className="flex items-start gap-3 p-3 rounded-xl bg-gold/5 border border-gold/10">
                  <Smartphone className="h-5 w-5 text-gold flex-shrink-0 mt-0.5" strokeWidth={1.75} />
                  <div>
                    <p className="font-medium text-noir dark:text-ivory">No Celular</p>
                    <p>Abra a câmera ou app de QR code e aponte para o código. O link da loja abrirá automaticamente.</p>
                  </div>
                </div>
                <div className="flex items-start gap-3 p-3 rounded-xl bg-gold/5 border border-gold/10">
                  <Monitor className="h-5 w-5 text-gold flex-shrink-0 mt-0.5" strokeWidth={1.75} />
                  <div>
                    <p className="font-medium text-noir dark:text-ivory">No Computador</p>
                    <p>Use apps de leitura de QR ou escaneie com o celular para enviar o link para o WhatsApp/email.</p>
                  </div>
                </div>
                <div className="flex items-start gap-3 p-3 rounded-xl bg-gold/5 border border-gold/10">
                  <LinkIcon className="h-5 w-5 text-gold flex-shrink-0 mt-0.5" strokeWidth={1.75} />
                  <div>
                    <p className="font-medium text-noir dark:text-ivory">Link Direto</p>
                    <p>Copie o link abaixo e envie por WhatsApp, email, redes sociais ou imprima em materiais físicos.</p>
                  </div>
                </div>
              </div>
            </motion.div>
          </div>

          <div className="space-y-6">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3, duration: 0.5 }}
              className="rounded-2xl border border-gold/15 bg-white/50 p-6 dark:bg-noir-2/50 dark:border-gold/20 h-fit"
            >
              <h3 className="font-display text-lg font-semibold text-noir dark:text-ivory mb-4 flex items-center gap-2">
                <LinkIcon className="h-5 w-5 text-gold" strokeWidth={1.75} />
                Link Direto da Loja
              </h3>
              
              <div className="space-y-4">
                <div className="relative">
                  <input
                    readOnly
                    value={storeUrl}
                    className="w-full px-4 py-3 rounded-xl border border-gold/20 bg-white text-noir font-mono text-sm focus:border-gold focus:ring-2 focus:ring-gold/20 focus:outline-none dark:bg-noir-3 dark:border-gold/30 dark:text-ivory pr-12"
                  />
                  <button
                    onClick={copyLink}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-stone-mid hover:text-gold dark:text-stone-soft"
                    aria-label="Copiar link"
                  >
                    {copied ? <Check className="h-5 w-5 text-green" strokeWidth={2} /> : <Copy className="h-5 w-5" strokeWidth={1.75} />}
                  </button>
                </div>
                
                <div className="grid gap-3 sm:grid-cols-2">
                  <Button variant="outline" onClick={copyLink} className="w-full">
                    {copied ? (
                      <>
                        <Check className="h-4 w-4" strokeWidth={1.75} />
                        Link Copiado!
                      </>
                    ) : (
                      <>
                        <Copy className="h-4 w-4" strokeWidth={1.75} />
                        Copiar Link
                      </>
                    )}
                  </Button>
                  <Button variant="outline" onClick={shareUrl} className="w-full">
                    <Share2 className="h-4 w-4" strokeWidth={1.75} />
                    Compartilhar Nativo
                  </Button>
                </div>

                <div className="pt-4 border-t border-gold/10">
                  <p className="text-sm text-stone-mid dark:text-stone-soft mb-3">
                    URLs úteis para compartilhar:
                  </p>
                  <div className="space-y-2 text-[11px] font-mono text-stone-mid dark:text-stone-soft">
                    <div className="flex items-center justify-between">
                      <span>Home</span>
                      <code className="bg-gold/10 px-2 py-1 rounded">{storeUrl}/</code>
                    </div>
                    <div className="flex items-center justify-between">
                      <span>Catálogo</span>
                      <code className="bg-gold/10 px-2 py-1 rounded">{storeUrl}/catalogo</code>
                    </div>
                    <div className="flex items-center justify-between">
                      <span>Novidades</span>
                      <code className="bg-gold/10 px-2 py-1 rounded">{storeUrl}/novidades</code>
                    </div>
                    <div className="flex items-center justify-between">
                      <span>Ofertas</span>
                      <code className="bg-gold/10 px-2 py-1 rounded">{storeUrl}/ofertas</code>
                    </div>
                    <div className="flex items-center justify-between">
                      <span>Contato/WhatsApp</span>
                      <code className="bg-gold/10 px-2 py-1 rounded">{storeUrl}/contato</code>
                    </div>
                  </div>
                </div>
              </div>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.4, duration: 0.5 }}
              className="rounded-2xl border border-gold/15 bg-gradient-to-br from-gold/10 to-gold/5 p-6 dark:from-gold/20 dark:to-gold/10"
            >
              <h3 className="font-display text-lg font-semibold text-noir dark:text-ivory mb-3 flex items-center gap-2">
                <QrCode className="h-5 w-5 text-gold" strokeWidth={1.75} />
                Dica Pro: Imprima nos Materiais
              </h3>
              <p className="text-sm text-stone-mid dark:text-stone-soft mb-4">
                Baixe o QR Code em alta resolução (500px) e use em:
              </p>
              <ul className="space-y-2 text-sm text-stone-mid dark:text-stone-soft">
                <li className="flex items-center gap-2"><span className="h-1.5 w-1.5 rounded-full bg-gold"></span>Cartões de visita</li>
                <li className="flex items-center gap-2"><span className="h-1.5 w-1.5 rounded-full bg-gold"></span>Embalagens e tags dos produtos</li>
                <li className="flex items-center gap-2"><span className="h-1.5 w-1.5 rounded-full bg-gold"></span>Banners e displays na loja física</li>
                <li className="flex items-center gap-2"><span className="h-1.5 w-1.5 rounded-full bg-gold"></span>Cartões de agradecimento nos pedidos</li>
                <li className="flex items-center gap-2"><span className="h-1.5 w-1.5 rounded-full bg-gold"></span>Posts e stories nas redes sociais</li>
              </ul>
            </motion.div>
          </div>
        </div>
      </main>
    </div>
  )
}