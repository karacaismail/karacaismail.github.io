import {unifySwiftPaths} from './swift-paths.mjs'
import {games} from './catalog.mjs'
import {art,colors} from './website/art.mjs'
import {execFileSync as run} from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'
import sharp from 'sharp'
fs.mkdirSync('packages',{recursive:true})
for (const [i,g] of games.entries()){
 if(process.argv[2]&&process.argv[2]!==g.slug)continue
 const cwd=path.resolve('apps/'+g.slug),a=cwd+'/android/app/src/main',ios=cwd+'/ios/App/App/Assets.xcassets'
 if(!fs.existsSync(cwd+'/www/brand.svg'))throw Error('Run npm run build first')
 const img=(n,inset=0,trans=false)=>sharp(Buffer.from(art(i).replace('viewBox="0 0 200 180"',`width="${n}" height="${n}" viewBox="${-inset} ${-10-inset} ${200+2*inset} ${200+2*inset}">${trans?'':'<rect x="-500" y="-500" width="1200" height="1200" fill="'+colors[i]+'"/>'}<g`).replace('</svg>','</g></svg>'))).png()
 await img(1024).removeAlpha().toFile(ios+'/AppIcon.appiconset/AppIcon-512@2x.png')
 for(const f of fs.readdirSync(ios+'/Splash.imageset'))if(f.endsWith('.png'))await img(1024,260).toFile(ios+'/Splash.imageset/'+f)
 for(const dir of fs.readdirSync(a+'/res')){
 const p=a+'/res/'+dir+'/'
 if(fs.existsSync(p+'splash.png'))await img(1024,260).toFile(p+'splash.png')
 if(!fs.existsSync(p+'ic_launcher.png'))continue
 const {width}=await sharp(p+'ic_launcher.png').metadata()
 for(const f of ['ic_launcher','ic_launcher_round'])await img(width).toFile(p+f+'.png')
 await img(width*2.25,44,true).toFile(p+'ic_launcher_foreground.png')
 }
 fs.writeFileSync(a+'/res/values/ic_launcher_background.xml','<resources><color name="ic_launcher_background">'+colors[i]+'</color></resources>')
 fs.writeFileSync(a+'/java/'+g.id.replaceAll('.','/')+'/MainActivity.java',fs.readFileSync('MainActivity.java.in','utf8').replace('APP_PACKAGE',g.id))
 fs.mkdirSync(a+'/res/font',{recursive:true});fs.copyFileSync('fonts/outfit.ttf',a+'/res/font/outfit.ttf')
 const manifest=a+'/AndroidManifest.xml'
 let xml=fs.readFileSync(manifest,'utf8').replace('android:allowBackup="true"','android:allowBackup="false"')
 for(const permission of ['VIBRATE','INTERNET'])if(!xml.includes('android.permission.'+permission+'"'))xml=xml.replace('</manifest>','    <uses-permission android:name="android.permission.'+permission+'" />\n</manifest>')
 fs.writeFileSync(manifest,xml)
 run(path.resolve('node_modules/.bin/cap'),['sync'],{cwd,stdio:'inherit'})
 if(process.env.SYNC_ONLY)continue
 run('./gradlew',['assembleDebug','bundleRelease','--max-workers=4','--build-cache',...(process.env.OFFLINE?['--offline']:[])],{cwd:cwd+'/android',stdio:'inherit'})
 for(const [from,to] of [['apk/debug/app-debug.apk','-debug.apk'],['bundle/release/app-release.aab','-unsigned.aab']])fs.copyFileSync(cwd+'/android/app/build/outputs/'+from,'packages/'+g.slug+to)
 console.log('READY',g.slug)
}
unifySwiftPaths()
