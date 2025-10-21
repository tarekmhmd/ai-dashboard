'use client'
import { useState } from 'react'
import { Send, Brain, Target, AlertCircle } from 'lucide-react'

export default function NLPProcessing() {
  const [inputText, setInputText] = useState('')
  const [isProcessing, setIsProcessing] = useState(false)
  const [results, setResults] = useState(null)

  const analyzeText = async () => {
    if (!inputText.trim()) return

    setIsProcessing(true)
    setResults(null)
    
    try {
      const response = await fetch('/api/nlp/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: inputText }),
      })

      if (!response.ok) {
        throw new Error(`خطأ في الخادم: ${response.status}`)
      }

      const data = await response.json()
      setResults(data)
    } catch (error) {
      console.error('Error analyzing text:', error)
      setResults({ 
        error: error.message || 'فشل الاتصال بالخادم' 
      })
    } finally {
      setIsProcessing(false)
    }
  }

  // نصوص مثال للمساعدة
  const sampleTexts = [
    "هذا منتج رائع وأنا سعيد جداً بهذه التجربة الشرائية الممتازة",
    "الخدمة كانت سيئة والتجربة غير مرضية على الإطلاق أنا غير راض",
    "التطبيق جيد ولكن يحتوي على بعض الأخطاء البسيطة التي تحتاج للإصلاح"
  ]

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">
            معالجة اللغة الطبيعية
          </h1>
          <p className="text-gray-600">
            تحليل النصوص العربية باستخدام نماذج الذكاء الاصطناعي
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* لوحة الإدخال */}
          <div className="lg:col-span-2 bg-white rounded-xl shadow-sm border p-6">
            <h2 className="text-xl font-semibold text-gray-900 mb-4">
              أدخل النص للتحليل
            </h2>
            
            <textarea
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              placeholder="اكتب النص العربي هنا..."
              rows="8"
              className="w-full border border-gray-300 rounded-lg p-4 focus:ring-2 focus:ring-indigo-500 focus:border-transparent resize-none"
            />

            <div className="flex justify-between items-center mt-4">
              <div className="text-sm text-gray-500">
                {inputText.length} حرف
              </div>
              
              <button
                onClick={analyzeText}
                disabled={!inputText.trim() || isProcessing}
                className="bg-indigo-600 text-white px-6 py-2 rounded-lg hover:bg-indigo-700 disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors flex items-center space-x-2 space-x-reverse"
              >
                {isProcessing ? (
                  <>
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                    <span>جاري التحليل...</span>
                  </>
                ) : (
                  <>
                    <Send className="h-4 w-4" />
                    <span>تحليل النص</span>
                  </>
                )}
              </button>
            </div>

            {/* نصوص مثال */}
            <div className="mt-6">
              <h3 className="text-sm font-medium text-gray-700 mb-3">
                نصوص مثال:
              </h3>
              <div className="space-y-2">
                {sampleTexts.map((text, index) => (
                  <button
                    key={index}
                    onClick={() => setInputText(text)}
                    className="w-full text-right p-3 border border-gray-200 rounded-lg hover:border-indigo-300 hover:bg-indigo-50 transition-colors text-sm text-gray-600"
                  >
                    {text}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* لوحة النتائج */}
          <div className="bg-white rounded-xl shadow-sm border p-6">
            <h2 className="text-xl font-semibold text-gray-900 mb-4">
              نتائج التحليل
            </h2>
            
            {results ? (
              results.error ? (
                <div className="text-center py-4">
                  <AlertCircle className="h-12 w-12 text-red-500 mx-auto mb-2" />
                  <p className="text-red-600 font-medium">{results.error}</p>
                  <p className="text-sm text-gray-500 mt-2">
                    تأكد من تشغيل خادم الـ API
                  </p>
                </div>
              ) : (
                <div className="space-y-6">
                  {/* تحليل المشاعر */}
                  <div className="border rounded-lg">
                    <div className="bg-gray-50 px-4 py-2 border-b flex items-center space-x-2 space-x-reverse">
                      <Brain className="h-4 w-4 text-purple-600" />
                      <h3 className="font-semibold">تحليل المشاعر</h3>
                    </div>
                    <div className="p-4">
                      {results.sentiment ? (
                        typeof results.sentiment === 'string' ? (
                          <p className="text-gray-700">{results.sentiment}</p>
                        ) : (
                          <div className="space-y-2">
                            <div className="flex justify-between items-center">
                              <span className="text-sm text-gray-600">التصنيف:</span>
                              <span className={`px-2 py-1 rounded text-sm font-medium ${
                                results.sentiment.label === 'positive' 
                                  ? 'bg-green-100 text-green-800'
                                  : results.sentiment.label === 'negative'
                                  ? 'bg-red-100 text-red-800'
                                  : 'bg-yellow-100 text-yellow-800'
                              }`}>
                                {results.sentiment.label === 'positive' && 'إيجابي'}
                                {results.sentiment.label === 'negative' && 'سلبي'}
                                {results.sentiment.label === 'neutral' && 'محايد'}
                              </span>
                            </div>
                            {results.sentiment.scores && (
                              <div className="space-y-1">
                                {Object.entries(results.sentiment.scores).map(([label, score]) => (
                                  <div key={label} className="flex items-center justify-between text-sm">
                                    <span className="text-gray-600 capitalize">
                                      {label === 'positive' && 'إيجابي'}
                                      {label === 'negative' && 'سلبي'}
                                      {label === 'neutral' && 'محايد'}
                                    </span>
                                    <span className="font-mono">
                                      {(score * 100).toFixed(1)}%
                                    </span>
                                  </div>
                                ))}
                              </div>
                            )}
                          </div>
                        )
                      ) : (
                        <p className="text-gray-500">لا توجد نتائج للمشاعر</p>
                      )}
                    </div>
                  </div>

                  {/* الكيانات المسماة */}
                  {results.entities && results.entities.length > 0 && (
                    <div className="border rounded-lg">
                      <div className="bg-gray-50 px-4 py-2 border-b flex items-center space-x-2 space-x-reverse">
                        <Target className="h-4 w-4 text-blue-600" />
                        <h3 className="font-semibold">الكيانات المسماة</h3>
                      </div>
                      <div className="p-4">
                        <div className="space-y-2">
                          {results.entities.map((entity, index) => (
                            <div key={index} className="flex justify-between items-center p-2 bg-gray-50 rounded">
                              <span className="font-medium">
                                {typeof entity === 'string' ? entity : entity.word || entity.text}
                              </span>
                              {entity.entity_group && (
                                <span className="text-xs px-2 py-1 bg-blue-100 text-blue-800 rounded">
                                  {entity.entity_group}
                                </span>
                              )}
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                  )}

                  {/* ملخص النص */}
                  {results.summary && (
                    <div className="border rounded-lg">
                      <div className="bg-gray-50 px-4 py-2 border-b">
                        <h3 className="font-semibold">ملخص النص</h3>
                      </div>
                      <div className="p-4">
                        <p className="text-gray-700 text-sm leading-relaxed">
                          {results.summary}
                        </p>
                      </div>
                    </div>
                  )}
                </div>
              )
            ) : (
              <div className="text-center py-8 text-gray-500">
                <Brain className="h-12 w-12 text-gray-300 mx-auto mb-4" />
                <p>سيظهر تحليل النص هنا</p>
                <p className="text-sm mt-2">جرب أحد نصوص المثال للبدء</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}