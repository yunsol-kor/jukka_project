import { useEffect, useState } from 'react';
import type { PriceBar } from './priceData';

export type PriceSource = 'data-go-kr' | 'twelve-data';
export const priceSourceName = (source: PriceSource) => source === 'data-go-kr' ? '금융위원회' : 'Twelve Data';
export const PUBLIC_PRICE_DATASET = 'https://www.data.go.kr/data/15094808/openapi.do';
export const PUBLIC_PRICE_LICENSE = 'https://www.kogl.or.kr/info/licenseType4.do';

export function useMarketPrices(code: string, mic: string) {
  const symbol = code + ':' + mic;
  const [result, setResult] = useState<{ symbol: string; series: { bars: PriceBar[]; source: PriceSource } | null }>();
  useEffect(() => {
    if (!/^[0-9][0-9A-Z]{5}$/.test(code)) return;
    const controller = new AbortController();
    const query = new URLSearchParams({ code, mic });
    fetch('/api/stocks?' + query, { signal: controller.signal })
      .then(async response => {
        if (!response.ok) throw new Error();
        const data = await response.json();
        if (!Array.isArray(data.bars) || !data.bars.length) throw new Error();
        if (!controller.signal.aborted) setResult({ symbol, series: { bars: data.bars, source: data.source === 'data-go-kr' ? 'data-go-kr' : 'twelve-data' } });
      })
      .catch(() => {
        if (!controller.signal.aborted) setResult({ symbol, series: null });
      });
    return () => controller.abort();
  }, [code, mic, symbol]);
  return result?.symbol === symbol ? result.series : undefined;
}
