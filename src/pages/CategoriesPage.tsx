import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { ProductVisual } from '../components/ProductVisual';

export const CategoriesPage: React.FC = () => {
  const { language, t, categories, products } = useStore();

  return (
    <div className="bg-[#F5F7F3] min-h-screen">
      <div className="bg-[#032C25] text-white py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <h1 className="font-display font-bold text-3xl sm:text-4xl">{t('categoriesHeading')}</h1>
          <p className="text-sm text-white/75 mt-2 max-w-2xl">{t('categoriesSubheading')}</p>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
        {categories.map((cat) => {
          const count = products.filter((p) => p.categorySlug === cat.slug).length;
          return (
            <Link
              key={cat.slug}
              to={`/shop?category=${cat.slug}`}
              className="group bg-white rounded-2xl border border-[#032C25]/10 overflow-hidden hover:-translate-y-0.5 hover:shadow-lg transition-all duration-200 flex flex-col"
            >
              <div className="aspect-[4/3] bg-[#F5F7F3] overflow-hidden">
                <ProductVisual
                  image={cat.image}
                  svgKind={cat.svgKind}
                  accentHex="#064438"
                  alt={language === 'ur' ? cat.nameUr : cat.name}
                />
              </div>
              <div className="p-5 flex-1 flex flex-col justify-between gap-3">
                <div>
                  <div className="text-xs text-[#4E635E] tabular-nums">
                    {count} {t('productsCountLabel')}
                  </div>
                  <h2 className="font-display font-bold text-xl text-[#032C25] mt-1">
                    {language === 'ur' ? cat.nameUr : cat.name}
                  </h2>
                  <p className="text-sm text-[#4E635E] mt-1">
                    {language === 'ur' ? cat.taglineUr : cat.tagline}
                  </p>
                </div>
                <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#064438] group-hover:text-[#032C25]">
                  <span>{t('shopNowLink')}</span>
                  <ArrowRight className="w-3.5 h-3.5 rtl:rotate-180" />
                </span>
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
};
