import {useEffect,type ReactNode} from 'react';
import {ArrowLeft,ArrowUpRight,ShieldCheck,FileText,Database} from 'lucide-react';
import {SiteFooter} from './SiteFooter';
import {serviceInfo,serviceLinks} from '../serviceInfo';

export type LegalPageKind='privacy'|'terms'|'sources';
export function legalPageFromPath(path:string):LegalPageKind|null {
  return serviceLinks.find(link=>link.href===path.replace(/\/+$/,''))?.kind||null;
}
type Section={id:string;title:string;content:ReactNode};
const contact=<a href={'mailto:'+serviceInfo.contact}>{serviceInfo.contact}</a>;
const privacy:Section[]=[
  {id:'purpose',title:'1. 어떤 정보를 왜 처리하나요?',content:<>
    <p>주까는 Google 로그인, 계정별 관심종목 저장과 서비스 운영에 필요한 정보를 처리합니다. 종목·시장 정보는 로그인하지 않고도 살펴볼 수 있으며, Google 비밀번호를 주까에 입력할 필요는 없습니다.</p>
    <dl className="legal-data-list">
      <div><dt>Google 로그인</dt><dd>계정 식별자, 이메일, 이름 및 Google에서 전달하는 프로필 정보<small>로그인 확인, 계정 구분 및 화면에 사용자 이름을 표시하는 데 사용합니다.</small></dd></div>
      <div><dt>관심종목</dt><dd>계정 식별자, 저장한 종목 코드, 저장 시각<small>로그인한 계정의 관심종목 목록을 저장하고 불러오는 데 사용합니다.</small></dd></div>
      <div><dt>최근 본 종목·설정</dt><dd>최근 조회한 종목, 관심종목 및 화면 설정<small>브라우저의 로컬 저장소에 남을 수 있으며 같은 기기의 이용 편의를 위해 사용합니다.</small></dd></div>
      <div><dt>접속·인증 정보</dt><dd>로그인 세션 및 인증 토큰. 호스팅·인증 서비스는 요청 처리 과정에서 IP 주소, 브라우저 정보, 접속 시각과 오류 기록을 처리할 수 있습니다.<small>로그인 유지, 서비스 제공 및 오류 대응에 필요합니다. 접속기록의 구체적인 보유기간은 운영 설정 확인이 필요합니다.</small></dd></div>
    </dl>
  </>},
  {id:'retention',title:'2. 보관과 삭제',content:<>
    <p>계정 정보와 서버에 저장한 관심종목은 계정·관심종목 삭제가 완료될 때까지 보관됩니다. 현재 화면에서 관심종목을 해제할 수 있으며, 계정 및 연결된 정보의 삭제 요청은 {contact}로 보내 주세요. 로그아웃만으로 계정이 삭제되지는 않습니다.</p>
    <p>최근 본 종목과 브라우저 저장 정보는 직접 사이트 데이터를 지우기 전까지 남을 수 있습니다. 공용 기기에서는 로그아웃 후 브라우저의 사이트 데이터도 삭제해 주세요.</p>
    <p>목적을 달성하거나 보관할 필요가 없어진 개인정보는 확인 후 삭제합니다. 법령에 따른 별도 보관이 필요한 경우에는 해당 근거와 기간에 따라 분리해 관리합니다. 서비스 제공업체의 백업·로그 삭제 주기는 해당 계약과 실제 설정을 확인해 반영할 예정입니다.</p>
  </>},
  {id:'providers',title:'3. 외부 서비스와 개인정보 처리',content:<>
    <p>주까는 아래 서비스를 이용합니다. 개인정보를 판매하기 위한 기능은 제공하지 않습니다. 외부 링크를 열면 해당 사이트의 개인정보처리방침이 적용됩니다.</p>
    <dl className="legal-data-list">
      <div><dt>Google</dt><dd>Google 계정 로그인과 기본 프로필 전달. 외부 글꼴·브랜드 이미지 요청 과정에서도 접속 정보가 처리될 수 있습니다.<small><a href="https://policies.google.com/privacy" target="_blank" rel="noreferrer">Google 개인정보처리방침</a></small></dd></div>
      <div><dt>Supabase</dt><dd>로그인 인증, 계정과 관심종목 데이터 저장. 저장 위치는 프로젝트 생성 시 선택한 리전과 서비스의 처리 구조에 따라 달라집니다.<small><a href="https://supabase.com/legal/privacy-resources/data-residency-and-transfers-faq" target="_blank" rel="noreferrer">Supabase 데이터 처리 위치 안내</a></small></dd></div>
      <div><dt>Vercel</dt><dd>웹사이트 호스팅, API 요청 처리 및 서비스 운영에 필요한 접속·오류 정보 처리.<small><a href="https://vercel.com/legal/privacy-notice" target="_blank" rel="noreferrer">Vercel 개인정보 안내</a></small></dd></div>
    </dl>
    <p>AI 분석에는 종목과 공개 뉴스·공시 등의 자료를 사용합니다. 기능에 따라 Google 또는 OpenAI의 API를 사용할 수 있습니다. 주간 이메일 기능은 현재 설정에 따라 이용이 제한될 수 있으며, 활성화 시 구독 이메일·관심종목과 발송 내역의 처리 및 제공업체를 별도로 안내합니다.</p>
  </>},
  {id:'overseas',title:'4. 처리 위치와 국외 이전 안내',content:<>
    <p>인증·호스팅 등의 외부 서비스는 해외에서 정보를 처리할 수 있습니다. 주까 프로젝트의 실제 저장 리전, 이전 국가·시점·방법, 수탁자 연락처와 보유기간은 운영 설정 및 계약을 확인한 뒤 확정해야 하는 항목입니다.</p>
    <p>현재 이 문서는 해당 운영 정보를 확인 중인 초안입니다. 위탁·국외 이전 사항을 확정하지 않은 상태를 완료된 개인정보 고지로 표시하지 않습니다.</p>
  </>},
  {id:'rights',title:'5. 정보 확인·정정·삭제 요청',content:<>
    <p>이용자는 본인의 개인정보에 대해 열람, 정정, 삭제 및 처리 정지를 요청할 수 있습니다. {contact}로 요청 내용과 회신받을 주소를 보내 주세요. 본인 확인에 필요한 최소한의 확인 후 처리하며, 별도 보관 근거가 있는 경우에는 그 이유를 안내합니다.</p>
    <p>Google 계정의 기본 정보 변경·앱 연결 해제는 Google 계정 설정에서 할 수 있습니다. 앱 연결 해제와 주까 서버의 계정 삭제는 별개이므로 저장 정보의 삭제를 원하면 함께 요청해 주세요.</p>
  </>},
  {id:'storage',title:'6. 쿠키·브라우저 저장소',content:<>
    <p>로그인 상태를 유지하기 위해 인증 서비스의 세션 정보를 브라우저에 저장합니다. 방문 기기의 최근 종목·설정에는 로컬 저장소를 사용합니다. 서비스 설정에 따라 로그인 세션 쿠키를 사용할 수 있습니다.</p>
    <p>브라우저의 사이트 데이터·쿠키 설정에서 삭제하거나 저장을 제한할 수 있습니다. 저장을 제한하면 로그인 유지와 최근 종목 등 일부 기능을 사용할 수 없을 수 있습니다.</p>
  </>},
  {id:'safety',title:'7. 보호 조치와 문의',content:<>
    <p>서비스 연결에는 HTTPS를 사용하고, 관심종목은 로그인한 계정의 데이터에 접근하도록 권한을 구분합니다. 인증 정보와 서버용 비밀 키를 구분해 관리하며, 확인된 오류와 접근 문제에 대응합니다.</p>
    <p>개인정보 문의 담당: {serviceInfo.operator}<br/>이메일: {contact}</p>
    <p>이 안내의 내용이 변경되면 이 페이지에서 변경 사항과 적용일을 안내합니다.</p>
  </>},
];
const terms:Section[]=[
  {id:'service',title:'1. 주까에서 제공하는 정보',content:<p>주까는 국내 주식의 시세, 기업·공시 정보, 뉴스와 자료 기반 분석을 정리하는 정보 서비스입니다. 로그인한 이용자는 관심종목 등 계정 기능을 사용할 수 있습니다. 제공되는 기능과 데이터 범위는 외부 공급자의 제공 상태에 따라 달라질 수 있습니다.</p>},
  {id:'investment',title:'2. 투자 정보의 이용',content:<>
    <p>시세와 수급은 표시된 기준일·단위의 자료이며, 지연·누락·정정이 있을 수 있습니다. AI 요약과 자동 해석은 공개 자료를 정리한 참고 정보로, 개인의 자산·투자 목표·위험 감수 수준을 반영한 맞춤 투자자문이 아닙니다.</p>
    <p>증권사의 평균 투자의견·목표주가와 주까의 자동 해석은 작성 주체와 기준이 서로 다릅니다. 실제 거래 전에는 공시, 거래소와 증권사 등 원문 자료 및 현재 거래 정보를 확인해 주세요. 특정 수익이나 미래 가격을 보장하지 않습니다.</p>
  </>},
  {id:'account',title:'3. 계정과 저장 정보',content:<p>본인의 계정으로 로그인하고 공용 기기에서는 로그아웃해 주세요. 외부 인증 서비스의 장애나 계정 상태에 따라 로그인 기능이 제한될 수 있습니다. 개인정보 및 계정 삭제 요청은 <a href="/privacy">개인정보처리방침</a>의 문의 절차를 따릅니다.</p>},
  {id:'use',title:'4. 이용 시 지켜야 할 사항',content:<p>서비스를 방해하는 과도한 요청, 타인 계정 접근, 접근 제한의 우회 및 자료의 권리를 침해하는 이용을 해서는 안 됩니다. 뉴스·공시·시세·리포트 등 외부 자료의 권리는 각 제공자에게 있으며, 주까에 표시된 자료를 재배포하거나 상업적으로 이용하기 전에는 원 제공자의 이용 조건을 확인해야 합니다.</p>},
  {id:'availability',title:'5. 서비스 변경과 책임',content:<p>점검, 외부 데이터·인증 서비스의 장애 또는 운영상 사유로 기능이 일시 중단되거나 변경될 수 있습니다. 필요한 변경은 서비스 내에서 안내합니다. 이 안내는 운영자의 고의·과실에 대한 법령상 책임이나 이용자에게 보장된 권리를 일괄 배제하는 내용으로 해석하지 않습니다.</p>},
  {id:'contact',title:'6. 문의와 변경 안내',content:<p>서비스 이용 관련 문의: {contact}<br/>약관 변경 시에는 변경 내용과 적용일을 이 페이지에 안내합니다. 현재 문서는 서비스 기능에 맞춰 작성한 운영 안내 초안입니다.</p>},
];
const sources:Section[]=[
  {id:'market',title:'시세·기업·공시',content:<div className="legal-source-grid">
    <Source href="https://stock.naver.com/domestic" title="네이버페이 증권">시장 지수, 종목 시세·차트, 투자자별 수급 및 증권사 컨센서스. 제공된 기준일과 장 상태를 함께 표시합니다.</Source>
    <Source href="https://finance.daum.net/" title="다음 금융">국내 시장 순위와 거래량·거래대금 등의 종목 목록.</Source>
    <Source href="https://comp.fnguide.com/" title="FnGuide 기업모니터">사업·제품별 매출 비중. 자료에 표시된 결산·집계 기간을 기준으로 제공합니다.</Source>
    <Source href="https://dart.fss.or.kr/" title="DART · OpenDART">기업 공시와 보고서 기반 재무 자료. 원문 보고서 링크에서 세부 수치를 확인할 수 있습니다.</Source>
    <Source href="https://kind.krx.co.kr/" title="KRX KIND">상장법인 및 업종·주요 사업 정보.</Source>
    <Source href="https://www.data.go.kr/data/15094808/openapi.do" title="금융위원회 · 공공데이터포털">공공 시세를 사용하는 환경에서의 국내 일봉·종가 자료. 제공 조건과 공공누리 제4유형 등 원 제공 페이지의 이용 조건을 따릅니다.</Source>
  </div>},
  {id:'news',title:'뉴스와 AI 해석',content:<>
    <p>뉴스 제목·발췌와 공개 게시글·공시는 각 카드에 연결된 원문 제공자의 자료입니다. 네이버 검색 등으로 수집한 링크와 출처를 함께 표시합니다. 기사와 리포트의 저작권은 원 제공자에게 있으며, 전체 내용은 원문에서 확인해 주세요.</p>
    <p>AI 요약과 종목 해석은 연결된 자료 및 계산된 수치를 바탕으로 작성합니다. 수급 판단은 선택한 거래일과 같은 날짜의 종가·거래량이 있는 경우 함께 비교합니다. 자료가 부족하면 확인되지 않은 값이나 예측 수치를 만들어 채우지 않습니다.</p>
  </>},
  {id:'reading',title:'기준일과 수치 읽기',content:<>
    <p>일봉·종가와 실시간 가격은 기준 시점이 다를 수 있습니다. 수급의 ‘주’는 금액이 아닌 순매수 수량이고, 매출 비중은 표시된 결산 기간의 비율입니다. 목표주가와 투자의견은 증권사 집계 자료이며 현재가나 확정된 미래 가격이 아닙니다.</p>
    <p>출처를 적었다는 이유만으로 원 자료의 무제한 재사용이 허용되는 것은 아닙니다. 자료 오류나 출처 문의는 {contact}로 알려 주세요.</p>
  </>},
];
function Source({href,title,children}:{href:string;title:string;children:ReactNode}) {
  return <a className="legal-source-card" href={href} target="_blank" rel="noreferrer"><strong>{title}<ArrowUpRight size={15} aria-hidden="true"/></strong><span>{children}</span></a>;
}
const pages={
  privacy:{title:'개인정보처리방침',description:'주까가 처리하는 정보와 이용자의 권리를 안내합니다.',Icon:ShieldCheck,sections:privacy},
  terms:{title:'이용약관',description:'주까를 이용할 때 알아두면 좋은 서비스 기준입니다.',Icon:FileText,sections:terms},
  sources:{title:'데이터 출처',description:'시세와 분석의 바탕이 된 자료를 확인하세요.',Icon:Database,sections:sources},
};
export function LegalPage({kind}:{kind:LegalPageKind}) {
  const page=pages[kind],Icon=page.Icon;
  useEffect(()=>{const old=document.title;document.title=page.title+' | 주까';return()=>{document.title=old;};},[page.title]);
  return <div className="legal-shell">
    <a className="skip-link" href="#legal-content">본문으로 건너뛰기</a>
    <header className="legal-header"><a className="legal-brand" href="/" aria-label="주까 홈"><img src="/brand/symbol.svg" width="34" height="34" alt=""/>주까.</a><a className="legal-back" href="/"><ArrowLeft size={15} aria-hidden="true"/>주까로 돌아가기</a></header>
    <main className="legal-main" id="legal-content">
      <div className="legal-page-heading"><span className="legal-eyebrow"><Icon size={15} aria-hidden="true"/>JUKKA · 서비스 안내</span><h1>{page.title}</h1><p>{page.description}</p><small>작성일 {serviceInfo.updated}</small></div>
      <nav className="legal-page-tabs" aria-label="서비스 안내 페이지">{serviceLinks.map(link=><a key={link.kind} href={link.href} aria-current={link.kind===kind?'page':undefined}>{link.label}</a>)}</nav>
      {kind==='privacy'&&<aside className="legal-draft" role="note"><strong>운영 정보 확인 중인 초안입니다.</strong><p>문의 주소는 반영했습니다. 실제 저장 리전·국외 이전 세부 사항·접속기록 보유기간은 운영 설정 확인 후 확정할 항목입니다.</p></aside>}
      <div className="legal-layout"><nav className="legal-toc" aria-label="문서 목차">{page.sections.map(section=><a key={section.id} href={'#'+section.id}>{section.title}</a>)}</nav><article className="legal-article">{page.sections.map(section=><section id={section.id} key={section.id}><h2>{section.title}</h2>{section.content}</section>)}</article></div>
    </main>
    <SiteFooter/>
  </div>;
}
