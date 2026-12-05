import {expect,it} from 'vitest';
import {parseMarketCommunity} from './marketCommunitySignals.js';
const post={id:'123',itemCode:'399720',discussionType:'domesticStock',title:'신규 수주 관련 소문 확인됐나요?',contentSwReplaced:'공시를 확인하고 싶습니다.',writtenAt:new Date().toISOString(),isCleanbotPassed:true};
it('공개 피드에서 실제 국내 종목과 날짜가 확인된 게시글만 의견으로 반환한다',()=>{const result=parseMarketCommunity({posts:[post,{...post,id:'124',itemCode:'BTC'},{...post,id:'125',writtenAt:'2099-01-01'},{...post,id:'126',isCleanbotPassed:false},{...post,id:'127',title:'무료추천 리딩방 수익보장',contentSwReplaced:''},{...post,id:'128',writtenAt:''}]});expect(result).toHaveLength(1);expect(result[0]).toMatchObject({type:'community',stockCode:'399720',verification:'미확인 의견'});expect(result[0]).not.toHaveProperty('writer');});
it('복제 게시글을 여러 독립 근거처럼 중복 집계하지 않는다',()=>{expect(parseMarketCommunity({posts:[post,{...post,id:'124'}]})).toHaveLength(1);expect(()=>parseMarketCommunity({error:'unavailable'})).toThrow();});
