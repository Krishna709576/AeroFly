import React from 'react';
import { Card, CardHeader, CardContent } from '../../components/Card';
import { useCommodityPrices } from '../../hooks/useCommodityPrices';
import { useLocalization } from '../../i18n/LanguageProvider';
import { LeafIcon, LoaderIcon, RupeeIcon, ClockIcon, RefreshIcon, TrendingUpIcon, TrendingDownIcon, WarehouseIcon } from '../../components/icons';

const formatFullDateTime = (isoString: string | null, locale: string) => {
    if (!isoString) return '';
    return new Date(isoString).toLocaleString(locale, {
        day: 'numeric',
        month: 'short',
        hour: 'numeric',
        minute: '2-digit',
        hour12: true,
    });
};


export const CommodityPrices: React.FC = () => {
    const { selectedCrop, setSelectedCrop, priceData, isLoading, availableCrops, fetchPrice } = useCommodityPrices();
    const { t, language } = useLocalization();
    const locale = language === 'te' ? 'te-IN' : 'en-IN';

    return (
        <Card>
            <CardHeader className="flex justify-between items-center">
                <div className="flex items-center space-x-2">
                    <LeafIcon className="w-6 h-6 text-primary" />
                    <h3 className="font-bold text-textPrimary">{t('commodityPricesTitle')}</h3>
                </div>
                <select
                    value={selectedCrop}
                    onChange={(e) => setSelectedCrop(e.target.value)}
                    className="bg-surface border border-gray-300 text-textPrimary text-sm rounded-lg focus:ring-primary focus:border-primary block p-2"
                    aria-label={t('selectCrop')}
                >
                    {availableCrops.map(crop => (
                        <option key={crop} value={crop}>{t(crop)}</option>
                    ))}
                </select>
            </CardHeader>
            <CardContent>
                {isLoading && !priceData ? (
                    <div className="flex items-center justify-center h-40 text-gray-500">
                        <LoaderIcon className="w-8 h-8 animate-spin mr-2" />
                        <span>{t('fetchingMarketData')}</span>
                    </div>
                ) : priceData ? (
                    <div className="animate-fade-in space-y-4">
                        <div className="text-center">
                             <p className="text-sm text-textSecondary flex items-center justify-center mb-1">
                                <WarehouseIcon className="w-4 h-4 mr-1.5"/> {priceData.market}
                            </p>
                            <p className="text-sm font-semibold text-textPrimary mb-1">{t('modalPrice')}</p>
                            <div className="flex items-baseline justify-center">
                                <RupeeIcon className="w-8 h-8 text-textPrimary self-center mr-1" />
                                <p className="text-5xl font-bold text-textPrimary">
                                    {priceData.modalPrice.toLocaleString('en-IN')}
                                </p>
                                <p className="text-lg text-textSecondary ml-2 self-baseline">/ Quintal</p>
                            </div>
                        </div>

                        <div className="grid grid-cols-2 gap-2 text-center text-sm">
                            <div className="p-2 bg-red-50 rounded-lg">
                                <p className="text-xs text-red-700 font-semibold flex items-center justify-center">
                                    <TrendingDownIcon className="w-4 h-4 mr-1"/> {t('minPrice')}
                                </p>
                                <p className="font-bold text-red-900 mt-1">₹{priceData.minPrice.toLocaleString('en-IN')}</p>
                            </div>
                             <div className="p-2 bg-green-50 rounded-lg">
                                <p className="text-xs text-green-700 font-semibold flex items-center justify-center">
                                    <TrendingUpIcon className="w-4 h-4 mr-1"/> {t('maxPrice')}
                                </p>
                                <p className="font-bold text-green-900 mt-1">₹{priceData.maxPrice.toLocaleString('en-IN')}</p>
                            </div>
                        </div>
                        
                        <div className="flex items-center justify-center text-xs text-textSecondary mt-3">
                            <ClockIcon className="w-4 h-4 mr-1.5"/>
                            <span>
                                {t('lastUpdated')} {formatFullDateTime(priceData.lastUpdated, locale)}
                            </span>
                            <button
                                onClick={() => fetchPrice(selectedCrop)}
                                disabled={isLoading}
                                className="ml-2 p-1 rounded-full hover:bg-gray-100 disabled:cursor-not-allowed group"
                                aria-label={t('refreshPrice')}
                                title={t('refreshPrice')}
                            >
                                <RefreshIcon className={`w-4 h-4 text-gray-500 group-hover:text-primary transition-colors ${isLoading ? 'animate-spin' : ''}`} />
                            </button>
                        </div>
                    </div>
                ) : (
                     <p className="text-center text-gray-500 h-40 flex items-center justify-center">{t('dataNotAvailable')}</p>
                )}
            </CardContent>
        </Card>
    );
};