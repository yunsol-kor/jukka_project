export function createHttpApp(routes){
  return async(req,res)=>{
    const url=new URL(req.url,'http://localhost');
    const handler=routes.get(url.pathname);
    res.status=code=>{res.statusCode=code;return res;};
    res.json=data=>{res.setHeader('Content-Type','application/json; charset=utf-8');res.end(JSON.stringify(data));return res;};
    res.send=body=>res.end(body);
    res.redirect=(status,location)=>{res.writeHead(status,{Location:location});res.end();};
    if(!handler)return res.status(404).json({error:'API not found'});
    req.query=Object.fromEntries(url.searchParams);
    try{
      if(req.method==='POST'){
        const chunks=[];let length=0;
        for await(const chunk of req){length+=Buffer.byteLength(chunk);if(length>12000)return res.status(413).json({error:'Request body too large'});chunks.push(chunk);}
        const body=Buffer.concat(chunks).toString('utf8');
        if(body){try{req.body=JSON.parse(body);}catch{return res.status(400).json({error:'Invalid JSON'});}}
      }
      await handler(req,res);
    }catch{if(!res.headersSent)res.status(500).json({error:'Internal server error'});else if(!res.writableEnded)res.end();}
  };
}
