import fs from 'node:fs';
import sharp from 'sharp';
for(const name of ['discord','whatsapp']) {
 const response=await fetch(`https://raw.githubusercontent.com/simple-icons/simple-icons/develop/icons/${name}.svg`);
 if(!response.ok)throw new Error(`Unable to load ${name} icon`);
 const source=await response.text(),path=source.match(/<path d="([^"]+)"/)?.[1];
 if(!path)throw new Error('Unexpected SVG');
 fs.writeFileSync(`dist/assets/${name}.svg`,`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="#ffffff"><path d="${path}"/></svg>`);
}
const banner=fs.readFileSync('dist/assets/banner.png').toString('base64');
const svg=`<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630"><rect width="1200" height="630" fill="#080e18"/><image href="data:image/png;base64,${banner}" width="1200" height="675" y="-22.5" preserveAspectRatio="xMidYMid slice"/></svg>`;
await sharp(Buffer.from(svg)).png().toFile('dist/assets/lslol-share.png');
for(const page of ['index.html','campeonato.html']) {
 const path='dist/'+page;let html=fs.readFileSync(path,'utf8');
 if(!html.includes('engagement.css'))html=html.replace('</head>','<link rel="stylesheet" href="engagement.css"></head>');
 const script=html.match(/data-scripts='([^']+)'/);const names=JSON.parse(script[1]);if(!names.includes('engagement.js'))names.push('engagement.js');html=html.replace(script[0],`data-scripts='${JSON.stringify(names)}'`);
 fs.writeFileSync(path,html);
}
console.log('Ícones, imagem social e integração preparados.');
