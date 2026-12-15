import React, { useState } from 'react';
import { ChevronDown, Mail, MapPin, Phone, Send } from 'lucide-react';
import { useStore } from '../context/StoreContext';

export const AboutPage: React.FC = () => {
  const { language, storeSettings, products, categories } = useStore();
  const isUr = language === 'ur';

  return (
    <div className="bg-[#F5F7F3] min-h-screen pb-20">
      <div className="bg-[#032C25] text-white py-14">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 space-y-3">
          <h1 className="font-display font-bold text-3xl sm:text-4xl">
            {isUr ? `${storeSettings.storeName} کے بارے میں` : `About ${storeSettings.storeName}`}
          </h1>
          <p className="text-base text-white/80 leading-relaxed">
            {isUr
              ? 'پاکستان کے لیے ایک جدید، بااعتماد اور ملٹی کیٹیگری آن لائن شاپنگ پلیٹ فارم۔'
              : 'A modern, curated multi-category e-commerce marketplace designed for discerning shoppers across Pakistan.'}
          </p>
        </div>
      </div>

      <div className="max-w-4xl mx-auto px-4 sm:px-6 py-12 space-y-6">
        <div className="bg-white rounded-3xl p-8 border border-[#032C25]/10 space-y-4">
          <h2 className="font-display font-bold text-xl text-[#032C25]">
            {isUr ? 'ہمارا وژن اور معیار' : 'Our Craft & Curation'}
          </h2>
          <p className="text-sm text-[#4E635E] leading-relaxed">
            {isUr
              ? `${storeSettings.storeName} کا مقصد الیکٹرانکس، ملبوسات، اسکن کیئر، گھریلو مصنوعات اور روزمرہ کی ضروریات کو ایک ہی صاف ستھرے، دو لسانی (انگریزی اور اردو) تجربے میں پیش کرنا ہے۔`
              : `${storeSettings.storeName} brings together ${categories.length} essential lifestyle departments and ${products.length} curated products—from precision audio and mobile devices to tailored apparel, skincare, and kitchen instruments—inside a unified, bilingual English and Urdu store.`}
          </p>
          <p className="text-sm text-[#4E635E] leading-relaxed">
            {isUr
              ? 'ہم پورے پاکستان میں تیز ترسیل، کیش آن ڈیلیوری اور فوری واٹس ایپ کسٹمر سپورٹ فراہم کرتے ہیں۔'
              : 'Every order is verified in real time with live inventory tracking, nationwide Cash on Delivery across Pakistan, and responsive WhatsApp customer support.'}
          </p>
        </div>
      </div>
    </div>
  );
};

export const ContactPage: React.FC = () => {
  const { language, storeSettings, showToast } = useStore();
  const isUr = language === 'ur';
  const [submitted, setSubmitted] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');

  const waDigits = (storeSettings.whatsappNumber || '923185333007').replace(/\D/g, '') || '923185333007';
  const waHref = `https://wa.me/${waDigits}?text=${encodeURIComponent(
    `Hello ${storeSettings.storeName}, I need assistance with my order.`
  )}`;

  return (
    <div className="bg-[#F5F7F3] min-h-screen pb-20">
      <div className="bg-[#032C25] text-white py-14">
        <div className="max-w-5xl mx-auto px-4 sm:px-6">
          <h1 className="font-display font-bold text-3xl sm:text-4xl">
            {isUr ? 'ہم سے رابطہ کریں' : 'Contact Us'}
          </h1>
          <p className="text-sm text-white/75 mt-2">
            {isUr ? 'کسٹمر سپورٹ اور آرڈر معاونت پورٹل۔' : 'Customer support and order assistance portal.'}
          </p>
        </div>
      </div>

      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-12 grid grid-cols-1 md:grid-cols-12 gap-8">
        <div className="md:col-span-5 space-y-4">
          <div className="bg-white rounded-3xl p-6 border border-[#032C25]/10 space-y-4 text-sm">
            <div className="flex items-start gap-3">
              <MapPin className="w-5 h-5 text-[#064438] shrink-0" />
              <div>
                <div className="font-bold text-[#032C25]">{isUr ? 'مرکزی پتہ' : 'Store Location'}</div>
                <div className="text-[#4E635E] text-xs mt-0.5">Gulberg III, Lahore, Punjab, Pakistan</div>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <Phone className="w-5 h-5 text-[#064438] shrink-0" />
              <div>
                <div className="font-bold text-[#032C25]">{isUr ? 'واٹس ایپ / فون' : 'WhatsApp / Phone'}</div>
                <a
                  href={waHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[#064438] hover:underline text-xs mt-0.5 tabular-nums inline-block font-semibold"
                >
                  +{waDigits}
                </a>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <Mail className="w-5 h-5 text-[#064438] shrink-0" />
              <div>
                <div className="font-bold text-[#032C25]">{isUr ? 'ای میل' : 'Email'}</div>
                <a
                  href={`mailto:${storeSettings.supportEmail || 'support@mikstore.pk'}`}
                  className="text-[#064438] hover:underline text-xs mt-0.5 inline-block"
                >
                  {storeSettings.supportEmail || 'support@mikstore.pk'}
                </a>
              </div>
            </div>
          </div>
        </div>

        <div className="md:col-span-7 bg-white rounded-3xl p-6 sm:p-8 border border-[#032C25]/10">
          {submitted ? (
            <div className="py-8 text-center space-y-4">
              <h2 className="font-display font-bold text-xl text-[#032C25]">
                {isUr ? 'پیغام موصول ہو گیا' : 'Inquiry Received'}
              </h2>
              <p className="text-sm text-[#4E635E]">
                {isUr
                  ? 'شکریہ! ہماری سپورٹ ٹیم جلد آپ سے رابطہ کرے گی۔ فوری جواب کے لیے واٹس ایپ پر بھی پیغام بھیج سکتے ہیں۔'
                  : 'Thank you for contacting MIK STORE. Our support team will respond shortly, or message us directly on WhatsApp for instant help.'}
              </p>
              <div className="flex flex-wrap justify-center gap-3 pt-2">
                <a
                  href={`https://wa.me/${waDigits}?text=${encodeURIComponent(
                    `Hello ${storeSettings.storeName}, my name is ${name} (${email}). ${message}`
                  )}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-5 py-2.5 rounded-xl bg-[#25D366] text-[#032C25] font-bold text-xs"
                >
                  {isUr ? 'واٹس ایپ پر بھیجیں' : 'Send via WhatsApp'}
                </a>
                <button
                  type="button"
                  onClick={() => {
                    setSubmitted(false);
                    setName('');
                    setEmail('');
                    setMessage('');
                  }}
                  className="px-5 py-2.5 rounded-xl border border-[#032C25]/15 text-xs font-semibold text-[#032C25]"
                >
                  {isUr ? 'نیا پیغام لکھیں' : 'Send Another Message'}
                </button>
              </div>
            </div>
          ) : (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                setSubmitted(true);
                showToast(isUr ? 'آپ کا پیغام محفوظ کر لیا گیا ہے۔' : 'Your inquiry has been submitted.');
              }}
              className="space-y-4"
            >
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder={isUr ? 'آپ کا نام' : 'Your Name'}
                className="w-full h-11 px-4 rounded-xl bg-[#F5F7F3] border border-[#032C25]/15 text-sm"
              />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder={isUr ? 'ای میل ایڈریس' : 'Email Address'}
                className="w-full h-11 px-4 rounded-xl bg-[#F5F7F3] border border-[#032C25]/15 text-sm"
              />
              <textarea
                rows={4}
                required
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder={isUr ? 'آپ کا پیغام' : 'How can we help?'}
                className="w-full p-4 rounded-xl bg-[#F5F7F3] border border-[#032C25]/15 text-sm"
              />
              <button
                type="submit"
                className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#C7FF45] text-[#032C25] font-display font-bold text-sm hover:bg-[#D8FF79]"
              >
                <Send className="w-4 h-4" />
                <span>{isUr ? 'پیغام بھیجیں' : 'Send Message'}</span>
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};

export const FaqPage: React.FC = () => {
  const { language, storeSettings } = useStore();
  const isUr = language === 'ur';
  const [openIdx, setOpenIdx] = useState<number | null>(0);

  const items = [
    {
      q: isUr ? 'میں آرڈر کیسے اور کن طریقوں سے دے سکتا ہوں؟' : 'What payment and ordering options are available?',
      a: isUr
        ? 'آپ پورے پاکستان میں کیش آن ڈیلیوری (COD) یا آن لائن کارڈ کے ذریعے آرڈر کر سکتے ہیں، یا واٹس ایپ آرڈر بٹن استعمال کر سکتے ہیں۔'
        : 'You can place orders anywhere in Pakistan using Cash on Delivery (COD), Online Card checkout, or direct WhatsApp Order.',
    },
    {
      q: isUr ? 'شپنگ چارجز اور مفت ڈیلیوری کی حد کیا ہے؟' : 'What are the shipping charges and free delivery threshold?',
      a: isUr
        ? `${storeSettings.freeShippingThreshold.toLocaleString('en-PK')} روپے یا اس سے زائد کے آرڈرز پر ترسیل بالکل مفت ہے، جبکہ اس سے کم آرڈرز پر ${storeSettings.flatShippingFee.toLocaleString('en-PK')} روپے فلیٹ فیس ہے۔`
        : `Orders of PKR ${storeSettings.freeShippingThreshold.toLocaleString('en-PK')} or more qualify for free shipping; orders below this threshold have a flat PKR ${storeSettings.flatShippingFee.toLocaleString('en-PK')} delivery fee.`,
    },
    {
      q: isUr ? 'میں کون سے پرومو کوڈز استعمال کر سکتا ہوں؟' : 'Which promo codes are currently active?',
      a: isUr
        ? 'آپ کارٹ میں MIK10 (10% رعایت)، EID15 (15% رعایت) یا WELCOME500 (500 روپے رعایت) استعمال کر سکتے ہیں۔'
        : 'You can apply MIK10 (10% off), EID15 (15% off), or WELCOME500 (PKR 500 off) directly in your Shopping Cart.',
    },
    {
      q: isUr ? 'کیا میں زبان انگریزی سے اردو میں بدل سکتا ہوں؟' : 'How does English / Urdu switching work?',
      a: isUr
        ? 'اوپر نیویگیشن بار میں زبان کے بٹن پر کلک کریں؛ پورا لے آؤٹ دائیں سے بائیں (RTL) ہو جاتا ہے۔'
        : 'Click the EN / اردو toggle in the header. Every menu, label, and page switches cleanly between LTR English and RTL Urdu.',
    },
  ];

  return (
    <div className="bg-[#F5F7F3] min-h-screen pb-20">
      <div className="bg-[#032C25] text-white py-12">
        <div className="max-w-3xl mx-auto px-4 sm:px-6">
          <h1 className="font-display font-bold text-3xl">{isUr ? 'عمومی سوالات' : 'Frequently Asked Questions'}</h1>
        </div>
      </div>
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-10 space-y-3">
        {items.map((item, idx) => (
          <div key={item.q} className="bg-white rounded-2xl border border-[#032C25]/10 overflow-hidden">
            <button
              type="button"
              onClick={() => setOpenIdx(openIdx === idx ? null : idx)}
              className="w-full p-5 text-start flex items-center justify-between gap-4 font-display font-bold text-sm text-[#032C25]"
            >
              <span>{item.q}</span>
              <ChevronDown className={`w-4 h-4 transition-transform ${openIdx === idx ? 'rotate-180' : ''}`} />
            </button>
            {openIdx === idx && <div className="px-5 pb-5 text-sm text-[#4E635E] leading-relaxed">{item.a}</div>}
          </div>
        ))}
      </div>
    </div>
  );
};

export const PolicyPage: React.FC<{ kind: 'privacy' | 'terms' | 'returns' | 'shipping' }> = ({ kind }) => {
  const { language, storeSettings } = useStore();
  const isUr = language === 'ur';

  const titles = {
    privacy: isUr ? 'رازداری کی پالیسی' : 'Privacy Policy',
    terms: isUr ? 'شرائط و ضوابط' : 'Terms & Conditions',
    returns: isUr ? 'واپسی اور تبدیلی کی پالیسی' : 'Return & Exchange Policy',
    shipping: isUr ? 'ترسیل کی معلومات' : 'Shipping Information',
  };

  const bodies = {
    privacy: isUr
      ? `${storeSettings.storeName} آپ کی ذاتی معلومات، آرڈر کی تفصیلات اور پتہ صرف آرڈر کی ترسیل اور کسٹمر سپورٹ کے لیے محفوظ رکھتا ہے۔ ہم آپ کا ڈیٹا کسی تیسرے فریق کو فروخت نہیں کرتے۔`
      : `${storeSettings.storeName} securely processes your name, contact number, and shipping address solely to fulfill orders, provide live parcel tracking, and assist you via customer support.`,
    terms: isUr
      ? 'تمام قیمتیں پاکستانی روپے (PKR) میں درج ہیں۔ آرڈر کی تصدیق اسٹاک کی دستیابی اور فون یا واٹس ایپ تصدیق سے مشروط ہے۔'
      : 'All listed prices are in Pakistani Rupees (PKR). Order fulfillment is subject to live inventory availability and delivery address verification across Pakistan.',
    returns: isUr
      ? 'پارسل موصول ہونے کے 7 دن کے اندر غیر استعمال شدہ اور اصل پیکنگ میں موجود مصنوعات تبدیل یا واپس کی جا سکتی ہیں۔ مدد کے لیے واٹس ایپ پر رابطہ کریں۔'
      : 'Eligible unused items in original packaging may be exchanged or returned within 7 days of delivery. Contact our WhatsApp support team with your order number to initiate a return.',
    shipping: isUr
      ? `${storeSettings.freeShippingThreshold.toLocaleString('en-PK')} روپے یا اس سے زائد کے آرڈرز پر شپنگ مفت ہے؛ اس سے کم آرڈرز پر ${storeSettings.flatShippingFee.toLocaleString('en-PK')} روپے فلیٹ ڈیلیوری چارجز لاگو ہوتے ہیں۔`
      : `Free nationwide delivery is available on orders of PKR ${storeSettings.freeShippingThreshold.toLocaleString('en-PK')} or more. Orders below this amount carry a flat PKR ${storeSettings.flatShippingFee.toLocaleString('en-PK')} shipping charge across Pakistan.`,
  };

  return (
    <div className="bg-[#F5F7F3] min-h-screen pb-20">
      <div className="bg-[#032C25] text-white py-12">
        <div className="max-w-3xl mx-auto px-4 sm:px-6">
          <h1 className="font-display font-bold text-3xl">{titles[kind]}</h1>
        </div>
      </div>
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-10">
        <div className="bg-white rounded-3xl p-8 border border-[#032C25]/10 text-sm text-[#4E635E] leading-relaxed space-y-4">
          <p>{bodies[kind]}</p>
        </div>
      </div>
    </div>
  );
};
