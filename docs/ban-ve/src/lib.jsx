import React from 'react';
import {Layout,Menu,Button,Input,Avatar,Badge,Breadcrumb,Typography,Flex,Card,Tag,Space,Statistic} from 'antd';
import {HomeOutlined,WalletOutlined,ShoppingCartOutlined,FileTextOutlined,ShopOutlined,InboxOutlined,AuditOutlined,TeamOutlined,BarChartOutlined,BellOutlined,RobotOutlined,FileExcelOutlined,CloudDownloadOutlined,CloudUploadOutlined,ToolOutlined,CameraOutlined,CarOutlined,CarFilled,ShopFilled,SettingOutlined,ContactsOutlined} from '@ant-design/icons';
export const {Text,Title,Paragraph}=Typography;
export const fmt=n=>Math.round(n).toLocaleString('vi-VN');
export const vnd=n=>fmt(n)+' đ';
// ---- Nhân viên: lương tháng : 26 x số công + các khoản tự thêm - đã ứng. Số liệu mẫu
export const NV=[
 {ma:'NV-01',ten:'Nguyễn Văn Cường',vt:'Thợ gò',sdt:'0988.111.222',lt:9360000,off:[24],half:[],xang:300000,thuong:500000,ung:1000000,q:'Vietcombank'},
 {ma:'NV-02',ten:'Trần Văn Đạt',vt:'Thợ sơn',sdt:'0912.333.444',lt:9360000,off:[11,12],half:[],xang:0,thuong:300000,ung:500000,q:'Vietcombank'},
 {ma:'NV-03',ten:'Lê Hữu Nam',vt:'Thợ máy',sdt:'09xx.xxx.003',lt:8840000,off:[],half:[18],xang:0,thuong:300000,ung:0,q:'MB Bank'},
 {ma:'NV-04',ten:'Phạm Văn Hải',vt:'Thợ điện',sdt:'09xx.xxx.004',lt:8840000,off:[31],half:[],xang:300000,thuong:200000,ung:1500000,q:'Vietcombank'},
 {ma:'NV-05',ten:'Đỗ Quang Minh',vt:'Thợ phụ',sdt:'09xx.xxx.005',lt:6240000,off:[1,2],half:[],xang:0,thuong:0,ung:500000,q:'Tiền mặt'},
 {ma:'NV-06',ten:'Nguyễn Thị Hoa',vt:'Kế toán',sdt:'09xx.xxx.006',lt:7800000,off:[],half:[],xang:0,thuong:200000,ung:0,q:'MB Bank'},
];
export const AN=30000;
export const ng=n=>String(n).replace('.',',');
const SUN=[6,13,20,27];
NV.forEach(n=>{n.key=n.ma;n.days=[];for(let d=1;d<=31;d++)n.days.push(SUN.includes(d)?'CN':n.off.includes(d)?'0':n.half.includes(d)?'½':'1');
 n.cong=n.days.filter(x=>x==='1').length+n.half.length*.5;n.luong=n.cong*n.lt/26;n.an=n.cong*AN;n.gross=n.luong+n.an+n.xang+n.thuong;n.net=n.gross-n.ung;});
export const sum=(a,f)=>a.reduce((s,x)=>s+f(x),0);
export const LUONG=sum(NV,n=>n.gross);
const COL={'Thợ gò':'#1677ff','Thợ sơn':'#d46b08','Thợ máy':'#08979c','Thợ điện':'#531dab','Thợ phụ':'#595959','Kế toán':'#c41d7f'};
export const Av=({n,s=32})=><Avatar size={s} style={{background:COL[n.vt],flex:'none'}}>{n.ten.split(' ').pop()[0]}</Avatar>;
export const Who=({n,sub})=><Flex gap={10} align="center"><Av n={n}/><Flex vertical><Text strong style={{whiteSpace:'nowrap'}}>{n.ten}</Text><Text type="secondary" style={{fontSize:12,whiteSpace:'nowrap'}}>{sub||n.ma+', '+n.vt}</Text></Flex></Flex>;
export const Plate=({c})=><span style={{border:'1px solid #434343',borderRadius:4,padding:'1px 6px',fontWeight:600,fontSize:13,whiteSpace:'nowrap',background:'#fff'}}>{c}</span>;
export const Ttg=({t})=><Tag color={{'Ghi nợ':'orange','Tiền mặt':'green'}[t]||'blue'}>{t}</Tag>;
export const Ai=({title='Trợ lý AI',children,actions,style,extra})=><div data-name="AI" style={{background:'#f0f5ff',border:'1px solid #adc6ff',borderRadius:8,padding:16,...style}}>
 <Flex vertical gap={12}><Flex gap={8} align="center" justify="space-between"><Flex gap={8} align="center"><RobotOutlined style={{color:'#1d39c4',fontSize:18}}/><Text strong style={{color:'#1d39c4',fontSize:15}}>{title}</Text></Flex>{extra}</Flex>{children}{actions&&<Flex gap={8} wrap>{actions}</Flex>}</Flex></div>;
export const AiTag=({children='AI điền'})=><Tag color="geekblue" icon={<RobotOutlined/>} style={{margin:0}}>{children}</Tag>;
export const Stats=({items})=><div style={{display:'grid',gridTemplateColumns:`repeat(${items.length},1fr)`,gap:16}}>{items.map((s,i)=><Card key={i} size="small" styles={{body:{padding:'16px 20px'}}}><Statistic title={s.t} value={s.v} suffix={s.s} styles={{content:{fontSize:24,fontWeight:600,color:s.c}}}/><Text type="secondary" style={{fontSize:13}}>{s.d}</Text></Card>)}</div>;
const I=(key,icon,label,children)=>({key,icon,label,children});
const menu=[I('tq',<HomeOutlined/>,'Tổng quan'),I('tn',<CarOutlined/>,'Tiếp nhận xe'),I('xg',<CarFilled/>,'Xe trong gara'),I('bg',<FileTextOutlined/>,'Báo giá'),I('ban',<ShopOutlined/>,'Bán hàng, xuất kho'),I('mua',<ShoppingCartOutlined/>,'Mua hàng'),I('hd',<CameraOutlined/>,'Hóa đơn mua vào'),I('kho',<InboxOutlined/>,'Kho'),I('quy',<WalletOutlined/>,'Quỹ tiền'),I('no',<AuditOutlined/>,'Công nợ'),I('kh',<ContactsOutlined/>,'Khách và xe'),I('ncc',<ShopFilled/>,'Nhà cung cấp'),
 I('nv',<TeamOutlined/>,'Nhân viên',[I('nv1',null,'Danh sách'),I('nv3',null,'Chấm công'),I('nv4',null,'Ứng lương'),I('nv5',null,'Bảng lương')]),I('bc',<BarChartOutlined/>,'Báo cáo'),I('cd',<SettingOutlined/>,'Cài đặt')];
export const Side=({active})=><Flex vertical style={{minHeight:900,height:'100%'}}>
    <Flex gap={10} align="center" style={{height:64,padding:'0 20px',flex:'none'}}><div style={{width:32,height:32,borderRadius:8,background:'#1677ff',color:'#fff',display:'grid',placeItems:'center',fontSize:18}}><ToolOutlined/></div><Flex vertical><Text strong style={{lineHeight:'20px'}}>Gara Cường Đạt</Text><Text type="secondary" style={{fontSize:12,lineHeight:'16px'}}>Ân Thi, Hưng Yên</Text></Flex></Flex>
    <Menu mode="inline" selectedKeys={[active]} openKeys={active.startsWith('nv')?['nv']:[]} items={menu} style={{border:0,flex:1}}/>
    <Flex vertical gap={8} style={{padding:12,borderTop:'1px solid #f0f0f0'}}><Button icon={<FileExcelOutlined/>} block>Xuất Excel</Button><Flex gap={8}><Button size="small" icon={<CloudDownloadOutlined/>} style={{flex:1}}>Sao lưu</Button><Button size="small" icon={<CloudUploadOutlined/>} style={{flex:1}}>Khôi phục</Button></Flex></Flex>
   </Flex>;
export function Shell({id,name,active,title,sub,crumbs=[],extra,children,overlay,user,day="Thứ Năm, 31/12/2026",h=900}){
 return <div className="screen" id={id} data-title={name} style={{width:1440,position:'relative',overflow:'hidden',background:'#f5f5f5'}}>
 <Layout style={{minHeight:h}}>
  <Layout.Sider width={232} theme="light" style={{borderRight:'1px solid #f0f0f0'}}>
   <Side active={active}/>
  </Layout.Sider>
  <Layout>
   <Layout.Header style={{background:'#fff',padding:'0 24px',height:64,lineHeight:'normal',borderBottom:'1px solid #f0f0f0'}}><Flex align="center" justify="space-between" style={{height:64}}>
    <Input prefix={<RobotOutlined style={{color:'#1d39c4'}}/>} placeholder="Hỏi trợ lý AI, hoặc tìm biển số, khách, mã phiếu" style={{width:440}}/>
    <Flex gap={20} align="center"><Text type="secondary">{day}</Text><Badge count={3} size="small"><BellOutlined style={{fontSize:18}}/></Badge><Flex gap={8} align="center"><Avatar size={32} style={{background:'#1677ff'}}>{user?"H":"C"}</Avatar><Text>{user||"Chủ gara"}</Text></Flex></Flex></Flex></Layout.Header>
   <Layout.Content style={{padding:24}}><Flex vertical gap={16}>
    <Flex vertical gap={6}><Breadcrumb items={[...crumbs,title].map(t=>({title:t}))}/><Flex justify="space-between" align="center" gap={16}><Flex vertical gap={2}><Title level={3} style={{margin:0}}>{title}</Title>{sub&&<Text type="secondary">{sub}</Text>}</Flex><Flex gap={8}>{extra}</Flex></Flex></Flex>
    {children}
   </Flex></Layout.Content>
  </Layout>
 </Layout>{overlay}</div>;
}
// Lớp phủ vẽ tĩnh theo kích thước Drawer và Modal của antd
export const Mask=({children,center})=><div style={{position:'absolute',inset:0,zIndex:50,background:'rgba(0,0,0,.45)',display:'flex',justifyContent:center?'center':'flex-end',alignItems:center?'center':'stretch'}}>{children}</div>;
export const DrawerBox=({w,title,extra,footer,children})=><div style={{width:w,background:'#fff',display:'flex',flexDirection:'column',boxShadow:'-6px 0 16px rgba(0,0,0,.08)'}}><Flex align="center" justify="space-between" style={{padding:'16px 24px',borderBottom:'1px solid #f0f0f0'}}><Text strong style={{fontSize:16}}>{title}</Text>{extra}</Flex><div style={{padding:24,flex:1}}>{children}</div>{footer&&<Flex gap={8} justify="flex-end" style={{padding:'12px 24px',borderTop:'1px solid #f0f0f0'}}>{footer}</Flex>}</div>;
export const ModalBox=({w,title,footer,children})=><div style={{width:w,background:'#fff',borderRadius:8,boxShadow:'0 6px 16px rgba(0,0,0,.12)',padding:'20px 24px'}}><Text strong style={{fontSize:16}}>{title}</Text><div style={{padding:'16px 0'}}>{children}</div>{footer&&<Flex gap={8} justify="flex-end">{footer}</Flex>}</div>;
