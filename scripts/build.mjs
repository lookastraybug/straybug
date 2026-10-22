import {readFile,mkdir,writeFile,readdir,rm} from 'node:fs/promises';
import path from 'node:path';
import {createHash} from 'node:crypto';
const root=path.resolve(import.meta.dirname,'..'),source=path.join(root,'src'),output=path.join(root,'dist'),built=new Map();
await rm(output,{recursive:true,force:true});await mkdir(output,{recursive:true});
async function build(file){
 if(built.has(file))return built.get(file);
 let content=await readFile(path.join(source,file),'utf8');
 const matches=[...content.matchAll(/(['"])(\.[^'"\s]+\.(?:js|css|svg))\1/g)];
 for(const match of matches){const dependency=path.posix.normalize(path.posix.join(path.posix.dirname(file),match[2])),name=await build(dependency);let relative=path.posix.relative(path.posix.dirname(file),name);if(!relative.startsWith('.'))relative='./'+relative;content=content.replaceAll(match[0],match[1]+relative+match[1])}
 const parsed=path.posix.parse(file),hash=createHash('sha256').update(content).digest('hex').slice(0,10),name=file==='index.html'?file:path.posix.join(parsed.dir,`${parsed.name}.${hash}${parsed.ext}`);
 await mkdir(path.dirname(path.join(output,name)),{recursive:true});await writeFile(path.join(output,name),content);built.set(file,name);return name;
}
await build('index.html');
await mkdir(path.join(output,'vendor'),{recursive:true});await writeFile(path.join(output,'vendor','CRTShader.LICENSE'),await readFile(path.join(source,'vendor','CRTShader.LICENSE')));
console.log(`Built ${built.size} versioned assets. No dependencies or remote assets.`);
