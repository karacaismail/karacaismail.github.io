import {games} from './catalog.mjs'
import fs from 'node:fs'
import {execFileSync as run} from 'node:child_process'
import path from 'node:path'
const dir='apps/batch/android'
fs.mkdirSync(dir,{recursive:true})
for(const f of ['build.gradle','variables.gradle','gradle.properties','capacitor.settings.gradle'])fs.copyFileSync('apps/'+games[0].slug+'/android/'+f,dir+'/'+f)
fs.writeFileSync(dir+'/settings.gradle',"apply from: 'capacitor.settings.gradle'\n"+games.map(({slug})=>"include ':"+slug+"'\nproject(':"+slug+"').projectDir = file('../../"+slug+"/android/app')").join('\n'))
run(path.resolve('apps/'+games[0].slug+'/android/gradlew'),['assembleDebug','--parallel','--max-workers=5','--build-cache','-Dorg.gradle.jvmargs=-Xmx6g -XX:ActiveProcessorCount=6',...(process.env.OFFLINE?['--offline']:[])],{cwd:dir,stdio:'inherit'})
