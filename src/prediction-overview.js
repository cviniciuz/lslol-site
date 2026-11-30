// Private administrator view: totals stay global, ticket filters apply to rows and breakdown.
export async function predictionOverview(db,query){
 const offset=Number(query.get('offset')||0),market=query.get('market')||'',username=(query.get('user')||'').trim().toLowerCase(),status=query.get('status')||'';
 if(!Number.isSafeInteger(offset)||offset<0||market&&!/^[a-z0-9][a-z0-9-]{0,161}$/.test(market)||username&&!/^[a-z0-9_]{3,24}$/.test(username)||status&&!['pending','won','lost','void','cashout'].includes(status))throw new TypeError('Filtros ou página inválidos. Use o nome de usuário completo.');
 const joins='FROM prediction_bets b JOIN prediction_users u ON u.id=b.user_id JOIN prediction_markets m ON m.id=b.market_id LEFT JOIN prediction_cashouts c ON c.bet_id=b.id';
 const displayStatus="CASE WHEN c.bet_id IS NOT NULL THEN 'cashout' ELSE b.status END";
 const where=`WHERE (?='' OR m.id=?) AND (?='' OR u.username=?) AND (?='' OR ${displayStatus}=?)`;
 const values=[market,market,username,username,status,status];
 const totals=await db.prepare('SELECT COUNT(*) AS accounts,COALESCE(SUM(balance),0) AS credits FROM prediction_users').first();
 const activity=await db.prepare("SELECT COUNT(*) AS tickets,COALESCE(SUM(CASE WHEN status='pending' THEN amount ELSE 0 END),0) AS pending FROM prediction_bets").first();
 const users=(await db.prepare("SELECT u.username,u.is_organizer AS organizer,u.balance,u.created_at,COUNT(b.id) AS tickets,COALESCE(SUM(CASE WHEN b.status='pending' THEN b.amount ELSE 0 END),0) AS pending FROM prediction_users u LEFT JOIN prediction_bets b ON b.user_id=u.id GROUP BY u.id ORDER BY u.rowid LIMIT 50 OFFSET ?").bind(offset).all()).results;
 const bets=(await db.prepare(`SELECT u.username,b.side,b.amount,b.odds,b.payout,${displayStatus} AS status,c.amount AS cashout_amount,b.created_at,m.id AS market_id,m.tournament,m.match_id,m.team_a,m.team_b ${joins} ${where} ORDER BY b.rowid DESC LIMIT 50 OFFSET ?`).bind(...values,offset).all()).results;
 const filtered=await db.prepare(`SELECT COUNT(*) AS n ${joins} ${where}`).bind(...values).first();
 const distribution=(await db.prepare(`SELECT m.id AS market_id,m.tournament,m.match_id,m.team_a,m.team_b,b.side,COUNT(*) AS tickets,COUNT(DISTINCT b.user_id) AS participants,SUM(b.amount) AS amount,SUM(CASE WHEN b.status='pending' THEN b.amount ELSE 0 END) AS pending ${joins} ${where} AND b.status!='void' GROUP BY m.id,b.side ORDER BY m.closes_at,m.id,b.side`).bind(...values).all()).results;
 const adjustments=(await db.prepare("SELECT u.username,a.tournament,a.balance_delta,a.ranking_delta,a.reason,a.admin,a.created_at FROM prediction_admin_adjustments a JOIN prediction_users u ON u.id=a.user_id WHERE (?='' OR u.username=?) ORDER BY a.created_at DESC LIMIT 50").bind(username,username).all()).results;
 return {adjustments,totals:{...totals,...activity},users,bets,offset,filteredTickets:filtered.n,distribution};
}
