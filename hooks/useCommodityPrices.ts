import { useState, useEffect, useCallback } from 'react';
import type { CommodityPrice } from '../types';

// Simulating a more realistic data structure from a government API (e.g., AGMARKNET)
// Prices are per quintal (100 kg)
const officialMarketData: Record<string, { market: string; min: number; max: number; modal: number }> = {
    Rice: { market: 'Lakkavaram Regional Market', min: 2100, max: 2250, modal: 2180 },
    Wheat: { market: 'Tanuku Wholesale Market', min: 2250, max: 2400, modal: 2320 },
    Cotton: { market: 'Eluru Cotton Exchange', min: 6900, max: 7200, modal: 7050 },
    Sugarcane: { market: 'Bhimavaram Sugar Complex', min: 310, max: 325, modal: 318 },
    Maize: { market: 'Jangareddygudem Market', min: 2050, max: 2150, modal: 2110 },
    Soybean: { market: 'Tadepalligudem AgriMarket', min: 4500, max: 4750, modal: 4650 },
    Turmeric: { market: 'Guntur Mirchi Yard', min: 6400, max: 6800, modal: 6600 },
    Chili: { market: 'Guntur Mirchi Yard', min: 14500, max: 16000, modal: 15200 },
};

const cropNames = Object.keys(officialMarketData);

export const useCommodityPrices = () => {
    const [selectedCrop, setSelectedCrop] = useState<string>(cropNames[0]);
    const [priceData, setPriceData] = useState<CommodityPrice | null>(null);
    const [isLoading, setIsLoading] = useState(true);

    const fetchPrice = useCallback(async (crop: string) => {
        setIsLoading(true);
        // Simulate a real async API call to a government portal
        await new Promise(resolve => setTimeout(resolve, 600));

        const baseData = officialMarketData[crop];
        if (baseData) {
            // Simulate minor daily fluctuations for realism
            const fluctuation = 1 + (Math.random() - 0.5) * 0.05; // +/- 2.5%
            const newModalPrice = parseFloat((baseData.modal * fluctuation).toFixed(2));
            
            setPriceData({
                cropName: crop,
                market: baseData.market,
                modalPrice: newModalPrice,
                minPrice: parseFloat((baseData.min * fluctuation * 0.98).toFixed(2)), // Widen the range slightly
                maxPrice: parseFloat((baseData.max * fluctuation * 1.02).toFixed(2)),
                lastUpdated: new Date().toISOString(),
            });
        }
        setIsLoading(false);
    }, []);

    // Initial fetch
    useEffect(() => {
        fetchPrice(selectedCrop);
    }, [selectedCrop, fetchPrice]);

    // Set up an interval for automatic refresh, simulating live data feed
    useEffect(() => {
        const intervalId = setInterval(() => {
            fetchPrice(selectedCrop);
        }, 60000); // Refresh every minute for a more "live" feel

        return () => clearInterval(intervalId);
    }, [selectedCrop, fetchPrice]);

    return {
        selectedCrop,
        setSelectedCrop,
        priceData,
        isLoading,
        availableCrops: cropNames,
        fetchPrice,
    };
};