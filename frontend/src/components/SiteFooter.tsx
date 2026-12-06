import {serviceInfo,serviceLinks} from '../serviceInfo';

export function SiteFooter() {
  return <footer className="site-footer" aria-label="서비스 안내">
    <div className="site-footer-inner">
      <div className="site-footer-brand"><a href="/" aria-label="주까 홈"><img src="/brand/symbol.svg" width="23" height="23" alt=""/><strong>주까.</strong></a><span>© {new Date().getFullYear()} JUKKA</span></div>
      <p className="site-footer-sources">데이터: 네이버페이 증권 · 다음 금융 · FnGuide · DART</p>
      <nav className="site-footer-links" aria-label="서비스 정책">
        {serviceLinks.map(link=><a className={link.kind==='privacy'?'is-privacy':undefined} key={link.href} href={link.href}>{link.label}</a>)}
        <a href={'mailto:'+serviceInfo.contact}>문의하기</a>
      </nav>
      <p className="site-footer-note">시세·분석은 참고 정보이며, 자료의 기준일과 원문을 함께 확인해 주세요.</p>
    </div>
  </footer>;
}
