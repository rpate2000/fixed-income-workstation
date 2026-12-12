(() => {
 const $=id=>document.getElementById(id), d=window.BENCHMARK;
 if(!d){$('summary').textContent='Decision data could not load. Refresh, or download the evidence in the repository.';return;}
 const evidence=['Selected','Government excluded','Cutoff mark not fresh','Too few fresh sessions','Below sector quota'];
 const format=(n,p=0)=>Number(n).toLocaleString('en-GB',{maximumFractionDigits:p,minimumFractionDigits:p});
 const esc=x=>String(x).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const pct=n=>format(100*n,2)+'%';
 let selected=d.reviews.length-1, pg=0, focused=-1, result=[];
 const pageSize=12;
 $('source-count').textContent=(d.source/1e6).toFixed(1)+'M';
 $('release').innerHTML=d.reviews.map((r,i)=>'<option value="'+i+'">'+r.effective+'</option>').reverse().join('');
 $('marks').innerHTML=[1,2,3,4,5].map(i=>'<a href="marks-0'+i+'.csv.gz" download>Market marks · volume 0'+i+'<b>300,000 rows ↓</b></a>').join('');
 function get(){return d.reviews[selected];}
 function inspect(i){
   focused=i;const q=get(),x=q.rows[i],b=d.universe[i],old=selected?d.reviews[selected-1].rows[i][3]:null;
   const [code,n,rank,w,move,last]=x;
   $('detail-head').textContent=b.id+' · '+b.sector;
   $('reason').textContent=code===0?'Passed the mark rules and ranked inside the eight-name sector quota. Weight is size-based after issuer capping.':
     code===1?'The benchmark excludes government instruments, regardless of mark freshness.':
     code===2?'The latest mark was '+last.toLowerCase()+'. A bond must have a fresh mark on the cutoff date.':
     code===3?'Only '+n+' of the last 20 marks were fresh. Eligibility requires at least 19.':
     'Passed the freshness rules, but ranked '+rank+' in its sector. Only the top eight can be included.';
   $('proof').innerHTML=[['Issuer group',b.issuer],['Tenor',b.tenor+'Y'],['Notional for ranking','₹'+format(b.size)+' crore'],
    ['Freshness',n+' / 20 · '+last],['Sector rank',rank||'Not ranked'],['Prior → target weight',(old===null?'—':pct(old))+' → '+pct(w)],
    ['Membership',move===1?(selected?'Added':'Initial constituent'):move===2?'Removed':w?'Retained':'Not a member']]
    .map(([k,v])=>'<div><dt>'+esc(k)+'</dt><dd>'+esc(v)+'</dd></div>').join('');
 }
 function list(){
   const q=get(), mode=$('view').value, find=$('search').value.trim().toLowerCase();
   result=d.universe.map((b,i)=>[b,q.rows[i],i]).filter(([b,x])=>
    (mode==='all'||mode==='moves'&&x[4]>0||mode==='in'&&x[0]===0||mode==='quality'&&[2,3].includes(x[0])||mode==='size'&&x[0]===4)&&
    (b.id+' '+b.sector+' '+b.issuer).toLowerCase().includes(find));
   result.sort((a,b)=>mode==='moves'?(b[1][4]-a[1][4]||a[0].id.localeCompare(b[0].id)):mode==='in'?(b[1][3]-a[1][3]):a[0].id.localeCompare(b[0].id));
   const pages=Math.max(1,Math.ceil(result.length/pageSize));pg=Math.min(pg,pages-1);
   $('result-count').textContent=format(result.length)+' matching candidates · choose a row to inspect';
   $('row-page').textContent='Page '+(pg+1)+' of '+pages;
   $('page-prev').disabled=pg===0;$('page-next').disabled=pg+1>=pages;
   if(!result.length){$('table').innerHTML='<p class="dim">No matches. Try another decision filter or clear the search.</p>';$('detail-head').textContent='No matching evidence';$('reason').textContent='';$('proof').innerHTML='';focused=-1;return;}
   const vis=result.slice(pg*pageSize,(pg+1)*pageSize);
   if(!vis.some(z=>z[2]===focused))focused=vis[0][2];
   $('table').innerHTML='<table><thead><tr><th scope="col">Bond</th><th scope="col">Decision</th><th scope="col">Fresh / 20</th><th scope="col">Weight</th></tr></thead><tbody>'+
     vis.map(([b,x,i])=>'<tr><th scope="row"><button type="button" data-id="'+i+'" aria-pressed="'+(i===focused)+'">'+b.id+'</button></th><td>'+
     (x[4]===2?'<strong class="down">Removed</strong> · ':x[4]===1?'<strong class="up">'+(selected?'Added':'Initial')+'</strong> · ':'')+
     evidence[x[0]]+'</td><td>'+x[1]+'</td><td>'+pct(x[3])+'</td></tr>').join('')+'</tbody></table>';
   inspect(focused);
 }
 function render(){
   const q=get();$('release').value=selected;
   $('back').disabled=selected===0;$('next').disabled=selected===d.reviews.length-1;
   $('window').textContent=q.window;$('cutoff').textContent=q.cutoff;$('effective').textContent=q.effective;$('release-stamp').textContent='R'+String(selected+1).padStart(2,'0')+' / '+q.effective;
   const counts=q.rows.reduce((z,r)=>{z[r[0]]++;return z},[0,0,0,0,0]), chosen=counts[0], eligible=chosen+counts[4];
   $('bridge').innerHTML=[['Candidate universe',q.rows.length],['Passed eligibility',eligible],['Final constituents',chosen]].map(([k,v])=>'<div><span>'+k+'</span><strong>'+format(v)+'</strong></div>').join('');
   $('summary').textContent=(selected?q.retained+' retained · '+q.adds+' added · '+q.removed+' removed · '+pct(q.turnover)+' one-way target turnover.':'Initial constitution · '+chosen+' constituents · no prior portfolio for turnover.')+
    ' '+counts[1]+' government exclusions and '+(counts[2]+counts[3])+' quality exclusions before ranking.';
   const weights={};for(const [i,b] of d.universe.entries())if(q.rows[i][3])weights[b.issuer]=(weights[b.issuer]||0)+q.rows[i][3];
   $('caps').innerHTML=Object.entries(weights).sort((a,b)=>b[1]-a[1]).slice(0,4).map(([name,w])=>
    '<div><span>'+esc(name)+'</span><i aria-hidden="true"><b style="width:'+Math.min(100,100*w/d.cap)+'%"></b></i><strong>'+pct(w)+'</strong></div>').join('');
   pg=0;focused=-1;list();
 }
 $('release').addEventListener('change',()=>{selected=Number($('release').value);render();});
 $('back').addEventListener('click',()=>{selected=Math.max(0,selected-1);render();});
 $('next').addEventListener('click',()=>{selected=Math.min(d.reviews.length-1,selected+1);render();});
 $('highest').addEventListener('click',()=>{selected=d.reviews.reduce((best,q,i)=>q.turnover>d.reviews[best].turnover?i:best,0);render();});
 for(const id of ['view','search'])$(id).addEventListener(id==='view'?'change':'input',()=>{pg=0;focused=-1;list();});
 $('page-prev').addEventListener('click',()=>{pg--;list();});$('page-next').addEventListener('click',()=>{pg++;list();});
 $('table').addEventListener('click',e=>{const b=e.target.closest('[data-id]');if(!b)return;$('table').querySelector('[aria-pressed=true]')?.setAttribute('aria-pressed','false');b.setAttribute('aria-pressed','true');inspect(Number(b.dataset.id));});
 render();
})();
