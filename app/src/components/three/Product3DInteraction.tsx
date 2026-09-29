import { motion } from 'motion/react'
import type { PanInfo } from 'motion/react'
import type { ReactNode } from 'react'
import { dragRefX, dragRefY, type Phase } from './Product3DConfig'

interface Product3DInteractionProps {
  phase: Phase
  onDrag: (offsetX: number, offsetY: number) => void
  onDragEnd: () => void
  children: ReactNode
}

export function Product3DInteraction({ phase, onDrag, onDragEnd, children }: Product3DInteractionProps) {
  const axis = phase === 'initial' ? 'y' : 'x'
  const constraints =
    phase === 'initial'
      ? { top: -dragRefY(), bottom: 0 }
      : { left: -dragRefX(), right: 0 }

  return (
    <motion.div
      className="absolute inset-0 cursor-grab touch-none select-none active:cursor-grabbing"
      drag={axis}
      dragConstraints={constraints}
      dragElastic={0}
      dragMomentum={false}
      onDrag={(_event, info: PanInfo) => onDrag(info.offset.x, info.offset.y)}
      onDragEnd={onDragEnd}
    >
      {children}
    </motion.div>
  )
}