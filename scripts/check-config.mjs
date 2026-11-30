import fs from 'node:fs';
const c=JSON.parse(fs.readFileSync('wrangler.jsonc','utf8'));
const issues=[];
if(!/^[a-f0-9]{32}$/i.test(c.account_id||''))issues.push('Preencha account_id com a conta Cloudflare correta.');
if(!/^[a-f0-9-]{36}$/i.test(c.d1_databases?.[0]?.database_id||''))issues.push('Crie o D1 e preencha database_id.');
if(!/^[a-z0-9-]+\.cloudflareaccess\.com$/.test(c.vars?.ACCESS_TEAM_DOMAIN||''))issues.push('Preencha ACCESS_TEAM_DOMAIN (sem https://).');
if(!c.vars?.ACCESS_AUD)issues.push('Preencha ACCESS_AUD com a audiência da aplicação Access.');
if(!c.vars?.ADMIN_EMAILS?.split(',').every(x=>/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(x.trim())))issues.push('Preencha ADMIN_EMAILS com os e-mails autorizados.');
if(c.vars?.LOCAL_ADMIN)issues.push('LOCAL_ADMIN não pode ser uma variável de produção.');
if(issues.length){console.error(issues.join('\n'));process.exit(1);}
console.log('Configuração preenchida. Confira no painel se a aplicação Access protege /admin e /api/admin/* e se o domínio pertence ao Worker correto.');
