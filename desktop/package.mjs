import {cp,mkdir,rename,writeFile,access} from 'node:fs/promises';
import {resolve} from 'node:path';
if(process.platform!=='win32'||process.arch!=='x64')throw Error('Build on Windows x64');
const out=resolve('release','Maxs-Wonder-Cay-'+Date.now());
const app=out+'/resources/app';
await access('node_modules/electron/dist/electron.exe');
await cp('node_modules/electron/dist',out,{recursive:true,filter:path=>!path.endsWith('default_app.asar')});
await rename(out+'/electron.exe',out+'/Max’s Wonder Cay.exe');
await mkdir(app,{recursive:true});
for(const file of ['dist','harbor-server.js','lantern-cay/crew-profile.js','lantern-cay/regatta.js','LICENSE','THIRD_PARTY_NOTICES.md']){
  await cp(file,app+'/'+file,{recursive:true});
}
await cp('desktop/main.mjs',app+'/main.mjs');
await writeFile(app+'/package.json',JSON.stringify({name:'maxs-wonder-cay',productName:'Max’s Wonder Cay',version:'0.1.0',main:'main.mjs',type:'module'}));
console.log('Windows build:',out);
import {readFile} from 'node:fs/promises';
import {Resvg} from '@resvg/resvg-js';
import pngToIco from 'png-to-ico';
import {rcedit} from 'rcedit';

const svg=await readFile('lantern-cay/cay.svg');
const sizes=[16,20,24,32,40,48,64,96,128,256];
const icons=sizes.map(value=>new Resvg(svg,{fitTo:{mode:'width',value}}).render().asPng());
const icon=app+'/cay.ico';
await writeFile(icon,await pngToIco(icons));
const {productName,version}=JSON.parse(await readFile(app+'/package.json','utf8'));
const filename=productName+'.exe';
await rcedit(out+'/'+filename,{
  icon,'file-version':version,'product-version':version,
  'version-string':{ProductName:productName,FileDescription:productName,InternalName:productName,
    OriginalFilename:filename,CompanyName:'',LegalCopyright:''}
});
