import { NextResponse } from 'next/server'

export async function POST(request) {
  try {
    const { text } = await request.json()

    // معالجة وهمية، استبدلها بالـ ML model الحقيقي لاحقًا
    const mockResponse = {
      sentiment: 'إيجابي',
      entities: ['الذكاء الاصطناعي', 'تحليل النصوص'],
      summary: 'النص يعبر عن رأي إيجابي حول تقنيات الذكاء الاصطناعي.'
    }

    // محاكاة تأخير
    await new Promise(r => setTimeout(r, 500))

    return NextResponse.json(mockResponse)
  } catch (error) {
    return NextResponse.json({ error: 'فشل تحليل النص' }, { status: 500 })
  }
}
