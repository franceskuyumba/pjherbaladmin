import { SPECIALIST_WHATSAPP_URL, SPECIALIST_WHATSAPP_NUMBER } from '@/lib/contact';

export default function WhatsAppContactButton() {
  return (
    <a
      href={SPECIALIST_WHATSAPP_URL}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={`Contact PJ Herbal specialist on WhatsApp at +${SPECIALIST_WHATSAPP_NUMBER}`}
      title="Contact customer care on WhatsApp"
      className="whatsapp-contact-button"
    >
      <svg
        aria-hidden="true"
        viewBox="0 0 32 32"
        className="whatsapp-contact-icon"
        fill="currentColor"
      >
        <path d="M16.04 3C8.88 3 3.06 8.82 3.06 15.98c0 2.29.6 4.52 1.74 6.5L3 29l6.69-1.75a12.92 12.92 0 0 0 6.35 1.66h.01c7.16 0 12.98-5.82 12.98-12.98 0-3.47-1.35-6.73-3.8-9.18A12.9 12.9 0 0 0 16.04 3Zm.01 23.72h-.01c-1.95 0-3.86-.53-5.53-1.53l-.4-.24-3.97 1.04 1.06-3.87-.26-.4a10.75 10.75 0 0 1-1.65-5.74c0-5.94 4.83-10.77 10.77-10.77 2.88 0 5.58 1.12 7.61 3.16a10.7 10.7 0 0 1 3.16 7.62c0 5.94-4.83 10.77-10.78 10.77Zm5.91-8.06c-.32-.16-1.88-.93-2.17-1.03-.29-.11-.5-.16-.71.16-.21.32-.82 1.03-1 1.24-.19.21-.37.24-.69.08-.32-.16-1.34-.49-2.55-1.57-.94-.84-1.57-1.88-1.76-2.2-.18-.32-.02-.49.14-.65.14-.14.32-.37.48-.56.16-.18.21-.32.32-.53.1-.22.05-.4-.03-.56-.08-.16-.71-1.72-.97-2.36-.26-.62-.52-.54-.71-.55h-.61c-.21 0-.55.08-.84.4-.29.32-1.1 1.08-1.1 2.64s1.13 3.06 1.29 3.27c.16.21 2.22 3.39 5.38 4.75.75.32 1.34.52 1.8.66.76.24 1.46.21 2.01.13.61-.09 1.88-.77 2.14-1.51.26-.74.26-1.37.18-1.51-.08-.13-.29-.21-.61-.37Z" />
      </svg>
    </a>
  );
}
