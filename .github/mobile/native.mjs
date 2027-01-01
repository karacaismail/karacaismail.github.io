import {unifySwiftPaths} from './swift-paths.mjs'
import {games} from './catalog.mjs'
import {execFileSync as run} from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'
for (const g of games){
 const cwd=path.resolve('apps/'+g.slug)
 fs.mkdirSync(cwd+'/www',{recursive:true})
 fs.writeFileSync(cwd+'/package.json',JSON.stringify({name:g.slug,private:true,dependencies:Object.fromEntries(Object.entries(JSON.parse(fs.readFileSync('package.json')).dependencies).filter(([k])=>k.startsWith('@capacitor/')))},null,2))
 fs.writeFileSync(cwd+'/capacitor.config.json',JSON.stringify({appId:g.id,appName:g.name,webDir:'www',server:{allowNavigation:[]},android:{allowMixedContent:false}},null,2))
 if(!fs.existsSync(cwd+'/www/index.html'))fs.writeFileSync(cwd+'/www/index.html','<!doctype html>')
 for(const platform of ['android','ios'])if(!fs.existsSync(cwd+'/'+platform))run(path.resolve('node_modules/.bin/cap'),['add',platform],{cwd,stdio:'inherit'})
}
unifySwiftPaths()
