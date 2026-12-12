(() => {
 const $=x=>document.getElementById(x), d=window.MARKET;
 if(!d){$('preset-context').textContent='The simulated feed failed to load. Refresh this page.';return;}
 const n=(x,dp=2)=>Number(x).toLocaleString('en-IN',{minimumFractionDigits:dp,maximumFractionDigits:dp});
 const money=(x,dp=2)=>(x<-.00000001?'−':x>.00000001?'+':'')+n(Math.abs(x),dp);
 const round0=x=>n(x,0), tenor=t=>t===.5?'6M':t+'Y', bp=v=>(v>0?'+':'')+v+' bp';
 const esc=x=>String(x).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const y0=d.curve.map(r=>r[1]), ten=d.curve.map(r=>r[0]), zero=ten.map(()=>0);
 function curveRate(t, c){
   if(t<=ten[0])return c[0];
   for(let i=1;i<ten.length;i++)if(t<=ten[i])return c[i-1]+(c[i]-c[i-1])*(t-ten[i-1])/(ten[i]-ten[i-1]);
   return c[c.length-1];
 }
 function pv(b,rate,credit){
   const c=y0.map((v,i)=>v+rate[i]/1e4), spread=(b.spread+(b.sector==='Government'?0:credit))/1e4;
   let value=0;const kmax=b.years*2;
   for(let k=1;k<=kmax;k++)value+=(b.face*b.coupon/2+(k===kmax?b.face:0))*Math.exp(-(curveRate(k/2,c)+spread)*k/2);
   return value;
 }
 function sens(b,sh,cs=0){return (pv(b,sh.map(x=>-x),-cs)-pv(b,sh,cs))/2;}
 const b0=d.book.map(b=>({...b,base:pv(b,zero,0),dv:sens(b,ten.map(()=>1)),
   cs:sens(b,zero,1),kr:ten.map((_,i)=>sens(b,ten.map((_,j)=>i===j?1:0)))}));
 const sum=(r,p)=>r.reduce((s,row)=>s+row[p],0);
 let mode='Risk-off', allRows=[], liveShock=[];
 $('presets').innerHTML=Object.keys(d.presets).map(x=>'<button type="button" data-mode="'+x+'">'+x+'</button>').join('');
 $('tenor').innerHTML=ten.map((x,i)=>'<option value="'+i+'"'+(x===7?' selected':'')+'>'+tenor(x)+'</option>').join('');
 function curve(){
   const ys=y0.map(x=>x*100), sh=y0.map((x,i)=>x*100+liveShock[i]/100), curr=Number($('tenor').value);
   const W=Math.max(255,Math.round($('curve-chart').clientWidth)), H=176, L=39,R=15,T=13,B=25;
   const lo=Math.floor(Math.min(...ys,...sh)*2)/2, hi=Math.ceil(Math.max(...ys,...sh)*2)/2;
   const x=i=>L+i*(W-L-R)/(ten.length-1),y=v=>H-B-(v-lo)*(H-B-T)/(hi-lo);
   const grid=[0,.25,.5,.75,1].map(f=>{const v=lo+(hi-lo)*f;return '<path d="M'+L+' '+y(v)+'H'+(W-R)+'" stroke="#d6e2e0"/><text x="'+(L-5)+'" y="'+(y(v)+3)+'" text-anchor="end">'+n(v,1)+'%</text>';}).join('');
   const point=(ys,c,extra)=>'<polyline fill="none" stroke="'+c+'" stroke-width="2.2" '+extra+' points="'+ys.map((z,i)=>x(i)+','+y(z)).join(' ')+'"/>';
   $('curve-chart').innerHTML='<svg role="img" aria-label="Base and shocked zero rates by equally spaced tenor label. Select a tenor for exact rates." viewBox="0 0 '+W+' '+H+'">'+grid+
     '<path d="M'+x(curr)+' '+T+'V'+(H-B)+'" stroke="#4d6c6c" stroke-dasharray="3 3"/>'+point(ys,'#558176','stroke-dasharray="4 4"')+point(sh,'#07516b','')+
     '<circle cx="'+x(curr)+'" cy="'+y(sh[curr])+'" r="5" fill="#07516b"/>'+
     ten.map((v,i)=>'<text x="'+x(i)+'" y="'+(H-5)+'" text-anchor="middle">'+tenor(v)+'</text>').join('')+'</svg>';
   $('tenor-reading').textContent=tenor(ten[curr])+' · '+n(ys[curr])+'% base → '+n(sh[curr])+'% shocked ('+bp(liveShock[curr])+')';
 }
 function renderBook(){
   const q=$('query').value.trim().toLowerCase(), k=$('sort').value;
   const view=allRows.filter(r=>(r.id+' '+r.issuer+' '+r.sector).toLowerCase().includes(q)).sort((a,b)=>k==='pnl'?a.total-b.total:k==='dv01'?b.dv-a.dv:b.base-a.base);
   $('matches').textContent=view.length+' of '+allRows.length+' positions shown. Search filters rows, not the portfolio metrics.';
   if(!view.length){$('positions').innerHTML='<p class="note">No matching positions.</p>';return;}
   $('positions').innerHTML='<table><thead><tr>'+['Bond','Sector','Years','Coupon','Model PV (₹L)','P&L (₹L)','DV01 (₹/bp)'].map(h=>'<th scope="col">'+esc(h)+'</th>').join('')+'</tr></thead><tbody>'+view.map(r=>'<tr><th scope="row">'+esc(r.id)+' <small>'+esc(r.issuer)+'</small></th><td>'+esc(r.sector)+'</td><td>'+r.years+'</td><td>'+n(r.coupon*100)+'%</td><td>'+n(r.base)+'</td><td class="'+(r.total<0?'loss':'gain')+'">'+money(r.total)+'</td><td>'+round0(r.dv*1e5)+'</td></tr>').join('')+'</tbody></table>';
 }
 function update(){
   const p=Number($('parallel').value),credit=Number($('credit').value), sector=$('sector').value;
   liveShock=d.presets[mode][0].map(r=>r+p);
   $('par-out').textContent=bp(p);$('cre-out').textContent=bp(credit);
   $('preset-context').textContent=mode+' curve preset · '+bp(p)+' overlay on every node · '+bp(credit)+' applied only to corporate spreads.';
   $('presets').querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.mode===mode));
   allRows=b0.filter(b=>sector==='All'||b.sector===sector).map(b=>{
     const rate=pv(b,liveShock,0)-b.base,cs=pv(b,zero,credit)-b.base,total=pv(b,liveShock,credit)-b.base;
     return {...b,rate,credit:cs,total,cross:total-rate-cs};
   });
   $('market-pv').textContent=n(sum(allRows,'base'));$('pnl').textContent=money(sum(allRows,'total'));
   $('pnl').className=sum(allRows,'total')<0?'loss':'gain';
   $('dv01').textContent=round0(1e5*sum(allRows,'dv'));$('cs01').textContent=round0(1e5*sum(allRows,'cs'));
   const v=[['Rates only',sum(allRows,'rate')],['Spreads only',sum(allRows,'credit')],['Interaction',sum(allRows,'cross')]];
   const cap=Math.max(.01,...v.map(([,a])=>Math.abs(a)));
   $('attribution').innerHTML=v.map(([label,x])=>'<div class="attr"><span>'+label+'</span><div class="diverge" aria-hidden="true"><i class="'+(x<0?'left':'right')+'" style="width:'+49.5*Math.abs(x)/cap+'%"></i></div><strong class="'+(x<0?'loss':'gain')+'">'+money(x)+'</strong></div>').join('')+'<div class="attr total"><span>Combined P&amp;L</span><span></span><strong>'+money(sum(allRows,'total'))+' ₹L</strong></div>';
   $('finding').textContent=v[0][1]>.01&&v[1][1]<-.01?'Rates helped, but credit widening offset '+(v[0][1]+v[1][1]<0?'more than the rate gain.':'part of that gain.'):
     Math.abs(v[0][1])+Math.abs(v[1][1])<.001?'This selection has no material price change under the current shocks.':
     (Math.abs(v[0][1])>=Math.abs(v[1][1])?'The larger standalone move comes from the reference curve.':'The larger standalone move comes from corporate spreads.');
   const kr=ten.map((_,i)=>allRows.reduce((s,r)=>s+r.kr[i]*1e5,0)), km=Math.max(1,...kr);
   $('buckets').innerHTML=kr.map((v,i)=>'<div><span>'+tenor(ten[i])+'</span><i aria-hidden="true"><b style="width:'+100*v/km+'%"></b></i><strong>₹'+round0(v)+'</strong></div>').join('');
   curve();renderBook();
 }
 $('presets').addEventListener('click',e=>{const b=e.target.closest('[data-mode]');if(!b)return;mode=b.dataset.mode;$('parallel').value=0;$('credit').value=d.presets[mode][1];update();});
 for(const id of ['sector','parallel','credit'])$(id).addEventListener(id==='sector'?'change':'input',update);
 $('tenor').addEventListener('change',curve);$('query').addEventListener('input',renderBook);$('sort').addEventListener('change',renderBook);
 $('export').addEventListener('click',()=>{
   const fields=['mode','sector_filter','node_years','node_shock_bp','corporate_spread_shock_bp','id','sector','pv_lakh','pnl_lakh','rates_lakh','spreads_lakh','interaction_lakh'];
   const rows=allRows.map(b=>[mode,$('sector').value,ten.join('|'),liveShock.join('|'),$('credit').value,b.id,b.sector,...['base','total','rate','credit','cross'].map(k=>b[k].toFixed(8))]);
   const url=URL.createObjectURL(new Blob([[fields.join(','),...rows.map(x=>x.join(','))].join('\n')+'\n'],{type:'text/csv'}));
   const a=document.createElement('a');a.href=url;a.download='termstructure-scenario.csv';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
 });
 update();let prior=0;new ResizeObserver(([e])=>{const w=Math.round(e.contentRect.width);if(w!==prior){prior=w;curve();}}).observe($('curve-chart'));
})();
