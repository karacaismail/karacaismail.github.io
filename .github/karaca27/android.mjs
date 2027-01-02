import fs from 'node:fs'
import sharp from 'sharp'
import {games} from './catalog.mjs'
const s=process.argv[2],g=games.slice(12).find(i=>i.slug===s)
if(!g)throw Error(s)
const src='apps/'+s+'/ios/App/App', dest='android/app/src/main'
fs.cpSync('template','android',{recursive:true})
fs.cpSync(src+'/public',dest+'/assets/public',{recursive:true})
for (const name of ['cordova.js','cordova_plugins.js']) fs.writeFileSync(dest+'/assets/public/'+name,'')
const id='io.github.karacaismail.'+s.replaceAll('-','')
for(const part of ['../../build.gradle','assets/capacitor.config.json','res/values/strings.xml',...fs.readdirSync(dest,{recursive:true}).filter(x=>x.endsWith('.java'))]){
 const file=dest+'/'+part
 const original=fs.readFileSync(file,'utf8')
 fs.writeFileSync(file,original.replaceAll('io.github.karacaismail.kenardan',id).replaceAll('Kenardan',g.name))
}
for(const part of fs.readdirSync(dest+'/res',{recursive:true})){
 if(!/(^|\/)(ic_launcher[^/]*|splash)\.png$/.test(part))continue
 const target=dest+'/res/'+part,{width,height}=await sharp(target).metadata()
 await sharp(src+'/Assets.xcassets/AppIcon.appiconset/AppIcon-512@2x.png').resize(width,height,{fit:part.endsWith('splash.png')?'contain':'cover',background:'#f3ebdd'}).png().toFile(target)
}
