type ClassValue = string | false | null | undefined | Record<string, boolean>

export function cn(...classes: ClassValue[]): string {
  const out: string[] = []
  for (const cls of classes) {
    if (!cls) continue
    if (typeof cls === 'string') {
      out.push(cls)
    } else {
      for (const [key, value] of Object.entries(cls)) {
        if (value) out.push(key)
      }
    }
  }
  return out.join(' ')
}