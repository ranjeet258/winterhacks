import {readFileSync,writeFileSync,readdirSync,existsSync} from 'node:fs'
const lock=JSON.parse(readFileSync('package-lock.json','utf8'))
const notices=new Map()
for(const [path,pkg] of Object.entries(lock.packages)){
 if(!path||pkg.dev||!existsSync(path))continue
 const name=path.split('node_modules/').pop()
 const files=readdirSync(path).filter(n=>/^(licen[cs]e|notice|ofl)(\.(txt|md))?$/i.test(n))
 const body=files.map(n=>readFileSync(path+'/'+n,'utf8').trim()).join('\n\n')||'License: '+pkg.license+'\nhttps://www.npmjs.com/package/'+name+'/v/'+pkg.version
 const entry=name+' '+pkg.version
 if(!notices.has(body))notices.set(body,[])
 notices.get(body).push(entry)
}
writeFileSync('public/THIRD_PARTY.txt','Raahat · Runtime packages and notices\n\n'+[...notices.entries()].map(([body,pkgs])=>pkgs.join(', ')+'\n\n'+body).join('\n\n-----\n\n')+'\n')
