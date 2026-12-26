/* Self-contained Letter report. Coordinates below use a top-left origin. */
function makePDF(model) {
  const navy='0.06 0.15 0.25', teal='0.02 0.38 0.35', gray='0.28 0.36 0.43',
    pale='0.94 0.97 0.97', rule='0.84 0.88 0.90', white='1 1 1';
  const pdf=[null,'<< /Type /Catalog /Pages 2 0 R >>',null,
    ...['Helvetica','Helvetica-Bold','Times-Bold'].map(n=>'<< /Type /Font /Subtype /Type1 /Encoding /WinAnsiEncoding /BaseFont /'+n+' >>')];
  const pages=[];
  let p,y,topic;
  const add=obj=>pdf.push(obj)-1;
  const clean=s=>String(s??'').replace(/[\t\n\r ]+/g,' ').trim()
    .replace(/✓|✔/gu,'Yes').replace(/→|↗/gu,'->').replace(/≥/g,'>=').replace(/≤/g,'<=')
    .replace(/[‐‑−]/g,'-').replace(/\u00a0/g,' ');
  const codes={'–':150,'—':151,'’':146,'‘':145,'“':147,'”':148,'•':149,'…':133,'€':128};
  const esc=s=>Array.from(s,c=>{
    const n=codes[c]??c.codePointAt(0);
    return n>255?'?':n>126||n<32?'\\'+n.toString(8).padStart(3,'0'):'()\\'.includes(c)?'\\'+c:c;
  }).join('');
  const widths=[278,278,355,556,556,889,667,191,333,333,389,584,278,333,278,278,
    556,556,556,556,556,556,556,556,556,556,278,278,584,584,584,556,1015,
    667,667,722,722,667,611,778,722,278,500,667,556,833,722,778,667,778,722,667,611,722,667,944,667,667,611,
    278,278,278,469,556,333,556,556,500,556,556,278,556,556,222,222,500,222,833,556,556,556,556,333,500,278,556,500,722,500,500,500,334,260,334,584];
  const measure=(s,size)=>Array.from(s).reduce((n,c)=>n+(widths[c.charCodeAt(0)-32]??1000),0)*size/1000;
  function wrap(s,w,size) {
    const lines=[]; let line='';
    for(let word of clean(s).split(' ')){
      if(line&&measure(line+' '+word,size)>w){lines.push(line);line=''}
      while(measure(word,size)>w){
        let i=1;while(i<word.length&&measure(word.slice(0,i+1),size)<=w)i++;
        lines.push(word.slice(0,i));word=word.slice(i);
      }
      line+=(line?' ':'')+word;
    }
    if(line)lines.push(line);
    return lines;
  }
  const rect=(x,t,w,h,c)=>p.ops.push(c+' rg '+x+' '+(792-t-h)+' '+w+' '+h+' re f');
  function text(s,x,t,size=11,font=1,c=navy){
    s=clean(s);
    if(Array.from(s).some(a=>a.codePointAt(0)>255&&!codes[a])&&typeof document!=='undefined'&&document.createElement){
      const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d');
      if(ctx){
        const style=(font===1?'':'bold ')+size*3+'px sans-serif';
        ctx.font=style;canvas.width=Math.ceil(ctx.measureText(s).width)+4;canvas.height=Math.ceil(size*4.5);
        ctx.font=style;ctx.fillStyle='rgb('+c.split(' ').map(x=>Math.round(+x*255)).join(',')+')';
        ctx.fillText(s,0,size*3);
        const data=ctx.getImageData(0,0,canvas.width,canvas.height).data;
        let bits='';
        for(let i=3;i<data.length;i+=4)bits+=data[i].toString(16).padStart(2,'0');
        const alpha=add('<< /Type /XObject /Subtype /Image /Width '+canvas.width+' /Height '+canvas.height+' /ColorSpace /DeviceGray /BitsPerComponent 8 /Filter /ASCIIHexDecode /Length '+(bits.length+1)+' >>\nstream\n'+bits+'>\nendstream');
        const color=c.split(' ').map(x=>Math.round(+x*255).toString(16).padStart(2,'0')).join('');
        const im=add('<< /Type /XObject /Subtype /Image /Width 1 /Height 1 /ColorSpace /DeviceRGB /BitsPerComponent 8 /SMask '+alpha+' 0 R /Filter /ASCIIHexDecode /Length 7 >>\nstream\n'+color+'>\nendstream');
        p.images.push('/I'+im+' '+im+' 0 R');
        p.ops.push('q '+Math.min(570-x,canvas.width/3)+' 0 0 '+canvas.height/3+' '+x+' '+(792-t+size-canvas.height/3)+' cm /I'+im+' Do Q');return;
      }
    }
    p.ops.push('BT /F'+font+' '+size+' Tf '+c+' rg '+x+' '+(792-t)+' Td ('+esc(s)+') Tj ET');
  }
  const statuses={
    bad:['Gap','0.59 0.15 0.10','1 0.91 0.88'],
    warn:['Verify','0.46 0.29 0.04','1 0.95 0.80'],
    ok:['Met',teal,'0.86 0.96 0.92'],
    '':['Info',gray,'0.92 0.94 0.96']
  }
  const rowsOf=g=>g.raw||g.rows.map(r=>{
    const m=clean(r).match(/^(Gap|Verify|Met|Info) [-–—] (.*)$/)
    return m?[{Gap:'bad',Verify:'warn',Met:'ok',Info:''}[m[1]],m[2]]:['',r]
  })
  function badge(k,x,t,w=49,label=''){
    const [name,fg,bg]=statuses[k]||statuses['']
    rect(x,t,w,16,bg)
    text(label||name,x+7,t+11.5,9,2,fg)
  }
  const brand=clean(model.brand), next=clean(model.followup)
  function page(label,heading){
    p={ops:[],links:[],images:[]};pages.push(p);topic=heading;
    rect(0,0,612,56,navy);rect(42,18,4,20,'0.38 0.86 0.73')
    text('Vela',54,34,16,2,white)
    text(label,198,33,9,2,white)
    text('Prepared '+model.date,454,33,9,1,white)
    y=69
    if(brand){
      for (const line of wrap(brand,465,10)){text(line,42,y+9,10,2,teal);y+=13}
      y+=2
    }
    const big=wrap(heading,440,26).length>1?21:26
    for(const line of wrap(heading,big===26?460:528,big)){text(line,42,y+21,big,3);y+=big+4}
  }
  function space(h){if(y+h>731)page('CONTINUED',topic)}
  function heading(s,h=25){
    space(h+27);rect(42,y,528,1,rule); text(s.toUpperCase(),42,y+17,10,2,teal);y+=26;
  }
  function para(s,x=42,w=528,size=11,color=gray){
    for(const line of wrap(s,w,size)){space(size+4);text(line,x,y+size,size,1,color);y+=size+4}
  }
  const schools=model.schools||[]
  page('PLAN SUMMARY',model.headline||model.title||'Transfer plan')
  topic='Transfer plan'
  para(model.subtitle,42,528,10)
  y+=12
  if(schools.length){
    rect(42,y,528,24,navy)
    ;['School','Getting in','Program','Finishing','Earliest finish'].forEach((label,i)=>text(label,[52,176,264,352,440][i],y+16,10,2,white))
    y+=24
    schools.forEach((s,i)=>{
      space(28)
      if(!(i%2))rect(42,y,528,28,'0.96 0.97 0.98')
      text(s.name,52,y+18,11,2)
      s.sections.slice(0,3).forEach((g,j)=>{
        const rows=rowsOf(g)
        const count=k=>rows.filter(([v])=>v===k).length
        const k=g.state===''?'':['bad','warn','ok'].find(count)||''
        const tag=k==='bad'?count(k)+' gap'+(count(k)>1?'s':''):k==='warn'?count(k)+' to verify':k==='ok'?'Met':'Not checked'
        badge(k,170+j*88,y+6,78,tag)
      })
      text(s.partial?'Credits needed':s.finish||'Unknown',440,y+13,10.5,2)
      if(s.late!=null&&!(s.partial&&s.late<=0))text(s.late>0?s.late+' more than planned':s.late?-s.late+' to spare':'Fits the plan',440,y+24,8.5,1,s.late>0?statuses.bad[1]:teal)
      y+=28
    })
    y+=4
    para('A gap conflicts with a published requirement or the timeline. Verify means someone needs to confirm a detail. Earliest finish is a best case that assumes every credit counts.',42,528,9.5)
    y+=10
  }
  const actions=model.actions||[]
  const meeting=/^\d{4}-\d\d-\d\d$/.test(next)?new Date(next+'T12:00:00Z').toLocaleDateString('en-US',{month:'short',day:'numeric',year:'numeric',timeZone:'UTC'}):next
  heading('Next steps'+(meeting?'    /    Next meeting '+meeting:''))
  if(!actions.length)para('All checklist items reviewed. Recheck requirements with each school before applying.')
  for(const s of actions){
    const original=clean(s),prefix=original.match(/^(?:Student|Counselor|Family) · (?:[0-9-]+ · )?/)?.[0]||'',a=original.slice(prefix.length)
    const row=schools.flatMap(s=>s.sections.flatMap(rowsOf).map(([k,t])=>[k,clean(s.name+' · '+t)])).find(([,t])=>t===a)
    const k=row?.[0]||(/deadline has passed/i.test(a)?'bad':'')
    let item=a.replace(/ — confirm\.$/,' — request confirmation.')
    const short=a.match(/^(.+?) · (\d+(?:\.\d+)?) \/ (\d+(?:\.\d+)?) semesters (.+?) \((\d+) short\)\.$/)
    if(short)item=short[1]+' · Plan '+short[3]+' semesters '+short[4]+'. The current plan has '+short[2]+'.'
    else if(a.endsWith('McIntire admits transfers in fall only.'))item='UVA · Choose a fall entry term for McIntire or discuss a different program.'
    else if(a.endsWith('No prior bachelor’s degree — not met.'))item=a.split(' · ')[0]+' · Ask admissions about second-degree options before applying.'
    else if(a.endsWith('Beyond the first college semester at application — not met.'))item='UVA · Discuss a later entry term. Spring applicants must be beyond their first semester.'
    else if(/^(UVA|Virginia Tech) · (First Writing|Microeconomics|Introduction to Business|Calculus-based|ECON |ACIS )/.test(a)){
      const [name,course]=a.split(' · ')
      item=name+' · '+(k==='bad'?'Ask how to complete ':'Confirm credit for ')+course.split(' — ')[0]+'.'
    }
    item=prefix+item
    const h=wrap(item,455,10.5).length*14.5
    space(h+7)
    badge(k,42,y,51,k?'':'Plan')
    para(item,104,455,10.5,navy);y+=7
  }
  if(model.remaining)para('These are the first four. The full to-do list has '+model.remaining+' more.',42,528,9.5)
  if(clean(model.notes)){
    y+=6;heading('Notes',wrap(model.notes,528,10.5).length*14.5)
    para(model.notes,42,528,10.5,navy)
  }
  y+=12
  if(schools.length>7)page('ADVISING SUMMARY','Planning details')
  const profile=model.profile||[]
  const pairs=[]
  for(let i=0;i<profile.length;i+=2){
    const pair=profile.slice(i,i+2).map(s=>wrap(s,246,9.5))
    pairs.push({pair,h:Math.max(1,...pair.map(r=>r.length))*12+7})
  }
  heading('Academic profile',Math.min(500,pairs.reduce((n,r)=>n+r.h,0)))
  pairs.forEach(({pair,h},i)=>{
    space(h);if(i%2===0)rect(42,y,528,h,pale)
    pair.forEach((lines,j)=>lines.forEach((s,k)=>text(s,50+j*264,y+12.5+12*k,9.5)))
    y+=h
  })
  if(schools.length>7 && model.dates?.length){
    y+=15
    heading('Application dates',model.dates.length*22+46)
    for(const event of model.dates){
      space(22)
      text(event.name,50,y+12,10,2,navy)
      text(event.iso?(event.provisional?'Projected · ':'')+event.iso:'Confirm priority date',225,y+12,10,1,teal)
      y+=21
    }
    para('Check the linked school pages before filing. Maryland dates show regular deadlines. Penn State uses rolling review.',42,528,10)
  }
  schools.forEach((school,i)=>{
    page('SCHOOL REVIEW    /    '+String(i+1).padStart(2,'0'),school.campus||school.name)
    para(model.subtitle,42,528,10);if(school.why){y+=6;para((school.partial?'':school.finish+': ')+school.why,42,528,11.5,navy)}y+=12
    const links=(school.links||[]).filter(l=>/^https:\/\//i.test(l.url))
    const groups=school.sections.map(g=>({...g,data:rowsOf(g)}))
    const height=(size,pad)=>groups.reduce((sum,g)=>sum+33+g.data.reduce((n,[,s])=>n+Math.max(16,wrap(s,462,size).length*(size+4))+pad,0),0)+(links.length?26+links.length*21:0)
    const [size,pad]=[[11,10],[11,7],[10.5,6],[10,4],[9.5,3]].find(([s,a])=>height(s,a)+y<730)||[9.5,3]
    for(const group of groups){
      heading(group.title)
      for(const [k,s] of group.data){
        const h=Math.max(16,wrap(s,462,size).length*(size+4))
        space(h+pad)
        badge(k,42,y);const top=y
        para(s,103,462,size,navy)
        y=top+h+pad
      }
      y+=7
    }
    if(links.length)heading('Official sources',links.length*21)
    for(const l of links){
      const host=l.url.split('/')[2].replace(/^www\./,'')
      const lines=wrap(l.label+'  /  '+host,470,10.5)
      space(lines.length*14+7);const top=y
      for(const line of lines){text(line,42,y+11,10.5,1,teal);y+=14}
      text('Open',537,top+11,10,2,teal)
      p.links.push(add('<< /Type /Annot /Subtype /Link /Rect [42 '+(792-y-2)+' 570 '+(792-top)+'] /Border [0 0 0] /A << /S /URI /URI ('+esc(l.url)+') >> >>'));y+=7
    }
  })
  const ids=pages.map((a,i)=>{
    p=a;rect(42,745,528,1,rule);text('Confirm credit and degree plans with each school. These checks do not guarantee admission.',42,764,9,1,gray);
    text('Page '+(i+1)+' of '+pages.length,513,764,9,1,gray);
    const stream=p.ops.join('\n')+'\n';
    const content=add('<< /Length '+stream.length+' >>\nstream\n'+stream+'endstream');
    return add('<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 3 0 R /F2 4 0 R /F3 5 0 R >> /XObject << '+p.images.join(' ')+' >> >> /Contents '+content+' 0 R /Annots ['+p.links.map(id=>id+' 0 R').join(' ')+'] >>');
  });
  pdf[2]='<< /Type /Pages /Count '+ids.length+' /Kids ['+ids.map(id=>id+' 0 R').join(' ')+'] >>';
  let out='%PDF-1.4\n',xref='0000000000 65535 f \n';
  for(let i=1;i<pdf.length;i++){xref+=String(out.length).padStart(10,'0')+' 00000 n \n';out+=i+' 0 obj\n'+pdf[i]+'\nendobj\n'}
  const offset=out.length;
  out+='xref\n0 '+pdf.length+'\n'+xref+'trailer\n<< /Size '+pdf.length+' /Root 1 0 R >>\nstartxref\n'+offset+'\n%%EOF\n';
  return new TextEncoder().encode(out);
}
if(typeof module!=='undefined'&&module.exports){module.exports=makePDF;module.exports.makePDF=makePDF}
