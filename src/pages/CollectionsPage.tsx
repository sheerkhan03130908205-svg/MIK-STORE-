import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { ProductSection } from '../types/store';
import { ProductCard } from '../components/ProductCard';

export const CollectionsPage: React.FC = () => {
  const { t, products } = useStore();

  const groups: { id: ProductSection; title: string }[] = [
    { id: 'featured', title: t('sectionFeatured') },
    { id: 'bestseller', title: t('sectionBestSellers') },
    { id: 'new_arrival', title: t('sectionNewArrivals') },
    { id: 'trending', title: t('sectionTrending') },
    { id: 'recommended', title: t('sectionRecommended') },
    { id: 'special_offer', title: t('sectionSpecialOffers') },
  ];

  return (
    <div className="bg-[#F5F7F3] min-h-screen">
      <div className="bg-[#032C25] text-white py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <h1 className="font-display font-bold text-3xl sm:text-4xl">{t('navCollections')}</h1>
            <p className="text-sm text-white/75 mt-2">{t('categoriesSubheading')}</p>
          </div>
          <Link
            to="/shop"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#C7FF45] text-[#032C25] text-xs font-bold hover:bg-[#D8FF79]"
          >
            <span>{t('viewAllProducts')}</span>
            <ArrowRight className="w-4 h-4 rtl:rotate-180" />
          </Link>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 space-y-16">
        {groups.map((grp) => {
          const items = products.filter((p) => p.sections.includes(grp.id)).slice(0, 4);
          if (items.length === 0) return null;
          return (
            <section key={grp.id}>
              <div className="flex items-center justify-between mb-6">
                <h2 className="font-display font-bold text-2xl text-[#032C25]">{grp.title}</h2>
                <Link
                  to={`/shop?section=${grp.id}`}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#064438] hover:text-[#032C25]"
                >
                  <span>{t('viewAllProducts')}</span>
                  <ArrowRight className="w-3.5 h-3.5 rtl:rotate-180" />
                </Link>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
                {items.map((prod) => (
                  <ProductCard key={prod.id} product={prod} />
                ))}
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
};
