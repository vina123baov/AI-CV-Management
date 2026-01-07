import React from 'react'
import { AlertCircle } from 'lucide-react'
import { cn } from '@/lib/utils'

interface ValidationErrorProps {
  show: boolean
  message: string | React.ReactNode
  className?: string
}

export function ValidationError({ show, message, className }: ValidationErrorProps) {
  if (!show) return null

  return (
    <div className={cn(
      "flex items-center gap-2 text-red-600 text-sm mt-1",
      className
    )}>
      <AlertCircle size={14} />
      <span>{message}</span>
    </div>
  )
}
