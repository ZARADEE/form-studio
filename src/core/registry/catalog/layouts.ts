import { box, button, image, ink, note, row, small, text, title, serif, type Piece, type Recipe } from './parts';
import { lamp, coast, orbit, bloom } from './art';
import { metrics, daily } from './dashboards';
import { commerce, editorial } from './commerce';
import { people, forms } from './forms';
import { feedback, promotion } from './interface';

function hero(brand:string, label:string, heading:string, copy:string, action:string, art:string, bg:string, color:string, accent:string, reverse=false):Piece {
  return {
    ...box('品牌首屏',{width:1080,height:700,padding:40,gap:38,background:bg,color},
      row('主导航',{height:48},title(brand,24,{flex:1,fontFamily:serif}),
        ...['关于','联系'].map(s=>({...small(s,'transparent',color),mobile:{display:'none'}})),
        small('打开菜单',color,bg,{width:106})),
      {...row('图文分栏',{height:490,gap:26,flexDirection:reverse?'row-reverse':'row'},
        {...box('内容',{gap:24,flex:1,alignItems:'flex-start'},
          text(label,12,{letterSpacing:2,fontWeight:600}),
          {...title(heading,56,{lineHeight:1.34,letterSpacing:-2}),tablet:{fontSize:40},mobile:{fontSize:38}},
          text(copy,15,{lineHeight:1.8,opacity:.85}),button(action,accent,bg,{width:168,height:52,borderRadius:30},{background:color})),
          mobile:{flex:'none',width:'100%',gap:18}},
        {...image('主视觉',art,{width:'50%',height:490,borderRadius:22}),tablet:{height:410},mobile:{width:'100%',height:275}}),
        mobile:{flexDirection:'column',height:'auto',alignItems:'stretch'}},
      note('01    /    04      ━━━━━━━',{color,opacity:.7,marginTop:'auto'})),
    tablet:{padding:28},mobile:{height:782,padding:20,gap:24}
  };
}
function tile(recipes:Recipe[],id:string) {
  const [,name,,piece,source]=recipes.find(r=>r[0]===id)!;
  return {...piece,name,style:{...piece.style,width:'100%'},
    props:source?{...piece.props,sourceUrl:'https://ownai.icu/prompts/'+source}:piece.props};
}
function board(label:string,heading:string,bg:string,color:string,columns:Piece[][]):Piece {
  const heights=columns.map(col=>col.reduce((h,p)=>h+Number(p.style.height),16*(col.length-1)));
  const groups=columns.map((c,i)=>({...box('第 '+(i+1)+' 列',{gap:16},...c),tablet:i===2?{gridColumn:'1 / -1',width:342,justifySelf:'center'}:undefined}));
  return {
    ...box(heading,{width:1080,height:Math.max(...heights)+160,background:bg,color,padding:22,gap:26},
      row('栏目',{height:76,justifyContent:'space-between'},box('标题栏',{gap:7},text(label,11,{letterSpacing:2}),title(heading,26)),small('更多   ↗',color,bg)),
      {...box('卡片网格',{gridTemplateColumns:'repeat(3,minmax(0,1fr))',gap:16,alignItems:'start'},...groups),
        tablet:{gridTemplateColumns:'repeat(2,minmax(0,1fr))'},mobile:{gridTemplateColumns:'1fr'}}),
    tablet:{height:Math.max(heights[0],heights[1])+heights[2]+184},
    mobile:{height:heights.reduce((a,b)=>a+b)+196,padding:18},
  };
}
export const layouts:Recipe[]=[
  ['lunar','火星旅行首屏','深空插画、导航与预订入口',hero('ORBIT.','VOL 01   /   MARS','出发，去往\n下一颗行星。','跨越一亿公里，在红色的地平线上\n等待第一束光。','查看行程   ↗',orbit,'#121324','#fff2cd','#ffb77d'),'2117448097393602562'],
  ['fund','基金品牌首页','柔和紫色、花形插图与项目入口',hero('Seed & Co.','FIELD NOTES   /   06','与好奇心\n一起生长。','支持初创团队的第一步，从一粒种子\n到一整片森林。','了解基金   →',bloom,'#f8f4ff','#2a2158','#5c44ba',true),'2121617828379934722'],
  ['lumen','灯具商店首屏','暖色图文分栏与产品导航',hero('Lumen.','OBJECT   /   01','把柔和的光，\n带回家。','Sora 系列吊灯。柔和弧面与手工陶釉，\n在餐桌上方留下一圈暖色。','探索系列   ↗',lamp,'#fbf3e6','#482b22','#ae431c'),'2136498217330167809'],
  ['escapes','旅行专题首屏','海岸风景与文章导览',hero('Ashore','THE COAST   /   07','去海边，\n度过长夏。','从渔村到灯塔，沿着海岸慢慢走。\n七日旅行手记。','阅读游记   →',coast,'#153c40','#fff5d3','#bfe7da',true),'2128371668148031489'],
  ['dashboard','团队数据看板','收入、流量、渠道与产品排行',
    board('WORKSPACE    /    01','运营总览','#eef0f5',ink,[
      [tile(metrics,'revenue'),tile(metrics,'channels')],
      [tile(metrics,'traffic'),tile(metrics,'goals')],
      [tile(metrics,'ranking'),tile(metrics,'storage')],
    ])],
  ['organize','个人效率面板','日历、专注、任务、成员与日程',
    board('DAILY   /   06','我的工作日','#e9e7eb',ink,[
      [tile(daily,'calendar'),tile(people,'team')],
      [tile(daily,'focus'),tile(daily,'planner')],
      [tile(daily,'schedule'),tile(daily,'kanban')],
    ])],
  ['market','生活方式商店','产品橱窗、折扣与物流',
    board('MARKET   /   SUMMER','夏日选物','#dcd8cd','#432c1d',[
      [tile(commerce,'pendant'),tile(commerce,'voucher')],
      [tile(commerce,'beans'),tile(commerce,'menu')],
      [tile(commerce,'shipping'),tile(promotion,'subscribe')],
    ])],
  ['magazine','独立杂志首页','编辑精选、播客、海报与主理人',
    board('WEEKEND    /    03','周末放映室','#23212b','#faf3db',[
      [tile(editorial,'coast'),tile(editorial,'album')],
      [tile(editorial,'film'),tile(editorial,'podcast')],
      [tile(people,'profile'),tile(editorial,'quote')],
    ])],
  ['support','帮助中心','搜索、常见问题与留言表单',
    board('SUPPORT   /   CENTER','需要什么帮助？','#e8ebf2',ink,[
      [tile(forms,'search'),tile(promotion,'faq')],
      [tile(forms,'contact')],
      [tile(feedback,'alert'),tile(people,'invite')],
    ])],
  ['footer','钴蓝网站页脚','站点地图、链接组和大字品牌标识',{
    ...box('页脚',{width:1080,height:440,background:'radial-gradient(ellipse at 70% 130%,#284cfe,transparent 69%),#101321',color:'white',padding:40,gap:30},
      row('链接分组',{justifyContent:'space-between',alignItems:'flex-start'},
        ...[['产品','功能','套餐','下载'],['资源','文档','社区','教程'],['关于','工作室','招聘','联系']].map(([label,...links])=>
          box(label,{gap:8,width:90},text(label,15,{fontWeight:700,textAlign:'center'}),...links.map(l=>button(l,'transparent','#d3d8f1',{height:29,fontWeight:400},{color:'#fff',background:'#ffffff25'}))))),
      {...title('FORM  STUDIO',104,{letterSpacing:-4,marginTop:'auto'}),tablet:{fontSize:75},mobile:{fontSize:40,letterSpacing:-1}},
      text('© 2026     /     MADE WITH FORM',12,{letterSpacing:1})),mobile:{height:354,padding:22}
  },'2117450165244194817'],
];
