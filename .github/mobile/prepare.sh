set -eu
mkdir -p ../../evidence
npm ci --no-audit --no-fund
node native.mjs
node --input-type=module <<'JS'
import fs from 'node:fs'
import {games} from './catalog.mjs'
for(const g of games){
 fs.cpSync('../../'+g.slug+'/play','apps/'+g.slug+'/www',{recursive:true})
 fs.appendFileSync('ids.txt',g.slug+' '+g.id+'\n')
}
JS
SYNC_ONLY=1 node mobile.mjs
