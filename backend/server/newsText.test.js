import {afterEach,expect,it,vi} from 'vitest';
import {newsText} from './newsText.js';
import {stockNews} from './domesticMarket.js';
import {marketHeadlines} from './marketHeadlines.js';
afterEach(()=>vi.unstubAllGlobals());
it('숫자·16진수·이중 HTML 엔티티와 공백을 정상 문자로 정리한다',()=>{
 expect(newsText('  &#039;삼성전자&#039; &amp; &quot;AI&quot; &#x27;수주&#x27;&nbsp;확대 ')).toBe('\'삼성전자\' & "AI" \'수주\' 확대');
 expect(newsText('&amp;#039;주가&amp;#039; &apos;반등&apos;')).toBe("'주가' '반등'");
 expect(newsText('한국 <b>반도체</b> <script>실행하지마</script> 실적')).toBe('한국 반도체 실적');
 expect(newsText(null)).toBe('');
});
it('기업 뉴스와 RSS 제목 모두 깨진 엔티티 없이 반환한다',async()=>{
 vi.stubGlobal('fetch',vi.fn(async url=>String(url).includes('/api/news/stock/')?Response.json([{items:[{title:'삼성전자 &#039;AI&#039; 수주',datetime:'202612022100',officeId:'001',articleId:'123'}]}]):new Response('<rss><channel><item><title><![CDATA[삼성전자 주가 &#039;반등&#039;]]></title><link>https://example.com/news</link><pubDate>Wed, 02 Dec 2026 21:00:00 +0900</pubDate></item></channel></rss>')));
 expect((await stockNews('005930'))[0].title).toBe("삼성전자 'AI' 수주");
 expect((await marketHeadlines()).rows[0].title).toBe("삼성전자 주가 '반등'");
});
