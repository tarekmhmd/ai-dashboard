import { NextResponse } from 'next/server'

export async function POST(request) {
  try {
    const formData = await request.formData()
    const videoFile = formData.get('video')
    const videoURL = formData.get('video_url')
    const modelType = formData.get('model_type') || 'yolov8n'
    const confidence = parseFloat(formData.get('confidence')) || 0.5

    console.log('📥 استقبال طلب معالجة فيديو:', {
      hasFile: !!videoFile,
      hasURL: !!videoURL,
      modelType,
      confidence
    })

    // محاكاة معالجة الفيديو
    await new Promise(resolve => setTimeout(resolve, 3000))

    const mockResults = {
      status: 'success',
      total_detections: 8,
      average_confidence: 0.87,
      processing_time: 3.2,
      model_used: modelType,
      detections: [
        { class: 'person', confidence: 0.95, bbox: [100, 150, 80, 200] },
        { class: 'person', confidence: 0.89, bbox: [300, 200, 75, 180] },
        { class: 'car', confidence: 0.92, bbox: [450, 250, 120, 80] },
        { class: 'car', confidence: 0.78, bbox: [600, 300, 110, 75] },
        { class: 'traffic light', confidence: 0.85, bbox: [400, 100, 30, 60] },
        { class: 'phone', confidence: 0.67, bbox: [200, 180, 25, 40] },
        { class: 'laptop', confidence: 0.91, bbox: [350, 220, 60, 40] },
        { class: 'chair', confidence: 0.73, bbox: [500, 350, 50, 70] }
      ]
    }

    return NextResponse.json(mockResults)

  } catch (error) {
    console.error('❌ خطأ في معالجة الفيديو:', error)
    return NextResponse.json(
      { error: 'فشل في معالجة الفيديو: ' + error.message },
      { status: 500 }
    )
  }
}

// دعم طريقة GET لاختبار API
export async function GET() {
  return NextResponse.json({
    message: '🚀 نظام تحليل الفيديو جاهز للعمل!',
    version: '1.0.0',
    endpoints: {
      process: '/api/video/process - معالجة الفيديو',
      status: '/api/video/status - حالة النظام'
    }
  })
}
