import fs from 'node:fs';
import vm from 'node:vm';
import {validateState} from '../src/validation.js';
const ctx={window:{}}; vm.runInNewContext(fs.readFileSync('dist/tournaments.js','utf8'),ctx);
const data=validateState(JSON.parse(JSON.stringify({tournaments:ctx.window.LSLOL_TOURNAMENTS,league:ctx.window.LSLOL_LEAGUE})));
fs.writeFileSync('tests/seed.json',JSON.stringify(data,null,2));
const seed=JSON.stringify(data).replaceAll("'","''");
fs.writeFileSync('migrations/0001_initial.sql',`CREATE TABLE IF NOT EXISTS site_state (
 id INTEGER PRIMARY KEY CHECK (id = 1),
 data TEXT NOT NULL CHECK (json_valid(data)),
 revision INTEGER NOT NULL DEFAULT 1,
 updated_at TEXT NOT NULL,
 updated_by TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS state_history (
 revision INTEGER PRIMARY KEY,
 data TEXT NOT NULL CHECK (json_valid(data)),
 updated_at TEXT NOT NULL,
 updated_by TEXT NOT NULL
);
CREATE TRIGGER IF NOT EXISTS save_previous_state BEFORE UPDATE ON site_state
BEGIN
 INSERT INTO state_history (revision,data,updated_at,updated_by) VALUES (OLD.revision,OLD.data,OLD.updated_at,OLD.updated_by);
 DELETE FROM state_history WHERE revision <= NEW.revision - 30;
END;
INSERT OR IGNORE INTO site_state (id,data,revision,updated_at,updated_by) VALUES (1,'${seed}',1,strftime('%Y-%m-%dT%H:%M:%fZ','now'),'initial-migration');
`);
for(const [page,scripts] of Object.entries({
 'index.html':['competition-components.js','app.js','home.js','home-sections.js','league.js','motion.js'],
 'campeonato.html':['competition-components.js','tournament.js','tournament-sections.js','league.js','motion.js']
})) {
 let html=fs.readFileSync('dist/'+page,'utf8');
 html=html.replace(/<script src="[^"]+"><\/script>/g,'');
 html=html.replace('</body>',`<script src="tournaments.js"></script><script src="data-client.js" data-scripts='${JSON.stringify(scripts)}'></script></body>`);
 fs.writeFileSync('dist/'+page,html);
}
// Legacy home renderers interpolate HTML; escape their editable text/attributes.
let home=fs.readFileSync('dist/home.js','utf8');
if(!home.includes('const homeEscape=')) {
 home="const homeEscape=v=>String(v??'').replace(/[&<>\"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','\"':'&quot;',\"'\":'&#39;'}[c]));\n"+home;
 home=home.replaceAll('${featured.image}','${homeEscape(featured.image)}').replaceAll('${featured.name}','${homeEscape(featured.name)}').replaceAll('${featured.name.toUpperCase()}','${homeEscape(featured.name.toUpperCase())}').replaceAll('${featured.title}','${homeEscape(featured.title)}').replaceAll('${featured.status.toUpperCase()}','${homeEscape(featured.status.toUpperCase())}').replaceAll('${featured.subtitle}','${homeEscape(featured.subtitle)}').replaceAll('${featured.datesLabel}','${homeEscape(featured.datesLabel)}').replaceAll('${featured.stages.at(-1).dateLabel}','${homeEscape(featured.stages.at(-1).dateLabel)}').replaceAll('${s.name.toUpperCase()}','${homeEscape(s.name.toUpperCase())}').replaceAll('${s.dateLabel}','${homeEscape(s.dateLabel)}');
 home=home.replace("featured.status.toUpperCase();","homeEscape(featured.status.toUpperCase());").replace("featured.title.replace(' '","homeEscape(featured.title).replace(' '");
 fs.writeFileSync('dist/home.js',home);
}
let league=fs.readFileSync('dist/league.js','utf8');
league=league.replace("title.innerHTML=activeTournament.title+", "title.innerHTML=String(activeTournament.title).replace(/[&<>\"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','\"':'&quot;',\"'\":'&#39;'}[c]))+");
fs.writeFileSync('dist/league.js',league);
let calendar=fs.readFileSync('dist/app.js','utf8');
if(!calendar.includes('const calendarEscape=')) {
 calendar="const calendarEscape=v=>String(v??'').replace(/[&<>\"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','\"':'&quot;',\"'\":'&#39;'}[c]));\n"+calendar;
 calendar=calendar.replace("'+e.label+'","'+calendarEscape(e.label)+'").replace("'+e.tournament+'","'+calendarEscape(e.tournament)+'");
 fs.writeFileSync('dist/app.js',calendar);
}
console.log('Migração, dados iniciais e páginas preparados.');
