'use client'

import { useEffect, useState } from 'react'
import { Badge } from '@/components/ui/badge'
import { Zap } from 'lucide-react'
import { isDevelopmentMode, isV0Environment } from '@/lib/dev-mode'

export function DevModeIndicator() {
  const [devMode, setDevMode] = useState(false)
  const [v0Mode, setV0Mode] = useState(false)

  useEffect(() => {
    setDevMode(isDevelopmentMode())
    setV0Mode(isV0Environment())
  }, [])

  if (!devMode) return null

  return (
    <div className="fixed top-4 right-4 z-50">
      <Badge variant="secondary" className="bg-yellow-100 text-yellow-800 border-yellow-300">
        {v0Mode ? (
          <>
            <Zap className="h-3 w-3 mr-1" />
            V0 Mock Mode
          </>
        ) : (
          <>
            <Zap className="h-3 w-3 mr-1" />
            Dev Mode
          </>
        )}
      </Badge>
    </div>
  )
}
