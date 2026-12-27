// Local, self-contained illustrations. Image layers stay replaceable in the inspector.
function svg(w:number,h:number,shape:string) {
  return 'data:image/svg+xml,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="'+w+'" height="'+h+'" viewBox="0 0 '+w+' '+h+'">'+shape+'</svg>');
}
const repeat=(count:number,draw:(i:number)=>string)=>Array.from({length:count},(_,i)=>draw(i)).join('');
const rect=(fill:string)=>'<rect width="100%" height="100%" fill="'+fill+'"/>';
const circle=(x:number,y:number,r:number,fill:string)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+fill+'"/>';
const sky='<defs><linearGradient id="a" x2="0" y2="1"><stop stop-color="#6495bc"/><stop offset="1" stop-color="#fbebca"/></linearGradient></defs>';
export const coast = svg(600,360,sky+rect('url(#a)')+circle(375,125,64,'#fff2cf')+
  '<path fill="#286971" d="M0 183h600v177H0z"/><path fill="#ffde9b" d="M0 125l121 56 81 82 398 25v72H0z"/>'+
  '<path fill="#173b43" d="M600 76l-70 65-65 22-70 56 56 23 149-5zM0 35l78 109 65 51-143 27z"/>'+
  repeat(22,i=>'<path stroke="#fffaeb" stroke-opacity=".68" stroke-width="2" d="M'+(330+Math.sin(i*19)*45)+' '+(190+i*3)+'h'+(12+i*3)+'"/>')+
  '<path fill="#f9efe1" d="M180 187l47-89v89zM231 122v65h27z"/><path fill="#142e3c" d="M175 193h86l-8 10h-64z"/>');
export const lamp=svg(480,340,rect('#ebdfcd')+'<ellipse cx="243" cy="292" rx="137" ry="8" fill="#d7c6af"/>'+
  '<path stroke="#2c2119" stroke-width="4" d="M240 0v125"/>'+circle(240,184,39,'#fffddb')+
  '<path fill="#97380f" d="M124 190q2-89 116-89t116 89z"/><path fill="#e96c2c" d="M124 190q2-89 116-89 45 0 51 89z"/><path fill="#f48d47" d="M124 190q2-89 116-89-47 3-62 89z"/><path fill="#3d3126" d="M227 80h26v24h-26z"/><path fill="#732b16" d="M100 186h280v8H100z"/>');
export const orbit=svg(500,380,rect('#14162b')+circle(258,184,121,'#fe723e')+
  '<g transform="rotate(-29 250 190)" fill="none" stroke="#f9d496">'+
  repeat(14,i=>'<ellipse cx="250" cy="190" rx="'+(145+i*9)+'" ry="'+(7+i*3)+'"/>')+'</g>'+
  circle(136,83,10,'#fff1c4')+circle(409,228,22,'#b4acf3'));
export const bloom=svg(400,360,rect('#e9e4ff')+repeat(14,i=>'<ellipse cx="200" cy="105" rx="34" ry="82" fill="#5944db" transform="rotate('+i*360/14+' 200 180)"/>')+circle(200,180,58,'#ffc545'));
export const record=svg(360,360,rect('#e4a6bb')+circle(180,180,158,'#171519')+
  repeat(22,i=>'<circle fill="none" stroke="#ffffff24" cx="180" cy="180" r="'+(74+i*3.6)+'"/>')+
  circle(180,180,61,'#ff6328')+circle(180,180,8,'#171519'));
export const coffee=svg(360,320,rect('#bcc4a3')+'<path fill="#69432b" d="M102 39h150l29 245H79z"/><path fill="#a96535" d="M102 39h136l3 245H79z"/><path fill="#ecdca0" d="M100 85h124v126H100z"/>'+
  circle(163,134,34,'#a4442c')+'<path fill="#eed69e" d="M133 155l28-42 15 20 19-15v47z"/><path stroke="#653516" stroke-width="6" d="M118 188h86M104 52h133M91 265h143"/>');
export const cloud=svg(225,118,repeat(19,x=>repeat(10,y=>
  ((x-5)**2+(y-6)**2<10 || (x-9)**2+(y-4)**2<16 || (x-13)**2+(y-6)**2<10 || y>5&&y<9&&x>4&&x<14)
    ?circle(x*12+6,y*11+5,4.6-y*.18,y<6?'#f3f4e7':'#acafc0'):'')));
export const wave=svg(480,260,rect('#d3f56c')+repeat(26,i=>'<path d="M-10 '+(i*8+68)+' Q110 '+(i*9-140)+' 233 '+(i*7+48)+' T500 '+(i*9-40)+'" fill="none" stroke="#152923" stroke-width="3"/>'));
export const map=svg(540,260,rect('#e4eada')+'<g stroke="#fff" fill="none" stroke-width="6" transform="rotate(-20 270 130)">'+
  repeat(16,i=>'<path d="M'+(i*42-50)+' -100v520"/>')+repeat(9,i=>'<path d="M-100 '+(i*55-90)+'h780"/>')+
  '</g><path fill="none" stroke="#99cbe9" stroke-width="36" d="M-20 60Q245 290 320 148T598 120"/><path fill="none" stroke="#304dd9" stroke-width="7" d="M83 62l75 167 188-68-26-76 104-35"/>'+
  circle(83,62,10,'#304dd9')+circle(424,50,18,'#304dd9')+circle(424,50,9,'#fff'));
export const trend=svg(480,120,'<path fill="#dbf5ed" d="M0 103L60 86 96 94 149 45 192 66 216 52 287 78 335 30 367 46 424 22 480 8V120H0z"/><path fill="none" stroke="#148365" stroke-width="5" d="M0 103L60 86 96 94 149 45 192 66 216 52 287 78 335 30 367 46 424 22 480 8"/>');
