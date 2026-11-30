import test from 'node:test';
import assert from 'node:assert/strict';
import {sharingInfo,sharingTags} from '../src/sharing.js';
test('sharing metadata uses persisted tournament data and a clean canonical URL',()=>{
 const info=sharingInfo('https://lslol.example/campeonato.html?id=aram-cartinha-2026&utm_source=discord',{tournaments:{'aram-cartinha-2026':{name:'ARAM atualizado',subtitle:'Nova descrição'}}});
 assert.equal(info.title,'ARAM atualizado — LSLOL');assert.equal(info.description,'Nova descrição');assert.equal(info.url,'https://lslol.example/campeonato?id=aram-cartinha-2026');assert.equal(info.image,'https://lslol.example/assets/lslol-share.png');
});
test('sharing metadata escapes HTML attributes and has branded fallback',()=>{
 const tags=sharingTags({title:'" onload="bad',description:'<script>',url:'https://lslol.example/',image:'https://lslol.example/a.png'});
 assert.ok(!tags.includes('content="" onload'));assert.ok(tags.includes('&lt;script&gt;'));assert.ok(tags.includes('og:image:width'));assert.equal(sharingInfo('https://lslol.example/',null).title,'LSLOL — Liga Sobralense de League of Legends | LoL em Sobral e no Ceará');
});

test('home and default championship feature Regional while explicit ARAM links remain valid',()=>{
 const state={tournaments:{'regional-ceara-2026':{name:'LSLOL Regional Ceará 2026',subtitle:'Exclusivo para residentes no Ceará.',format:'regional-v1'},'aram-cartinha-2026':{name:'ARAM Cartinha',subtitle:'Arquivo ARAM'}}};
 const home=sharingInfo('https://lslol.example/',state);assert.equal(home.title,'LSLOL — Liga Sobralense de League of Legends | LoL em Sobral e no Ceará');assert.equal(home.url,'https://lslol.example/');assert.match(home.description,/Sobral e no Ceará/);assert.match(sharingTags(home),/application\/ld\+json/);assert.equal(sharingInfo('https://lslol.example/campeonato',state).url,'https://lslol.example/campeonato?id=regional-ceara-2026');assert.equal(sharingInfo('https://lslol.example/campeonato?id=aram-cartinha-2026',state).title,'ARAM Cartinha — LSLOL');
});
