(() => {
 const $=id=>document.getElementById(id), a=window.ATLAS;
 if(!a){$('coverage').textContent='Market history did not load. Refresh or use the downloadable data.';return;}
 const all=a.dates.length, f=a.facts;
 const n=x=>x==null?'—':Number(x).toLocaleString('en-IN',{maximumFractionDigits:2});
 const labels=['Corporate universe',...a.sectors.flatMap(s=>a.tenors.map(t=>s+' · '+t+'Y')),...a.sectors.map(s=>s+' · all tenors')];
 $('coverage').textContent=n(a.series)+' instrument series · '+n(all)+' weekday sessions · '+a.dates[0]+' to '+a.dates[all-1];
 $('big-rows').textContent=(a.rows/1e6).toFixed(1)+'M';
 $('atlas-date').min=a.dates[0];$('atlas-date').max=a.dates[all-1];
 $('atlas-scope').innerHTML='<option value="0">Corporate universe</option>'+a.sectors.map((s,i)=>'<optgroup label="'+s+'"><option value="'+(26+i)+'">'+s+' · all tenors</option>'+a.tenors.map((t,j)=>'<option value="'+(1+i*5+j)+'">'+s+' · '+t+'Y</option>').join('')+'</optgroup>').join('');
 $('partitions').innerHTML=a.partitions.map((p,i)=>'<a download href="'+p.name+'"><span>PART '+String(i+1).padStart(2,'0')+' ↓</span><small>'+p.start+' – '+p.end+'</small></a>').join('');
 const getScope=()=>Number($('atlas-scope').value), getIndex=()=>Number($('session').value);
 const startAt=()=> $('atlas-period').value==='all'?0:Math.max(0,getIndex()-Number($('atlas-period').value)+1);
 function paintHistory(){
   const k=getScope(),i=getIndex(),start=startAt(),end=$('atlas-period').value==='all'?all-1:i;
   const vals=f.slice(start,end+1).map(d=>d[k]);const maxVal=Math.max(30,...vals.map(z=>z[5]??0));
   const step=Math.max(10,Math.ceil(maxVal/5/10)*10),top=step*5;
   const W=Math.max(238,$('history').clientWidth),H=205,L=36,R=12,T=9,B=24;
   const x=j=>L+(end===start?.5:(j-start)/(end-start))*(W-L-R),y=z=>H-B-(z/top)*(H-B-T);
   const grid=Array.from({length:6},(_,v)=>'<path d="M'+L+' '+y(v*step)+'H'+(W-R)+'" stroke="#ddd3fb"/><text x="'+(L-4)+'" y="'+(y(v*step)+3)+'" text-anchor="end">'+v*step+'</text>').join('');
   const band=vals.map((z,j)=>x(start+j)+','+y(z[5]??0)).concat([...vals].reverse().map((z,j)=>x(end-j)+','+y(z[4]??0))).join(' ');
   const graph=(column,color,attrs)=>'<polyline points="'+vals.map((z,j)=>x(start+j)+','+y(z[column]??0)).join(' ')+'" stroke="'+color+'" fill="none" '+attrs+'/>';
   const selected='<path d="M'+x(i)+' '+T+'V'+(H-B)+'" stroke="#765bc2" stroke-dasharray="3 3"/><circle cx="'+x(i)+'" cy="'+y(f[i][k][4]||0)+'" r="4.6" fill="#4e24ad" stroke="#fff" stroke-width="1.4"/>';
   const min=a.dates[start],max=a.dates[end];
   $('history').innerHTML='<svg role="img" aria-label="Median and 90th-percentile fresh credit spreads for '+labels[k]+'. Move the session slider to inspect exact values." viewBox="0 0 '+W+' '+H+'">'+grid+
   '<polygon points="'+band+'" fill="#dec6ff" opacity=".45"/>'+graph(5,'#956cdd','stroke-dasharray="4 3" stroke-width="1.5"')+graph(4,'#4e24ad','stroke-width="2.2"')+selected+
   '<text x="'+L+'" y="'+(H-7)+'">'+min+'</text><text x="'+(W-R)+'" y="'+(H-7)+'" text-anchor="end">'+max+'</text></svg>';
 }
 function render(){
   const k=getScope(), i=getIndex(),v=f[i][k],total=v[0]+v[1]+v[2], prior=i?f[i-1][k][4]:null;
   $('atlas-date').value=a.dates[i];
   $('prev-date').disabled=i===0;$('next-date').disabled=i===all-1;
   $('cohort-head').textContent=labels[k]; $('snapshot-title').textContent=a.dates[i]; $('date-out').textContent=a.dates[i];$('session').setAttribute('aria-valuetext',a.dates[i]);
   $('med').textContent=n(v[4])+' bp';$('p90').textContent=n(v[5])+' bp';
   const delta=prior==null||v[4]==null?null:v[4]-prior;
   $('med-delta').textContent=delta==null?'No prior session':(delta>0?'+':'')+n(delta)+' bp vs. prior session';
   $('quality').textContent=(100*v[0]/total).toFixed(1)+'%';
   $('quality-note').textContent=n(v[0])+' fresh / '+n(v[1])+' stale / '+n(v[2])+' missing';
   $('asof-note').textContent='Session '+n(i+1)+' of '+n(all)+' · '+n(total)+' expected records in this scope. Stale and missing rows are excluded from the chart.';
   const peak=Math.max(1,...f[i].slice(1,26).map(x=>x[4]??0));
   $('map').innerHTML='<table class="heat"><thead><tr><th scope="col">Sector</th>'+a.tenors.map(t=>'<th scope="col">'+t+'Y</th>').join('')+'</tr></thead><tbody>'+
     a.sectors.map((s,j)=>'<tr><th scope="row">'+s+'</th>'+a.tenors.map((t,m)=>{const id=1+j*5+m, v=f[i][id][4];return '<td><button type="button" data-scope="'+id+'" class="h'+Math.round(4*(v??0)/peak)+'" aria-pressed="'+(id===k)+'" aria-label="'+s+', '+t+' years: '+n(v)+' basis points">'+n(v)+'</button></td>';}).join('')+'</tr>').join('')+'</tbody></table>';
   paintHistory();
 }
 function setDay(i){$('session').value=Math.max(0,Math.min(all-1,i));render();}
 $('prev-date').addEventListener('click',()=>setDay(getIndex()-1));
 $('next-date').addEventListener('click',()=>setDay(getIndex()+1));
 $('atlas-date').addEventListener('change',()=>{
   const value=$('atlas-date').value;if(!value){render();return;}
   const first=a.dates.findIndex(day=>day>value);const i=first<0?all-1:Math.max(0,first-1);
   setDay(i);
   if(a.dates[i]!==value)$('asof-note').textContent+=' Date was not observed; showing the last available session.';
 });
 $('history').addEventListener('click',e=>{
   const node=$('history').querySelector('svg');if(!node)return;
   const r=node.getBoundingClientRect(), li=startAt(), hi=$('atlas-period').value==='all'?all-1:getIndex();
   const fraction=Math.max(0,Math.min(1,(e.clientX-r.left-36)/(r.width-48)));
   setDay(Math.round(li+(hi-li)*fraction));
 });
 $('session').addEventListener('input',render);
 for(const id of ['atlas-scope','atlas-period'])$(id).addEventListener('change',render);
 $('peak').addEventListener('click',()=>{const k=getScope(); const peak=f.reduce((p,v,i)=>v[k][4]>f[p][k][4]?i:p,0);$('session').value=peak;render();});
 $('map').addEventListener('click',e=>{const b=e.target.closest('[data-scope]');if(!b)return;const k=b.dataset.scope;$('atlas-scope').value=k;render();$('map').querySelector('[aria-pressed="true"]').focus({preventScroll:true});});
 let w=0;new ResizeObserver(([entry])=>{const x=Math.round(entry.contentRect.width);if(x!==w){w=x;paintHistory();}}).observe($('history'));
 render();
})();
