 "use client";

import { useEffect, useMemo, useState } from "react";

type Member = { id: string; name: string };
type Slot = { id: string; start: string };
type Offer = {
  id: string; title: string; mentorId: string; category: string;
  level: "Beginner" | "Intermediate" | "Advanced"; duration: 30 | 60;
  cost: number; rating: number; ratingCount: number; slots: Slot[];
};
type Booking = {
  id: string; offerId: string; learnerId: string; mentorId: string;
  slotId: string; start: string; cost: number; status: "Booked" | "Completed" | "Cancelled";
  rating?: number;
};
type Ledger = { id: string; memberId: string; type: "Booking" | "Refund" | "Earning"; amount: number; date: string; bookingId: string; note: string };
type Store = { members: Member[]; offers: Offer[]; bookings: Booking[]; ledger: Ledger[] };

const members: Member[] = [
  { id: "m1", name: "Aarav Sharma" }, { id: "m2", name: "Diya Verma" },
  { id: "m3", name: "Kabir Singh" }, { id: "m4", name: "Meera Patel" }
];
const seed = (): Store => {
  const now = Date.now();
  const slot = (day: number, hour: number, minute = 0): Slot => {
    const d = new Date(now + day * 86400000);
    d.setHours(hour, minute, 0, 0);
    return { id: crypto.randomUUID(), start: d.toISOString() };
  };
  const raw = [
    ["Python Basics","Programming","Beginner",60,3,0],
    ["UI/UX Design","Design","Intermediate",60,4,1],
    ["Spoken English","Languages","Beginner",30,2,2],
    ["Excel & Sheets","Productivity","Beginner",60,2,3],
    ["Java Fundamentals","Programming","Intermediate",60,4,1],
    ["Graphic Design","Design","Advanced",60,5,2],
    ["Public Speaking","Communication","Intermediate",30,2,3],
    ["Data Structures","Programming","Advanced",60,5,0],
    ["Photography","Creative","Beginner",30,3,1],
    ["Digital Marketing","Business","Intermediate",60,4,2],
    ["Maths Problem Solving","Academics","Beginner",30,2,3],
    ["Video Editing","Creative","Intermediate",60,3,0],
  ] as const;
  const offers: Offer[] = raw.map((r, i) => ({
    id: `o${i+1}`, title: r[0], category: r[1], level: r[2] as Offer["level"],
    duration: r[3] as 30 | 60, cost: r[4], mentorId: members[r[5]].id,
    rating: [4.8,4.6,4.9,4.5,4.7,4.4,4.8,4.9,4.6,4.5,4.7,4.8][i],
    ratingCount: [12,8,21,6,11,7,14,9,5,10,13,8][i],
    slots: [slot(1,10),slot(2,14),slot(3,17),slot(5,11)]
  }));
  return { members, offers, bookings: [], ledger: [] };
};
const money = (n: number) => `${n} credit${n === 1 ? "" : "s"}`;
const dateText = (s: string) => new Date(s).toLocaleString([], { dateStyle: "medium", timeStyle: "short" });
const id = () => `SS-${Date.now().toString(36).toUpperCase()}-${Math.random().toString(36).slice(2,6).toUpperCase()}`;

export default function Home() {
  const [data, setData] = useState<Store | null>(null);
  const [memberId, setMemberId] = useState("m1");
  const [tab, setTab] = useState("market");
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("All");
  const [level, setLevel] = useState("All");
  const [sort, setSort] = useState("cost");
  const [notice, setNotice] = useState<{kind:"ok"|"error";text:string}|null>(null);
  const [chosen, setChosen] = useState<Record<string,string>>({});
  const [form, setForm] = useState({title:"",category:"Programming",level:"Beginner",duration:"60",cost:"2",slot:""});
  const [roll, setRoll] = useState("2601030126");

  useEffect(() => {
    try {
      const saved = localStorage.getItem("skillswap-v1");
      setData(saved ? JSON.parse(saved) as Store : seed());
    } catch { setData(seed()); }
    const savedRoll = localStorage.getItem("skillswap-roll");
    if (savedRoll) setRoll(savedRoll);
  }, []);
  useEffect(() => { if (data) localStorage.setItem("skillswap-v1", JSON.stringify(data)); }, [data]);
  useEffect(() => { localStorage.setItem("skillswap-roll", roll); }, [roll]);

  const current = data?.members.find(m => m.id === memberId) ?? members[0];
  const balance = data ? 10 + data.ledger.filter(x => x.memberId === memberId).reduce((a,x)=>a+x.amount,0) : 10;
  const active = data?.bookings.filter(b => b.learnerId === memberId && b.status === "Booked") ?? [];
  const bookedSlotIds = new Set(data?.bookings.filter(b => b.status === "Booked").map(b => b.slotId) ?? []);
  const offers = useMemo(() => {
    if (!data) return [];
    return data.offers.filter(o =>
      (o.title.toLowerCase().includes(query.toLowerCase()) ||
       data.members.find(m=>m.id===o.mentorId)?.name.toLowerCase().includes(query.toLowerCase())) &&
      (category === "All" || o.category === category) &&
      (level === "All" || o.level === level)
    ).sort((a,b)=>sort==="rating" ? b.rating-a.rating : a.cost-b.cost);
  }, [data,query,category,level,sort]);

  const flash = (text:string, kind:"ok"|"error"="ok") => {
    setNotice({text,kind});
    window.setTimeout(()=>setNotice(null),4500);
  };
  const update = (fn:(d:Store)=>Store) => setData(old => old ? fn(old) : old);
  const ledger = (memberId:string,type:Ledger["type"],amount:number,bookingId:string,note:string):Ledger =>
    ({id:crypto.randomUUID(),memberId,type,amount,bookingId,note,date:new Date().toISOString()});

  function book(o:Offer) {
    if (!data) return;
    const slotId = chosen[o.id];
    const slot = o.slots.find(s=>s.id===slotId);
    if (!slot) return flash("Please choose an available time slot.", "error");
    if (o.mentorId===memberId) return flash("You cannot book your own offer.", "error");
    if (balance<o.cost) return flash("Not enough credits in your wallet.", "error");
    if (new Date(slot.start).getTime()<=Date.now()) return flash("This slot is in the past.", "error");
    if (bookedSlotIds.has(slotId)) return flash("This slot has already been taken.", "error");
    if (active.length>=3) return flash("Booking limit reached: maximum 3 active bookings.", "error");
    const end = new Date(slot.start).getTime()+o.duration*60000;
    const overlap = active.some(b=>{
      const other=data.offers.find(x=>x.id===b.offerId);
      const a=new Date(b.start).getTime(), z=a+(other?.duration??60)*60000;
      return new Date(slot.start).getTime()<z && end>a;
    });
    if (overlap) return flash("This session overlaps another active booking.", "error");
    const bookingId=id();
    const b:Booking={id:bookingId,offerId:o.id,learnerId:memberId,mentorId:o.mentorId,slotId,start:slot.start,cost:o.cost,status:"Booked"};
    update(d=>({...d,bookings:[...d.bookings,b],ledger:[...d.ledger,ledger(memberId,"Booking",-o.cost,bookingId,`Booked ${o.title}`)]}));
    flash(`Booking confirmed! Your booking ID is ${bookingId}`);
  }
  function cancel(b:Booking) {
    if (!data || b.status!=="Booked") return flash("Only booked sessions can be cancelled.","error");
    const hours=(new Date(b.start).getTime()-Date.now())/3600000;
    const refund=hours>=2 ? b.cost : Math.floor(b.cost/2);
    update(d=>({...d,bookings:d.bookings.map(x=>x.id===b.id?{...x,status:"Cancelled"}:x),
      ledger:[...d.ledger,ledger(b.learnerId,"Refund",refund,b.id,`Cancellation refund (${hours>=2?"full":"50%"})`)]}));
    flash(`${money(refund)} refunded. The slot is available again.`);
  }
  function complete(b:Booking) {
    if (!data || b.status!=="Booked") return flash("Only booked sessions can be completed.","error");
    if (Date.now()<new Date(b.start).getTime()) return flash("You can complete a session only after its start time.","error");
    update(d=>({...d,bookings:d.bookings.map(x=>x.id===b.id?{...x,status:"Completed"}:x),
      ledger:[...d.ledger,ledger(b.mentorId,"Earning",b.cost,b.id,`Completed session ${b.id}`)]}));
    flash(`${money(b.cost)} added to the mentor wallet.`);
  }
  function rate(b:Booking,value:number) {
    if (!data || b.status!=="Completed" || b.rating) return flash("This session cannot be rated again.","error");
    update(d=>({...d,bookings:d.bookings.map(x=>x.id===b.id?{...x,rating:value}:x),
      offers:d.offers.map(o=>o.id!==b.offerId?o:{...o,rating:(o.rating*o.ratingCount+value)/(o.ratingCount+1),ratingCount:o.ratingCount+1})}));
    flash("Thanks! Your rating has been added.");
  }
  function addOffer(e:React.FormEvent) {
    e.preventDefault();
    if (!data) return;
    const cost=Number(form.cost), duration=Number(form.duration);
    if (!form.title.trim() || !form.slot) return flash("Add a title and at least one future time slot.","error");
    if (!Number.isInteger(cost)||cost<1||cost>5) return flash("Credit cost must be between 1 and 5.","error");
    if (new Date(form.slot).getTime()<=Date.now()) return flash("Choose a future time slot.","error");
    const o:Offer={id:crypto.randomUUID(),title:form.title.trim(),mentorId:memberId,category:form.category,level:form.level as Offer["level"],duration:duration as 30|60,cost,rating:0,ratingCount:0,slots:[{id:crypto.randomUUID(),start:new Date(form.slot).toISOString()}]};
    update(d=>({...d,offers:[...d.offers,o]}));
    setForm({...form,title:"",slot:""}); flash("Your skill offer is live in the marketplace.");
  }
  function reset() {
    if (!confirm("Reset all demo bookings, offers, ratings and wallet history?")) return;
    const fresh=seed(); setData(fresh); setMemberId("m1"); flash("Demo data has been reset.");
  }

  if (!data) return <main className="loading">Loading SkillSwap…</main>;
  const myBookings=data.bookings.filter(b=>b.learnerId===memberId).sort((a,b)=>a.start.localeCompare(b.start));
  const mentorBookings=data.bookings.filter(b=>b.mentorId===memberId).sort((a,b)=>a.start.localeCompare(b.start));
  const categories=["All",...Array.from(new Set(data.offers.map(o=>o.category)))];

  return <main className="site-shell">
    <header className="topbar">
      <a className="brand" href="#top" aria-label="SkillSwap home"><span className="logo">✳</span><span><b>skillswap<span className="brand-dot">.</span></b><small>LEARN · SHARE · GROW</small></span></a>
      <nav className="main-nav" aria-label="Main navigation">
        <button className={tab==="market"?"nav-active":""} onClick={()=>setTab("market")}>Discover</button>
        <button onClick={()=>{setTab("market");setCategory("All")}}>Categories</button>
        <button onClick={()=>setTab("wallet")}>Credit wallet</button>
        <button onClick={()=>setTab("sessions")}>My sessions</button>
        <button onClick={()=>setTab("mentor")}>Become a mentor</button>
      </nav>
      <div className="top-actions">
        <label className="roll"><span>ROLL NO.</span><input aria-label="Roll number" value={roll} onChange={e=>setRoll(e.target.value)} /></label>
        <select aria-label="Switch demo member" value={memberId} onChange={e=>setMemberId(e.target.value)}>{data.members.map(m=><option key={m.id} value={m.id}>{m.name}</option>)}</select>
        <button className="btn ghost reset-btn" onClick={reset}>↻ Reset</button>
      </div>
    </header>

    {notice && <div className={`notice ${notice.kind}`} role="status">{notice.text}<button onClick={()=>setNotice(null)}>×</button></div>}

    {tab==="market" && <>
      <section className="dream-hero" id="top">
        <div className="hero-skyline" aria-hidden="true"><span className="orb orb-one"/><span className="orb orb-two"/><span className="hero-arch"/><span className="hero-platform"/><span className="hero-cube cube-one">✦</span><span className="hero-cube cube-two">◇</span><span className="hero-cube cube-three">✧</span><span className="hero-person">♟</span></div>
        <div className="hero-copy"><span className="eyebrow"><i/> THE FUTURE IS PEER-POWERED</span><h1>Turn your skills<br/>into <em>shared magic.</em></h1><p>Learn from people around you. Teach what you love. Every skill has value — exchange yours.</p>
          <div className="hero-actions"><button className="btn hero-cta" onClick={()=>document.getElementById("discover-skills")?.scrollIntoView({behavior:"smooth"})}>Explore skills <span>↗</span></button><button className="text-cta" onClick={()=>setTab("mentor")}>Share your knowledge <span>→</span></button></div>
          <div className="hero-trust"><span>✦ No money, just time credits</span><span>✦ Learn at your pace</span><span>✦ Community powered</span></div>
        </div>
        <div className="hero-floating-card credit-float"><span className="float-icon">◈</span><small>YOUR CREDIT BALANCE</small><strong>{balance}<i> CR</i></strong><span className="float-foot">Ready to exchange</span></div>
        <div className="hero-floating-card session-float"><span className="pulse-dot"/><small>ACTIVE SESSIONS</small><strong>{active.length}<i> / 3</i></strong><span className="float-foot">Your learning journey</span></div>
        <div className="hero-caption">A COMMUNITY OF CURIOUS MINDS <span>01 — 04</span></div>
      </section>

      <section className="category-ribbon" aria-label="Skill categories">
        {[ ["⌘","Programming"],["✳","Design"],["◉","Languages"],["▧","Productivity"],["✦","Communication"],["◇","Creative"],["↗","Business"] ].map(([icon,name])=><button key={name} className={category===name?"category-active":""} onClick={()=>{setCategory(category===name?"All":name);document.getElementById("discover-skills")?.scrollIntoView({behavior:"smooth"})}}><span>{icon}</span><b>{name}</b></button>)}
      </section>

      <section className="intro-strip"><div><span className="eyebrow">OUR LITTLE UNIVERSE</span><h2>Big skills. <em>Good people.</em></h2></div><p>A place where knowledge moves freely, new connections begin, and everyone has something worth sharing.</p><div className="intro-stats"><span><b>{data.offers.length.toString().padStart(2,"0")}</b><small>SKILLS TO EXPLORE</small></span><span><b>04</b><small>COMMUNITY MEMBERS</small></span><span><b>10</b><small>STARTER CREDITS</small></span></div></section>

      <section className="services-section" id="discover-skills">
        <div className="section-heading"><div><span className="eyebrow">FIND YOUR NEXT SPARK</span><h2>What do you want <em>to learn?</em></h2></div><button className="view-link" onClick={()=>{setCategory("All");setQuery("")}}>View all skills <span>↗</span></button></div>
        <div className="toolbar creative-toolbar"><div className="search-wrap"><span>⌕</span><input placeholder="Search skills, mentors or ideas..." value={query} onChange={e=>setQuery(e.target.value)}/></div><select value={category} onChange={e=>setCategory(e.target.value)}>{categories.map(c=><option key={c}>{c}</option>)}</select><select value={level} onChange={e=>setLevel(e.target.value)}><option>All</option><option>Beginner</option><option>Intermediate</option><option>Advanced</option></select><select value={sort} onChange={e=>setSort(e.target.value)}><option value="cost">Sort: Credit cost</option><option value="rating">Sort: Top rated</option></select></div>
        <div className="grid creative-grid">{offers.map((o,i)=>{const mentor=data.members.find(m=>m.id===o.mentorId)!;const open=o.slots.filter(s=>!bookedSlotIds.has(s.id)&&new Date(s.start)>new Date());const symbols=["⌘","✳","◉","▧","⌬","✧","✦","⌘","◈","↗","∑","▣"];return <article className={`offer creative-offer tone-${i%6}`} key={o.id}><div className="offer-art"><span className="art-orbit"/><span className="art-symbol">{symbols[i%symbols.length]}</span><span className="art-index">SKILL / {String(i+1).padStart(2,"0")}</span><span className="art-rating">★ {o.ratingCount?o.rating.toFixed(1):"New"}</span></div><div className="creative-offer-body"><div className="offer-top"><span className="tag">{o.category}</span><span className="rating">{o.ratingCount?`(${o.ratingCount})`:"Fresh"}</span></div><h3>{o.title}</h3><p className="mentor">Hosted by <b>{mentor.name}</b></p><div className="meta"><span>{o.level}</span><span>{o.duration} min</span><span>{o.cost} credits</span></div><div className="offer-bottom"><span className={open.length?"slots":"full"}>{open.length?`${open.length} open slots`:"Fully Booked"}</span><select aria-label={`Choose slot for ${o.title}`} value={chosen[o.id]??""} onChange={e=>setChosen(p=>({...p,[o.id]:e.target.value}))}><option value="">Choose a slot</option>{open.map(s=><option key={s.id} value={s.id}>{dateText(s.start)}</option>)}</select></div><button className="btn primary wide" disabled={!open.length||o.mentorId===memberId} onClick={()=>book(o)}>{o.mentorId===memberId?"Your offer":open.length?"Book this skill ↗":"Fully Booked"}</button></div></article>})}</div>
        {!offers.length&&<div className="empty">No offers match your search. Try changing the filters.</div>}
      </section>

      <section className="stats-band"><div className="stats-emblem">✳</div><div><b>10</b><span>STARTER CREDITS<br/>FOR EVERY MEMBER</span></div><div><b>1:1</b><span>HUMAN-TO-HUMAN<br/>LEARNING</span></div><div><b>100%</b><span>KNOWLEDGE-POWERED<br/>COMMUNITY</span></div><div className="stats-note">Your time is<br/><em>your currency.</em></div></section>

      <section className="featured-section"><div className="section-heading"><div><span className="eyebrow">PASS IT FORWARD</span><h2>Make something <em>together.</em></h2></div><button className="view-link" onClick={()=>setTab("mentor")}>Become a mentor <span>↗</span></button></div><div className="feature-panels"><article className="feature-panel feature-one"><span>01 / TEACH</span><div><h3>What you know<br/>could change<br/><em>someone's world.</em></h3><p>Put your skills out there and help someone take their next step.</p><button onClick={()=>setTab("mentor")}>Create an offer ↗</button></div><b className="feature-glyph">✧</b></article><article className="feature-panel feature-two"><span>02 / LEARN</span><div><h3>Curiosity looks<br/>good on <em>you.</em></h3><p>Find a mentor, book a session and grow one conversation at a time.</p><button onClick={()=>document.getElementById("discover-skills")?.scrollIntoView({behavior:"smooth"})}>Find your skill ↗</button></div><b className="feature-glyph">◈</b></article></div></section>

      <section className="closing-cta"><div><span className="eyebrow">YOUR NEXT CHAPTER STARTS HERE</span><h2>Have a skill to share?<br/><em>There's a seat for you.</em></h2><p>Teach one thing. Learn another. Make your time count.</p><button className="btn hero-cta" onClick={()=>setTab("mentor")}>Join the community <span>↗</span></button></div><div className="cta-art"><span className="cta-ring"/><span className="cta-star">✦</span><span className="cta-spark">✧</span></div></section>
    </>}

    {tab!=="market" && <>
      <div className="inner-hero"><span className="eyebrow">YOUR SKILLSWAP SPACE</span><h1>{tab==="wallet"?"Your credit universe.":tab==="sessions"?"Your learning journey.":"Share what you know."}</h1><p>{tab==="wallet"?"Every exchange, clearly accounted for.":tab==="sessions"?"Every session is a step forward.":"Create an offer and help someone grow."}</p><div className="inner-hero-stats"><span><b>{balance}</b> credits</span><span><b>{active.length}/3</b> active bookings</span></div></div>
      <nav className="tabs">{[["market","✦ Discover"],["wallet","◈ Credit wallet"],["sessions","▤ My sessions"],["mentor","✚ Mentor desk"]].map(([k,v])=><button key={k} className={tab===k?"active":""} onClick={()=>setTab(k)}>{v}</button>)}</nav>
    </>}

    {tab==="wallet" && <section className="page"><div className="section-head"><div><span className="eyebrow">YOUR CREDITS, ACCOUNTED FOR</span><h2>Credit wallet</h2><p>Every transaction is recorded transparently.</p></div></div><div className="wallet-summary"><div className="balance"><span>AVAILABLE BALANCE</span><strong>{balance}</strong><small>credits</small><p>Starting balance: 10 credits</p></div><div className="wallet-note"><b>How it works</b><p>Booking spends credits immediately. Mentors earn credits only after completing a session. Cancellation refunds follow the 2-hour policy.</p></div></div><div className="table-wrap"><h3>Transaction history</h3><table><thead><tr><th>Transaction</th><th>Session</th><th>Date</th><th>Amount</th></tr></thead><tbody>{data.ledger.filter(x=>x.memberId===memberId).sort((a,b)=>b.date.localeCompare(a.date)).map(x=><tr key={x.id}><td><b>{x.type}</b><small>{x.note}</small></td><td>{x.bookingId}</td><td>{dateText(x.date)}</td><td className={x.amount>=0?"positive":"negative"}>{x.amount>0?"+":""}{x.amount}</td></tr>)}</tbody></table>{!data.ledger.some(x=>x.memberId===memberId)&&<div className="empty">No transactions yet. Book or teach a session to get started.</div>}</div></section>}
    {tab==="sessions" && <section className="page"><div className="section-head"><div><span className="eyebrow">YOUR LEARNING JOURNEY</span><h2>My sessions</h2><p>Track bookings, cancellations and reviews.</p></div></div><div className="session-list">{myBookings.map(b=>{const o=data.offers.find(x=>x.id===b.offerId)!;const m=data.members.find(x=>x.id===b.mentorId)!;return <article className="session" key={b.id}><div><span className={`status ${b.status.toLowerCase()}`}>{b.status}</span><h3>{o.title}</h3><p>Mentor: {m.name} · {dateText(b.start)} · {money(b.cost)}</p><small>Booking ID: {b.id}</small></div><div className="session-actions">{b.status==="Booked"&&<button className="btn danger" onClick={()=>cancel(b)}>Cancel booking</button>}{b.status==="Completed"&&!b.rating&&<div className="rate"><span>Rate session</span>{[1,2,3,4,5].map(n=><button key={n} onClick={()=>rate(b,n)} aria-label={`Rate ${n} stars`}>★</button>)}</div>}{b.rating&&<span className="rated">Your rating: {"★".repeat(b.rating)}</span>}</div></article>})}{!myBookings.length&&<div className="empty">No sessions yet. Explore the marketplace to book your first session.</div>}</div></section>}
    {tab==="mentor" && <section className="page"><div className="section-head"><div><span className="eyebrow">SHARE YOUR KNOWLEDGE</span><h2>Mentor desk</h2><p>Create an offer and manage learners who book with you.</p></div></div><div className="mentor-layout"><form className="panel form" onSubmit={addOffer}><h3>Create a skill offer</h3><label>Skill title<input required maxLength={60} value={form.title} onChange={e=>setForm({...form,title:e.target.value})} placeholder="e.g. Python for beginners"/></label><label>Category<select value={form.category} onChange={e=>setForm({...form,category:e.target.value})}>{["Programming","Design","Languages","Productivity","Communication","Creative","Business","Academics"].map(x=><option key={x}>{x}</option>)}</select></label><div className="form-row"><label>Level<select value={form.level} onChange={e=>setForm({...form,level:e.target.value})}><option>Beginner</option><option>Intermediate</option><option>Advanced</option></select></label><label>Duration<select value={form.duration} onChange={e=>setForm({...form,duration:e.target.value})}><option value="30">30 min</option><option value="60">60 min</option></select></label></div><div className="form-row"><label>Credit cost<select value={form.cost} onChange={e=>setForm({...form,cost:e.target.value})}>{[1,2,3,4,5].map(x=><option key={x} value={x}>{x} credits</option>)}</select></label><label>First time slot<input required type="datetime-local" value={form.slot} min={new Date().toISOString().slice(0,16)} onChange={e=>setForm({...form,slot:e.target.value})}/></label></div><button className="btn primary wide">Publish offer</button></form><div className="panel"><h3>Bookings on your offers</h3><div className="mentor-bookings">{mentorBookings.map(b=>{const o=data.offers.find(x=>x.id===b.offerId)!;const learner=data.members.find(m=>m.id===b.learnerId)!;return <div className="mentor-booking" key={b.id}><div><b>{o.title}</b><p>{learner.name} · {dateText(b.start)}</p><small>{b.id}</small><span className={`status ${b.status.toLowerCase()}`}>{b.status}</span></div>{b.status==="Booked"&&<button className="btn primary" onClick={()=>complete(b)} disabled={Date.now()<new Date(b.start).getTime()} title={Date.now()<new Date(b.start).getTime()?"Available after session start":"Mark completed"}>Complete</button>}</div>})}{!mentorBookings.length&&<div className="empty">No learners have booked your offers yet.</div>}</div></div></div></section>}
    <footer className="site-footer"><div className="footer-brand">✳ skillswap<span>.</span><small>Make knowledge move.</small></div><p>SkillSwap · Teach one hour. Learn one hour. Keep every credit honest.</p><span>© 2026 SKILLSWAP COMMUNITY</span></footer>
  </main>;
}
