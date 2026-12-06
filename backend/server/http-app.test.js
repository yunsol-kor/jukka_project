import {createServer} from 'node:http';
import {beforeEach,afterEach,it,expect} from 'vitest';
import {createHttpApp} from './http-app.js';
import health from '../api/health.js';
let server,origin;
beforeEach(async()=>{
  const routes=new Map([
    ['/api/health',health],
    ['/api/echo',(req,res)=>res.json({query:req.query,body:req.body||null})],
  ]);
  server=createServer(createHttpApp(routes));
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  origin='http://127.0.0.1:'+server.address().port;
});
afterEach(async()=>{await new Promise(resolve=>server.close(resolve));});
it('실제 HTTP 요청에서 API 경로·상태·메서드를 구분한다',async()=>{
  const response=await fetch(origin+'/api/health');
  expect(response.status).toBe(200);
  expect(await response.json()).toEqual({ok:true,service:'jukka-server'});
  expect((await fetch(origin+'/api/health',{method:'POST'})).status).toBe(405);
  expect((await fetch(origin+'/missing')).status).toBe(404);
});
it('프록시로 전달되는 쿼리와 JSON 본문을 기존 API 형식으로 제공한다',async()=>{
  const response=await fetch(origin+'/api/echo?code=005930&topic=financials',{method:'POST',body:JSON.stringify({subscribe:true})});
  expect(await response.json()).toEqual({query:{code:'005930',topic:'financials'},body:{subscribe:true}});
});
it('잘못된 JSON과 제한을 넘는 본문을 거절한다',async()=>{
  expect((await fetch(origin+'/api/echo',{method:'POST',body:'{wrong'})).status).toBe(400);
  expect((await fetch(origin+'/api/echo',{method:'POST',body:JSON.stringify({text:'가'.repeat(5000)})})).status).toBe(413);
});
