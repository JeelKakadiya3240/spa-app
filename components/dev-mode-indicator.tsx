'use client'

import { useEffect, useState } from 'react'
import { Badge } from '@/components/ui/badge'
import { isDevelopmentMode, isV0Environment } from '@/lib/dev-mode'
import { Settings, Zap } from 'lucide-react'

export function DevModeIndicator() {
  const [showIndicator, setShowIndicator] = useState(false)
  const [isV0, setIsV0] = useState(false)

  useEffect(() => {
    setShowIndicator(isDevelopmentMode())
    setIsV0(isV0Environment())
  }, [])

  if (!showIndicator) return null

  return (
    <div className="fixed top-4 right-4 z-50">
      <Badge variant="secondary" className="bg-yellow-100 text-yellow-800 border-yellow-300">
        {isV0 ? (
          <>
            <Zap className="h-3 w-3 mr-1" />
            V0 Mock Mode
          </>
        ) : (
          <>
            <Settings className="h-3 w-3 mr-1" />
            Dev Mode
          </>
        )}
      </Badge>
    </div>
  )
}
