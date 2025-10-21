"use client";
import { useEffect, useState } from "react";

export default function ClientTime() {
  const [time, setTime] = useState<Date | null>(null);

  useEffect(() => {
    // نبدأ التوقيت بعد ما الـ client يركّب الكومبوننت
    setTime(new Date());

    const interval = setInterval(() => {
      setTime(new Date());
    }, 1000);

    return () => clearInterval(interval);
  }, []);

  // نتأكد إن الوقت اتحدد بعد الـ mount عشان نمنع خطأ الـ hydration
  if (!time) return null;

  return (
    <div>
      {time.toLocaleTimeString()} {/* عرض الوقت بعد التحميل */}
    </div>
  );
}
