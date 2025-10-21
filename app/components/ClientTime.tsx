'use client'

import { useEffect, useState } from 'react'

export default function ClientTime() {
  const [time, setTime] = useState<string | null>(null)

  useEffect(() => {
    const update = () => {
      const now = new Date()
      setTime(now.toLocaleTimeString())
    }

    update()
    const timer = setInterval(update, 1000)

    return () => clearInterval(timer)
  }, [])

  // ✅ عشان نتجنب الخطأ في الـ SSR
  if (!time) {
    return <span>...جاري التحميل</span>
  }

  return <span>{time}</span>
}
