import { bar, box, button, card, field, image, ink, mark, note, row, small, stack, tag, text, title, blue, border, mono, type Recipe } from './parts';
import { bloom, wave } from './art';

const rail={padding:10,flexDirection:'row',alignItems:'center',gap:6};
export const navigation:Recipe[]=[
  ['tabs','分段选项卡','胶囊导航 · 三个独立跳转按钮',
    card(64,{...rail,background:'#eef0f5'},...['总览','分析','设置'].map((s,i)=>button(s,i?'transparent':'#fff',i?'#65687a':ink,{flex:1,boxShadow:i?'none':'0 3px 8px #20345618'},{background:'#dfe6ff',color:blue})))],
  ['breadcrumbs','面包屑路径','层级导航 · 两段按钮与当前页面',
    card(66,rail,small('工作台','transparent',blue,{width:66}),note('/'),small('项目管理','transparent',blue),note('/'),text('设计稿详情',13))],
  ['paging','数字分页','上一页、页码与下一页',
    card(64,{...rail,borderRadius:14},...['‹','1','2','3','…','9','›'].map(s=>button(s,s==='2'?ink:'transparent',s==='2'?'#fff':ink,{flex:1,height:36,borderRadius:10},{background:'#ccd5ff',color:'#122776'})))],
  ['steps','步骤导航','进度指示 · 已完成、当前和未开始',
    card(106,{...rail,padding:18},...['账户','资料','确认'].flatMap((s,i)=>[
      ...(i?[box('连接线',{flex:1,height:2,background:i===1?blue:'#d3d7df'})]:[]),
      box(s,{alignItems:'center',gap:7,width:56},mark(i?String(i+1):'✓',i===2?'#edf1f7':blue,i===2?'#7d8799':'white',30),text(s,12))]))],
  ['dock','底部工具栏','深色悬浮栏 · 四个独立入口',
    card(86,{...rail,background:'#212327',borderRadius:25},...['⌂\n主页','✧\n发现','♡\n收藏','◎\n我的'].map((s,i)=>button(s,i?'transparent':'#353a35',i?'#eee':'#d5ff8e',{flex:1,height:60,fontWeight:500,lineHeight:1.65},{background:'#404348'})))],
  ['side','工作区侧栏','团队导航 · 分组菜单和当前项',
    card(324,{width:276,gap:8,background:'#202020',color:'white'},row('工作空间',{marginBottom:12},mark('F','#b4dc8a',ink,32),title('Form Studio',18)),note('工作空间',{color:'#bdbdbd'}),
      ...['总览','我的项目','团队文件','回收站'].map((s,i)=>button(s,i===1?'#434943':'transparent',i===1?'#d3edaf':'white',{borderRadius:7,fontWeight:500},{background:'#4c5650'})))],
  ['commands','命令面板','搜索框与快捷操作列表',
    card(238,{gap:9,padding:16},field('搜索命令','search','查找命令…',{background:'#f4f5f7',border:'none'}),note('常用命令'),
      ...['创建项目','导入文件','打开设置'].map((s,i)=>row(s,{height:32},text(s,13,{flex:1}),tag(['Ctrl N','Ctrl O','Ctrl ,'][i]))))],
  ['filters-nav','分类标签栏','内容分类 · 当前分类与悬停态',
    card(70,{...rail,background:'#f9f3e8'},...['全部','建筑','摄影','字体'].map((s,i)=>button(s,i?'#ffffff':'#3f4a34',i?ink:'#fff',{borderRadius:24,flex:1},{background:'#d2e1b6',color:ink})))],
];

export const feedback:Recipe[]=[
  ['toast','撤销通知胶囊','深色提示气泡 · 操作与进度线',
    card(100,{background:'#252629',color:'white',gap:12,padding:17},row('提醒',{},mark('✓','#d3f1b5',ink,32),text('已将文件移至回收站',14,{flex:1}),small('撤销','#42464b','#fff',{width:62})),bar(70,'#d0eda7','#515559',3)),'2132836303051993090'],
  ['uploaded','文件上传进度','文件名、体积和进度条',
    card(150,{border},row('文件',{},mark('↑','#e9efff',blue),stack('大小',title('Brand Kit.zip',16),note('14.6 MB / 20 MB')),text('73%',16)),bar(73),note('上传中 · 预计剩余 10 秒'))],
  ['empty','空状态引导','无内容提示与新建按钮',
    card(266,{alignItems:'center',justifyContent:'center'},image('花朵插图',bloom,{width:72,height:72,borderRadius:20}),title('还没有收藏',20),note('发现喜欢的内容后，可以在这里找到它。'),small('去探索 ↗','#5245bb'))],
  ['dialog','删除确认框','警示图标、说明与两种操作',
    card(248,{gap:12},mark('!','#fee6e4','#bf3f36',44),title('确认删除项目？',20),note('项目及其页面将被移除。请先导出需要保留的文件。',{lineHeight:1.7}),
      row('操作',{marginTop:'auto'},button('取消','#f0f2f4',ink,{flex:1}),button('确认删除','#c63a33','white',{flex:1})))],
  ['success','支付成功','完成页提示 · 金额与订单详情',
    card(252,{background:'#edfff5',alignItems:'center'},mark('✓','#177b58','white',56),text('支付成功',16),title('¥ 186.00',32),small('查看订单','#176a53','white',{width:115}))],
  ['alert','维护警告条','琥珀提示 · 事件说明与详情',
    card(128,{background:'#fff4d8',border:'1px solid #f0c874',flexDirection:'row'},mark('!','#ffce6e','#614208',32),
      stack('维护窗口',title('计划维护',16),text('周日 01:00 至 02:00 服务暂停。\n请提前保存工作进度。',13,{lineHeight:1.65,color:'#71461a'})))],
  ['offline','断网提示','错误反馈 · 重试操作',
    card(121,{background:'#33262b',color:'#fff1f1',flexDirection:'row',alignItems:'center'},mark('×','#ffacaa','#492727',36),stack('错误',title('网络已断开',16),note('请检查网络连接',{color:'#f1bfbf'})),small('重试','#fbe8e6','#643839',{width:64}))],
  ['loading','骨架占位','卡片加载 · 头像与内容占位条',
    card(170,{},row('头像',{},box('占位头像',{width:44,height:44,borderRadius:44,background:'#dce2ec'}),stack('身份',box('名称',{height:14,width:'60%',background:'#dce2ec',borderRadius:8}),box('简介',{height:9,width:'40%',background:'#ebeff5',borderRadius:8}))),
      ...[100,88,60].map(w=>box('正文占位',{height:10,borderRadius:8,width:w+'%',background:'linear-gradient(100deg,#dae0eb,#f2f5fa,#dae0eb)'})))],
];

export const promotion:Recipe[]=[
  ['trial','免费试用横幅','产品转化 · 深色 CTA',
    card(228,{background:'radial-gradient(circle at 90% 0,#4268a7,transparent 60%),#101f34',color:'white'},text('◈   STUDIO PRO',12,{letterSpacing:2}),title('让想法早点上线。',26),text('14 天免费试用，随时取消。',14),small('开始试用 ↗','#effbff',ink,{width:122,marginTop:'auto'})),'2117449631359627266'],
  ['subscribe','邮件订阅','订阅介绍、邮箱与操作按钮',
    card(222,{background:'#fff4d6'},text('WEEKLY LETTER',12,{letterSpacing:2}),title('每周一封设计来信',23),note('周日早晨，和咖啡一起抵达。'),row('订阅',{marginTop:'auto'},field('订阅邮箱','email','邮箱地址',{flex:1}),small('订阅','#69482c','white',{height:42})))],
  ['coupon','邀请奖励','推荐卡 · 邀请码与说明',
    card(220,{background:'#e2fad7'},title('带朋友一起加入',23),text('每位新成员可获得 30 天体验。',14),
      text('FORM  2026',22,{fontFamily:mono,fontWeight:700,letterSpacing:4,padding:12,textAlign:'center',border:'2px dashed #84a481',borderRadius:10}),note('你的专属邀请码'))],
  ['launch','发布倒计时','活动预告 · 时间数字可单独编辑',
    card(221,{background:'#221f32',color:'#fff'},text('新品发布    /    08.31',13,{letterSpacing:2}),row('倒计时',{gap:7},...['天','时','分','秒'].map((d,i)=>box(d,{flex:1,background:'#373449',borderRadius:8,alignItems:'center',padding:10,gap:5},title(['04','16','32','08'][i],26,{fontFamily:mono}),text(d,11)))),
      small('预约提醒','#e4d7ff','#31265b',{width:'100%',height:36}))],
  ['testimonial','案例成效','增长指标与简短客户引语',
    card(237,{background:'#d0f072',borderRadius:4},text('IMPACT    /    01',12,{letterSpacing:2}),title('+ 182%',48),
      title('官网咨询量提升',19),text('“重新梳理访问路径后，客户能更快地找到我们。”',14,{lineHeight:1.6})),'2117449868023230466'],
  ['faq','常见问答组','FAQ 排版 · 展开与收起状态示例',
    card(274,{gap:14},title('常见问题',23),...['如何导出设计？','支持哪些平台？','能否离线编辑？'].flatMap((s,i)=>[
      row(s,{borderTop:border,paddingTop:12},text(s,15,{flex:1,fontWeight:600}),text(i?'＋':'−',16)),
      ...(!i?[note('在项目右上角选择导出，可保存图片、PDF 或 React 源码。',{lineHeight:1.65})]:[])])),'2117450188560330753'],
  ['event','活动门票','创意展览 · 编号和票面海报',
    card(256,{borderRadius:6,padding:12,gap:8},image('海报',wave,{height:94,borderRadius:4}),title('SOUND FIELD   26',23),text('声音设计展   /   10.16   19:30',13),row('票根',{borderTop:'1px dashed #52615a',paddingTop:10},text('A  /  0068',15,{fontFamily:mono,flex:1}),box('装饰条码',{height:26,width:106,background:'repeating-linear-gradient(90deg,#121b21 0 2px,#fff 2px 4px,#121b21 4px 5px,#fff 5px 8px)'})))],
  ['features','功能清单','产品特性 · 三行图标与描述',
    card(278,{},title('为团队而设计',20),...['快速上手','专注创作','随时交接'].map((s,i)=>row(s,{height:52},mark(['↗','✳','↓'][i],['#ddf4fb','#e8e3ff','#f9ebcd'][i],ink),stack('功能',text(s,15,{fontWeight:600}),note(['从可编辑的素材开始。','自由组合，调节每个细节。','导出完整工程和设计文件。'][i])))))],
];

export const actions:Recipe[]=[
  ['pill','胶囊主按钮','圆角跳转按钮 · 悬停反色',button('开始创作   ↗',ink,'#fcf7e8',{width:210,height:60,borderRadius:40,fontSize:17},{background:'#d9fa8b',color:ink})],
  ['download','下载按钮','向下箭头与立体按压投影',button('↓     下载文件',blue,'white',{width:188,height:54,boxShadow:'0 5px #163297'},{background:'#1e42d3',boxShadow:'0 2px #163297'})],
  ['outline','描边次按钮','轻量次级操作',button('查看详情   →','#fafcfb',ink,{width:179,height:50,border:'1px solid #52635d',borderRadius:6},{background:ink,color:'#fff'})],
  ['icon','圆形图标按钮','紧凑的新增入口',button('＋','#e8dcff','#4729a9',{width:64,height:64,borderRadius:40,fontSize:30},{background:'#6d41d2',color:'#fff'})],
  ['glow','霓虹发光按钮','AI 生成入口 · 柔光边缘',button('✦   生成灵感','#2d2149','#f0dcff',{width:202,height:54,borderRadius:26,border:'1px solid #bc8ffd',boxShadow:'0 0 15px #8e62f168'},{boxShadow:'0 0 32px #bc85ffbd',background:'#57349e'})],
  ['join','硬边行动按钮','高对比海报风 · 偏移阴影',button('立即加入   ↗','#ffcb3f','#1f1b11',{width:212,height:64,borderRadius:3,border:'2px solid #202020',boxShadow:'5px 5px #202020',fontSize:19},{background:'#ff9471',boxShadow:'2px 2px #202020'})],
  ['split','双段操作组','主次按钮 · 两个目标可分开配置',row('操作组',{width:258,height:52,gap:2},button('保存草稿','#e0e7ed',ink,{flex:1,height:52,borderRadius:'14px 0 0 14px'}),button('发布   ↑',ink,'#fff',{flex:1,height:52,borderRadius:'0 14px 14px 0'}))],
  ['bookmark','收藏标签按钮','暖色徽章 · 悬停强调',button('♡    加入收藏','#fff1ed','#aa3a29',{width:170,height:50,borderRadius:12,border:'1px solid #f7c0bc'},{background:'#bc4435',color:'white'})],
];
