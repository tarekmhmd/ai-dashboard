'use client'
import Link from 'next/link'
import { useState } from 'react'
import { 
  Video, 
  AudioLines, 
  MessageSquare, 
  Map, 
  Brain,
  BarChart3
} from 'lucide-react'

export default function Home() {
  const [activeTab, setActiveTab] = useState('dashboard')

  const features = [
    {
      id: 'realtime',
      title: 'التحليل في الوقت الحقيقي',
      description: 'كشف الكائنات مباشرة من الكاميرا',
      icon: Video, // ممكن تختار أيقونة تانية زي Camera
      color: 'bg-yellow-500',
      href: '/real-time'
    },
    {
      id: 'video',
      title: 'تحليل الفيديو',
      description: 'كشف الكائنات باستخدام YOLOv8',
      icon: Video,
      color: 'bg-blue-500',
      href: '/video-analysis'
    },
    {
      id: 'audio',
      title: 'معالجة الصوت',
      description: 'تحليل الصوت باستخدام Librosa',
      icon: AudioLines,
      color: 'bg-green-500',
      href: '/audio-processing'
    },
    {
      id: 'nlp',
      title: 'معالجة اللغة',
      description: 'النمذجة اللغوية باستخدام AraBERT',
      icon: MessageSquare,
      color: 'bg-purple-500',
      href: '/nlp'
    },
    {
      id: 'maps',
      title: 'الخرائط الذكية',
      description: 'عرض البيانات على الخرائط',
      icon: Map,
      color: 'bg-red-500',
      href: '/maps'
    }
  ]

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100">
      {/* الهيدر */}
      <header className="bg-white shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center space-x-3 space-x-reverse">
              <Brain className="h-8 w-8 text-indigo-600" />
              <h1 className="text-2xl font-bold text-gray-900">
                نظام الذكاء الاصطناعي
              </h1>
            </div>
            <nav className="flex space-x-8 space-x-reverse">
              {features.map((feature) => (
                <Link
                  key={feature.id}
                  href={feature.href}
                  className="text-gray-600 hover:text-indigo-600 transition-colors"
                >
                  {feature.title}
                </Link>
              ))}
            </nav>
          </div>
        </div>
      </header>

      {/* المحتوى الرئيسي */}
      <main className="max-w-7xl mx-auto py-8 px-4 sm:px-6 lg:px-8">
        {/* البطاقات */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          {features.map((feature) => {
            const IconComponent = feature.icon
            return (
              <Link
                key={feature.id}
                href={feature.href}
                className="block group"
              >
                <div className="bg-white rounded-xl shadow-sm border p-6 transition-all duration-300 group-hover:shadow-lg group-hover:scale-105">
                  <div className={`${feature.color} w-12 h-12 rounded-lg flex items-center justify-center mb-4`}>
                    <IconComponent className="h-6 w-6 text-white" />
                  </div>
                  <h3 className="text-lg font-semibold text-gray-900 mb-2">
                    {feature.title}
                  </h3>
                  <p className="text-gray-600 text-sm">
                    {feature.description}
                  </p>
                </div>
              </Link>
            )
          })}
        </div>

        {/* لوحة الإحصائيات */}
        <div className="bg-white rounded-xl shadow-sm border p-6">
          <h2 className="text-xl font-bold text-gray-900 mb-6">
            نظرة عامة على النظام
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="text-center p-4 border rounded-lg">
              <BarChart3 className="h-8 w-8 text-blue-500 mx-auto mb-2" />
              <div className="text-2xl font-bold text-gray-900">98%</div>
              <div className="text-gray-600">دقة النماذج</div>
            </div>
            <div className="text-center p-4 border rounded-lg">
              <Video className="h-8 w-8 text-green-500 mx-auto mb-2" />
              <div className="text-2xl font-bold text-gray-900">1.2K</div>
              <div className="text-gray-600">فيديو محلل</div>
            </div>
            <div className="text-center p-4 border rounded-lg">
              <AudioLines className="h-8 w-8 text-purple-500 mx-auto mb-2" />
              <div className="text-2xl font-bold text-gray-900">850</div>
              <div className="text-gray-600">عينة صوتية</div>
            </div>
          </div>
        </div>
      </main>
    </div>
  )
}
