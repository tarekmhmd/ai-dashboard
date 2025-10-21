'use client'
import { useState, useRef } from 'react'
import { Upload, Play, Square, Waves } from 'lucide-react'

export default function AudioProcessing() {
  const [audioFile, setAudioFile] = useState(null)
  const [isProcessing, setIsProcessing] = useState(false)
  const [analysisResults, setAnalysisResults] = useState(null)
  const audioRef = useRef()
  const canvasRef = useRef()

  const handleFileUpload = (event) => {
    const file = event.target.files[0]
    if (file) {
      setAudioFile(URL.createObjectURL(file))
      setAnalysisResults(null)
    }
  }

  const analyzeAudio = async () => {
    if (!audioFile) return
    
    setIsProcessing(true)
    try {
      // محاكاة اتصال مع FastAPI backend
      const response = await fetch('/api/audio/analyze', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ audio_url: audioFile }),
      })
      
      const data = await response.json()
      setAnalysisResults(data)
      drawWaveform()
    } catch (error) {
      console.error('Error analyzing audio:', error)
    } finally {
      setIsProcessing(false)
    }
  }

  const drawWaveform = () => {
    if (!analysisResults || !canvasRef.current) return

    const canvas = canvasRef.current
    const ctx = canvas.getContext('2d')
    const width = canvas.width
    const height = canvas.height

    ctx.clearRect(0, 0, width, height)
    
    if (analysisResults.waveform) {
      ctx.strokeStyle = '#3B82F6'
      ctx.lineWidth = 2
      ctx.beginPath()
      
      analysisResults.waveform.forEach((value, index) => {
        const x = (index / analysisResults.waveform.length) * width
        const y = (1 - value) * height / 2
        
        if (index === 0) {
          ctx.moveTo(x, y)
        } else {
          ctx.lineTo(x, y)
        }
      })
      
      ctx.stroke()
    }
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">
            معالجة وتحليل الصوت
          </h1>
          <p className="text-gray-600">
            تحليل الخصائص الصوتية باستخدام Librosa و TensorFlow
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* لوحة التحكم */}
          <div className="bg-white rounded-xl shadow-sm border p-6">
            <h2 className="text-xl font-semibold text-gray-900 mb-4">
              رفع الملف الصوتي
            </h2>
            
            <div className="border-2 border-dashed border-gray-300 rounded-lg p-8 text-center mb-6">
              <Upload className="h-12 w-12 text-gray-400 mx-auto mb-4" />
              <input
                type="file"
                accept="audio/*"
                onChange={handleFileUpload}
                className="hidden"
                id="audio-upload"
              />
              <label
                htmlFor="audio-upload"
                className="cursor-pointer bg-indigo-600 text-white px-6 py-3 rounded-lg hover:bg-indigo-700 transition-colors"
              >
                اختر ملف صوتي
              </label>
              <p className="text-gray-500 mt-2">MP3, WAV, FLAC</p>
            </div>

            {audioFile && (
              <div className="mb-6">
                <audio
                  ref={audioRef}
                  src={audioFile}
                  controls
                  className="w-full"
                />
              </div>
            )}

            <button
              onClick={analyzeAudio}
              disabled={!audioFile || isProcessing}
              className="w-full bg-green-600 text-white py-3 rounded-lg hover:bg-green-700 disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors flex items-center justify-center space-x-2 space-x-reverse"
            >
              {isProcessing ? (
                <>
                  <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white"></div>
                  <span>جاري التحليل...</span>
                </>
              ) : (
                <>
                  <Waves className="h-5 w-5" />
                  <span>تحليل الصوت</span>
                </>
              )}
            </button>
          </div>

          {/* النتائج */}
          <div className="bg-white rounded-xl shadow-sm border p-6">
            <h2 className="text-xl font-semibold text-gray-900 mb-4">
              نتائج التحليل
            </h2>
            
            <div className="mb-6">
              <canvas
                ref={canvasRef}
                width={600}
                height={200}
                className="w-full h-32 bg-gray-50 rounded-lg border"
              />
            </div>

            {analysisResults && (
              <div className="space-y-6">
                <div className="grid grid-cols-2 gap-4">
                  <div className="bg-blue-50 p-4 rounded-lg">
                    <div className="text-sm text-blue-600">التردد الأساسي</div>
                    <div className="text-2xl font-bold text-blue-900">
                      {analysisResults.fundamental_frequency?.toFixed(1)} Hz
                    </div>
                  </div>
                  <div className="bg-green-50 p-4 rounded-lg">
                    <div className="text-sm text-green-600">شدة الصوت</div>
                    <div className="text-2xl font-bold text-green-900">
                      {analysisResults.loudness?.toFixed(2)} dB
                    </div>
                  </div>
                </div>

                {analysisResults.transcription && (
                  <div className="border rounded-lg">
                    <div className="bg-gray-50 px-4 py-2 border-b">
                      <h3 className="font-semibold">النص المقروء</h3>
                    </div>
                    <div className="p-4">
                      <p className="text-gray-700 leading-relaxed">
                        {analysisResults.transcription}
                      </p>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
