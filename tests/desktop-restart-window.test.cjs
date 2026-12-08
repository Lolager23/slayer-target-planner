const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),{spawnSync}=require('node:child_process');

test('a hidden Windows launcher shows the real restart window before a delayed renderer finishes',{skip:process.platform!=='win32'},()=>{
 fs.mkdirSync(path.resolve('.desktop-build/updater-tests'),{recursive:true});
 const root=fs.mkdtempSync(path.resolve('.desktop-build/updater-tests/native-window-'));
 fs.mkdirSync(path.join(root,'web'));fs.mkdirSync(path.join(root,'data'));
 fs.writeFileSync(path.join(root,'web/index.html'),'<html><body>Restart fixture<script>const until=Date.now()+1200;while(Date.now()<until){}</script></body></html>');
 const runner=path.join(root,'runner.cjs');
 fs.writeFileSync(runner,`
const {app,BrowserWindow}=require('electron'),fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),Module=require('node:module');
app.setPath('userData',path.join(__dirname,'data'));app.disableHardwareAcceleration();
process.argv.push('--slayer-updated='+'d'.repeat(32));
let loaded=false,early,window;const acknowledgements=[];
app.on('browser-window-created',(_event,value)=>{window=value;setTimeout(()=>{early={visible:window.isVisible(),minimized:window.isMinimized(),loaded};},50);});
const boundary={PortableUpdater:class{initialize(){return Promise.resolve()}check(){}shouldInstallOnQuit(){return false}healthy(args,state){acknowledgements.push(state)}}};
const owningRequire=Module.createRequire(${JSON.stringify(path.resolve('desktop/main.cjs'))});
const compiledMain=new Module(path.join(__dirname,'main.cjs'));compiledMain.filename=path.join(__dirname,'main.cjs');compiledMain.paths=compiledMain.paths||[];
compiledMain.require=name=>name==='./updates.cjs'?boundary:owningRequire(name);
compiledMain._compile(fs.readFileSync(${JSON.stringify(path.resolve('desktop/main.cjs'))},'utf8'),compiledMain.filename);
app.whenReady().then(()=>{
 window.webContents.once('did-finish-load',()=>{loaded=true;setTimeout(()=>{
  try{
   fs.writeFileSync(path.join(__dirname,'result.json'),JSON.stringify({early,ready:{visible:window.isVisible(),focused:window.isFocused()},acknowledgements:acknowledgements.length}));
   assert.deepEqual(early,{visible:true,minimized:false,loaded:false});assert.equal(acknowledgements.length,1);assert.equal(acknowledgements[0].trigger,'startup');
   app.emit('second-instance',{},['planner.exe']);assert.equal(acknowledgements.length,1);assert.equal(window.isAlwaysOnTop(),false);assert.equal(window.isVisible(),true);
   fs.writeFileSync(path.join(__dirname,'result.json'),JSON.stringify({early,ready:{visible:window.isVisible(),focused:window.isFocused()},acknowledgements:acknowledgements.length}));app.exit(0);
  }catch(error){console.error(error.stack);app.exit(1)}
 },100)});
});
setTimeout(()=>{console.error('Native fixture timed out');app.exit(1)},12000);
`);
 const script="$ErrorActionPreference='Stop';$p=Start-Process -FilePath $env:SLAYER_TEST_ELECTRON -ArgumentList ('\"'+$env:SLAYER_TEST_RUNNER+'\"') -WorkingDirectory $env:SLAYER_TEST_ROOT -WindowStyle Normal -PassThru -Wait;exit $p.ExitCode";
 const env={...process.env,SLAYER_TEST_ELECTRON:path.resolve('node_modules/electron/dist/electron.exe'),SLAYER_TEST_RUNNER:runner,SLAYER_TEST_ROOT:root};delete env.ELECTRON_RUN_AS_NODE;
 const result=spawnSync('powershell.exe',['-NoProfile','-NonInteractive','-EncodedCommand',Buffer.from(script,'utf16le').toString('base64')],{env,encoding:'utf8',windowsHide:true,timeout:20000});
 assert.equal(result.status,0,result.stderr||String(result.error));const native=JSON.parse(fs.readFileSync(path.join(root,'result.json'),'utf8'));assert.deepEqual(native.early,{visible:true,minimized:false,loaded:false});assert.equal(native.acknowledgements,1);
});
