import { ArrowUpRight } from 'lucide-react';

export function QuoteSourceLink({ code, mic }: { code: string; mic?: string }) {
  const suffix = mic === 'XKRX' ? '.KS' : mic === 'XKOS' ? '.KQ' : mic ? null : '';
  if (suffix === null || (mic && !/^[0-9][0-9A-Z]{5}$/.test(code))) return null;

  return <a className="quote-source-link" href={`https://finance.yahoo.com/quote/${encodeURIComponent(code + suffix)}/`}
    target="_blank" rel="noopener noreferrer">
    Yahoo Finance 시세 보기 <ArrowUpRight size={14} aria-hidden="true" />
  </a>;
}
