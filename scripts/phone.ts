import { createServer } from 'node:http'
import { readFileSync, readdirSync } from 'node:fs'
import { randomBytes } from 'node:crypto'
import { extname } from 'node:path'
import QRCode from 'qrcode'
import { handler } from '../api/service'
import type { Room } from '../api/drive'
import { networkInterfaces } from 'node:os'

const ip = networkInterfaces()['Wi-Fi']?.find(i => i.family === 'IPv4')?.address
if (!ip) throw new Error('Connect this PC to Wi-Fi first.')
const room = randomBytes(12).toString('hex')
const url = 'http://' + ip + ':5190/?demo=' + room
const types: Record<string, string> = {
  '.html':'text/html', '.js':'text/javascript', '.svg':'image/svg+xml',
  '.css':'text/css', '.woff2':'font/woff2', '.txt':'text/plain'
}
const files = new Map<string, Buffer>()
for (const path of readdirSync('dist', { recursive:true,encoding:'utf8' })) {
  if(types[extname(path)])files.set('/'+path.replaceAll('\\','/'),readFileSync('dist/'+path))
}
let board: Room | undefined
const api=handler({
  async read(){return structuredClone(board)},
  async save(b,previous){
    if ((board?.rev||0)!==previous)return false
    board=structuredClone(b)
    return true
  }
})
await QRCode.toFile('.raahat/phone.png',url,{width:340,margin:3})
createServer(async(req,res)=>{
  try{
    const u=new URL(req.url||'/','http://localhost')
    res.setHeader('Cache-Control','no-store')
    res.setHeader('Referrer-Policy','strict-origin-when-cross-origin')
    if (u.searchParams.get('demo')===room)res.setHeader('Set-Cookie','demo='+room+'; HttpOnly; SameSite=Strict; Path=/; Max-Age=3600')
    else if(!req.headers.cookie?.split('; ').includes('demo='+room)){
      res.writeHead(403);res.end('Scan the current Raahat QR code to open the phone demo.');return
    }
    if(u.pathname==='/api/board'){
      let body=''
      for await(const chunk of req){body+=chunk;if(body.length>16000){res.writeHead(413);res.end();return}}
      const result=await api({method:req.method||'GET',path:u.pathname,key:req.headers.authorization||'',body,demo:room})
      res.writeHead(result.status,{'content-type':'application/json'});res.end(JSON.stringify(result.data));return
    }
    const file=u.pathname==='/'?'/index.html':u.pathname
    if(!files.has(file)){res.writeHead(404);res.end();return}
    res.writeHead(200,{'content-type':types[extname(file)]});res.end(files.get(file))
  }catch{res.writeHead(400);res.end()}
}).listen(5190,ip,()=>console.log(url))
setTimeout(()=>process.exit(0),3600000)
