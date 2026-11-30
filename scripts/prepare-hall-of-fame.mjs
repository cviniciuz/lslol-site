import fs from 'node:fs/promises';
import sharp from 'sharp';
const source=new URL('../../logos-campeoes/',import.meta.url);
const destination=new URL('../dist/assets/champions/',import.meta.url);
await fs.mkdir(destination,{recursive:true});
const logos={sm5:'sm5-space-monkey-5.png',spite:'spite.png',arcadia:'arcadia-tri.png',slk:'slk-recriada.png',ariel:'time-do-ariel-recriada.png',gloriosa:'gloriosa-recriada.png'};
for(const [id,file] of Object.entries(logos)){
 await sharp(await fs.readFile(new URL(file,source))).trim({threshold:20}).resize(420,420,{fit:'contain',background:{r:0,g:0,b:0,alpha:0}}).webp({quality:90,alphaQuality:100}).toFile(new URL(id+'.webp',destination).pathname.replace(/^\/([A-Z]:)/,'$1'));
}
console.log('Seis logos otimizadas para o Hall da Fama.');
