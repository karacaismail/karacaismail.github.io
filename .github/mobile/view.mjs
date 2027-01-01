import {execFileSync as exec} from 'node:child_process'
import {setTimeout as delay} from 'node:timers/promises'
import assert from 'node:assert/strict'
const [app,rotation]=process.argv.slice(2)
const pid=exec('adb',['shell','pidof',app],{encoding:'utf8'}).trim().split(' ')[0]
const port=exec('adb',['forward','tcp:0','localabstract:webview_devtools_remote_'+pid],{encoding:'utf8'}).trim()
try{
 for(let i=0;i<5;i++){
   try{
    const list=await (await fetch('http://127.0.0.1:'+port+'/json/list',{signal:AbortSignal.timeout(2000)})).json()
    const target=list.find(x=>x.webSocketDebuggerUrl)
    if(!target)throw Error('Missing local WebView '+JSON.stringify(list))
    const result=await new Promise((resolve,reject)=>{
     const ws=new WebSocket(target.webSocketDebuggerUrl)
     const timer=setTimeout(()=>{ws.close();reject(Error('WebView timeout'))},3000)
     ws.onerror=()=>{clearTimeout(timer);reject(Error('Debug connection failed'))}
     ws.onopen=()=>ws.send(JSON.stringify({id:1,method:'Runtime.evaluate',params:{returnByValue:true,expression:'[document.title,innerWidth,innerHeight,document.documentElement.scrollWidth,document.querySelectorAll("#board button").length]'}}))
     ws.onmessage=e=>{const message=JSON.parse(e.data);if(message.id===1){clearTimeout(timer);resolve(message.result.result.value);ws.close()}}
    })
    const [title,w,h,scrollWidth,buttons]=result
    assert.ok(buttons>0)
    assert.equal(w>h,rotation==='1')
    assert.ok(scrollWidth<=w+1)
    console.log('PASS',app,title,w,h,scrollWidth,buttons)
    break
   }catch(error){if(i===4)throw error;await delay(400)}
 }
}finally{exec('adb',['forward','--remove','tcp:'+port])}
