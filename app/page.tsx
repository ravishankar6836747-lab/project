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
  const featured = data.offers.slice(0,4);
  const trending = [...data.offers].sort((a,b)=>b.rating-a.rating).slice(0,3);

  return <main className="app-shell">
    <header className="site-header">
      <a className="brand" href="#" onClick={()=>setTab("market")}><span className="brand-mark">S<span>✦</span></span><span className="brand-copy"><b>SkillSwap</b><small>SKILLS OPEN NEW WORLDS</small></span></a>
      <nav className="main-nav" aria-label="Main navigation">
        <button className={tab==="market"?"nav-active":""} onClick={()=>setTab("market")}>Discover</button>
        <button onClick={()=>{setTab("market");setCategory("All");}}>Categories</button>
        <button onClick={()=>setTab("mentor")}>Mentors</button>
        <button onClick={()=>setTab("sessions")}>My learning</button>
      </nav>
      <div className="header-tools">
        <label className="global-search"><span>⌕</span><input aria-label="Search skills" placeholder="Search skills, mentors..." value={query} onChange={e=>{setQuery(e.target.value);setTab("market");}}/><kbd>⌘ K</kbd></label>
        <button className="icon-button" title="Credit wallet" onClick={()=>setTab("wallet")}>◈<i>{balance}</i></button>
        <select aria-label="Switch demo member" className="member-select" value={memberId} onChange={e=>setMemberId(e.target.value)}>{data.members.map(m=><option key={m.id} value={m.id}>{m.name}</option>)}</select>
      </div>
    </header>
    <div className="utility-row">
      <span className="roll-label">PROJECT ROLL NO. <input aria-label="Roll number" value={roll} onChange={e=>setRoll(e.target.value)} /></span>
      <button className="reset-link" onClick={reset}>↻ Reset demo</button>
    </div>
    {notice && <div className={`notice ${notice.kind}`} role="status">{notice.text}<button onClick={()=>setNotice(null)}>×</button></div>}

    {tab==="market" && <div className="storefront">
      <section className="showcase">
        <div className="showcase-copy">
          <span className="hero-kicker"><i/> THE SKILL EXCHANGE NETWORK</span>
          <h1>Learn something<br/>new. <em>Teach what</em><br/><em>moves you.</em></h1>
          <p>Trade what you know for what you want to learn. Real people, useful skills, and credits that keep knowledge moving.</p>
          <div className="hero-actions"><button className="cta-button" onClick={()=>document.getElementById("skill-market")?.scrollIntoView({behavior:"smooth"})}>Explore skills <span>↗</span></button><button className="text-action" onClick={()=>setTab("mentor")}>Become a mentor <span>→</span></button></div>
          <div className="hero-proof"><span><b>✦</b> Peer-powered</span><span><b>◈</b> No cash exchange</span><span><b>◎</b> Learn together</span></div>
        </div>
        <div className="orbit-stage" aria-label="Illustration of a connected skill exchange community">
          <div className="orbit orbit-one"/><div className="orbit orbit-two"/><div className="orbit-core"><span className="core-symbol">✳</span><b>SKILL<br/>EXCHANGE</b><small>KNOWLEDGE IN MOTION</small></div>
          <div className="float-card float-python"><span className="float-icon">⌘</span><b>Python</b><small>Code & build</small><i>↗</i></div>
          <div className="float-card float-design"><span className="float-icon">✳</span><b>UI / UX</b><small>Make it useful</small><i>↗</i></div>
          <div className="float-card float-language"><span className="float-icon">Aa</span><b>Languages</b><small>Find your voice</small><i>↗</i></div>
          <div className="float-card float-business"><span className="float-icon">↗</span><b>Business</b><small>Build an idea</small><i>↗</i></div>
          <div className="orbit-caption">A COMMUNITY THAT<br/><strong>GROWS TOGETHER</strong></div>
        </div>
        <div className="hero-bottomline"><span>01 / DISCOVER · CONNECT · EXCHANGE</span><span>SCROLL TO EXPLORE ↓</span></div>
      </section>

      <section className="category-dock" aria-label="Skill categories">
        {[
          ["⌘","Programming"],["✳","Design"],["Aa","Languages"],["▤","Productivity"],["◉","Communication"],["↗","Business"],["✦","Creative"],["＋","All"]
        ].map(([symbol,name])=><button key={name} className={category===(name==="All"?"All":name)?"category-active":""} onClick={()=>{setCategory(name==="All"?"All":name);document.getElementById("skill-market")?.scrollIntoView({behavior:"smooth"});}}><span>{symbol}</span><b>{name}</b></button>)}
      </section>

      <section className="collection-section">
        <div className="section-title-row"><div><span className="section-kicker">CURATED FOR CURIOUS MINDS</span><h2>Find your next <em>rabbit hole.</em></h2></div><button className="view-link" onClick={()=>{setCategory("All");setQuery("");}}>View all skills ↗</button></div>
        <div className="collection-grid">
          {featured.map((o,i)=><button className={`collection-tile tile-${i}`} key={o.id} onClick={()=>{setQuery(o.title);setCategory("All");document.getElementById("skill-market")?.scrollIntoView({behavior:"smooth"});}}>
            <span className="tile-index">0{i+1} / FEATURED SKILL</span><span className="tile-art">{["⌘","✳","Aa","◉"][i]}</span><b>{o.title}</b><small>{o.category} · {o.duration} min session</small><i>↗</i>
          </button>)}
        </div>
      </section>

      <section className="market-section" id="skill-market">
        <div className="section-title-row"><div><span className="section-kicker">GOOD PEOPLE. GREAT SKILLS.</span><h2>Recommended <em>for you.</em></h2><p>Find a mentor, book a time, and start learning.</p></div><span className="offer-count">{offers.length.toString().padStart(2,"0")} SKILLS AVAILABLE</span></div>
        <div className="market-controls"><div className="market-search"><span>⌕</span><input placeholder="What do you want to learn?" value={query} onChange={e=>setQuery(e.target.value)}/></div><select value={category} onChange={e=>setCategory(e.target.value)}>{categories.map(c=><option key={c}>{c}</option>)}</select><select value={level} onChange={e=>setLevel(e.target.value)}><option>All</option><option>Beginner</option><option>Intermediate</option><option>Advanced</option></select><select value={sort} onChange={e=>setSort(e.target.value)}><option value="cost">Sort: Credit cost</option><option value="rating">Sort: Top rated</option></select></div>
        <div className="product-grid">{offers.map((o,i)=>{const mentor=data.members.find(m=>m.id===o.mentorId)!;const open=o.slots.filter(s=>!bookedSlotIds.has(s.id)&&new Date(s.start)>new Date());return <article className={`skill-card skill-card-${i%4}`} key={o.id}>
          <div className="skill-visual"><span className="skill-category">{o.category}</span><span className="skill-visual-symbol">{["⌘","✳","Aa","◉","↗","▤"][i%6]}</span><span className="visual-caption">SKILL / {String(i+1).padStart(2,"0")}</span><span className="visual-rating">★ {o.ratingCount?o.rating.toFixed(1):"New"}</span></div>
          <div className="skill-info"><div className="skill-title-line"><h3>{o.title}</h3><span className="cost-pill">{o.cost} CR</span></div><p>with <b>{mentor.name}</b></p><div className="skill-meta"><span>{o.level}</span><span>{o.duration} min</span><span>{open.length} slots</span></div>
          <div className="booking-row"><select aria-label={`Choose slot for ${o.title}`} value={chosen[o.id]??""} onChange={e=>setChosen(p=>({...p,[o.id]:e.target.value}))}><option value="">Choose a time</option>{open.map(s=><option key={s.id} value={s.id}>{dateText(s.start)}</option>)}</select><button className="book-arrow" disabled={!open.length||o.mentorId===memberId} onClick={()=>book(o)} title={o.mentorId===memberId?"Your offer":"Book session"}>↗</button></div>
          {o.mentorId===memberId&&<small className="own-offer">This is your offer</small>}{!open.length&&<small className="own-offer">No open slots right now</small>}
          </div></article>})}</div>
        {!offers.length&&<div className="empty">No offers match your search. Try changing the filters.</div>}
      </section>

      <section className="lower-grid">
        <div className="trending-panel"><div className="mini-heading"><div><span className="section-kicker">THE COMMUNITY LOVES</span><h2>Trending now</h2></div><button onClick={()=>{setSort("rating");document.getElementById("skill-market")?.scrollIntoView({behavior:"smooth"});}}>Top rated ↗</button></div>
          {trending.map((o,i)=><button className="trend-row" key={o.id} onClick={()=>{setQuery(o.title);document.getElementById("skill-market")?.scrollIntoView({behavior:"smooth"});}}><span className="trend-number">0{i+1}</span><span className="trend-symbol">{["⌘","✳","Aa"][i]}</span><span className="trend-name"><b>{o.title}</b><small>{o.category} · {o.rating.toFixed(1)} ★</small></span><span className="trend-arrow">↗</span></button>)}
        </div>
        <div className="feature-banner"><span className="section-kicker">YOUR KNOWLEDGE HAS VALUE</span><h2>Teach one thing.<br/><em>Unlock a world.</em></h2><p>Share what you know, earn credits when sessions are complete, and spend them learning something new.</p><button className="cta-button light-cta" onClick={()=>setTab("mentor")}>Share your skill <span>↗</span></button><div className="banner-orbit">✳</div></div>
        <div className="wallet-promo"><span className="promo-icon">◈</span><span className="section-kicker">YOUR SWAP BALANCE</span><strong>{balance}<small> credits</small></strong><p>Every skill you share helps you discover another.</p><button onClick={()=>setTab("wallet")}>Open credit wallet ↗</button></div>
      </section>
      <section className="community-strip"><div><span>✳</span><b>Learn out loud.</b><small>Knowledge grows when shared.</small></div><div><span>◈</span><b>Credits, not cash.</b><small>Fair exchange for every session.</small></div><div><span>◎</span><b>People first.</b><small>Real learners. Real mentors.</small></div><div><span>↗</span><b>Keep growing.</b><small>One skill opens another door.</small></div></section>
    </div>}

    {tab==="wallet" && <section className="workspace-page"><div className="workspace-heading"><span className="section-kicker">YOUR SKILL ECONOMY</span><h1>Credit <em>wallet.</em></h1><p>Every exchange is transparent. Every credit has a story.</p></div><div className="wallet-summary"><div className="balance"><span>AVAILABLE BALANCE</span><strong>{balance}</strong><small>credits</small><p>Starting balance: 10 credits</p></div><div className="wallet-note"><b>How the exchange works</b><p>Booking spends credits immediately. Mentors earn credits only after completing a session. Cancel at least two hours before a session for a full refund; later cancellations receive 50% (rounded down).</p></div></div><div className="table-wrap"><h3>Transaction history</h3><table><thead><tr><th>Transaction</th><th>Session</th><th>Date</th><th>Amount</th></tr></thead><tbody>{data.ledger.filter(x=>x.memberId===memberId).sort((a,b)=>b.date.localeCompare(a.date)).map(x=><tr key={x.id}><td><b>{x.type}</b><small>{x.note}</small></td><td>{x.bookingId}</td><td>{dateText(x.date)}</td><td className={x.amount>=0?"positive":"negative"}>{x.amount>0?"+":""}{x.amount}</td></tr>)}</tbody></table>{!data.ledger.some(x=>x.memberId===memberId)&&<div className="empty">No transactions yet. Book or teach a session to get started.</div>}</div></section>}
    {tab==="sessions" && <section className="workspace-page"><div className="workspace-heading"><span className="section-kicker">YOUR LEARNING JOURNEY</span><h1>My <em>sessions.</em></h1><p>Every booking is a new chance to learn something useful.</p></div><div className="session-list">{myBookings.map(b=>{const o=data.offers.find(x=>x.id===b.offerId)!;const m=data.members.find(x=>x.id===b.mentorId)!;return <article className="session" key={b.id}><div><span className={`status ${b.status.toLowerCase()}`}>{b.status}</span><h3>{o.title}</h3><p>Mentor: {m.name} · {dateText(b.start)} · {money(b.cost)}</p><small>Booking ID: {b.id}</small></div><div className="session-actions">{b.status==="Booked"&&<button className="btn danger" onClick={()=>cancel(b)}>Cancel booking</button>}{b.status==="Completed"&&!b.rating&&<div className="rate"><span>Rate session</span>{[1,2,3,4,5].map(n=><button key={n} onClick={()=>rate(b,n)} aria-label={`Rate ${n} stars`}>★</button>)}</div>}{b.rating&&<span className="rated">Your rating: {"★".repeat(b.rating)}</span>}</div></article>})}{!myBookings.length&&<div className="empty">No sessions yet. Explore the marketplace to book your first session.</div>}</div></section>}
    {tab==="mentor" && <section className="workspace-page"><div className="workspace-heading"><span className="section-kicker">GIVE KNOWLEDGE A NEW HOME</span><h1>Mentor <em>studio.</em></h1><p>Publish a skill, meet curious learners, and earn credits when sessions are complete.</p></div><div className="mentor-layout"><form className="panel form" onSubmit={addOffer}><h3>Create a skill offer</h3><label>Skill title<input required maxLength={60} value={form.title} onChange={e=>setForm({...form,title:e.target.value})} placeholder="e.g. Python for beginners"/></label><label>Category<select value={form.category} onChange={e=>setForm({...form,category:e.target.value})}>{["Programming","Design","Languages","Productivity","Communication","Creative","Business","Academics"].map(x=><option key={x}>{x}</option>)}</select></label><div className="form-row"><label>Level<select value={form.level} onChange={e=>setForm({...form,level:e.target.value})}><option>Beginner</option><option>Intermediate</option><option>Advanced</option></select></label><label>Duration<select value={form.duration} onChange={e=>setForm({...form,duration:e.target.value})}><option value="30">30 min</option><option value="60">60 min</option></select></label></div><div className="form-row"><label>Credit cost<select value={form.cost} onChange={e=>setForm({...form,cost:e.target.value})}>{[1,2,3,4,5].map(x=><option key={x} value={x}>{x} credits</option>)}</select></label><label>First time slot<input required type="datetime-local" value={form.slot} min={new Date().toISOString().slice(0,16)} onChange={e=>setForm({...form,slot:e.target.value})}/></label></div><button className="cta-button">Publish offer ↗</button></form><div className="panel"><h3>Bookings on your offers</h3><div className="mentor-bookings">{mentorBookings.map(b=>{const o=data.offers.find(x=>x.id===b.offerId)!;const learner=data.members.find(m=>m.id===b.learnerId)!;return <div className="mentor-booking" key={b.id}><div><b>{o.title}</b><p>{learner.name} · {dateText(b.start)}</p><small>{b.id}</small><span className={`status ${b.status.toLowerCase()}`}>{b.status}</span></div>{b.status==="Booked"&&<button className="btn primary" onClick={()=>complete(b)} disabled={Date.now()<new Date(b.start).getTime()} title={Date.now()<new Date(b.start).getTime()?"Available after session start":"Mark completed"}>Complete</button>}</div>})}{!mentorBookings.length&&<div className="empty">No learners have booked your offers yet.</div>}</div></div></div></section>}
    <footer className="site-footer"><div className="footer-brand"><span className="brand-mark">S<span>✦</span></span><b>SkillSwap</b><small>Trade skills. Grow together.</small></div><div>DISCOVER · EXCHANGE · GROW</div><span>SkillSwap · Teach one hour. Learn one hour. Keep every credit honest.</span></footer>
  </main>;
}
