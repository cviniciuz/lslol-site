import fs from 'node:fs';
import sharp from 'sharp';
// Render the existing LSLOL emblem inside a square SVG, preserving the official artwork.
const logo=fs.readFileSync('dist/assets/logo.png').toString('base64');
const svg=`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512"><title>LSLOL</title><rect width="512" height="512" rx="88" fill="#080e18"/><defs><clipPath id="emblem"><rect width="427" height="392"/></clipPath></defs><g transform="translate(42.5 60)" clip-path="url(#emblem)"><image width="1420" height="392" href="data:image/png;base64,${logo}"/></g></svg>`;
fs.writeFileSync('dist/assets/favicon.svg',svg);
for(const size of [16,32,180])await sharp(Buffer.from(svg)).resize(size,size).png().toFile(`dist/assets/${size===180?'apple-touch-icon':`favicon-${size}`}.png`);
const sizes=[16,32,64],images=await Promise.all(sizes.map(size=>sharp(Buffer.from(svg)).resize(size,size).png().toBuffer()));
const header=Buffer.alloc(6);header.writeUInt16LE(1,2);header.writeUInt16LE(images.length,4);
let offset=6+16*images.length;
const records=images.map((bytes,i)=>{const record=Buffer.alloc(16);record[0]=sizes[i];record[1]=sizes[i];record.writeUInt16LE(1,4);record.writeUInt16LE(32,6);record.writeUInt32LE(bytes.length,8);record.writeUInt32LE(offset,12);offset+=bytes.length;return record;});
fs.writeFileSync('dist/favicon.ico',Buffer.concat([header,...records,...images]));
const links='<link rel="icon" href="/favicon.ico" sizes="16x16 32x32 64x64"><link rel="icon" type="image/png" sizes="32x32" href="/assets/favicon-32.png"><link rel="icon" type="image/svg+xml" sizes="any" href="/assets/favicon.svg"><link rel="apple-touch-icon" sizes="180x180" href="/assets/apple-touch-icon.png"><meta name="theme-color" content="#080e18">';
for(const page of ['index.html','campeonato.html','admin.html']){
 const file='dist/'+page;let html=fs.readFileSync(file,'utf8');
 html=html.replace(/<link[^>]+rel="(?:icon|apple-touch-icon)"[^>]*>/g,'').replace(/<meta name="theme-color"[^>]*>/g,'');
 fs.writeFileSync(file,html.replace('</head>',links+'</head>'));
}
console.log('Favicon LSLOL: SVG, ICO, PNG e ícone para celular preparados.');
