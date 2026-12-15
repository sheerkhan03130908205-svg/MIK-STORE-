import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Check, Mail, MapPin, MessageCircle, Phone, Send, ShieldCheck, Truck } from 'lucide-react';
import { useStore } from '../context/StoreContext';

export const Footer: React.FC = () => {
  const { language, t, categories, storeSettings, updateUser, showToast } = useStore();
  const [email, setEmail] = useState('');
  const [subscribed, setSubscribed] = useState(false);

  const waClean = (storeSettings.whatsappNumber || '923185333007').replace(/\D/g, '');
  const waHref = `https://wa.me/${waClean}?text=Hello%20MIK%20Store%2C%20I%20need%20help%20with%20my%20order.`;

  const handleSubscribe = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;
    try {
      await updateUser({ newsletterSubscribed: true });
    } catch {
      // Guest subscription confirmation
    }
    setSubscribed(true);
    setEmail('');
    showToast(t('footerSubscribed'));
  };

  return (
    <footer className="bg-[#032C25] text-white border-t border-white/10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-14 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-10">
        {/* Brand Column */}
        <div className="space-y-4">
          <Link to="/" className="inline-flex items-center gap-2.5">
            <span className="w-8 h-8 rounded-lg bg-[#C7FF45] text-[#032C25] font-display font-extrabold text-sm flex items-center justify-center">
              M
            </span>
            <span className="font-display font-bold text-xl tracking-tight">
              {storeSettings.storeName || t('brandName')}
            </span>
          </Link>
          <p className="text-sm text-white/75 leading-relaxed">{t('footerDesc')}</p>
          <div className="space-y-1.5 text-xs text-white/70">
            <div className="flex items-center gap-2">
              <MapPin className="w-3.5 h-3.5 text-[#C7FF45]" />
              <span>{language === 'ur' ? 'گلبرگ III، لاہور، پاکستان' : 'Gulberg III, Lahore, Pakistan'}</span>
            </div>
            <div className="flex items-center gap-2">
              <Phone className="w-3.5 h-3.5 text-[#C7FF45]" />
              <a
                href={waHref}
                target="_blank"
                rel="noopener noreferrer"
                className="tabular-nums hover:text-[#C7FF45] transition-colors"
              >
                +{waClean} (WhatsApp)
              </a>
            </div>
            <div className="flex items-center gap-2">
              <Mail className="w-3.5 h-3.5 text-[#C7FF45]" />
              <a
                href={`mailto:${storeSettings.supportEmail || 'support@mikstore.pk'}`}
                className="hover:text-[#C7FF45] transition-colors"
              >
                {storeSettings.supportEmail || 'support@mikstore.pk'}
              </a>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2 pt-1">
            <a
              href={waHref}
              target="_blank"
              rel="noopener noreferrer"
              className="px-3 py-1.5 rounded-lg bg-[#25D366] text-[#032C25] text-xs font-bold inline-flex items-center gap-1.5 hover:bg-[#2EE070] transition-colors"
            >
              <MessageCircle className="w-3.5 h-3.5" />
              <span>WhatsApp</span>
            </a>
            <Link
              to="/account?tab=tracking"
              className="px-3 py-1.5 rounded-lg border border-white/15 text-xs font-semibold text-white/85 inline-flex items-center gap-1.5 hover:border-[#C7FF45] hover:text-[#C7FF45] transition-colors"
            >
              <Truck className="w-3.5 h-3.5" />
              <span>{t('trackOrder')}</span>
            </Link>
          </div>
        </div>

        {/* Quick Links */}
        <div>
          <h3 className="font-display font-semibold text-sm text-[#C7FF45] mb-4">{t('footerQuickLinks')}</h3>
          <ul className="space-y-2.5 text-sm text-white/80">
            <li><Link to="/" className="hover:text-[#C7FF45] transition-colors">{t('navHome')}</Link></li>
            <li><Link to="/shop" className="hover:text-[#C7FF45] transition-colors">{t('navShop')}</Link></li>
            <li><Link to="/categories" className="hover:text-[#C7FF45] transition-colors">{t('navCategories')}</Link></li>
            <li><Link to="/collections" className="hover:text-[#C7FF45] transition-colors">{t('navCollections')}</Link></li>
            <li><Link to="/about" className="hover:text-[#C7FF45] transition-colors">{t('navAbout')}</Link></li>
            <li><Link to="/contact" className="hover:text-[#C7FF45] transition-colors">{t('navContact')}</Link></li>
          </ul>
        </div>

        {/* Customer Support & Admin Portal */}
        <div>
          <h3 className="font-display font-semibold text-sm text-[#C7FF45] mb-4">{t('footerSupport')}</h3>
          <ul className="space-y-2.5 text-sm text-white/80">
            <li><Link to="/account" className="hover:text-[#C7FF45] transition-colors">{t('accountTitle')}</Link></li>
            <li><Link to="/faq" className="hover:text-[#C7FF45] transition-colors">{language === 'ur' ? 'عمومی سوالات' : 'FAQ'}</Link></li>
            <li><Link to="/shipping" className="hover:text-[#C7FF45] transition-colors">{language === 'ur' ? 'ترسیل کی معلومات' : 'Shipping Information'}</Link></li>
            <li><Link to="/returns" className="hover:text-[#C7FF45] transition-colors">{language === 'ur' ? 'واپسی اور تبدیلی' : 'Return & Exchange Policy'}</Link></li>
            <li><Link to="/privacy" className="hover:text-[#C7FF45] transition-colors">{language === 'ur' ? 'رازداری کی پالیسی' : 'Privacy Policy'}</Link></li>
            <li><Link to="/terms" className="hover:text-[#C7FF45] transition-colors">{language === 'ur' ? 'شرائط و ضوابط' : 'Terms & Conditions'}</Link></li>
            <li className="pt-1">
              <Link
                to="/admin"
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#C7FF45] hover:underline"
              >
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>{language === 'ur' ? 'ایڈمن ڈیش بورڈ' : 'Admin Dashboard'}</span>
              </Link>
            </li>
          </ul>
        </div>

        {/* Newsletter & Top Categories */}
        <div className="space-y-5">
          <div>
            <h3 className="font-display font-semibold text-sm text-[#C7FF45] mb-2">{t('footerNewsletterTitle')}</h3>
            <p className="text-xs text-white/75 mb-3 leading-relaxed">{t('footerNewsletterDesc')}</p>
            <form onSubmit={handleSubscribe} className="flex gap-2">
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                placeholder={t('footerNewsletterPlaceholder')}
                className="flex-1 min-w-0 h-10 px-3 rounded-xl bg-[#064438] border border-white/15 text-xs text-white placeholder:text-white/55 focus:outline-none focus:border-[#C7FF45]"
              />
              <button
                type="submit"
                aria-label={t('footerSubscribe')}
                className="h-10 px-3.5 rounded-xl bg-[#C7FF45] text-[#032C25] font-semibold text-xs inline-flex items-center gap-1 hover:bg-[#D8FF79] transition-colors shrink-0"
              >
                {subscribed ? <Check className="w-4 h-4" /> : <Send className="w-3.5 h-3.5" />}
              </button>
            </form>
          </div>

          <div>
            <div className="text-xs font-semibold text-white/70 mb-2">{t('footerCategories')}</div>
            <div className="flex flex-wrap gap-x-3 gap-y-1.5 text-xs text-white/75">
              {categories.slice(0, 6).map((c) => (
                <Link key={c.slug} to={`/shop?category=${c.slug}`} className="hover:text-[#C7FF45]">
                  {language === 'ur' ? c.nameUr : c.name}
                </Link>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Bar */}
      <div className="border-t border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-5 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-white/65">
          <div>© {new Date().getFullYear()} {storeSettings.storeName || 'MIK STORE'}.</div>
          <div className="flex flex-wrap items-center gap-2 text-[11px]">
            <span>{language === 'ur' ? 'ادائیگی کے طریقے:' : 'Checkout Options:'}</span>
            {storeSettings.codEnabled && (
              <span className="px-2 py-0.5 rounded bg-[#064438] text-white/90">Cash on Delivery</span>
            )}
            {storeSettings.cardGatewayEnabled && (
              <span className="px-2 py-0.5 rounded bg-[#064438] text-white/90">Online Card (VISA / MC)</span>
            )}
          </div>
        </div>
      </div>
    </footer>
  );
};
