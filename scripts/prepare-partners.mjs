import fs from 'node:fs';
import sharp from 'sharp';
fs.mkdirSync('dist/assets/partners',{recursive:true});
for(const [name,file] of [['bydesk','C:/Users/Bydesk/Desktop/BYDESK - BRANCA.png'],['ship7','C:/Users/Bydesk/Desktop/SHIP7 - BRANCA.png'],['3dtech','C:/Users/Bydesk/AppData/Local/Temp/codex-clipboard-376a9217-edf5-4bfc-82ed-d3f1312efb9c.png']]){
 await sharp(file,{limitInputPixels:200000000}).resize({width:name==='3dtech'?140:1200,withoutEnlargement:true}).png().toFile(`dist/assets/partners/${name}.png`);
}
// Crop only the surrounding margins; retain the exact supplied PNG artwork.
await sharp('C:/Users/Bydesk/Desktop/LSLOL/LOGO ATUALIZADA.png').extract({left:580,top:650,width:1510,height:1390}).resize({width:1024}).png().toFile('dist/assets/lslol-emblem-hq.png');
const page='dist/home-refresh.js';let js=fs.readFileSync(page,'utf8').replace('assets/favicon-32.png','assets/lslol-emblem-hq.png');
if(!js.includes('footer-emblem'))js=js.replace("document.body.classList.add('league-home');","document.body.classList.add('league-home');\nconst emblem=document.createElement('img');emblem.src='assets/lslol-emblem-hq.png';emblem.alt='LSLOL';emblem.className='footer-emblem';document.querySelector('footer').prepend(emblem);");fs.writeFileSync(page,js);
console.log('Official artwork optimized for web.');
await sharp('dist/assets/logo.png').extract({left:470,top:0,width:950,height:392}).png().toFile('dist/assets/lslol-wordmark.png');
for(const file of ['index.html','campeonato.html','admin.html']){
 const path='dist/'+file;let s=fs.readFileSync(path,'utf8');
 s=s.replace('<img src="assets/logo.png" alt="LSLOL">','<img class="brand-emblem" src="assets/lslol-emblem-hq.png" alt="LSLOL"><img class="brand-wordmark" src="assets/lslol-wordmark.png" alt="">');
 if(!s.includes('hero-restored.css'))s=s.replace('</head>','<link rel="stylesheet" href="hero-restored.css"></head>');fs.writeFileSync(path,s);
}
const css='dist/home-refresh.css';fs.writeFileSync(css,fs.readFileSync(css,'utf8').replace('transform:none!important}.league-home .motion-poster-frame','transform:none}.league-home .motion-poster-frame'));
