import type { DesignNode, NodeStyle, fieldTypes } from '../../schema/project';
import { createNode } from '../materials';
import type { LibraryMaterial } from '../library';

type Style = NodeStyle;
export type Piece = {
  name: string; type: DesignNode['component']['type']; style: Style;
  children?: Piece[]; props?: DesignNode['props']; hover?: Style; mobile?: Style; tablet?: Style;
};
export type Recipe = [id:string, name:string, description:string, design:Piece, reference?:string];

export const ink = '#192222', muted = '#69737d', line = '#e1e6e9', blue = '#345ae6';
export const mono = 'Consolas, monospace', serif = 'Georgia, "SimSun", serif';
export const border = '1px solid '+line;

export function box(name:string, style:Style, ...children:Piece[]):Piece {
  return {type:'container', name, style, children};
}
export const row = (name:string,style:Style,...c:Piece[]) =>
  box(name,{flexDirection:'row',alignItems:'center',gap:10,...style},...c);
export const stack = (name:string,...c:Piece[]) => box(name,{gap:5,flex:1},...c);
export const card = (height:number,style:Style,...c:Piece[]) =>
  box('卡片',{width:360,height,padding:22,gap:14,background:'#ffffff',borderRadius:22,color:ink,...style},...c);
export function text(value:string,size=14,style:Style={},name?:string):Piece {
  return {type:'text', name:name || value.split('\n')[0].trim().slice(0,24),props:{text:value},style:{fontSize:size,lineHeight:1.28,...style}};
}
export const title = (value:string,size=24,style:Style={})=>text(value,size,{fontWeight:650,letterSpacing:-.6,...style},'标题');
export const note = (value:string,style:Style={})=>text(value,12,{color:muted,...style});
export const tag = (value:string,bg='#ebf0f1',color=ink)=>text(value,11,{background:bg,color,borderRadius:50,padding:'5px 10px',fontWeight:600,alignSelf:'center'});
export const mark = (value:string,bg=ink,color='#fff',d=40)=>box('图标',{width:d,height:d,borderRadius:d/2,background:bg,color,alignItems:'center',justifyContent:'center'},text(value,Math.round(d*.44),{fontWeight:600}));
export function button(value:string,bg=ink,color='#fff',style:Style={},hover:Style={opacity:.82}):Piece {
  return {type:'button',name:value.trim().slice(0,22),props:{text:value},style:{height:42,fontSize:14,fontWeight:600,background:bg,color,borderRadius:12,...style},hover};
}
export const small = (value:string,bg=ink,color='#fff',style:Style={})=>button(value,bg,color,{height:34,width:88,fontSize:12,borderRadius:24,...style});
export function field(name:string,type:typeof fieldTypes[number],value:string,style:Style={},options=''):Piece {
  const plain=type==='checkbox'||type==='switch'||type==='range';
  return {name,type:'input',props:{text:value,fieldType:type,options},style:{
    height:plain?26:44,fontSize:14,color:ink,accentColor:blue,
    ...(!plain?{background:'#ffffff',padding:'0 13px',border,borderRadius:11}:{}),...style,
  }};
}
export function image(name:string,src:string,style:Style):Piece {
  return {type:'image',name,props:{src,alt:name},style:{objectFit:'cover',...style}};
}
export const bar=(n:number,color=blue,bg='#ebedf1',height=8)=>box('进度槽',{height,borderRadius:30,background:bg},box('进度',{background:color,borderRadius:30,width:n+'%',height:'100%'}));
export function bars(values:number[],height:number,color:string,other?:string) {
  return row('柱状图',{height,alignItems:'flex-end',gap:4},...values.map((v,i)=>
    box('第 '+(i+1)+' 柱',{height:v+'%',flex:1,borderRadius:4,background:other && v<80?other:color})));
}
export function materialize(base:LibraryMaterial,piece:Piece) {
  const nodes:Record<string,DesignNode>={};
  function build(p:Piece) {
    const n=createNode(p.type,0,0);
    n.name=p.name;
    n.props={...p.props};
    n.style={...p.style};
    if(p.hover){n.hover={...p.hover};n.hoverDuration=210;}
    if(p.mobile)n.responsive.mobile={...p.mobile};
    if(p.tablet)n.responsive.tablet={...p.tablet};
    if(p.style.gridTemplateColumns)n.container='grid';
    nodes[n.id]=n;
    n.children=(p.children || []).map(child=>build(child).id);
    return n;
  }
  const root=build(piece);
  root.name=base.name;
  if(base.source)root.props.sourceUrl=base.source;
  return {...base,nodes,rootId:root.id};
}
