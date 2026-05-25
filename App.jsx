import { useState, useEffect, useRef, useCallback } from "react";

// ─── PERSISTENCE ────────────────────────────────────────────────────────────
function useLS(key, fallback) {
  const [val, setVal] = useState(() => {
    try { const s = localStorage.getItem(key); return s ? JSON.parse(s) : fallback; }
    catch { return fallback; }
  });
  useEffect(() => { try { localStorage.setItem(key, JSON.stringify(val)); } catch {} }, [key, val]);
  return [val, setVal];
}

// ─── CONSTANTS ───────────────────────────────────────────────────────────────
const DEFAULT_CATS = {
  expense: [
    { id:"e1", name:"Moradia",      icon:"🏠", color:"#4a7c59", budget:0 },
    { id:"e2", name:"Alimentação",  icon:"🥦", color:"#2d7a4a", budget:0 },
    { id:"e3", name:"Transporte",   icon:"🚗", color:"#5a6e8a", budget:0 },
    { id:"e4", name:"Saúde",        icon:"💊", color:"#7a4a7a", budget:0 },
    { id:"e5", name:"Educação",     icon:"📚", color:"#7a6a2d", budget:0 },
    { id:"e6", name:"Lazer",        icon:"🎭", color:"#7a4a2d", budget:0 },
    { id:"e7", name:"Vestuário",    icon:"👗", color:"#7a2d5a", budget:0 },
    { id:"e8", name:"Assinaturas",  icon:"📲", color:"#2d5a7a", budget:0 },
    { id:"e9", name:"Outros",       icon:"📌", color:"#6a6a6a", budget:0 },
  ],
  income: [
    { id:"i1", name:"Salário",      icon:"💼", color:"#2d5a3d", budget:0 },
    { id:"i2", name:"Freelance",    icon:"💻", color:"#3d5a2d", budget:0 },
    { id:"i3", name:"Investimento", icon:"📈", color:"#2d3d5a", budget:0 },
    { id:"i4", name:"Outros",       icon:"💰", color:"#5a4a2d", budget:0 },
  ],
};

const SEED_TXS = [
  { id:1, type:"income",  catId:"i1", desc:"Salário maio",        value:4800, date:"2025-05-05", recurring:false, note:"" },
  { id:2, type:"expense", catId:"e1", desc:"Aluguel",             value:1200, date:"2025-05-06", recurring:true,  note:"Vence todo dia 6" },
  { id:3, type:"expense", catId:"e2", desc:"Supermercado",        value:340,  date:"2025-05-08", recurring:false, note:"" },
  { id:4, type:"expense", catId:"e8", desc:"Netflix + Spotify",   value:87,   date:"2025-05-10", recurring:true,  note:"" },
  { id:5, type:"income",  catId:"i2", desc:"Projeto gráfico",     value:900,  date:"2025-05-12", recurring:false, note:"" },
  { id:6, type:"expense", catId:"e4", desc:"Academia",            value:120,  date:"2025-05-13", recurring:true,  note:"" },
  { id:7, type:"expense", catId:"e3", desc:"Combustível",         value:180,  date:"2025-05-15", recurring:false, note:"" },
  { id:8, type:"expense", catId:"e6", desc:"Jantar aniversário",  value:95,   date:"2025-05-18", recurring:false, note:"" },
  { id:9, type:"expense", catId:"e5", desc:"Curso online",        value:199,  date:"2025-05-20", recurring:true,  note:"Mensal" },
];

const SEED_GOALS = [
  { id:1, label:"Reserva de emergência", target:10000, current:3200, icon:"🛡️", color:"#2d5a3d" },
  { id:2, label:"Viagem de férias",       target:3500,  current:850,  icon:"✈️", color:"#2d3d7a" },
  { id:3, label:"Novo notebook",          target:5000,  current:1600, icon:"💻", color:"#7a4a2d" },
];

const ICONS = ["💼","💻","📈","💰","🏠","🥦","🚗","💊","📚","🎭","👗","📲","📌","🎵","☕","🐾","🏋️","💈","🎮","🛒","⚡","🌿","🍕","✈️","🛡️","🎁","🏥","🚿","💡","🔧"];
const COLORS = ["#2d5a3d","#4a7c59","#2d3d7a","#7a4a2d","#7a2d5a","#5a2d7a","#2d7a7a","#7a7a2d","#5a5a5a","#c0392b","#2980b9","#8e44ad","#d35400","#16a085"];

// ─── HELPERS ─────────────────────────────────────────────────────────────────
const fmt = v => new Intl.NumberFormat("pt-BR",{style:"currency",currency:"BRL"}).format(v||0);
const fmtK = v => { const a=Math.abs(v); return a>=1000?(v/1000).toFixed(1).replace(".",",")+"k":new Intl.NumberFormat("pt-BR",{maximumFractionDigits:0}).format(v); };
const today = () => new Date().toISOString().split("T")[0];
const currentMonth = () => today().slice(0,7);
const monthLabel = d => { const [y,m]=d.split("-"); return new Date(+y,+m-1).toLocaleDateString("pt-BR",{month:"long",year:"numeric"}); };
const shortMonth = d => { const [y,m]=d.split("-"); return new Date(+y,+m-1).toLocaleDateString("pt-BR",{month:"short"}); };

// ─── UI ATOMS ────────────────────────────────────────────────────────────────
const Card = ({children, style={}, accent}) => (
  <div style={{ background: accent||"#fff", borderRadius:14, padding:"18px 20px",
    boxShadow:"0 1px 2px rgba(0,0,0,.05),0 4px 12px rgba(0,0,0,.04)", ...style }}>
    {children}
  </div>
);

const Btn = ({children,onClick,variant="primary",size="md",style={}}) => {
  const base = { border:"none",cursor:"pointer",fontFamily:"inherit",fontWeight:600,borderRadius:10,transition:"all .15s",display:"inline-flex",alignItems:"center",gap:6 };
  const variants = {
    primary:  { background:"#2d5a3d", color:"#fff" },
    ghost:    { background:"#f0ede8", color:"#4a6652" },
    danger:   { background:"#fee2e2", color:"#c0392b" },
    outline:  { background:"transparent", border:"1.5px solid #d4cec6", color:"#4a6652" },
    dark:     { background:"#1c2b22", color:"#c8e6d0" },
  };
  const sizes = { sm:{ fontSize:12,padding:"5px 11px" }, md:{ fontSize:13,padding:"9px 18px" }, lg:{ fontSize:15,padding:"12px 24px" } };
  return <button style={{...base,...variants[variant],...sizes[size],...style}} onClick={onClick}>{children}</button>;
};

const Input = ({style={},...p}) => (
  <input style={{ width:"100%",padding:"9px 12px",border:"1.5px solid #e8e4de",borderRadius:10,
    fontSize:13,background:"#faf9f6",outline:"none",fontFamily:"inherit",color:"#1c1c1c",boxSizing:"border-box",...style }} {...p} />
);

const Select = ({children,style={},...p}) => (
  <select style={{ width:"100%",padding:"9px 12px",border:"1.5px solid #e8e4de",borderRadius:10,
    fontSize:13,background:"#faf9f6",outline:"none",fontFamily:"inherit",color:"#1c1c1c",
    appearance:"none",cursor:"pointer",boxSizing:"border-box",...style }} {...p}>{children}</select>
);

const Tag = ({children,color}) => (
  <span style={{ padding:"2px 7px",borderRadius:20,fontSize:11,
    background: color?color+"22":undefined || "#f0ede8",
    color: color||"#6a7d70",fontWeight:500 }}>{children}</span>
);

const Pill = ({label,active,onClick}) => (
  <button onClick={onClick} style={{ padding:"5px 13px",borderRadius:20,border:"none",cursor:"pointer",
    fontSize:12,fontWeight:600,transition:"all .2s",
    background: active?"#2d5a3d":"#f0ede8",
    color: active?"#fff":"#6a7d70" }}>{label}</button>
);

function ProgressBar({pct, color="#2d5a3d", height=5}) {
  return (
    <div style={{height,background:"#f0ede8",borderRadius:99,overflow:"hidden"}}>
      <div style={{height:"100%",width:`${Math.min(pct,100)}%`,background:color,borderRadius:99,transition:"width .8s ease"}} />
    </div>
  );
}

function Donut({data, size=110}) {
  const r=38, cx=55, cy=55, circ=2*Math.PI*r;
  const total = data.reduce((s,d)=>s+d.value,0);
  if (!total) return <div style={{width:size,height:size,borderRadius:"50%",background:"#f0ede8",display:"flex",alignItems:"center",justifyContent:"center",color:"#ccc",fontSize:12}}>vazio</div>;
  let off=0;
  return (
    <svg width={size} height={size} viewBox="0 0 110 110">
      <circle cx={cx} cy={cy} r={r} fill="none" stroke="#f0ede8" strokeWidth="16"/>
      {data.map((d,i)=>{
        const pct=d.value/total, dash=pct*circ, gap=circ-dash;
        const el=(<circle key={i} cx={cx} cy={cy} r={r} fill="none"
          stroke={d.color||"#2d5a3d"} strokeWidth="16"
          strokeDasharray={`${dash} ${gap}`}
          strokeDashoffset={-off*circ}
          style={{transform:"rotate(-90deg)",transformOrigin:"50% 50%",transition:"all .6s"}}/>);
        off+=pct; return el;
      })}
      <circle cx={cx} cy={cy} r={27} fill="white"/>
    </svg>
  );
}

// ─── MAIN APP ────────────────────────────────────────────────────────────────
export default function App() {
  const [txs, setTxs]           = useLS("fi_txs", SEED_TXS);
  const [goals, setGoals]       = useLS("fi_goals", SEED_GOALS);
  const [cats, setCats]         = useLS("fi_cats", DEFAULT_CATS);
  const [settings, setSettings] = useLS("fi_settings", { name:"", currency:"BRL", startDay:1 });

  const [view, setView]     = useState("dashboard");
  const [month, setMonth]   = useState(currentMonth());
  const [toast, setToast]   = useState(null);
  const [modal, setModal]   = useState(null); // {type, data}
  const nextId = useRef(200);

  const showToast = (msg, ok=true) => { setToast({msg,ok}); setTimeout(()=>setToast(null),2400); };
  const closeModal = () => setModal(null);

  // ── computed ──────────────────────────────────────────────────────────────
  const allCats = [...cats.income, ...cats.expense];
  const getCat = id => allCats.find(c=>c.id===id)||{name:"?",icon:"💰",color:"#aaa"};

  const monthTxs = txs.filter(t=>t.date.startsWith(month));
  const income  = monthTxs.filter(t=>t.type==="income").reduce((s,t)=>s+t.value,0);
  const expense = monthTxs.filter(t=>t.type==="expense").reduce((s,t)=>s+t.value,0);
  const balance = income - expense;
  const rate    = income>0 ? Math.round((expense/income)*100) : 0;

  const catBreak = cats.expense.map(c=>({
    ...c, value: monthTxs.filter(t=>t.type==="expense"&&t.catId===c.id).reduce((s,t)=>s+t.value,0)
  })).filter(d=>d.value>0).sort((a,b)=>b.value-a.value);

  const catBudgets = cats.expense.filter(c=>c.budget>0).map(c=>({
    ...c,
    spent: monthTxs.filter(t=>t.type==="expense"&&t.catId===c.id).reduce((s,t)=>s+t.value,0)
  }));

  const last6 = Array.from({length:6},(_,i)=>{
    const d=new Date(); d.setMonth(d.getMonth()-(5-i));
    const key=d.toISOString().slice(0,7);
    return {
      label: shortMonth(key+"-01"),
      inc: txs.filter(t=>t.date.startsWith(key)&&t.type==="income").reduce((s,t)=>s+t.value,0),
      exp: txs.filter(t=>t.date.startsWith(key)&&t.type==="expense").reduce((s,t)=>s+t.value,0),
    };
  });
  const barMax = Math.max(...last6.flatMap(d=>[d.inc,d.exp]),1);

  const recurringTxs = txs.filter(t=>t.recurring);
  const recurringCost = recurringTxs.filter(t=>t.type==="expense").reduce((s,t)=>s+t.value,0);

  // ── mutations ─────────────────────────────────────────────────────────────
  const addTx = (form) => {
    const v = parseFloat(form.value.toString().replace(",","."));
    if (!form.catId||!form.desc||isNaN(v)||v<=0) { showToast("Preencha todos os campos",false); return false; }
    setTxs(p=>[{...form,value:v,id:++nextId.current},...p]);
    showToast("Lançamento adicionado ✓"); return true;
  };
  const delTx = id => { setTxs(p=>p.filter(t=>t.id!==id)); showToast("Removido"); };
  const editTx = (tx) => { setTxs(p=>p.map(t=>t.id===tx.id?tx:t)); showToast("Atualizado ✓"); };

  const addGoal = (g) => {
    if (!g.label||!g.target) { showToast("Preencha nome e objetivo",false); return false; }
    setGoals(p=>[...p,{...g,id:++nextId.current,target:+g.target,current:+(g.current||0)}]);
    showToast("Meta criada ✓"); return true;
  };
  const updateGoalAmt = (id,v) => setGoals(p=>p.map(g=>g.id===id?{...g,current:Math.min(g.target,Math.max(0,g.current+v))}:g));
  const delGoal = id => { setGoals(p=>p.filter(g=>g.id!==id)); showToast("Meta removida"); };

  const addCat = (type, c) => {
    if (!c.name) { showToast("Nome obrigatório",false); return false; }
    setCats(p=>({...p,[type]:[...p[type],{...c,id:"c"+(++nextId.current),budget:+(c.budget||0)}]}));
    showToast("Categoria criada ✓"); return true;
  };
  const editCat = (type, c) => { setCats(p=>({...p,[type]:p[type].map(x=>x.id===c.id?c:x)})); showToast("Salvo ✓"); };
  const delCat = (type, id) => {
    if (txs.some(t=>t.catId===id)) { showToast("Há lançamentos nesta categoria",false); return; }
    setCats(p=>({...p,[type]:p[type].filter(c=>c.id!==id)})); showToast("Removida");
  };

  const exportData = () => {
    const d = { txs, goals, cats, settings, exportedAt: new Date().toISOString() };
    const b = new Blob([JSON.stringify(d,null,2)],{type:"application/json"});
    const a = document.createElement("a"); a.href=URL.createObjectURL(b); a.download="financas_backup.json"; a.click();
    showToast("Backup exportado ✓");
  };

  const importData = (e) => {
    const f = e.target.files[0]; if(!f) return;
    const r = new FileReader();
    r.onload = ev => {
      try {
        const d = JSON.parse(ev.target.result);
        if (d.txs) setTxs(d.txs);
        if (d.goals) setGoals(d.goals);
        if (d.cats) setCats(d.cats);
        if (d.settings) setSettings(d.settings);
        showToast("Dados importados ✓");
      } catch { showToast("Arquivo inválido",false); }
    };
    r.readAsText(f);
    e.target.value="";
  };

  // ─── VIEWS ────────────────────────────────────────────────────────────────
  const Dashboard = () => (
    <div>
      {/* KPIs */}
      <div style={{display:"grid",gridTemplateColumns:"repeat(3,1fr)",gap:10,marginBottom:14}}>
        {[
          {label:"Receitas",v:income,  color:"#2d5a3d"},
          {label:"Despesas",v:expense, color:"#b85c2a"},
          {label:"Saldo",   v:balance, color:balance>=0?"#2d5a3d":"#c0392b"},
        ].map(({label,v,color})=>(
          <Card key={label}>
            <div style={{fontSize:10,fontWeight:700,color:"#9aaf9e",textTransform:"uppercase",letterSpacing:".07em",marginBottom:4}}>{label}</div>
            <div style={{fontSize:22,fontWeight:800,color,letterSpacing:"-0.03em"}}>{fmt(v)}</div>
          </Card>
        ))}
      </div>

      {/* Rate bar */}
      <Card accent="#1c2b22" style={{marginBottom:14}}>
        <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:8}}>
          <div>
            <div style={{fontSize:10,fontWeight:700,color:"#5a7d65",textTransform:"uppercase",letterSpacing:".07em"}}>Comprometimento da renda</div>
            <div style={{fontSize:30,fontWeight:800,letterSpacing:"-0.04em",
              color:rate>80?"#e8856a":rate>60?"#d4a847":"#7ab893"}}>{rate}%</div>
            <div style={{fontSize:11,color:"#5a7d65",marginTop:1}}>
              {rate>80?"⚠ Atenção: alto comprometimento":rate>60?"Moderado — fique atenta":"✓ Dentro do controle"}
            </div>
          </div>
          <div style={{textAlign:"right"}}>
            <div style={{fontSize:10,color:"#5a7d65",textTransform:"uppercase",letterSpacing:".06em"}}>Recorrentes / mês</div>
            <div style={{fontSize:18,fontWeight:700,color:"#e8a87c",marginTop:4}}>{fmt(recurringCost)}</div>
            <div style={{fontSize:10,color:"#5a7d65",marginTop:2}}>{recurringTxs.filter(t=>t.type==="expense").length} assinaturas/fixos</div>
          </div>
        </div>
        <ProgressBar pct={rate} color={rate>80?"#e8856a":rate>60?"#d4a847":"#7ab893"} height={6}/>
      </Card>

      <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:12,marginBottom:14}}>
        {/* Donut */}
        <Card>
          <div style={{fontSize:11,fontWeight:700,color:"#4a6652",textTransform:"uppercase",letterSpacing:".07em",marginBottom:10}}>Por categoria</div>
          {catBreak.length===0
            ? <div style={{color:"#ccc",fontSize:12,textAlign:"center",padding:"20px 0"}}>Sem despesas</div>
            : <div style={{display:"flex",gap:10,alignItems:"center"}}>
                <Donut data={catBreak} size={100}/>
                <div style={{flex:1,minWidth:0}}>
                  {catBreak.slice(0,5).map(d=>(
                    <div key={d.id} style={{display:"flex",justifyContent:"space-between",marginBottom:5,alignItems:"center",gap:4}}>
                      <span style={{fontSize:11,display:"flex",gap:4,alignItems:"center",overflow:"hidden",whiteSpace:"nowrap"}}>
                        <span style={{width:7,height:7,borderRadius:"50%",background:d.color,flexShrink:0,display:"inline-block"}}/>
                        {d.icon} {d.name}
                      </span>
                      <span style={{fontSize:11,fontWeight:700,flexShrink:0}}>{fmt(d.value)}</span>
                    </div>
                  ))}
                </div>
              </div>
          }
        </Card>

        {/* 6-month bars */}
        <Card>
          <div style={{fontSize:11,fontWeight:700,color:"#4a6652",textTransform:"uppercase",letterSpacing:".07em",marginBottom:10}}>6 meses</div>
          <div style={{display:"flex",alignItems:"flex-end",gap:6,height:90}}>
            {last6.map(m=>(
              <div key={m.label} style={{flex:1,display:"flex",flexDirection:"column",alignItems:"center",gap:2}}>
                <div style={{width:"100%",display:"flex",gap:2,alignItems:"flex-end",height:74}}>
                  <div style={{flex:1,background:"#7ab893",borderRadius:"3px 3px 0 0",height:`${(m.inc/barMax)*100}%`,transition:"height .6s"}}/>
                  <div style={{flex:1,background:"#e8a87c",borderRadius:"3px 3px 0 0",height:`${(m.exp/barMax)*100}%`,transition:"height .6s"}}/>
                </div>
                <span style={{fontSize:9,color:"#9aaf9e"}}>{m.label}</span>
              </div>
            ))}
          </div>
          <div style={{display:"flex",gap:10,marginTop:6}}>
            {[["#7ab893","Receita"],["#e8a87c","Despesa"]].map(([c,l])=>(
              <span key={l} style={{fontSize:10,color:"#6a7d70",display:"flex",alignItems:"center",gap:3}}>
                <span style={{width:7,height:7,borderRadius:2,background:c,display:"inline-block"}}/>  {l}
              </span>
            ))}
          </div>
        </Card>
      </div>

      {/* Budget envelopes */}
      {catBudgets.length>0 && (
        <Card style={{marginBottom:14}}>
          <div style={{fontSize:11,fontWeight:700,color:"#4a6652",textTransform:"uppercase",letterSpacing:".07em",marginBottom:12}}>
            Envelopes de orçamento
          </div>
          {catBudgets.map(c=>{
            const pct=c.budget>0?(c.spent/c.budget)*100:0;
            const over=pct>100;
            return (
              <div key={c.id} style={{marginBottom:10}}>
                <div style={{display:"flex",justifyContent:"space-between",marginBottom:4}}>
                  <span style={{fontSize:12}}>{c.icon} {c.name}</span>
                  <span style={{fontSize:12,fontWeight:600,color:over?"#c0392b":"#1c1c1c"}}>
                    {fmt(c.spent)} <span style={{fontWeight:400,color:"#aaa"}}>/ {fmt(c.budget)}</span>
                  </span>
                </div>
                <ProgressBar pct={pct} color={over?"#c0392b":pct>80?"#d4a847":c.color||"#2d5a3d"} height={5}/>
              </div>
            );
          })}
        </Card>
      )}

      {/* Recurring */}
      {recurringTxs.length>0 && (
        <Card>
          <div style={{fontSize:11,fontWeight:700,color:"#4a6652",textTransform:"uppercase",letterSpacing:".07em",marginBottom:10}}>
            🔁 Recorrentes
          </div>
          {recurringTxs.slice(0,5).map(t=>{
            const c=getCat(t.catId);
            return (
              <div key={t.id} style={{display:"flex",justifyContent:"space-between",alignItems:"center",padding:"6px 0",borderBottom:"1px solid #f5f3f0"}}>
                <span style={{fontSize:12,display:"flex",gap:6,alignItems:"center"}}>{c.icon} {t.desc}</span>
                <span style={{fontSize:12,fontWeight:700,color:t.type==="income"?"#2d7a4a":"#b85c2a"}}>
                  {t.type==="income"?"+":"-"}{fmt(t.value)}
                </span>
              </div>
            );
          })}
        </Card>
      )}
    </div>
  );

  const Lancamentos = () => {
    const [form,setF] = useState({type:"expense",catId:"",desc:"",value:"",date:today(),recurring:false,note:""});
    const [search,setSearch] = useState("");
    const [filter,setFilter] = useState("all");
    const [delConf,setDelConf] = useState(null);
    const [editing,setEditing] = useState(null);

    const filtered = monthTxs
      .filter(t=>filter==="all"||t.type===filter)
      .filter(t=>!search||t.desc.toLowerCase().includes(search.toLowerCase())||getCat(t.catId).name.toLowerCase().includes(search.toLowerCase()))
      .sort((a,b)=>b.date.localeCompare(a.date));

    const submit = () => { if(addTx(form)) setF({type:"expense",catId:"",desc:"",value:"",date:today(),recurring:false,note:""}); };
    const submitEdit = () => { editTx(editing); setEditing(null); };

    return (
      <div>
        {/* Add form */}
        <Card style={{marginBottom:20}}>
          <div style={{fontSize:11,fontWeight:700,color:"#4a6652",textTransform:"uppercase",letterSpacing:".07em",marginBottom:12}}>
            Novo lançamento
          </div>
          <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:8,marginBottom:8}}>
            <Select value={form.type} onChange={e=>setF(f=>({...f,type:e.target.value,catId:""}))}>
              <option value="expense">💸 Despesa</option>
              <option value="income">💰 Receita</option>
            </Select>
            <Select value={form.catId} onChange={e=>setF(f=>({...f,catId:e.target.value}))}>
              <option value="">Categoria</option>
              {cats[form.type].map(c=><option key={c.id} value={c.id}>{c.icon} {c.name}</option>)}
            </Select>
          </div>
          <div style={{display:"grid",gridTemplateColumns:"2fr 1fr 1fr",gap:8,marginBottom:8}}>
            <Input placeholder="Descrição" value={form.desc} onChange={e=>setF(f=>({...f,desc:e.target.value}))} onKeyDown={e=>e.key==="Enter"&&submit()} />
            <Input placeholder="Valor (R$)" type="number" min="0" step="0.01" value={form.value} onChange={e=>setF(f=>({...f,value:e.target.value}))} />
            <Input type="date" value={form.date} onChange={e=>setF(f=>({...f,date:e.target.value}))} />
          </div>
          <Input placeholder="Observação (opcional)" value={form.note} onChange={e=>setF(f=>({...f,note:e.target.value}))} style={{marginBottom:8}} />
          <div style={{display:"flex",justifyContent:"space-between",alignItems:"center"}}>
            <label style={{display:"flex",gap:6,alignItems:"center",fontSize:12,color:"#6a7d70",cursor:"pointer"}}>
              <input type="checkbox" checked={form.recurring} onChange={e=>setF(f=>({...f,recurring:e.target.checked}))} />
              🔁 Recorrente
            </label>
            <Btn onClick={submit}>+ Adicionar</Btn>
          </div>
        </Card>

        {/* Filters */}
        <div style={{display:"flex",gap:8,marginBottom:12,flexWrap:"wrap",alignItems:"center"}}>
          <div style={{display:"flex",gap:4}}>
            {[["all","Todos"],["income","Receitas"],["expense","Despesas"]].map(([v,l])=>(
              <Pill key={v} label={l} active={filter===v} onClick={()=>setFilter(v)} />
            ))}
          </div>
          <Input placeholder="🔍 Buscar..." value={search} onChange={e=>setSearch(e.target.value)} style={{flex:1,minWidth:120,maxWidth:200}} />
          <span style={{fontSize:12,color:"#9aaf9e",marginLeft:"auto"}}>{filtered.length} itens</span>
        </div>

        {filtered.length===0 && <Card style={{textAlign:"center",color:"#ccc",padding:32}}>Nenhum lançamento encontrado</Card>}

        {filtered.map(t=>{
          const c = getCat(t.catId);
          return (
            <div key={t.id} style={{background:"#fff",borderRadius:12,padding:"10px 14px",marginBottom:6,
              border:"1px solid #f0ede8",display:"flex",alignItems:"center",justifyContent:"space-between"}}>
              <div style={{display:"flex",alignItems:"center",gap:10,minWidth:0}}>
                <span style={{fontSize:20,flexShrink:0}}>{c.icon}</span>
                <div style={{minWidth:0}}>
                  <div style={{fontWeight:600,fontSize:13,display:"flex",gap:6,alignItems:"center"}}>
                    {t.desc}
                    {t.recurring && <span style={{fontSize:10,color:"#7ab893"}}>🔁</span>}
                  </div>
                  <div style={{display:"flex",gap:5,marginTop:2,flexWrap:"wrap"}}>
                    <Tag color={c.color}>{c.icon} {c.name}</Tag>
                    <Tag>{new Date(t.date+"T12:00").toLocaleDateString("pt-BR")}</Tag>
                    {t.note && <Tag>📝 {t.note}</Tag>}
                  </div>
                </div>
              </div>
              <div style={{display:"flex",alignItems:"center",gap:8,flexShrink:0}}>
                <span style={{fontWeight:700,fontSize:14,color:t.type==="income"?"#2d7a4a":"#b85c2a"}}>
                  {t.type==="income"?"+":"-"}{fmt(t.value)}
                </span>
                <Btn variant="ghost" size="sm" onClick={()=>setEditing({...t})}>✏️</Btn>
                {delConf===t.id
                  ? <div style={{display:"flex",gap:4}}>
                      <Btn variant="danger" size="sm" onClick={()=>delTx(t.id)}>Sim</Btn>
                      <Btn variant="ghost" size="sm" onClick={()=>setDelConf(null)}>Não</Btn>
                    </div>
                  : <Btn variant="ghost" size="sm" onClick={()=>setDelConf(t.id)}>×</Btn>}
              </div>
            </div>
          );
        })}

        {/* Edit modal */}
        {editing && (
          <div style={{position:"fixed",inset:0,background:"rgba(0,0,0,.45)",display:"flex",alignItems:"center",justifyContent:"center",zIndex:200,padding:16}}>
            <Card style={{width:"100%",maxWidth:440}}>
              <div style={{fontSize:13,fontWeight:700,marginBottom:14}}>Editar lançamento</div>
              <div style={{display:"grid",gap:8}}>
                <Select value={editing.type} onChange={e=>setEditing(v=>({...v,type:e.target.value,catId:""}))}>
                  <option value="expense">💸 Despesa</option>
                  <option value="income">💰 Receita</option>
                </Select>
                <Select value={editing.catId} onChange={e=>setEditing(v=>({...v,catId:e.target.value}))}>
                  <option value="">Categoria</option>
                  {cats[editing.type].map(c=><option key={c.id} value={c.id}>{c.icon} {c.name}</option>)}
                </Select>
                <Input value={editing.desc} onChange={e=>setEditing(v=>({...v,desc:e.target.value}))} placeholder="Descrição" />
                <Input type="number" value={editing.value} onChange={e=>setEditing(v=>({...v,value:+e.target.value}))} placeholder="Valor" />
                <Input type="date" value={editing.date} onChange={e=>setEditing(v=>({...v,date:e.target.value}))} />
                <Input value={editing.note||""} onChange={e=>setEditing(v=>({...v,note:e.target.value}))} placeholder="Observação" />
                <label style={{display:"flex",gap:6,alignItems:"center",fontSize:12,cursor:"pointer"}}>
                  <input type="checkbox" checked={editing.recurring} onChange={e=>setEditing(v=>({...v,recurring:e.target.checked}))} />
                  🔁 Recorrente
                </label>
              </div>
              <div style={{display:"flex",gap:8,marginTop:14}}>
                <Btn onClick={submitEdit}>Salvar</Btn>
                <Btn variant="ghost" onClick={()=>setEditing(null)}>Cancelar</Btn>
              </div>
            </Card>
          </div>
        )}
      </div>
    );
  };

  const Metas = () => {
    const [form,setF] = useState({label:"",target:"",current:"",icon:"🎯",color:"#2d5a3d"});
    const [open,setOpen] = useState(false);

    return (
      <div>
        <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:14}}>
          <div style={{fontSize:11,fontWeight:700,color:"#4a6652",textTransform:"uppercase",letterSpacing:".07em"}}>
            {goals.length} metas ativas
          </div>
          <Btn variant="ghost" onClick={()=>setOpen(v=>!v)}>+ Nova meta</Btn>
        </div>

        {open && (
          <Card style={{marginBottom:16,border:"1.5px solid #c8e6d0"}}>
            <div style={{fontSize:12,fontWeight:700,marginBottom:12}}>Criar meta</div>
            <div style={{display:"grid",gap:8}}>
              <Input placeholder="Nome da meta" value={form.label} onChange={e=>setF(f=>({...f,label:e.target.value}))} />
              <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:8}}>
                <Input placeholder="Objetivo (R$)" type="number" value={form.target} onChange={e=>setF(f=>({...f,target:e.target.value}))} />
                <Input placeholder="Já tenho (R$)" type="number" value={form.current} onChange={e=>setF(f=>({...f,current:e.target.value}))} />
              </div>
              <div>
                <div style={{fontSize:11,color:"#9aaf9e",marginBottom:6}}>Ícone</div>
                <div style={{display:"flex",gap:6,flexWrap:"wrap"}}>
                  {["🎯","✈️","🛡️","💻","🏠","🚗","💍","🎓","🌴","💪","📱","🎸"].map(i=>(
                    <button key={i} onClick={()=>setF(f=>({...f,icon:i}))}
                      style={{fontSize:18,padding:6,borderRadius:8,border:form.icon===i?"2px solid #2d5a3d":"2px solid transparent",background:"#faf9f6",cursor:"pointer"}}>
                      {i}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <div style={{fontSize:11,color:"#9aaf9e",marginBottom:6}}>Cor</div>
                <div style={{display:"flex",gap:6,flexWrap:"wrap"}}>
                  {COLORS.slice(0,8).map(c=>(
                    <button key={c} onClick={()=>setF(f=>({...f,color:c}))}
                      style={{width:22,height:22,borderRadius:"50%",background:c,border:form.color===c?"3px solid #1c1c1c":"3px solid transparent",cursor:"pointer"}}/>
                  ))}
                </div>
              </div>
            </div>
            <div style={{display:"flex",gap:8,marginTop:12}}>
              <Btn onClick={()=>{ if(addGoal(form)){setF({label:"",target:"",current:"",icon:"🎯",color:"#2d5a3d"});setOpen(false);}}}>Criar</Btn>
              <Btn variant="ghost" onClick={()=>setOpen(false)}>Cancelar</Btn>
            </div>
          </Card>
        )}

        {goals.map(g=>{
          const pct = Math.min((g.current/g.target)*100,100);
          const left = g.target-g.current;
          return (
            <Card key={g.id} style={{marginBottom:12}}>
              <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start",marginBottom:10}}>
                <div style={{display:"flex",gap:10,alignItems:"center"}}>
                  <span style={{fontSize:28}}>{g.icon}</span>
                  <div>
                    <div style={{fontWeight:700,fontSize:14}}>{g.label}</div>
                    <div style={{fontSize:11,color:"#8a9e8f",marginTop:1}}>
                      {fmt(g.current)} de {fmt(g.target)}
                      {left>0&&<> · faltam {fmt(left)}</>}
                    </div>
                  </div>
                </div>
                <div style={{fontSize:24,fontWeight:800,color:pct===100?"#2d5a3d":"#1c1c1c"}}>
                  {Math.round(pct)}%
                </div>
              </div>
              <ProgressBar pct={pct} color={pct===100?"#2d5a3d":g.color||"#4a8c5c"} height={7}/>
              {pct<100
                ? <div style={{display:"flex",gap:6,marginTop:10,flexWrap:"wrap"}}>
                    {[50,100,200,500,1000].map(v=>(
                      <Btn key={v} variant="ghost" size="sm" onClick={()=>updateGoalAmt(g.id,v)}>+{fmtK(v)}</Btn>
                    ))}
                    <Btn variant="danger" size="sm" style={{marginLeft:"auto"}} onClick={()=>delGoal(g.id)}>Remover</Btn>
                  </div>
                : <div style={{marginTop:8,fontSize:13,color:"#2d5a3d",fontWeight:600}}>🎉 Meta atingida! Parabéns!</div>
              }
            </Card>
          );
        })}
      </div>
    );
  };

  const Configuracoes = () => {
    const [tab,setTab] = useState("cats");
    const [catForm,setCF] = useState({name:"",icon:"📌",color:"#6a6a6a",budget:"",type:"expense"});
    const [editingCat,setEC] = useState(null);

    return (
      <div>
        <div style={{display:"flex",gap:6,marginBottom:20,borderBottom:"1px solid #f0ede8",paddingBottom:10}}>
          {[["cats","Categorias"],["geral","Geral"],["dados","Dados"]].map(([v,l])=>(
            <Pill key={v} label={l} active={tab===v} onClick={()=>setTab(v)} />
          ))}
        </div>

        {tab==="cats" && (
          <div>
            {/* Add cat */}
            <Card style={{marginBottom:16,border:"1.5px solid #e8e4de"}}>
              <div style={{fontSize:12,fontWeight:700,marginBottom:10}}>Nova categoria</div>
              <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:8,marginBottom:8}}>
                <Select value={catForm.type} onChange={e=>setCF(f=>({...f,type:e.target.value}))}>
                  <option value="expense">Despesa</option>
                  <option value="income">Receita</option>
                </Select>
                <Input placeholder="Nome" value={catForm.name} onChange={e=>setCF(f=>({...f,name:e.target.value}))} />
              </div>
              <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:8,marginBottom:10}}>
                <div>
                  <div style={{fontSize:11,color:"#9aaf9e",marginBottom:6}}>Ícone</div>
                  <div style={{display:"flex",gap:4,flexWrap:"wrap",maxHeight:80,overflow:"auto"}}>
                    {ICONS.map(i=>(
                      <button key={i} onClick={()=>setCF(f=>({...f,icon:i}))}
                        style={{fontSize:15,padding:4,borderRadius:6,border:catForm.icon===i?"2px solid #2d5a3d":"2px solid transparent",background:"#faf9f6",cursor:"pointer"}}>
                        {i}
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <div style={{fontSize:11,color:"#9aaf9e",marginBottom:6}}>Cor</div>
                  <div style={{display:"flex",gap:4,flexWrap:"wrap",marginBottom:8}}>
                    {COLORS.map(c=>(
                      <button key={c} onClick={()=>setCF(f=>({...f,color:c}))}
                        style={{width:20,height:20,borderRadius:"50%",background:c,border:catForm.color===c?"3px solid #1c1c1c":"3px solid transparent",cursor:"pointer"}}/>
                    ))}
                  </div>
                  <Input placeholder="Orçamento mensal" type="number" value={catForm.budget}
                    onChange={e=>setCF(f=>({...f,budget:e.target.value}))} />
                </div>
              </div>
              <div style={{display:"flex",alignItems:"center",gap:10}}>
                <span style={{fontSize:24}}>{catForm.icon}</span>
                <span style={{padding:"3px 10px",borderRadius:20,fontSize:12,fontWeight:600,
                  background:catForm.color+"22",color:catForm.color}}>{catForm.name||"prévia"}</span>
                <Btn onClick={()=>{ if(addCat(catForm.type,catForm)) setCF({name:"",icon:"📌",color:"#6a6a6a",budget:"",type:"expense"}); }}>
                  Criar
                </Btn>
              </div>
            </Card>

            {/* List */}
            {["expense","income"].map(type=>(
              <div key={type} style={{marginBottom:16}}>
                <div style={{fontSize:11,fontWeight:700,color:"#4a6652",textTransform:"uppercase",letterSpacing:".07em",marginBottom:8}}>
                  {type==="expense"?"Despesas":"Receitas"} ({cats[type].length})
                </div>
                {cats[type].map(c=>(
                  <div key={c.id} style={{background:"#fff",borderRadius:10,padding:"8px 12px",marginBottom:4,
                    border:"1px solid #f0ede8",display:"flex",alignItems:"center",gap:10}}>
                    <span style={{fontSize:18}}>{c.icon}</span>
                    {editingCat?.id===c.id
                      ? <div style={{flex:1,display:"flex",gap:6,alignItems:"center",flexWrap:"wrap"}}>
                          <Input value={editingCat.name} onChange={e=>setEC(v=>({...v,name:e.target.value}))} style={{width:100,flex:1}} />
                          <Input type="number" placeholder="Orçamento" value={editingCat.budget||""} onChange={e=>setEC(v=>({...v,budget:+e.target.value}))} style={{width:90}} />
                          <div style={{display:"flex",gap:4,flexWrap:"wrap"}}>
                            {ICONS.slice(0,12).map(i=>(
                              <button key={i} onClick={()=>setEC(v=>({...v,icon:i}))}
                                style={{fontSize:13,padding:3,borderRadius:5,border:editingCat.icon===i?"2px solid #2d5a3d":"2px solid transparent",background:"#faf9f6",cursor:"pointer"}}>
                                {i}
                              </button>
                            ))}
                          </div>
                          <div style={{display:"flex",gap:3}}>
                            {COLORS.slice(0,7).map(cl=>(
                              <button key={cl} onClick={()=>setEC(v=>({...v,color:cl}))}
                                style={{width:16,height:16,borderRadius:"50%",background:cl,border:editingCat.color===cl?"3px solid #1c1c1c":"3px solid transparent",cursor:"pointer"}}/>
                            ))}
                          </div>
                          <Btn size="sm" onClick={()=>{editCat(type,editingCat);setEC(null);}}>✓</Btn>
                          <Btn size="sm" variant="ghost" onClick={()=>setEC(null)}>✗</Btn>
                        </div>
                      : <>
                          <div style={{flex:1}}>
                            <span style={{fontSize:13,fontWeight:600}}>{c.name}</span>
                            {c.budget>0 && <span style={{fontSize:11,color:"#9aaf9e",marginLeft:6}}>orç. {fmt(c.budget)}</span>}
                          </div>
                          <span style={{padding:"2px 8px",borderRadius:20,fontSize:11,background:c.color+"22",color:c.color}}>{c.name}</span>
                          <Btn size="sm" variant="ghost" onClick={()=>setEC({...c})}>✏️</Btn>
                          <Btn size="sm" variant="danger" onClick={()=>delCat(type,c.id)}>×</Btn>
                        </>
                    }
                  </div>
                ))}
              </div>
            ))}
          </div>
        )}

        {tab==="geral" && (
          <Card>
            <div style={{fontSize:12,fontWeight:700,marginBottom:14}}>Preferências</div>
            <div style={{display:"grid",gap:12}}>
              <div>
                <div style={{fontSize:11,color:"#9aaf9e",marginBottom:4}}>Seu nome</div>
                <Input placeholder="Como quer ser chamada?" value={settings.name}
                  onChange={e=>setSettings(s=>({...s,name:e.target.value}))} />
              </div>
              <div>
                <div style={{fontSize:11,color:"#9aaf9e",marginBottom:4}}>Dia de início do mês financeiro</div>
                <Select value={settings.startDay} onChange={e=>setSettings(s=>({...s,startDay:+e.target.value}))}>
                  {[1,5,10,15,20,25].map(d=><option key={d} value={d}>Dia {d}</option>)}
                </Select>
              </div>
            </div>
            {settings.name && <div style={{marginTop:14,fontSize:13,color:"#4a6652"}}>
              👋 Olá, {settings.name}! Seus dados ficam salvos neste dispositivo.
            </div>}
          </Card>
        )}

        {tab==="dados" && (
          <div style={{display:"grid",gap:12}}>
            <Card>
              <div style={{fontSize:12,fontWeight:700,marginBottom:8}}>💾 Backup & Restauração</div>
              <div style={{fontSize:12,color:"#8a9e8f",marginBottom:14,lineHeight:1.6}}>
                Exporte seus dados como arquivo JSON para fazer backup ou transferir para outro dispositivo. Ao hospedar como PWA, esses dados persistem automaticamente.
              </div>
              <div style={{display:"flex",gap:8,flexWrap:"wrap"}}>
                <Btn onClick={exportData}>⬇ Exportar backup</Btn>
                <label style={{cursor:"pointer"}}>
                  <Btn variant="ghost" onClick={()=>{}}>⬆ Importar backup</Btn>
                  <input type="file" accept=".json" style={{display:"none"}} onChange={importData}/>
                </label>
              </div>
            </Card>
            <Card>
              <div style={{fontSize:12,fontWeight:700,marginBottom:8}}>📊 Resumo dos dados</div>
              {[
                ["Lançamentos",txs.length],
                ["Metas",goals.length],
                ["Categorias",cats.expense.length+cats.income.length],
              ].map(([l,v])=>(
                <div key={l} style={{display:"flex",justifyContent:"space-between",padding:"6px 0",borderBottom:"1px solid #f5f3f0",fontSize:12}}>
                  <span style={{color:"#6a7d70"}}>{l}</span>
                  <span style={{fontWeight:700}}>{v}</span>
                </div>
              ))}
            </Card>
            <Card style={{border:"1.5px solid #fee2e2"}}>
              <div style={{fontSize:12,fontWeight:700,color:"#c0392b",marginBottom:8}}>⚠ Zona de perigo</div>
              <div style={{fontSize:12,color:"#8a9e8f",marginBottom:12}}>Limpar todos os dados é irreversível.</div>
              <Btn variant="danger" onClick={()=>{
                if(window.confirm("Apagar todos os dados? Esta ação não pode ser desfeita.")){
                  setTxs([]); setGoals([]); setCats(DEFAULT_CATS); showToast("Dados apagados");
                }
              }}>🗑 Limpar todos os dados</Btn>
            </Card>
          </div>
        )}
      </div>
    );
  };

  // ─── LAYOUT ───────────────────────────────────────────────────────────────
  const VIEWS = { dashboard:<Dashboard/>, lancamentos:<Lancamentos/>, metas:<Metas/>, config:<Configuracoes/> };
  const NAV = [
    {id:"dashboard",icon:"◉",label:"Visão Geral"},
    {id:"lancamentos",icon:"↕",label:"Lançamentos"},
    {id:"metas",icon:"◎",label:"Metas"},
    {id:"config",icon:"⚙",label:"Config"},
  ];

  return (
    <>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=DM+Sans:ital,opsz,wght@0,9..40,400;0,9..40,500;0,9..40,600;0,9..40,700;0,9..40,800&family=Playfair+Display:wght@700&display=swap');
        *{box-sizing:border-box;margin:0;padding:0}
        input:focus,select:focus{border-color:#4a8c5c!important;outline:none}
        button:hover{opacity:.85}
        ::-webkit-scrollbar{width:4px}::-webkit-scrollbar-thumb{background:#d4cec6;border-radius:4px}
        @keyframes slideUp{from{opacity:0;transform:translateY(10px)}to{opacity:1;transform:translateY(0)}}
        @keyframes fadeIn{from{opacity:0}to{opacity:1}}
      `}</style>

      <div style={{minHeight:"100vh",background:"#f7f5f2",fontFamily:"'DM Sans',sans-serif",color:"#1c1c1c"}}>
        {/* Topbar */}
        <div style={{background:"#1c2b22",padding:"0 20px",display:"flex",alignItems:"center",
          justifyContent:"space-between",height:52,position:"sticky",top:0,zIndex:100,
          boxShadow:"0 2px 12px rgba(0,0,0,.2)"}}>
          <span style={{fontFamily:"'Playfair Display',serif",color:"#c8e6d0",fontSize:17,fontWeight:700,letterSpacing:"-0.02em"}}>
            {settings.name ? `olá, ${settings.name.split(" ")[0]} ✦` : "finança·ia ✦"}
          </span>
          <div style={{display:"flex",gap:4,alignItems:"center"}}>
            {NAV.map(n=>(
              <button key={n.id} onClick={()=>setView(n.id)} style={{
                padding:"5px 11px",borderRadius:18,border:"none",cursor:"pointer",fontSize:12,fontWeight:600,
                background:view===n.id?"#2d5a3d":"transparent",
                color:view===n.id?"#fff":"#7aaf86",transition:"all .2s"}}>
                {n.label}
              </button>
            ))}
          </div>
          <select value={month} onChange={e=>setMonth(e.target.value)}
            style={{background:"#2d5a3d",border:"none",color:"#c8e6d0",padding:"5px 9px",
              borderRadius:8,fontSize:11,cursor:"pointer",fontFamily:"inherit"}}>
            {Array.from({length:12},(_,i)=>{
              const d=new Date(); d.setMonth(d.getMonth()-i);
              const v=d.toISOString().slice(0,7);
              return <option key={v} value={v}>{d.toLocaleDateString("pt-BR",{month:"short",year:"2-digit"})}</option>;
            })}
          </select>
        </div>

        {/* Page */}
        <div style={{maxWidth:860,margin:"0 auto",padding:"24px 16px 80px",animation:"slideUp .3s ease"}}>
          <div style={{marginBottom:18}}>
            <h1 style={{fontSize:20,fontWeight:800,letterSpacing:"-0.03em"}}>
              {{dashboard:"Visão Geral",lancamentos:"Lançamentos",metas:"Metas",config:"Configurações"}[view]}
            </h1>
            <p style={{fontSize:12,color:"#8a9e8f",marginTop:2,textTransform:"capitalize"}}>{monthLabel(month)}</p>
          </div>
          {VIEWS[view]}
        </div>

        {/* Mobile bottom nav */}
        <div style={{position:"fixed",bottom:0,left:0,right:0,background:"#1c2b22",
          display:"flex",justifyContent:"space-around",padding:"8px 0 10px",
          boxShadow:"0 -2px 12px rgba(0,0,0,.2)",zIndex:100}}>
          {NAV.map(n=>(
            <button key={n.id} onClick={()=>setView(n.id)} style={{
              display:"flex",flexDirection:"column",alignItems:"center",gap:2,
              background:"none",border:"none",cursor:"pointer",padding:"4px 12px",borderRadius:10,
              transition:"all .2s"}}>
              <span style={{fontSize:16,color:view===n.id?"#7ab893":"#5a7d65"}}>{n.icon}</span>
              <span style={{fontSize:9,fontWeight:600,color:view===n.id?"#c8e6d0":"#5a7d65",letterSpacing:".04em"}}>{n.label}</span>
            </button>
          ))}
        </div>

        {/* Toast */}
        {toast && (
          <div style={{position:"fixed",bottom:72,left:"50%",transform:"translateX(-50%)",
            background:toast.ok?"#1c2b22":"#3d1010",color:"#fff",padding:"9px 20px",
            borderRadius:10,fontSize:12,fontWeight:500,boxShadow:"0 8px 24px rgba(0,0,0,.2)",
            animation:"fadeIn .2s ease",zIndex:999,whiteSpace:"nowrap"}}>
            {toast.msg}
          </div>
        )}
      </div>
    </>
  );
}
