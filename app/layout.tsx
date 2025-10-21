import './globals.css'
import ClientTime from "../components/ClientTime";

export const metadata = {
  title: 'نظام الذكاء الاصطناعي المتكامل',
  description: 'منصة متكاملة لتحليل الفيديو، الصوت، NLP والخرائط',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ar" dir="rtl">
      <body className="bg-gray-50">
        <ClientTime />
        {children}
      </body>
    </html>
  )
}