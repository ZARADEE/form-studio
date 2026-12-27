import { readFile, mkdir, writeFile } from 'node:fs/promises';
import JSZip from 'jszip';
import { createNode,createProject } from '../src/core/registry/materials';
import { newId,parseProject,type DesignNode,type NodeStyle } from '../src/core/schema/project';

const project=createProject('山居图鉴');
const picture=(await readFile('src/assets/materials/alpine-hero.txt','utf8')).trim();
const paper='#f5f4ef', ink='#1b2430', blue='#304fa9';
function frame(parent:DesignNode|null,name:string,x:number,y:number,w:number|string,h:number,background:string,style:NodeStyle={}) {
  const n=createNode('container',x,y); n.container='free';n.name=name;
  n.style={width:w,height:h,background,...style};
  project.nodes[n.id]=n;parent?.children.push(n.id);return n;
}
function label(parent:DesignNode,name:string,text:string,x:number,y:number,width:number,fontSize:number,style:NodeStyle={}) {
  const n=createNode('text',x,y);
  n.name=name;n.props.text=text;n.style={width,fontSize,color:ink,lineHeight:1.25,fontWeight:500,...style};
  parent.children.push(n.id);project.nodes[n.id]=n;return n;
}
function photo(parent:DesignNode,x:number,y:number,width:number,height:number) {
  const n=createNode('image',x,y); n.props={src:picture,alt:'雪峰与住宅',sourceUrl:'https://ownai.icu/prompts/2132501617830313985'};
  n.name='蓝调雪山'; n.style={width,height,borderRadius:18,objectFit:'cover'};
  parent.children.push(n.id);project.nodes[n.id]=n;return n;
}
function button(parent:DesignNode,text:string,x:number,y:number,pageId:string) {
  const n=createNode('button',x,y);n.name=text;n.props={text,pageId};
  n.style={width:174,height:48,background:ink,color:'#ffffff',borderRadius:25,fontSize:15,fontWeight:500};
  n.hover={background:blue,color:'#ffffff',boxShadow:'0 10px 20px #18348430'};n.hoverDuration=240;
  parent.children.push(n.id);project.nodes[n.id]=n;return n;
}
const first=project.pages[0];
const home=project.nodes[first.rootNodeId];
home.style={width:'100%',height:760,background:paper}; home.responsive.mobile={height:1086};home.responsive.tablet={height:980};
const details=frame(null,'页面画布',0,0,'100%',760,ink);
const second={id:newId(),name:'建筑详情',route:'/alpine',rootNodeId:details.id};
project.pages.push(second);
function responsive(n:DesignNode,mobile:NodeStyle,tablet:NodeStyle=mobile) {
  n.responsive={mobile,tablet};
}
const mark=label(home,'品牌','山居图鉴    /    RIDGE',38,29,260,17,{fontWeight:700,letterSpacing:1});
responsive(mark,{left:22});
const season=label(home,'期号','VOL. 01     —     ALPINE COLLECTION',700,33,340,11,{letterSpacing:2,textAlign:'right'});
responsive(season,{display:'none'},{left:380});
const hero=photo(home,38,86,610,465);
responsive(hero,{left:20,top:80,width:350,height:286},{left:30,top:86,width:708,height:382});
const lead=frame(home,'主标题卡片',666,86,376,465,'#e1e6f0',{borderRadius:18});
responsive(lead,{left:20,top:384,width:350,height:384},{left:30,top:485,width:708,height:300});
label(lead,'编号','01    /    ARCHITECTURE',27,30,300,11,{letterSpacing:2,color:blue,fontWeight:700});
const main=label(lead,'主标题','住进山间\n的暮色里。',24,96,322,53,{fontWeight:600,lineHeight:1.17,letterSpacing:-2});
responsive(main,{top:72,fontSize:45},{top:90,fontSize:46});
const intro=label(lead,'简介','松林之上，雪线之下。\n一扇窗，收藏整座山谷的蓝调时刻。',28,277,309,15,{lineHeight:1.8,color:'#45516c'});
responsive(intro,{top:205},{top:100,left:360});
const cta=button(lead,'查看建筑    ↗',28,387,second.id);
responsive(cta,{top:303},{left:360,top:198});
const cards=[['海拔   /   ELEVATION','1,840 m','#fff'],['建筑类型   /   TYPE','山地住宅','#dfdfd0'],['建筑档案   /   ARCHIVE','No. 001',ink]];
cards.forEach(([name,text,bg],i)=>{
  const card=frame(home,'指标卡片 '+(i+1),38+340*i,571,324,150,bg,{borderRadius:17});
  responsive(card,{left:20,top:786+i*94,width:350,height:82},{left:30+i*240,top:806,width:226,height:144});
  const c=i===2?paper:ink;
  const tag=label(card,'指标名称',name,23,22,205,11,{color:c,letterSpacing:1.5});
  responsive(tag,{width:130,top:34,fontSize:10},{width:192});
  const value=label(card,'指标内容',text,23,68,265,40,{color:c,fontWeight:500,letterSpacing:-1});
  responsive(value,{left:165,top:23,fontSize:26,width:165,textAlign:'right'},{fontSize:32,width:180});
});
const detailImage=photo(details,28,28,1024,480);
responsive(detailImage,{left:18,top:18,width:354,height:372},{width:712});
const title=label(details,'建筑名','山谷公寓   /   Halden Peaks',42,560,680,41,{color:paper,fontFamily:'Georgia, serif'});
responsive(title,{left:20,width:344,top:438,fontSize:25},{fontSize:33});
const sub=label(details,'说明','木结构与玻璃围合的空间，向远处的雪峰敞开。',44,645,600,16,{color:'#c6cea9'});
responsive(sub,{left:22,top:510,width:324,fontSize:15,lineHeight:1.7},{width:430});
const back=button(details,'←    返回图鉴',850,606,first.id);
Object.assign(back.style,{background:paper,color:ink});responsive(back,{left:22,top:618},{left:550});
const zip=new JSZip();
zip.file('manifest.json',JSON.stringify({format:'form-studio',schemaVersion:1,projectFile:'project.json'}));
zip.file('project.json',JSON.stringify(parseProject(project)));
await mkdir('release/examples',{recursive:true});
await writeFile('release/examples/Ridge.form.zip',await zip.generateAsync({type:'nodebuffer',compression:'DEFLATE'}));
