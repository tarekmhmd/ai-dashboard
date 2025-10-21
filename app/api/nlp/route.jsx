import { NextResponse } from 'next/server'

export async function POST(request) {
  try {
    const { text } = await request.json()

    // هنا تقدر تحط أي معالجة حقيقية، الآن mock
    const mockResponse = {
      sentiment: 'إيجابي',
      entities: ['الذكاء الاصطناعي', 'تحليل النصوص'],
      summary: 'النص يعبر عن رأي إيجابي حول تقنيات الذكاء الاصطناعي.'
    }

    await new Promise(r => setTimeout(r, 500)) // محاكاة تأخير

    return NextResponse.json(mockResponse)
  } catch (error) {
    return NextResponse.json({ error: 'فشل تحليل النص' }, { status: 500 })
  }
}
