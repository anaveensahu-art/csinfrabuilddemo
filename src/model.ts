export type Unit = 'ft' | 'm'
export type Road = 'North' | 'South' | 'East' | 'West'
export type Brief = { w:number; d:number; road:Road; floors:number; beds:number; baths:number; parking:number; balcony:boolean; front:number; rear:number; left:number; right:number }
export type Pt = [number, number]
export type RoomKind = 'bed'|'living'|'kitchen'|'dining'|'bath'|'parking'|'hall'|'study'|'balcony'|'stairs'
export type Room = { id:string; name:string; kind:RoomKind; x:number; y:number; w:number; d:number }
export type Wall = { id:string; a:Pt; b:Pt; t:number; outer:boolean }
export type Opening = { id:string; wall:string; at:number; w:number; kind:'door'|'window'; flip?:boolean; slide?:boolean }
export type Floor = { id:string; name:string; rooms:Room[]; walls:Wall[]; openings:Opening[] }
export type Model = { version:1; unit:'mm'; brief:Brief; candidate:number; height:number; floors:Floor[] }
export const initial:Brief = {w:9144,d:13716,road:'South',floors:1,beds:2,baths:2,parking:1,balcony:false,front:1219.2,rear:914.4,left:609.6,right:609.6}
export const factor=(u:Unit)=>u==='ft'?304.8:1000
export const length=(n:number,u:Unit)=>+(n/factor(u)).toFixed(2)
export const area=(n:number,u:Unit)=>Math.round(n/factor(u)**2).toLocaleString('en-US')
export const areaUnit=(u:Unit)=>u==='ft'?'ft²':'m²'
export const scaleLabel=(n:number,u:Unit)=>{if(u==='m')return `${length(n,u)} m`;const inches=Math.round(n/25.4);return `${Math.floor(inches/12)}′–${inches%12}″`}
export const dist=(a:Pt,b:Pt)=>Math.hypot(a[0]-b[0],a[1]-b[1])
export const mix=(a:Pt,b:Pt,t:number):Pt=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t]
export const uid=()=>crypto.randomUUID()
export function makeModel(brief:Brief,candidate=0):Model {
  const {w,d,left,right,front,rear}=brief
  const bw=w-left-right, bd=d-front-rear
  const xx=(v:number)=>Math.round(left+bw*(candidate ? 1-v/7600+0.045*Math.sin(Math.PI*v/7600) : v/7600))
  const yy=(v:number)=>Math.round(rear+bd*v/11200)
  const xy=(x:number,y:number):Pt=>[xx(x),yy(y)]
  const floors:Floor[]=Array.from({length:brief.floors},(_,fi)=>{
    const rooms:Room[]=[], walls:Wall[]=[], openings:Opening[]=[]
    const count=Math.floor(brief.beds/brief.floors)+(fi<brief.beds%brief.floors?1:0)
    const baths=Math.floor(brief.baths/brief.floors)+(fi<brief.baths%brief.floors?1:0)
    const prior=fi*Math.floor(brief.beds/brief.floors)+Math.min(fi,brief.beds%brief.floors)
    function room(id:string,name:string,kind:RoomKind,x:number,y:number,x2:number,y2:number){const a=xy(x,y),b=xy(x2,y2);rooms.push({id,name,kind,x:Math.min(a[0],b[0]),y:a[1],w:Math.abs(b[0]-a[0]),d:b[1]-a[1]})}
    function wall(id:string,x:number,y:number,x2:number,y2:number,outer=false){walls.push({id,a:xy(x,y),b:xy(x2,y2),t:outer?190:115,outer})}
    function opening(id:string,wallId:string,at:number,width:number,kind:'door'|'window',flip=false,slide=false){const wl=walls.find(a=>a.id===wallId)!;openings.push({id,wall:wallId,at,w:Math.min(width,dist(wl.a,wl.b)*Math.min(at,1-at)*1.96),kind,flip,slide})}
    const bed=(id:string,num:number,x:number,y:number,x2:number,y2:number)=>room(id,prior+num===1?'Primary Bedroom':`Bedroom ${String(prior+num).padStart(2,'0')}`,'bed',x,y,x2,y2)
    if(count>=2)bed('back-left',2,0,0,3560,3370);else room('back-left','Study','study',0,0,3560,3370)
    if(count>=1)bed('back-right',1,3560,0,7600,3370);else room('back-right','Family Lounge','living',3560,0,7600,3370)
    room('kitchen',fi?'Upper Lounge':'Kitchen',fi?'living':'kitchen',0,3370,2860,6920)
    room('hall',brief.floors>1?'Stairs':'Hallway',brief.floors>1?'stairs':'hall',2860,3370,4510,6920)
    if(baths)room('bath1',baths===1?'Bathroom':'Bath 01','bath',4510,3370,6055,4930);else room('bath1','Linen','study',4510,3370,6055,4930)
    if(baths>=2)room('bath2','Bath 02','bath',6055,3370,7600,4930);else room('bath2','Utility','study',6055,3370,7600,4930)
    if(count>=3)bed('dining',3,4510,4930,7600,6920);else if(baths>=3)room('dining','Bath 03','bath',4510,4930,7600,6920);else room('dining','Dining','dining',4510,4930,7600,6920)
    if(fi===0&&brief.parking)room('parking','Parking','parking',0,6920,3000,11200);else room('parking','Studio','study',0,6920,3000,11200)
    if(count>=4)bed('living',4,3000,6920,7600,11200);else room('living','Living Room','living',3000,6920,7600,11200)
    if(brief.balcony&&fi===brief.floors-1&&front>350) {const a=xy(4300,11200),b=xy(7400,11200);rooms.push({id:'balcony',name:'Balcony',kind:'balcony',x:Math.min(a[0],b[0]),y:a[1],w:Math.abs(b[0]-a[0]),d:Math.min(front-180,1250)})}
    wall('north',0,0,7600,0,true);wall('west',0,0,0,11200,true);wall('east',7600,0,7600,11200,true);wall('south',0,11200,7600,11200,true)
    wall('bed-center',3560,0,3560,3370);wall('bed-l',0,3370,3560,3370);wall('bed-r',3560,3370,7600,3370)
    wall('kitchen',2860,3370,2860,6920);wall('hall',4510,3370,4510,6920);wall('baths',6055,3370,6055,4930);wall('bath-a',4510,4930,6055,4930);wall('bath-b',6055,4930,7600,4930)
    wall('mid-l',0,6920,3000,6920);wall('mid-h',3000,6920,4510,6920);wall('mid-r',4510,6920,7600,6920);wall('garage',3000,6920,3000,11200)
    opening('n1','north',.23,1590,'window');opening('n2','north',.73,1790,'window');opening('w1','west',.15,1100,'window');opening('w2','west',.45,1300,'window');opening('e1','east',.155,1150,'window');opening('e2','east',.365,720,'window');opening('e3','east',.525,1300,'window');opening('e4','east',.81,1550,'window');opening('s1','south',.20,fi===0&&brief.parking?2380:1200,fi===0&&brief.parking?'door':'window',false,true);opening('s2','south',.51,920,'door',true);opening('s3','south',.77,1500,'window')
    opening('bl','bed-l',.86,765,'door',true);opening('br','bed-r',.13,790,'door');opening('kt','kitchen',.69,815,'door');opening('dh','hall',.71,880,'door',false,count<3);opening('b1','bath-a',.53,625,'door',true);opening('b2','bath-b',.48,625,'door',true);opening('ml','mid-h',.54,1060,'door',false,true);opening('mr','mid-r',.51,1450,'door',false,true);opening('g','garage',.37,780,'door',true)
    return {id:`f${fi}`,name:fi===0?'Ground floor':`Floor ${String(fi).padStart(2,'0')}`,rooms,walls,openings}
  })
  return {version:1,unit:'mm',brief:{...brief},candidate,height:3000,floors}
}
export const floorArea=(f:Floor)=>f.rooms.filter(r=>r.kind!=='balcony').reduce((s,r)=>s+r.w*r.d,0)
export const roomArea=(r:Room)=>Math.max(0,(r.w-140)*(r.d-140))
export function metrics(m:Model){const plot=m.brief.w*m.brief.d, footprint=floorArea(m.floors[0]), built=m.floors.reduce((s,f)=>s+floorArea(f),0), all=m.floors.flatMap(f=>f.rooms);return {plot,footprint,built,carpet:all.filter(r=>!['parking','balcony','stairs'].includes(r.kind)).reduce((s,r)=>s+roomArea(r),0),coverage:100*footprint/plot,far:built/plot}}
export function gaps(m:Model){const points=m.floors.flatMap(f=>[...f.rooms.flatMap(r=>[[r.x,r.y],[r.x+r.w,r.y+r.d]]),...f.walls.flatMap(w=>[w.a,w.b])]);return {front:m.brief.d-Math.max(...points.map(p=>p[1])),rear:Math.min(...points.map(p=>p[1])),left:Math.min(...points.map(p=>p[0])),right:m.brief.w-Math.max(...points.map(p=>p[0]))}}
export function quantities(m:Model){const ws=m.floors.flatMap(f=>f.walls.map(w=>({w,os:f.openings.filter(o=>o.wall===w.id)})));const gross=ws.reduce((s,{w})=>s+dist(w.a,w.b)*m.height,0);const holes=ws.reduce((s,{os})=>s+os.reduce((n,o)=>n+o.w*(o.kind==='door'?2100:1200),0),0);const volume=ws.reduce((s,{w,os})=>s+(dist(w.a,w.b)*m.height-os.reduce((n,o)=>n+o.w*(o.kind==='door'?2100:1200),0))*w.t,0);const cfg=metrics(m);return {wallLength:ws.reduce((s,{w})=>s+dist(w.a,w.b),0)/1000,wallArea:(gross-holes)/1e6,volume:volume/1e9,floor:cfg.built/1e6,doors:m.floors.flatMap(f=>f.openings).filter(o=>o.kind==='door').length,windows:m.floors.flatMap(f=>f.openings).filter(o=>o.kind==='window').length}}
export function download(name:string,data:Blob){const url=URL.createObjectURL(data);const a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),2000)}
export async function exportPlan(svg:SVGSVGElement,format:'svg'|'png'){const clone=svg.cloneNode(true) as SVGSVGElement;clone.setAttribute('xmlns','http://www.w3.org/2000/svg');clone.setAttribute('width','1600');clone.setAttribute('height','1800');clone.removeAttribute('class');const blob=new Blob([new XMLSerializer().serializeToString(clone)],{type:'image/svg+xml;charset=utf-8'});if(format==='svg'){download('csinfrabuild-plan.svg',blob);return}const url=URL.createObjectURL(blob);try{const img=new Image();img.src=url;await img.decode();const canvas=document.createElement('canvas');canvas.width=1600;canvas.height=1800;const ctx=canvas.getContext('2d')!;ctx.fillStyle='#f8fafc';ctx.fillRect(0,0,1600,1800);ctx.drawImage(img,0,0);canvas.toBlob(b=>b&&download('csinfrabuild-plan.png',b))}finally{URL.revokeObjectURL(url)}}
export function exportDXF(f:Floor){const lines=['0','SECTION','2','HEADER','9','$INSUNITS','70','4','0','ENDSEC','0','SECTION','2','ENTITIES'];const line=(a:Pt,b:Pt,layer:string)=>lines.push('0','LINE','8',layer,'10',String(a[0]),'20',String(-a[1]),'30','0','11',String(b[0]),'21',String(-b[1]),'31','0');f.walls.forEach(w=>{const l=dist(w.a,w.b);const os=f.openings.filter(o=>o.wall===w.id).sort((a,b)=>a.at-b.at);let end=0;for(const o of os){const p=o.at-o.w/(2*l),q=o.at+o.w/(2*l);if(p>end)line(mix(w.a,w.b,end),mix(w.a,w.b,p),'WALLS');line(mix(w.a,w.b,p),mix(w.a,w.b,q),o.kind.toUpperCase()+'S');end=Math.max(end,q)}if(end<1)line(mix(w.a,w.b,end),w.b,'WALLS')});lines.push('0','ENDSEC','0','EOF');download('csinfrabuild-floor.dxf',new Blob([lines.join('\r\n')],{type:'application/dxf'}))}
