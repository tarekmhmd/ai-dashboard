'use client'
import { useState, useRef, useEffect } from 'react'
import { Upload, Play, Square, Download, Camera, AlertCircle, BarChart3, Users, Settings } from 'lucide-react'

export default function VideoAnalysis() {
  const [videoFile, setVideoFile] = useState(null)
  const [videoURL, setVideoURL] = useState('')
  const [isProcessing, setIsProcessing] = useState(false)
  const [results, setResults] = useState(null)
  const [error, setError] = useState('')
  const [processingProgress, setProcessingProgress] = useState(0)
  const [selectedModel, setSelectedModel] = useState('yolov8n')
  const [confidenceThreshold, setConfidenceThreshold] = useState(0.5)

  const videoRef = useRef()
  const canvasRef = useRef()
  const fileInputRef = useRef()

  // نماذج YOLO المتاحة
  const availableModels = [
    { id: 'yolov8n', name: 'YOLOv8 Nano', speed: '⚡ سريع', accuracy: '🟢 متوسط' },
    { id: 'yolov8s', name: 'YOLOv8 Small', speed: '🚀 متوازن', accuracy: '🟡 جيد' },
    { id: 'yolov8m', name: 'YOLOv8 Medium', speed: '🐢 بطيء', accuracy: '🟠 عالي' },
    { id: 'yolov8l', name: 'YOLOv8 Large', speed: '🐌 بطيء جداً', accuracy: '🔴 دقيق جداً' }
  ]

  const handleFileUpload = (e) => {
    const file = e.target.files[0]
    if (file) {
      if (!file.type.startsWith('video/')) {
        setError('الملف يجب أن يكون فيديو (MP4, AVI, MOV, etc.)')
        return
      }
      if (file.size > 50 * 1024 * 1024) {
        setError('حجم الفيديو يجب أن يكون أقل من 50MB')
        return
      }
      setVideoFile(file)
      setVideoURL('')
      setResults(null)
      setError('')
    }
  }

  const handleURLChange = (e) => {
    setVideoURL(e.target.value)
    setVideoFile(null)
    setResults(null)
    setError('')
  }

  const validateYouTubeURL = (url) => {
    const youtubeRegex = /^(https?:\/\/)?(www\.)?(youtube\.com|youtu\.be)\/.+$/
    return youtubeRegex.test(url)
  }

  // === تم تعديل دالة processVideo هنا ===
  const processVideo = async () => {
    if (!videoFile && !videoURL) {
      setError('يرجى رفع فيديو أو إدخال رابط')
      return
    }

    if (videoURL && !validateYouTubeURL(videoURL)) {
      setError('رابط YouTube غير صالح')
      return
    }

    setIsProcessing(true)
    setProcessingProgress(0)
    setError('')
    setResults(null)

    try {
      const progressInterval = setInterval(() => {
        setProcessingProgress(prev => {
          if (prev >= 90) {
            clearInterval(progressInterval)
            return 90
          }
          return prev + 10
        })
      }, 500)

      const formData = new FormData()
      if (videoFile) {
        formData.append('video', videoFile)
      } else {
        formData.append('video_url', videoURL)
      }
      formData.append('model_type', selectedModel)
      formData.append('confidence', confidenceThreshold.toString())

      console.log('🔄 إرسال طلب معالجة الفيديو...')

      const response = await fetch('/api/video/process', {
        method: 'POST',
        body: formData,
      })

      clearInterval(progressInterval)
      setProcessingProgress(100)

      if (!response.ok) {
        let errorMessage = 'فشل في معالجة الفيديو'
        try {
          const errorData = await response.json()
          errorMessage = errorData.error || errorMessage
        } catch (parseError) {
          errorMessage = `خطأ في الخادم: ${response.status} - ${response.statusText}`
        }
        throw new Error(errorMessage)
      }

      const data = await response.json()
      console.log('✅ تم استقبال النتائج:', data)
      setResults(data)

      setTimeout(() => {
        if (videoRef.current) {
          drawDetections()
        }
      }, 500)

    } catch (err) {
      console.error('❌ خطأ في معالجة الفيديو:', err)
      let userFriendlyError = err.message
      if (err.message.includes('Failed to fetch') || err.message.includes('Network Error')) {
        userFriendlyError = 'تعذر الاتصال بالخادم. تأكد من تشغيل الـ API.'
      } else if (err.message.includes('404')) {
        userFriendlyError = 'خادم المعالجة غير متوفر. يرجى التحقق من إعدادات الـ API.'
      } else if (err.message.includes('500')) {
        userFriendlyError = 'خطأ داخلي في الخادم. يرجى المحاولة لاحقاً.'
      }
      setError(userFriendlyError)
    } finally {
      setIsProcessing(false)
      setProcessingProgress(0)
    }
  }
  // === نهاية التعديل ===

  const drawDetections = () => {
    if (!results?.detections || !videoRef.current || !canvasRef.current) return
    const video = videoRef.current
    const canvas = canvasRef.current
    const ctx = canvas.getContext('2d')
    canvas.width = video.videoWidth
    canvas.height = video.videoHeight
    ctx.clearRect(0, 0, canvas.width, canvas.height)
    results.detections.forEach(detection => {
      const [x, y, width, height] = detection.bbox
      const confidence = detection.confidence
      const color = getColorByConfidenceAndClass(confidence, detection.class)
      ctx.strokeStyle = color
      ctx.lineWidth = 3
      ctx.strokeRect(x, y, width, height)
      const label = `${getArabicLabel(detection.class)} ${(confidence * 100).toFixed(1)}%`
      ctx.font = 'bold 14px Arial'
      const textWidth = ctx.measureText(label).width
      const textHeight = 20
      ctx.fillStyle = color
      ctx.fillRect(x, y - textHeight, textWidth + 10, textHeight)
      ctx.fillStyle = 'white'
      ctx.fillText(label, x + 5, y - 5)
      ctx.fillStyle = color
      ctx.beginPath()
      ctx.arc(x + width/2, y + height/2, 4, 0, 2 * Math.PI)
      ctx.fill()
    })
  }

  const getColorByConfidenceAndClass = (confidence, className) => {
    if (confidence > 0.8) return '#10B981'
    if (confidence > 0.6) return '#F59E0B'
    if (className === 'person') return '#EF4444'
    if (className === 'car') return '#3B82F6'
    return '#8B5CF6'
  }

  const getArabicLabel = (className) => {
    const labels = {
      'person': 'شخص',
      'car': 'سيارة',
      'bus': 'حافلة',
      'truck': 'شاحنة',
      'motorcycle': 'دراجة نارية',
      'bicycle': 'دراجة',
      'traffic light': 'إشارة مرور',
      'stop sign': 'علامة قف',
      'cat': 'قطة',
      'dog': 'كلب',
      'phone': 'هاتف',
      'laptop': 'لابتوب'
    }
    return labels[className] || className
  }

  const captureFrame = () => {
    if (!canvasRef.current) return
    const canvas = canvasRef.current
    const link = document.createElement('a')
    link.download = `frame-analysis-${new Date().getTime()}.png`
    link.href = canvas.toDataURL('image/png')
    link.click()
  }

  const downloadResults = () => {
    if (!results) return
    const resultsData = {
      timestamp: new Date().toISOString(),
      model: selectedModel,
      confidenceThreshold: confidenceThreshold,
      ...results
    }
    const dataStr = JSON.stringify(resultsData, null, 2)
    const dataBlob = new Blob([dataStr], { type: 'application/json' })
    const link = document.createElement('a')
    link.download = `video-analysis-results-${new Date().getTime()}.json`
    link.href = URL.createObjectURL(dataBlob)
    link.click()
  }

  const resetAnalysis = () => {
    setVideoFile(null)
    setVideoURL('')
    setResults(null)
    setError('')
    if (fileInputRef.current) {
      fileInputRef.current.value = ''
    }
  }

  useEffect(() => {
    if (videoRef.current && results) {
      videoRef.current.onloadeddata = drawDetections
      videoRef.current.ontimeupdate = drawDetections
    }
  }, [results])

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 py-8">
      {/* باقي الكود JSX كما هو ... لا يتغير */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* العنوان الرئيسي */}
        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold text-gray-900 mb-3">
            🎥 نظام تحليل الفيديو الذكي
          </h1>
          <p className="text-xl text-gray-600 max-w-3xl mx-auto">
            كشف وتتبع الكائنات في الفيديو باستخدام نماذج YOLOv8 المتقدمة
          </p>
        </div>

        {error && (
          <div className="bg-red-50 border border-red-200 rounded-xl p-4 mb-6 flex items-center space-x-3 space-x-reverse">
            <AlertCircle className="h-5 w-5 text-red-500 flex-shrink-0" />
            <span className="text-red-700">{error}</span>
          </div>
        )}

        <div className="grid grid-cols-1 xl:grid-cols-3 gap-8">
          
          {/* اللوحة اليسرى - التحكم والإعدادات */}
          <div className="space-y-6">
            
            {/* رفع الفيديو */}
            <div className="bg-white rounded-2xl shadow-lg border border-gray-200 p-6">
              <h2 className="text-xl font-semibold text-gray-900 mb-4 flex items-center space-x-2 space-x-reverse">
                <Upload className="h-5 w-5 text-blue-600" />
                <span>رفع الفيديو</span>
              </h2>
              
              <div className="space-y-4">
                {/* رفع ملف */}
                <div className="border-2 border-dashed border-gray-300 rounded-xl p-6 text-center hover:border-blue-400 transition-colors">
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="video/*"
                    onChange={handleFileUpload}
                    className="hidden"
                    id="video-upload"
                  />
                  <label
                    htmlFor="video-upload"
                    className="cursor-pointer block"
                  >
                    <Upload className="h-12 w-12 text-gray-400 mx-auto mb-3" />
                    <span className="text-gray-600 block mb-1">انقر لرفع فيديو</span>
                    <span className="text-sm text-gray-500">MP4, AVI, MOV (حد أقصى 50MB)</span>
                  </label>
                </div>

                {/* أو إدخال رابط */}
                <div className="relative">
                  <div className="absolute inset-0 flex items-center">
                    <div className="w-full border-t border-gray-300"></div>
                  </div>
                  <div className="relative flex justify-center text-sm">
                    <span className="px-2 bg-white text-gray-500">أو</span>
                  </div>
                </div>

                <input
                  type="text"
                  placeholder="أدخل رابط YouTube أو فيديو مباشر"
                  value={videoURL}
                  onChange={handleURLChange}
                  className="w-full border border-gray-300 rounded-lg px-4 py-3 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>

              {videoFile && (
                <div className="mt-4 p-3 bg-green-50 rounded-lg border border-green-200">
                  <div className="flex items-center space-x-2 space-x-reverse">
                    <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                    <span className="text-green-700 text-sm">
                      تم رفع: {videoFile.name}
                    </span>
                  </div>
                </div>
              )}
            </div>

            {/* إعدادات النموذج */}
            <div className="bg-white rounded-2xl shadow-lg border border-gray-200 p-6">
              <h2 className="text-xl font-semibold text-gray-900 mb-4 flex items-center space-x-2 space-x-reverse">
                <Settings className="h-5 w-5 text-purple-600" />
                <span>إعدادات النموذج</span>
              </h2>
              
              <div className="space-y-4">
                {/* اختيار النموذج */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    اختر نموذج التحليل
                  </label>
                  <select
                    value={selectedModel}
                    onChange={(e) => setSelectedModel(e.target.value)}
                    className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                  >
                    {availableModels.map(model => (
                      <option key={model.id} value={model.id}>
                        {model.name} - {model.speed} - {model.accuracy}
                      </option>
                    ))}
                  </select>
                </div>

                {/* عتبة الثقة */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    عتبة الثقة: {(confidenceThreshold * 100).toFixed(0)}%
                  </label>
                  <input
                    type="range"
                    min="0.1"
                    max="0.9"
                    step="0.1"
                    value={confidenceThreshold}
                    onChange={(e) => setConfidenceThreshold(parseFloat(e.target.value))}
                    className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer slider"
                  />
                  <div className="flex justify-between text-xs text-gray-500 mt-1">
                    <span>منخفض</span>
                    <span>متوسط</span>
                    <span>عالي</span>
                  </div>
                </div>
              </div>
            </div>

            {/* زر التحليل */}
            <button
              onClick={processVideo}
              disabled={isProcessing || (!videoFile && !videoURL)}
              className="w-full bg-gradient-to-r from-green-600 to-emerald-600 text-white py-4 rounded-2xl font-semibold hover:from-green-700 hover:to-emerald-700 disabled:from-gray-400 disabled:to-gray-500 disabled:cursor-not-allowed transition-all duration-300 shadow-lg flex items-center justify-center space-x-2 space-x-reverse"
            >
              {isProcessing ? (
                <>
                  <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white"></div>
                  <span>جاري التحليل... {processingProgress}%</span>
                </>
              ) : (
                <>
                  <Play className="h-5 w-5" />
                  <span>بدء تحليل الفيديو</span>
                </>
              )}
            </button>

            {/* شريط التقدم */}
            {isProcessing && (
              <div className="bg-white rounded-2xl shadow-lg border border-gray-200 p-6">
                <div className="space-y-3">
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-600">تقدم المعالجة</span>
                    <span className="font-medium">{processingProgress}%</span>
                  </div>
                  <div className="w-full bg-gray-200 rounded-full h-2">
                    <div
                      className="bg-green-600 h-2 rounded-full transition-all duration-300"
                      style={{ width: `${processingProgress}%` }}
                    ></div>
                  </div>
                  <div className="text-xs text-gray-500 text-center">
                    جاري تحليل الإطارات واكتشاف الكائنات...
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* اللوحة الوسطى واليمنى - المعاينة والنتائج */}
          <div className="xl:col-span-2 space-y-6">
            
            {/* معاينة الفيديو */}
            <div className="bg-white rounded-2xl shadow-lg border border-gray-200 p-6">
              <div className="flex justify-between items-center mb-4">
                <h2 className="text-xl font-semibold text-gray-900 flex items-center space-x-2 space-x-reverse">
                  <Camera className="h-5 w-5 text-blue-600" />
                  <span>معاينة الفيديو</span>
                </h2>
                {(videoFile || videoURL) && !isProcessing && (
                  <button
                    onClick={captureFrame}
                    className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors flex items-center space-x-2 space-x-reverse text-sm"
                  >
                    <Download className="h-4 w-4" />
                    <span>التقاط لقطة</span>
                  </button>
                )}
              </div>
              
              <div className="relative bg-black rounded-xl overflow-hidden">
                {(videoFile || videoURL) ? (
                  <div className="relative">
                    <video
                      ref={videoRef}
                      src={videoFile ? URL.createObjectURL(videoFile) : videoURL}
                      controls
                      className="w-full max-h-96 object-contain"
                    />
                    <canvas
                      ref={canvasRef}
                      className="absolute top-0 left-0 w-full h-full pointer-events-none"
                    />
                    {results && (
                      <div className="absolute top-4 left-4 bg-green-600 text-white px-3 py-1 rounded-full text-sm font-medium flex items-center space-x-2 space-x-reverse">
                        <div className="w-2 h-2 bg-white rounded-full animate-pulse"></div>
                        <span>اكتشاف نشط</span>
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="aspect-video flex items-center justify-center text-white">
                    <div className="text-center">
                      <Camera className="h-16 w-16 text-gray-400 mx-auto mb-4" />
                      <p className="text-lg">لم يتم تحميل فيديو</p>
                      <p className="text-gray-400 text-sm mt-2">ارفع فيديو أو أدخل رابط للبدء</p>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* النتائج والإحصائيات */}
            {results && (
              <div className="bg-white rounded-2xl shadow-lg border border-gray-200 p-6">
                <div className="flex justify-between items-center mb-6">
                  <h2 className="text-xl font-semibold text-gray-900 flex items-center space-x-2 space-x-reverse">
                    <BarChart3 className="h-5 w-5 text-green-600" />
                    <span>نتائج التحليل</span>
                  </h2>
                  <button
                    onClick={downloadResults}
                    className="bg-gray-600 text-white px-4 py-2 rounded-lg hover:bg-gray-700 transition-colors flex items-center space-x-2 space-x-reverse text-sm"
                  >
                    <Download className="h-4 w-4" />
                    <span>تحميل النتائج</span>
                  </button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
                  <div className="bg-blue-50 p-4 rounded-xl border border-blue-200">
                    <div className="flex items-center space-x-2 space-x-reverse mb-2">
                      <Users className="h-5 w-5 text-blue-600" />
                      <span className="text-blue-600 font-medium">الكائنات المكتشفة</span>
                    </div>
                    <div className="text-3xl font-bold text-blue-900">
                      {results.total_detections || 0}
                    </div>
                  </div>
                  
                  <div className="bg-green-50 p-4 rounded-xl border border-green-200">
                    <div className="text-green-600 font-medium mb-2">معدل الدقة</div>
                    <div className="text-3xl font-bold text-green-900">
                      {((results.average_confidence || 0) * 100).toFixed(1)}%
                    </div>
                  </div>
                  
                  <div className="bg-purple-50 p-4 rounded-xl border border-purple-200">
                    <div className="text-purple-600 font-medium mb-2">وقت المعالجة</div>
                    <div className="text-3xl font-bold text-purple-900">
                      {(results.processing_time || 0).toFixed(2)}s
                    </div>
                  </div>
                </div>

                {results.detections && results.detections.length > 0 && (
                  <div className="border rounded-xl overflow-hidden">
                    <div className="bg-gray-50 px-4 py-3 border-b">
                      <h3 className="font-semibold text-gray-900">تفاصيل الاكتشافات</h3>
                    </div>
                    <div className="max-h-64 overflow-y-auto">
                      <table className="w-full">
                        <thead className="bg-gray-50">
                          <tr>
                            <th className="px-4 py-2 text-right text-xs font-medium text-gray-500 uppercase">الكائن</th>
                            <th className="px-4 py-2 text-right text-xs font-medium text-gray-500 uppercase">الثقة</th>
                            <th className="px-4 py-2 text-right text-xs font-medium text-gray-500 uppercase">الموقع</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-200">
                          {results.detections.map((detection, index) => (
                            <tr key={index} className="hover:bg-gray-50">
                              <td className="px-4 py-2 text-sm font-medium text-gray-900">
                                {getArabicLabel(detection.class)}
                              </td>
                              <td className="px-4 py-2 text-sm">
                                <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                                  detection.confidence > 0.8 
                                    ? 'bg-green-100 text-green-800'
                                    : detection.confidence > 0.6
                                    ? 'bg-yellow-100 text-yellow-800'
                                    : 'bg-red-100 text-red-800'
                                }`}>
                                  {(detection.confidence * 100).toFixed(1)}%
                                </span>
                              </td>
                              <td className="px-4 py-2 text-sm text-gray-500">
                                {detection.bbox[0].toFixed(0)}, {detection.bbox[1].toFixed(0)}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {(videoFile || videoURL || results) && !isProcessing && (
          <div className="text-center mt-8">
            <button
              onClick={resetAnalysis}
              className="bg-red-600 text-white px-6 py-3 rounded-xl hover:bg-red-700 transition-colors flex items-center space-x-2 space-x-reverse mx-auto"
            >
              <Square className="h-5 w-5" />
              <span>بدء تحليل جديد</span>
            </button>
          </div>
        )}
      </div>

      <style jsx>{`
        .slider::-webkit-slider-thumb {
          appearance: none;
          height: 20px;
          width: 20px;
          border-radius: 50%;
          background: #8B5CF6;
          cursor: pointer;
          border: 2px solid white;
          box-shadow: 0 2px 4px rgba(0,0,0,0.2);
        }
        .slider::-moz-range-thumb {
          height: 20px;
          width: 20px;
          border-radius: 50%;
          background: #8B5CF6;
          cursor: pointer;
          border: 2px solid white;
          box-shadow: 0 2px 4px rgba(0,0,0,0.2);
        }
      `}</style>
    </div>
  )
}
