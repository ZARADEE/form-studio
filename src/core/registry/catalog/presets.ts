import type { NodeStyle } from '../../schema/project';
import { ink, mono, serif } from './parts';

export type Finish = {
  id:string; name:string; category:string; description:string; kind:'preset';
  style:NodeStyle; hover?:NodeStyle; hoverDuration?:number;
};
export const finishes:Finish[]=[];
function add(id:string,category:string,name:string,description:string,style:NodeStyle,hover?:NodeStyle) {
  finishes.push({id:'finish-'+id,kind:'preset',category,name,description,style:{background:'#ffffff',color:ink,
    border:'none',borderRadius:16,boxShadow:'none',...style},...(hover?{hover,hoverDuration:230}:{})});
}
type Swatch = [string,string,string,string];
const surfaces: Swatch[] = [
  ['linen','亚麻原纸','#f3eee1','#433827'],['charcoal','黑铅工作台','#232528','#eeeae2'],
  ['porcelain','青瓷浅釉','#dcedea','#134c46'],['sakura','樱色便笺','#f9e4ed','#812f5b'],
  ['ice','极地蓝白','#eaf2ff','#254595'],['moss','橄榄苔绿','#354534','#edfac7'],
  ['dune','土砖陶器','#904130','#fff0db'],['violet','午夜紫罗兰','#352c5c','#f3eaff'],
];
for(const [id,name,background,color] of surfaces)
  add(id,'界面配色',name,'面板 · 低对比描边与同色系悬停',{background,color,border:'1px solid '+color+'30'},{border:'1px solid '+color+'90'});
const gradients:Swatch[]=[
  ['apricot','日落杏子','116deg,#ffdec3,#fb9b86 56%,#ef83ac','#50212c'],
  ['harbor','海港暮蓝','150deg,#102247,#205186 48%,#3b71ae','#ffffff'],
  ['lily','睡莲浮光','36deg,#8bdac2,#d3f1ad 50%,#ffffbb','#174039'],
  ['prism','偏光棱镜','128deg,#b0cffb,#dfc9fa 35%,#ffdae8 70%,#fbf0cb','#36295e'],
  ['lava','熔岩峡谷','25deg,#310e28,#812343 38%,#bd4421','#fff9f0'],
  ['tea','抹茶牛乳','180deg,#ffffe9 12%,#ccd2a6 76%,#9fba86','#25361b'],
  ['platinum','液态银','118deg,#8f9ca8,#e6f3f7 28%,#a9bac4 52%,#edf2f5 82%,#9aa7b8','#192735'],
  ['ultra','深空蓝紫','135deg,#191444,#4634a1 54%,#4b62c8','#ffffff'],
];
for(const [id,name,stops,color] of gradients)
  add(id,'线性渐变',name,'渐变背景 · 可在填充值中调整角度与色标',{background:'linear-gradient('+stops+')',color});
const meshes: [string,string,string,string,string,string][]=[
  ['aurora','青绿极光','#09173c','#07645d','#29318b','#edfff8'],
  ['peach','蜜桃汽水','#ffebc2','#ffa5a2','#ffcced','#5c1938'],
  ['lagoon','泻湖浅滩','#eaf8c7','#60d4be','#9bbaff','#153239'],
  ['iris','鸢尾柔焦','#dad0ff','#feaebc','#85b7ff','#272148'],
  ['plum','梅子星云','#230e37','#80265e','#4926a1','#fff0fc'],
  ['mist','晨雾山林','#d4dfdc','#e8e7bf','#acc4b6','#203e36'],
  ['coal','暗火余晖','#190e1c','#8d3928','#41245e','#fff4dc'],
  ['lemon','柠檬冰沙','#e8ffd7','#fcca60','#9ce1ff','#17412d'],
];
for(const [id,name,base,a,b,color] of meshes)
  add(id,'网格光晕',name,'双径向色团 · 柔光背景',{color,background:'radial-gradient(ellipse at 6% 15%,'+a+',transparent 69%),radial-gradient(ellipse at 94% 90%,'+b+',transparent 68%),'+base});
const patterns:Swatch[]=[
  ['dot','工程点纸','radial-gradient(#49666455 1px,transparent 1.3px) 0 0/13px 13px,#eff4ec','#1a3832'],
  ['blueprint','蓝图坐标','linear-gradient(#ffffff26 1px,transparent 1px) 0 0/22px 22px,linear-gradient(90deg,#ffffff26 1px,transparent 1px) 0 0/22px 22px,#234cab','#ffffff'],
  ['stripes','丝绸斜纹','repeating-linear-gradient(125deg,#623750 0 7px,#683d57 7px 12px)','#fff5e2'],
  ['chess','奶油棋盘','repeating-conic-gradient(#f7ecd6 0 25%,#e9dabb 0 50%) 0 0/32px 32px','#463217'],
  ['ledger','复古横线','repeating-linear-gradient(#fffce8 0 21px,#d8dcc3 21px 22px)','#243736'],
  ['vinyl','黑胶声纹','repeating-radial-gradient(circle at 90% 0,#15171c 0 6px,#303138 7px 8px)','#e9ebf5'],
  ['graph','菱格织布','repeating-linear-gradient(45deg,#ead7f4 0 2px,transparent 2px 17px),repeating-linear-gradient(-45deg,#ead7f4 0 2px,#f7eefb 2px 17px)','#4c2759'],
  ['scan','终端扫描线','repeating-linear-gradient(0deg,#102e25 0 3px,#17372d 3px 5px)','#92ffc8'],
];
for(const [id,name,background,color] of patterns)add(id,'纹理图案',name,'纯 CSS 纹理 · 任意尺寸平铺',{background,color,borderRadius:10});
const switches:Swatch[]=[
  ['indigo','钴蓝实心','#345ae6','#ffffff'],['grass','荧光青柠','#c8f449','#171c13'],
  ['ink','墨色反白','#17181c','#f8f7f2'],['red','朱砂印章','#be342c','#fff5ee'],
  ['mint','薄荷糖衣','#92ead6','#123c3d'],['gold','琥珀糖块','#ffb632','#492407'],
  ['lilac','丁香软糖','#bca4fa','#241651'],['marine','深海松石','#006a72','#f3fffe'],
];
for(const [id,name,background,color] of switches){
  add(id,'悬停按钮',name,'操作按钮 · 悬停反色与浮起投影',{background,color,borderRadius:12,fontWeight:650,border:'1px solid '+background},
    {background:color,color:background,boxShadow:'0 7px 20px '+background+'45'});
}
const signals:Swatch[]=[
  ['success','成功 · 松绿','#d3f7e3','#11603f'],['warning','注意 · 蜂蜜','#fff1c4','#825111'],
  ['error','错误 · 玫红','#ffe1e4','#98233c'],['info','通知 · 晴蓝','#ddedff','#1b4eba'],
  ['draft','草稿 · 锌灰','#e8e9ef','#414353'],['queue','排队 · 芋紫','#eee6ff','#6935a8'],
  ['order','配送 · 橙花','#ffe7d4','#903c0d'],['live','在线 · 翡翠','#c1f7f4','#005e60'],
];
for(const [id,name,background,color] of signals)
  add(id,'状态标签',name,'标签与提示 · 胶囊边框',{background,color,borderRadius:999,border:'1px solid '+color+'47',fontSize:13,fontWeight:600},{boxShadow:'0 0 0 3px '+background});
const edges:[string,string,NodeStyle,NodeStyle][]=[
  ['block','硬边海报',{background:'#ffc939',border:'2px solid #232323',borderRadius:4,boxShadow:'5px 5px #232323'},{boxShadow:'2px 2px #232323'}],
  ['neon','霓虹灯管',{background:'#1b1727',color:'#f4baff',border:'1px solid #d986ff',boxShadow:'0 0 14px #c366ff77,inset 0 0 12px #bc73ff44'},{color:'#fff',boxShadow:'0 0 24px #cc73ff99'}],
  ['soft','柔和浮层',{background:'#f1f3f5',boxShadow:'6px 7px 16px #09234226,-4px -4px 10px #ffffffa8'},{boxShadow:'inset 2px 3px 8px #14385822'}],
  ['frost','半透明雾面',{background:'#eff7ffda',color:'#233553',border:'1px solid #ffffffc9',boxShadow:'0 14px 32px #141f4129'},{background:'#fbfdff'}],
  ['ticket','票根虚线',{background:'#f7f1df',color:'#5b461b',border:'2px dashed #9d824c',borderRadius:6},{background:'#ffeaba'}],
  ['inset','双层画框',{background:'#123f34',color:'#fcddad',borderRadius:0,boxShadow:'inset 0 0 0 6px #123f34,inset 0 0 0 7px #dfba7e'},{color:'#ffffff'}],
  ['stack','错位彩纸',{background:'#fffcf2',border:'1px solid #242021',borderRadius:3,boxShadow:'4px 4px #fe8067,8px 8px #393876'},{boxShadow:'2px 2px #fe8067,4px 4px #393876'}],
  ['press','立体按键',{background:'#4263eb',color:'#fff',boxShadow:'0 5px #152f9c,inset 0 2px #ffffff44'},{boxShadow:'0 2px #152f9c'}],
];
for(const [id,name,style,hover] of edges)add(id,'边框阴影',name,'描边和多层投影 · 悬停变化',style,hover);
const type:[string,string,NodeStyle][]=[
  ['book','书刊衬线',{fontFamily:serif,fontSize:24,fontWeight:500,background:'#fff9e9',color:'#482b19'}],
  ['code','等宽代码',{fontFamily:mono,fontSize:15,letterSpacing:.6,color:'#b7f7c2',background:'#172712'}],
  ['poster','紧凑海报',{fontSize:26,fontWeight:900,letterSpacing:-1.5,background:'#eff64d'}],
  ['classic','典雅斜体',{fontFamily:serif,fontStyle:'italic',fontSize:24,background:'#f1ecfa',color:'#67408d'}],
  ['label','宽距标注',{fontWeight:600,fontSize:12,letterSpacing:3,background:'#e5edf5',color:'#1d416c'}],
  ['news','新闻标题',{fontSize:21,fontWeight:800,color:'#101016',borderBottom:'3px solid #ed6848',borderRadius:0}],
  ['link','链接下划线',{fontSize:16,color:'#1b4fd2',textDecoration:'underline',textUnderlineOffset:5}],
  ['shadow','复古套印',{fontWeight:900,fontSize:24,background:'#fbe1b7',color:'#25245c',textShadow:'2px 2px #ed857d'}],
];
for(const [id,name,style] of type)add(id,'字体排印',name,'标题与文字 · 可在属性面板细调',{lineHeight:1.25,...style});
