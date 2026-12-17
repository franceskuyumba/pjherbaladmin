
import WhatsAppContactButton from '@/components/WhatsAppContactButton';
import '../src/styles/whatsapp-contact.css';

export const metadata = {
  title: 'PJHerbal Clinic',
  description: 'E-commerce platform',
};

export default function RootLayout({ children }) {
  return (
    <html lang='en'>
      <body>
        {children}
        <WhatsAppContactButton />
      </body>
    </html>
  );
}

