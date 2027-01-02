import fs from 'node:fs'
import path from 'node:path'
import {games} from './catalog.mjs'
// Capacitor rewrites shared plugin manifests for the last application it syncs.
// SwiftPM needs one location for a local package with the same identity.
export function unifySwiftPaths(){
 const modules=path.resolve('node_modules')
 const target=path.join(modules,'capacitor-ios')
 if(!fs.existsSync(target))fs.symlinkSync('@capacitor/ios',target,'dir')
 if(fs.realpathSync(target)!==fs.realpathSync(path.join(modules,'@capacitor/ios')))throw Error('Unexpected capacitor-ios location')
 const manifests=['app','haptics','filesystem','share'].map(name=>path.join(modules,'@capacitor',name,'Package.swift'))
 for(const {slug} of games)manifests.push(path.resolve('apps',slug,'ios/App/CapApp-SPM/Package.swift'))
 for(const file of manifests){
  if(!fs.existsSync(file))continue
  const rel=path.relative(path.dirname(file),target).split(path.sep).join('/')
  const before=fs.readFileSync(file,'utf8')
  const after=before
   .replace('.package(url: "https://github.com/ionic-team/capacitor.git", from: "9.0.0")','.package(name: "capacitor-ios", path: "'+rel+'")')
   .replaceAll('package: "capacitor"','package: "capacitor-ios"')
   .replace(/(\.package\(name: "capacitor-ios", path: ")[^"]+(")/g,'$1'+rel+'$2')
  if(!after.includes('path: "'+rel+'"'))throw Error('Unsupported local Swift manifest: '+file)
  if(before!==after)fs.writeFileSync(file,after)
 }
}
