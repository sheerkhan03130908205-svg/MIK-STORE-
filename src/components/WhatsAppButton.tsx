import React from 'react';
import { motion } from 'motion/react';
import { useStore } from '../context/StoreContext';

export const WhatsAppButton: React.FC = () => {
  const { t, storeSettings } = useStore();
  const waNumber = (storeSettings.whatsappNumber || '923185333007').replace(/\D/g, '') || '923185333007';
  const whatsappUrl = `https://wa.me/${waNumber}?text=Hello%20MIK%20Store%2C%20I%20need%20help%20with%20my%20order.`;

  return (
    <motion.a
      href={whatsappUrl}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={`${t('whatsappLabel')} +${waNumber}`}
      initial={{ opacity: 0, scale: 0.88, y: 14 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      whileHover={{ scale: 1.04 }}
      whileTap={{ scale: 0.96 }}
      transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
      className="fixed bottom-4 end-4 z-40 h-12 px-3.5 sm:px-4 rounded-full bg-[#25D366] text-[#032C25] border border-white/40 shadow-xl flex items-center gap-2 font-display font-bold text-xs whitespace-nowrap hover:bg-[#2EE070] transition-colors"
    >
      <svg
        viewBox="0 0 24 24"
        className="w-5 h-5 shrink-0 fill-current text-[#032C25]"
        aria-hidden="true"
      >
        <path d="M12.03 2C6.5 2 2 6.48 2 12c0 1.77.47 3.5 1.35 5.02L2 22l5.12-1.33A9.97 9.97 0 0 0 12.03 22C17.55 22 22 17.52 22 12S17.55 2 12.03 2Zm5.83 14.12c-.25.7-1.43 1.34-1.99 1.42-.51.08-1.15.11-1.86-.12-.43-.14-.98-.32-1.69-.63-2.97-1.28-4.9-4.29-5.05-4.49-.15-.2-1.21-1.61-1.21-3.07 0-1.46.77-2.18 1.04-2.48.27-.3.6-.37.8-.37h.57c.18 0 .43-.07.67.51.25.6.85 2.07.92 2.22.07.15.12.33.02.53-.1.2-.15.33-.3.5-.15.17-.31.38-.44.51-.15.15-.3.31-.13.61.17.3.76 1.25 1.63 2.02 1.12 1 2.06 1.31 2.36 1.46.3.15.47.12.65-.07.18-.2.75-.87.95-1.17.2-.3.4-.25.67-.15.27.1 1.74.82 2.04.97.3.15.5.22.57.34.08.13.08.73-.17 1.43Z" />
      </svg>
      <span className="hidden sm:inline">{t('whatsappLabel')}</span>
    </motion.a>
  );
};
