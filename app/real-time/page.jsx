'use client'

import { useState, useRef, useEffect } from 'react'
import { Play, Square, Camera, AlertCircle, RefreshCw } from 'lucide-react'

export default function RealTimePage() {
  const [isClient, setIsClient] = useState(false)
  const [isStreaming, setIsStreaming] = useState(false)
  const [isProcessing, setIsProcessing] = useState(false)
  const [detections, setDetections] = useState([])
  const [fps, setFps] = useState(0)
  const [error, setError] = useState('')
  const [cameraType, setCameraType] = useState('user') // 'user' أو 'environment'

  const videoRef = useRef(null)
  const canvasRef = useRef(null)
  const streamRef = useRef(null)
  const animationRef = useRef(null)
  const frameCountRef = useRef(0)
  const lastFpsUpdateRef = useRef(0)

  useEffect(() => {
    setIsClient(true)
    return () => {
      stopCamera()
    }
  }, [])

  // 🔽 🔽 🔽 🔽 🔽 🔽 🔽 🔽 🔽 🔽 🔽 🔽
  // الكود الجديد والمُحَسَّن لـ startCamera
  const startCamera = async (cameraType = 'user') => {
    try {
      setError('جاري تشغيل الكاميرا...')
      stopCamera()
      
      await new Promise(resolve => setTimeout(resolve, 500))

      // الحل النهائي: جرب إعدادات متعددة
      const constraintsList = [
        // الإعدادات البسيطة أولاً
        {
          video: {
            facingMode: cameraType,
            width: { ideal: 640 },
            height: { ideal: 480 }
          },
          audio: false
        },
        // إذا فشلت، جرب إعدادات أكثر مرونة
        {
          video: {
            facingMode: cameraType
            // بدون تحديد أبعاد
          },
          audio: false
        },
        // المحاولة الأخيرة: أي كاميرا متاحة
        {
          video: true,
          audio: false
        }
      ]

      let stream = null
      let lastError = null

      for (const constraints of constraintsList) {
        try {
          console.log('جرب الإعدادات:', constraints)
          stream = await navigator.mediaDevices.getUserMedia(constraints)
          if (stream) {
            console.log('✅ نجحت المحاولة بالإعدادات:', constraints)
            break
          }
        } catch (err) {
          lastError = err
          console.log('❌ فشلت المحاولة:', err.message)
          continue
        }
      }

      if (!stream) {
        throw lastError || new Error('فشل جميع محاولات تشغيل الكاميرا')
      }

      streamRef.current = stream
      setCameraType(cameraType)

      if (videoRef.current) {
        videoRef.current.srcObject = stream
        
        await new Promise((resolve, reject) => {
          videoRef.current.onloadeddata = resolve
          videoRef.current.onerror = reject
          
          // timeout احتياطي
          setTimeout(() => {
            if (videoRef.current.readyState >= 2) resolve()
            else reject(new Error('انتهت مهلة تحميل الفيديو'))
          }, 5000)
        })

        await videoRef.current.play()
        setIsStreaming(true)
        startProcessing()
        setError('')
      }

    } catch (err) {
      console.error('فشل نهائي:', err)
      if (err.name === 'NotReadableError' || err.message.includes('Could not start video source')) {
        setError(`
          الكاميرا مشغولة حاليًا. يرجى:
          1. إغلاق أي تطبيقات تستخدم الكاميرا (Zoom, Teams, etc.)
          2. إعادة تحميل الصفحة
          3. تجربة متصفح آخر إذا استمرت المشكلة
        `)
      } else {
        handleCameraError(err)
      }
    }
  }
  // 🔼 🔼 🔼 🔼 🔼 🔼 🔼 🔼 🔼 🔼 🔼 🔼

  const handleCameraError = (err) => {
    if (err.name === 'NotAllowedError') {
      setError('تم رفض الإذن للوصول إلى الكاميرا. يرجى السماح بالإذن في إعدادات المتصفح.')
    } else if (err.name === 'NotFoundError') {
      setError('لم يتم العثور على كاميرا. تأكد من توصيل الكاميرا.')
    } else if (err.name === 'NotSupportedError') {
      setError('الكاميرا غير مدعومة في هذا المتصفح.')
    } else if (err.name === 'OverconstrainedError') {
      setError('الإعدادات المطلوبة غير متوفرة. جرب كاميرا أخرى.')
    } else {
      setError('خطأ غير متوقع في الكاميرا: ' + err.message)
    }
  }

  const switchCamera = async () => {
    const newCameraType = cameraType === 'user' ? 'environment' : 'user'
    setError(`جاري التبديل إلى الكاميرا ${newCameraType === 'user' ? 'الأمامية' : 'الخلفية'}...`)
    await startCamera(newCameraType)
  }

  // 🔽 أضف دالة resetCamera هنا
  const resetCamera = async () => {
    console.log('🔄 إعادة تعيين الكاميرا...')
    stopCamera()
    await new Promise(resolve => setTimeout(resolve, 1000))
    await startCamera(cameraType)
  }

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => {
        track.stop()
      })
      streamRef.current = null
    }
    
    if (animationRef.current) {
      cancelAnimationFrame(animationRef.current)
      animationRef.current = null
    }
    
    setIsStreaming(false)
    setIsProcessing(false)
    setDetections([])
    setFps(0)
    
    if (videoRef.current) {
      videoRef.current.srcObject = null
      videoRef.current.onloadeddata = null
      videoRef.current.onerror = null
    }
  }

  const startProcessing = () => {
    if (!videoRef.current || !canvasRef.current) return
    
    setIsProcessing(true)
    frameCountRef.current = 0
    lastFpsUpdateRef.current = Date.now()

    const processFrame = () => {
      if (!isStreaming || !videoRef.current || !canvasRef.current) {
        return
      }

      try {
        // تحديث معدل الإطارات
        frameCountRef.current++
        const now = Date.now()
        if (now - lastFpsUpdateRef.current >= 1000) {
          setFps(Math.round((frameCountRef.current * 1000) / (now - lastFpsUpdateRef.current)))
          frameCountRef.current = 0
          lastFpsUpdateRef.current = now
        }

        // التحقق من جاهزية الفيديو وحالته
        if (videoRef.current.readyState >= videoRef.current.HAVE_CURRENT_DATA && 
            videoRef.current.videoWidth > 0 && 
            videoRef.current.videoHeight > 0) {
          
          const canvas = canvasRef.current
          const ctx = canvas.getContext('2d')
          
          // تحديث أبعاد canvas إذا تغيرت
          if (canvas.width !== videoRef.current.videoWidth || 
              canvas.height !== videoRef.current.videoHeight) {
            canvas.width = videoRef.current.videoWidth
            canvas.height = videoRef.current.videoHeight
          }
          
          // رسم الفيديو على canvas
          ctx.drawImage(videoRef.current, 0, 0, canvas.width, canvas.height)
          
          // تحليل الإطار
          analyzeFrame(canvas)
        } else {
          console.log('الفيديو غير جاهز:', {
            readyState: videoRef.current.readyState,
            videoWidth: videoRef.current.videoWidth,
            videoHeight: videoRef.current.videoHeight
          })
        }

        // الاستمرار في المعالجة
        animationRef.current = requestAnimationFrame(processFrame)
        
      } catch (err) {
        console.error('خطأ المعالجة:', err)
      }
    }

    animationRef.current = requestAnimationFrame(processFrame)
  }

  const analyzeFrame = (canvas) => {
    try {
      const mockDetections = generateMockDetections(canvas)
      setDetections(mockDetections)
      drawDetections(mockDetections, canvas)
    } catch (err) {
      console.error('خطأ التحليل:', err)
    }
  }

  const generateMockDetections = (canvas) => {
    const classes = ['شخص', 'سيارة', 'قط', 'كلب', 'هاتف', 'لابتوب', 'كتاب', 'كرسي']
    const detections = []
    const count = Math.floor(Math.random() * 4) + 1 // 1-4 كائنات
    
    for (let i = 0; i < count; i++) {
      const width = Math.random() * 120 + 40
      const height = Math.random() * 120 + 40
      const x = Math.random() * (canvas.width - width)
      const y = Math.random() * (canvas.height - height)
      
      detections.push({
        class: classes[Math.floor(Math.random() * classes.length)],
        confidence: parseFloat((Math.random() * 0.5 + 0.5).toFixed(2)),
        bbox: [x, y, width, height],
      })
    }
    return detections
  }

  const drawDetections = (detections, canvas) => {
    const ctx = canvas.getContext('2d')
    
    // إعادة رسم الفيديو أولاً
    ctx.drawImage(videoRef.current, 0, 0, canvas.width, canvas.height)
    
    // رسم المربعات المحيطة بالكائنات
    detections.forEach((detection) => {
      const [x, y, width, height] = detection.bbox
      const confidence = detection.confidence
      
      const color = confidence > 0.8 ? '#10B981' : 
                   confidence > 0.6 ? '#F59E0B' : '#EF4444'

      // رسم المربع المحيط
      ctx.strokeStyle = color
      ctx.lineWidth = 3
      ctx.strokeRect(x, y, width, height)
      
      // رسم خلفية التسمية
      const label = `${detection.class} ${(confidence * 100).toFixed(1)}%`
      ctx.font = '14px Arial'
      const textWidth = ctx.measureText(label).width
      const textHeight = 18
      
      ctx.fillStyle = color
      ctx.fillRect(x, y - textHeight, textWidth + 8, textHeight)
      
      // كتابة التسمية
      ctx.fillStyle = 'white'
      ctx.fillText(label, x + 4, y - 4)
    })
  }

  const captureImage = () => {
    if (!canvasRef.current) {
      setError('لا يوجد صورة للتقاط')
      return
    }
    
    try {
      const canvas = canvasRef.current
      const link = document.createElement('a')
      link.download = `ai-capture-${Date.now()}.jpg`
      link.href = canvas.toDataURL('image/jpeg', 0.9)
      document.body.appendChild(link)
      link.click()
      document.body.removeChild(link)
    } catch (err) {
      setError('فشل في التقاط الصورة')
    }
  }

  const retryCamera = async () => {
    setError('جاري إعادة المحاولة...')
    await new Promise(resolve => setTimeout(resolve, 1000))
    await startCamera(cameraType)
  }

  if (!isClient) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600 mx-auto mb-4"></div>
          <p className="text-gray-600">جاري التحميل...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">
            التحليل في الوقت الحقيقي
          </h1>
          <p className="text-gray-600">
            كشف الكائنات مباشرة من كاميرا الجهاز
          </p>
        </div>

        {error && (
          <div className="bg-red-50 border border-red-200 rounded-lg p-4 mb-6">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-2 space-x-reverse">
                <AlertCircle className="h-5 w-5 text-red-500 flex-shrink-0" />
                <span className="text-red-700 text-sm">{error}</span>
              </div>
              <div className="flex space-x-2 space-x-reverse">
                <button
                  onClick={retryCamera}
                  className="text-red-700 hover:text-red-900 text-sm flex items-center space-x-1 space-x-reverse"
                >
                  <RefreshCw className="h-4 w-4" />
                  <span>إعادة المحاولة</span>
                </button>
                <button
                  onClick={resetCamera}
                  className="text-red-700 hover:text-red-900 text-sm flex items-center space-x-1 space-x-reverse"
                >
                  <RefreshCw className="h-4 w-4" />
                  <span>إعادة التعيين</span>
                </button>
              </div>
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* لوحة التحكم */}
          <div className="bg-white rounded-xl shadow-sm border p-6">
            <h2 className="text-xl font-semibold text-gray-900 mb-4">
              التحكم في الكاميرا
            </h2>
            
            <div className="space-y-4">
              {/* إحصائيات */}
              <div className="grid grid-cols-2 gap-4 mb-6">
                <div className="bg-blue-50 p-3 rounded-lg">
                  <div className="text-xs text-blue-600">معدل الإطارات</div>
                  <div className="text-xl font-bold text-blue-900">
                    {fps} FPS
                  </div>
                </div>
                <div className="bg-green-50 p-3 rounded-lg">
                  <div className="text-xs text-green-600">الكائنات</div>
                  <div className="text-xl font-bold text-green-900">
                    {detections.length}
                  </div>
                </div>
              </div>

              {/* أزرار التحكم */}
              <div className="space-y-3">
                {!isStreaming ? (
                  <div className="space-y-3">
                    <button
                      onClick={() => startCamera('user')}
                      className="w-full bg-green-600 text-white py-3 rounded-lg hover:bg-green-700 transition-colors flex items-center justify-center space-x-2 space-x-reverse"
                    >
                      <Play className="h-5 w-5" />
                      <span>تشغيل الكاميرا الأمامية</span>
                    </button>
                    <button
                      onClick={() => startCamera('environment')}
                      className="w-full bg-blue-600 text-white py-3 rounded-lg hover:bg-blue-700 transition-colors flex items-center justify-center space-x-2 space-x-reverse"
                    >
                      <Camera className="h-5 w-5" />
                      <span>تشغيل الكاميرا الخلفية</span>
                    </button>
                  </div>
                ) : (
                  <>
                    <button
                      onClick={stopCamera}
                      className="w-full bg-red-600 text-white py-3 rounded-lg hover:bg-red-700 transition-colors flex items-center justify-center space-x-2 space-x-reverse"
                    >
                      <Square className="h-5 w-5" />
                      <span>إيقاف الكاميرا</span>
                    </button>
                    
                    <button
                      onClick={switchCamera}
                      className="w-full bg-purple-600 text-white py-3 rounded-lg hover:bg-purple-700 transition-colors flex items-center justify-center space-x-2 space-x-reverse"
                    >
                      <RefreshCw className="h-5 w-5" />
                      <span>تبديل الكاميرا</span>
                    </button>

                    <button
                      onClick={resetCamera}
                      className="w-full bg-orange-600 text-white py-3 rounded-lg hover:bg-orange-700 transition-colors flex items-center justify-center space-x-2 space-x-reverse"
                    >
                      <RefreshCw className="h-5 w-5" />
                      <span>إعادة تعيين الكاميرا</span>
                    </button>
                    
                    <button
                      onClick={captureImage}
                      className="w-full bg-indigo-600 text-white py-3 rounded-lg hover:bg-indigo-700 transition-colors flex items-center justify-center space-x-2 space-x-reverse"
                    >
                      <Camera className="h-5 w-5" />
                      <span>التقاط صورة</span>
                    </button>
                  </>
                )}
              </div>

              {/* معلومات النظام */}
              <div className="border-t pt-4 mt-4">
                <h3 className="font-medium text-gray-900 mb-2">معلومات النظام</h3>
                <div className="text-sm text-gray-600 space-y-1">
                  <div className="flex justify-between">
                    <span>الحالة:</span>
                    <span className={isProcessing ? "text-green-600" : "text-red-600"}>
                      {isProcessing ? '🟢 يعمل' : '🔴 متوقف'}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span>الكاميرا:</span>
                    <span className={isStreaming ? "text-green-600" : "text-red-600"}>
                      {isStreaming ? '🟢 نشطة' : '🔴 غير نشطة'}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span>النوع:</span>
                    <span>{cameraType === 'user' ? 'أمامية' : 'خلفية'}</span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* العرض الرئيسي */}
          <div className="lg:col-span-2 space-y-6">
            {/* فيديو الكاميرا */}
            <div className="bg-white rounded-xl shadow-sm border p-6">
              <h2 className="text-xl font-semibold text-gray-900 mb-4">
                العرض المباشر
                {isStreaming && (
                  <span className="text-sm font-normal text-green-600 mr-2">
                    ● مباشر
                  </span>
                )}
              </h2>
              
              <div className="relative bg-gray-900 rounded-lg overflow-hidden">
                {!isStreaming ? (
                  <div className="aspect-video flex items-center justify-center text-white">
                    <div className="text-center">
                      <div className="text-6xl mb-4">📷</div>
                      <p className="text-lg mb-2">اختر الكاميرا للبدء</p>
                      <p className="text-sm text-gray-300">
                        انقر على أحد الأزرار above لتشغيل الكاميرا
                      </p>
                    </div>
                  </div>
                ) : (
                  <div className="relative">
                    <video
                      ref={videoRef}
                      autoPlay
                      playsInline
                      muted
                      className="w-full aspect-video bg-black"
                    />
                    <canvas
                      ref={canvasRef}
                      className="absolute top-0 left-0 w-full h-full pointer-events-none"
                    />
                    {/* مؤشر التشغيل */}
                    <div className="absolute top-4 left-4 bg-green-600 text-white px-2 py-1 rounded text-sm">
                      ● مباشر
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* نتائج التحليل */}
            {detections.length > 0 && (
              <div className="bg-white rounded-xl shadow-sm border p-6">
                <h2 className="text-xl font-semibold text-gray-900 mb-4">
                  الكائنات المكتشفة ({detections.length})
                </h2>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 max-h-80 overflow-y-auto">
                  {detections.map((detection, index) => (
                    <div
                      key={index}
                      className="border border-gray-200 rounded-lg p-3 hover:shadow-md transition-shadow"
                    >
                      <div className="flex justify-between items-start mb-2">
                        <span className="font-medium text-gray-900">
                          {detection.class}
                        </span>
                        <span className={`px-2 py-1 rounded text-xs font-medium ${
                          detection.confidence > 0.8 
                            ? 'bg-green-100 text-green-800'
                            : detection.confidence > 0.6
                            ? 'bg-yellow-100 text-yellow-800'
                            : 'bg-red-100 text-red-800'
                        }`}>
                          {(detection.confidence * 100).toFixed(1)}%
                        </span>
                      </div>
                      <div className="text-xs text-gray-600 space-y-1">
                        <div>الموقع: {detection.bbox[0].toFixed(0)}, {detection.bbox[1].toFixed(0)}</div>
                        <div>الحجم: {detection.bbox[2].toFixed(0)} × {detection.bbox[3].toFixed(0)}</div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* إرشادات استكشاف الأخطاء */}
        {!isStreaming && (
          <div className="mt-8 bg-yellow-50 border border-yellow-200 rounded-lg p-6">
            <h3 className="font-semibold text-yellow-900 mb-3">إرشادات استكشاف الأخطاء</h3>
            <div className="text-sm text-yellow-700 space-y-2">
              <p>• <strong>تأكد من منح الإذن للكاميرا</strong> في نافذة طلب الإذن</p>
              <p>• <strong>جرب متصفحاً مختلفاً</strong> مثل Chrome أو Firefox إذا لم تعمل</p>
              <p>• <strong>تحقق من إعدادات الخصوصية</strong> وتأكد أن الموقع مسموح له باستخدام الكاميرا</p>
              <p>• <strong>جرب الكاميرا الأمامية والخلفية</strong> إذا كانت متوفرة</p>
              <p>• <strong>أعد تحميل الصفحة</strong> وحاول مرة أخرى</p>
              <p>• <strong>استخدم زر "إعادة تعيين الكاميرا"</strong> إذا استمرت المشكلة</p>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}