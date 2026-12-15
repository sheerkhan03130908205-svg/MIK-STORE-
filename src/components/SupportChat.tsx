import React, { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { MessageCircle, Send, X } from 'lucide-react';
import { useStore } from '../context/StoreContext';

interface ChatMessage {
  id: string;
  sender: 'bot' | 'user';
  text: string;
}

export const SupportChat: React.FC = () => {
  const { language, t, products, categories, storeSettings } = useStore();
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome',
      sender: 'bot',
      text: t('chatWelcome'),
    },
  ]);

  const replyFor = (msg: string): string => {
    const q = msg.toLowerCase();
    const waDigits = (storeSettings.whatsappNumber || '923185333007').replace(/\D/g, '');
    if (q.includes('coupon') || q.includes('discount') || q.includes('کوپن') || q.includes('رعایت')) {
      return language === 'ur'
        ? 'آپ کارٹ میں پرومو کوڈ MIK10 (10% رعایت)، EID15 (15% رعایت) یا WELCOME500 (500 روپے رعایت) استعمال کر سکتے ہیں۔'
        : 'You can apply promo codes MIK10 (10% off), EID15 (15% off), or WELCOME500 (PKR 500 off) inside the Shopping Cart.';
    }
    if (q.includes('ship') || q.includes('deliver') || q.includes('ترسیل') || q.includes('ڈلیوری')) {
      return language === 'ur'
        ? `${storeSettings.freeShippingThreshold.toLocaleString('en-PK')} روپے سے اوپر کے آرڈرز پر شپنگ مفت ہے؛ دیگر آرڈرز پر ${storeSettings.flatShippingFee.toLocaleString('en-PK')} روپے فلیٹ شپنگ لاگو ہوتی ہے۔`
        : `Orders over PKR ${storeSettings.freeShippingThreshold.toLocaleString('en-PK')} qualify for free nationwide shipping; otherwise a flat PKR ${storeSettings.flatShippingFee.toLocaleString('en-PK')} delivery fee applies.`;
    }
    if (q.includes('cod') || q.includes('pay') || q.includes('card') || q.includes('ادائیگی')) {
      return language === 'ur'
        ? 'چیک آؤٹ پر کیش آن ڈیلیوری (COD) اور آن لائن کارڈ ادائیگی کے آپشنز دستیاب ہیں۔'
        : 'Checkout supports Cash on Delivery (COD) nationwide across Pakistan as well as Online Card Payment.';
    }
    if (q.includes('whatsapp') || q.includes('help') || q.includes('رابطہ')) {
      return language === 'ur'
        ? `فوری مدد کے لیے آپ اسکرین پر موجود واٹس ایپ بٹن (+${waDigits}) کے ذریعے براہ راست رابطہ کر سکتے ہیں۔`
        : `You can reach our team directly using the floating WhatsApp button (+${waDigits}) on any page.`;
    }
    return language === 'ur'
      ? `شکریہ! آپ شاپ صفحے پر ${products.length} مصنوعات اور تمام ${categories.length} اقسام دیکھ سکتے ہیں۔ مزید مدد کے لیے واٹس ایپ پر رابطہ کریں۔`
      : `Thanks for reaching out to ${storeSettings.storeName}! Explore ${products.length} curated products across ${categories.length} categories, or message us on WhatsApp for order assistance.`;
  };

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim()) return;
    const userText = input.trim();
    setInput('');
    const userMsg: ChatMessage = { id: `u-${Date.now()}`, sender: 'user', text: userText };
    const botMsg: ChatMessage = { id: `b-${Date.now() + 1}`, sender: 'bot', text: replyFor(userText) };
    setMessages((prev) => [...prev, userMsg, botMsg]);
  };

  return (
    <div className="fixed bottom-20 end-4 z-40">
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 12, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.96 }}
            transition={{ duration: 0.18 }}
            className="mb-3 w-80 sm:w-96 bg-white rounded-2xl border border-[#032C25]/15 shadow-2xl overflow-hidden flex flex-col"
          >
            <div className="px-4 py-3.5 bg-[#032C25] text-white flex items-center justify-between">
              <div>
                <div className="font-display font-bold text-sm">{t('chatTitle')}</div>
                <div className="text-[11px] text-[#C7FF45]">{t('chatSubtitle')}</div>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close chat"
                className="w-8 h-8 rounded-lg flex items-center justify-center hover:bg-white/10"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-4 space-y-3 max-h-72 overflow-y-auto bg-[#F5F7F3]">
              {messages.map((m) => (
                <div
                  key={m.id}
                  className={`flex ${m.sender === 'user' ? 'justify-end' : 'justify-start'}`}
                >
                  <div
                    className={`max-w-[82%] px-3.5 py-2.5 rounded-2xl text-xs leading-relaxed ${
                      m.sender === 'user'
                        ? 'bg-[#032C25] text-white'
                        : 'bg-white text-[#032C25] border border-[#032C25]/10'
                    }`}
                  >
                    {m.text}
                  </div>
                </div>
              ))}
            </div>

            <form onSubmit={handleSend} className="p-3 bg-white border-t border-[#032C25]/10 flex gap-2">
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder={t('chatPlaceholder')}
                className="flex-1 h-10 px-3 rounded-xl bg-[#F5F7F3] text-xs text-[#032C25] focus:outline-none focus:ring-1 focus:ring-[#032C25]"
              />
              <button
                type="submit"
                aria-label={t('chatSend')}
                className="w-10 h-10 rounded-xl bg-[#C7FF45] text-[#032C25] flex items-center justify-center hover:bg-[#D8FF79] transition-colors"
              >
                <Send className="w-4 h-4" />
              </button>
            </form>
          </motion.div>
        )}
      </AnimatePresence>

      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-label={t('chatTitle')}
        className="w-12 h-12 rounded-full bg-[#032C25] text-[#C7FF45] border border-[#C7FF45]/40 shadow-xl flex items-center justify-center hover:scale-105 transition-transform"
      >
        {open ? <X className="w-5 h-5" /> : <MessageCircle className="w-5 h-5" />}
      </button>
    </div>
  );
};
