import subscription from '../api/subscription.js';
import { handleStocks } from '../api/stocks.js';
import overseas from '../api/overseas.js';
import account from '../api/account.js';
import market from '../api/market.js';
import weekly from '../api/weekly.js';
import { loadEnv } from 'vite';
export function localApi() {
  function attachApi(server, host) {
    const env = loadEnv(server.config.mode, server.config.envDir, '');
    for (const [key,value] of Object.entries(env)) process.env[key] ??= value;
    const localStocks = (req, res) => {
      const local = ['localhost', '127.0.0.1', '::1'].includes(host);
      return handleStocks(req, res, local ? process.env.DATA_GO_KR_SERVICE_KEY : undefined);
    };
    const routes = new Map([['/api/stocks',localStocks],['/api/overseas',overseas],['/api/account',account],['/api/market',market],['/api/weekly',weekly],['/api/subscription',subscription]]);
    server.middlewares.use(async (req,res,next)=>{
      const url = new URL(req.url,'http://localhost');
      const handler = routes.get(url.pathname);
      if (!handler) return next();
      req.query = Object.fromEntries(url.searchParams);
      res.send = body => {res.end(body);};
      res.status = status => {res.statusCode=status;return res;};
      res.json = data => {res.setHeader('Content-Type','application/json');res.end(JSON.stringify(data));};
      res.redirect = (status,location) => {res.writeHead(status,{Location:location});res.end();};
      try {
        if (req.method === 'POST') {
          let body = '';
          for await (const chunk of req) {
            body += chunk;
            if (body.length>12000) return res.status(413).end();
          }
          if(body) req.body = JSON.parse(body);
        }
        await handler(req,res);
      } catch {if(!res.headersSent)res.status(400);res.end();}
    });
  }

  return {
    name: 'jukka-local-api',
    configureServer(server) { attachApi(server, server.config.server.host); },
    configurePreviewServer(server) { attachApi(server, server.config.preview.host); },
  };
}
