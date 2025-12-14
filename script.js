const TOPIC = "КЛАСИ ES6+: КОНСТРУКТОРИ, МЕТОДИ, НАСЛІДУВАННЯ";
const LS = "lr4_quiz_results_v6";
const RQ = ["code","radio","checkbox","select","dragdrop","fill","debug"];
const $ = (id) => document.getElementById(id);

const S = {
  start: $("startSection"),
  quiz: $("quizSection"),
  res: $("resultSection"),
  hist: $("historySection"),
  form: $("startForm"),
  name: $("studentName"),
  group: $("studentGroup"),
  level: $("level"),
  hdrName: $("hdrName"),
  hdrGroup: $("hdrGroup"),
  hdrTopic: $("hdrTopic"),
  host: $("questionHost"),
  prog: $("progressText"),
  score: $("scoreText"),
  fill: $("progressFill"),
  prev: $("btnPrev"),
  next: $("btnNext"),
  fin: $("btnFinish"),
  rScore: $("resScore"),
  rCorr: $("resCorrect"),
  rLvl: $("resLevel"),
  mistakes: $("mistakes"),
  restart: $("btnRestart"),
  back: $("btnBackToStart"),
  showHist: $("btnShowHistory"),
  closeHist: $("btnCloseHistory"),
  clearHist: $("btnClearHistory"),
  histList: $("historyList"),
};

const sh = (a) => [...a].sort(() => Math.random() - 0.5);
const now = () => new Date().toISOString();
const lvlLabel = (v) => v === "beginner" ? "Початковий" : v === "intermediate" ? "Середній" : "Складний";
const norm = (s) => (s||"").replace(/\/\/.*$/gm,"").replace(/\s+/g,"").replace(/;/g,"").trim().toLowerCase();
const hide = (el) => el.classList.add("hidden");
const show = (el) => el.classList.remove("hidden");
const err = (k,m) => { const e = document.querySelector(`[data-err="${k}"]`); if (e) e.textContent = m||""; };

const loadRes = () => { try { return JSON.parse(localStorage.getItem(LS) || "[]") || []; } catch { return []; } };
const saveRes = (x) => { const all = loadRes(); all.unshift(x); localStorage.setItem(LS, JSON.stringify(all.slice(0,20))); };

class Q {
  constructor(c){ Object.assign(this,c); this.user = null; this.el = null; this.points ??= 1; }
  mount(){ throw new Error("mount"); }
  read(){ return this.user; }
  ok(){ return false; }
  pts(){ return this.ok() ? this.points : 0; }
  baseBadge(t){ return `<div class="badge">${t}</div><div class="q-title">${this.title}</div>${this.subtitle?`<p class="q-sub">${this.subtitle}</p>`:""}`; }
}

class RadioQ extends Q{
  mount(){
    const d = document.createElement("div");
    const name = `q_${this.id}`;
    d.innerHTML = `${this.baseBadge("radio • 1 правильна")}<div class="q-body"></div>`;
    const body = d.querySelector(".q-body");
    sh(this.options).forEach(o=>{
      const lab = document.createElement("label");
      lab.className = "option";
      lab.innerHTML = `<input type="radio" name="${name}" value="${o.value}"><div>${o.text}</div>`;
      body.appendChild(lab);
    });
    this.el = d;
    return d;
  }
  read(){
    if (this.el?.isConnected){
      const x = this.el.querySelector(`input[name="q_${this.id}"]:checked`);
      this.user = x ? x.value : null;
    }
    return this.user;
  }
  ok(){ return this.user === this.correctValue; }
}

class CheckQ extends Q{
  mount(){
    const d = document.createElement("div");
    d.innerHTML = `${this.baseBadge("checkbox • кілька правильних")}<div class="q-body"></div>`;
    const body = d.querySelector(".q-body");
    sh(this.options).forEach(o=>{
      const lab = document.createElement("label");
      lab.className = "option";
      lab.innerHTML = `<input type="checkbox" value="${o.value}"><div>${o.text}</div>`;
      body.appendChild(lab);
    });
    this.el = d;
    return d;
  }
  read(){
    if (this.el?.isConnected){
      this.user = new Set([...this.el.querySelectorAll('input[type="checkbox"]:checked')].map(x=>x.value));
    }
    return this.user;
  }
  ok(){
    if (!(this.user instanceof Set)) return false;
    const a = this.user, b = new Set(this.correctValues);
    if (a.size !== b.size) return false;
    for (const v of b) if (!a.has(v)) return false;
    return true;
  }
}

class SelectQ extends Q{
  mount(){
    const d = document.createElement("div");
    d.innerHTML = `${this.baseBadge("select")}
      <label class="field"><span>Оберіть відповідь</span><select id="sel_${this.id}">
      <option value="">— виберіть —</option></select></label>`;
    const sel = d.querySelector(`#sel_${this.id}`);
    sh(this.options).forEach(o=>{ const op=document.createElement("option"); op.value=o.value; op.textContent=o.text; sel.appendChild(op); });
    this.el = d;
    return d;
  }
  read(){
    if (this.el?.isConnected){
      const sel = this.el.querySelector(`#sel_${this.id}`);
      this.user = sel?.value || null;
    }
    return this.user;
  }
  ok(){ return this.user === this.correctValue; }
}

class FillQ extends Q{
  mount(){
    const d = document.createElement("div");
    d.innerHTML = `${this.baseBadge("fill-in-the-blank")}<div class="codebox" id="fb_${this.id}"></div><div class="hint" id="h_${this.id}">Заповніть пропуски.</div>`;
    const host = d.querySelector(`#fb_${this.id}`);
    for (let i=0;i<this.blanks.length;i++){
      host.appendChild(document.createTextNode(this.parts[i]||""));
      const inp = document.createElement("input");
      inp.type="text"; inp.className="fb"; inp.dataset.i=String(i);
      inp.style.maxWidth="180px"; inp.style.margin="0 6px";
      inp.addEventListener("input",()=>this.live());
      host.appendChild(inp);
    }
    host.appendChild(document.createTextNode(this.parts[this.blanks.length]||""));
    this.el = d;
    return d;
  }
  read(){
    if (this.el?.isConnected){
      this.user = [...this.el.querySelectorAll("input.fb")].map(i=>i.value);
    }
    return this.user;
  }
  ok(){
    if (!Array.isArray(this.user)) return false;
    for (let i=0;i<this.blanks.length;i++) if ((this.user[i]||"").trim() !== this.blanks[i]) return false;
    return true;
  }
  live(){
    this.read();
    const h = this.el.querySelector(`#h_${this.id}`);
    h.classList.remove("ok","bad");
    h.classList.add(this.ok() ? "ok" : "bad");
    h.textContent = this.ok() ? "Схоже правильно ✅" : "Є неточність… ✍️";
  }
}

class TextQ extends Q{
  mount(){
    const d = document.createElement("div");
    const tag = this.type === "debug" ? "debugging" : "textarea • code";
    const top = this.prompt ? `<div class="codebox">${this.prompt}</div>` : "";
    d.innerHTML = `${this.baseBadge(tag)}${top}
      <label class="field" style="margin-top:12px;"><span>${this.label||"Ваш код"}</span>
      <textarea id="t_${this.id}" placeholder="${this.ph||"Введіть тут..."}"></textarea></label>
      <div class="hint" id="h_${this.id}">${this.hint||"Перевірка по ключових фрагментах."}</div>`;
    d.querySelector(`#t_${this.id}`).addEventListener("input",()=>this.live());
    this.el = d;
    return d;
  }
  read(){
    if (this.el?.isConnected) this.user = this.el.querySelector(`#t_${this.id}`)?.value || "";
    return this.user;
  }
  ok(){
    const code = norm(this.user||"");
    return (this.must||[]).every(r => r instanceof RegExp ? r.test(code) : code.includes(String(r).toLowerCase()));
  }
  live(){
    this.read();
    const h = this.el.querySelector(`#h_${this.id}`);
    h.classList.remove("ok","bad");
    h.classList.add(this.ok() ? "ok" : "bad");
    h.textContent = this.ok() ? "Ок ✅" : "Поки що ні… 🛠";
  }
}

class DragQ extends Q{
  constructor(c){ super(c); this.map = {}; }
  mount(){
    const d = document.createElement("div");
    d.innerHTML = `${this.baseBadge("Drag & Drop • відповідність")}
    <div class="dd-grid">
      <div class="dd-items"><div class="muted">Перетягніть “терміни” ➜</div><div id="i_${this.id}"></div></div>
      <div class="dd-targets"><div class="muted">…у правильні “визначення”</div><div id="t_${this.id}"></div></div>
    </div><div class="hint" id="h_${this.id}">Перетягніть всі елементи.</div>`;
    const itemsHost = d.querySelector(`#i_${this.id}`);
    const targetsHost = d.querySelector(`#t_${this.id}`);

    sh(this.pairs.map(p=>p.left)).forEach((txt,idx)=>{
      const c = document.createElement("div");
      c.className="dd-chip"; c.draggable=true; c.id=`dd_${this.id}_${idx}`; c.dataset.v=txt; c.textContent=txt;
      c.addEventListener("dragstart",e=>e.dataTransfer.setData("text/plain",c.id));
      itemsHost.appendChild(c);
    });

    sh(this.pairs.map(p=>p.right)).forEach((rTxt)=>{
      const slot = document.createElement("div");
      slot.className="dd-slot"; slot.dataset.r=rTxt;
      slot.innerHTML = `<strong>${rTxt}</strong><div class="dd-drop">Скиньте сюди…</div>`;
      const drop = slot.querySelector(".dd-drop");
      drop.addEventListener("dragover",e=>e.preventDefault());
      drop.addEventListener("drop",e=>{
        e.preventDefault();
        const id = e.dataTransfer.getData("text/plain");
        const chip = document.getElementById(id);
        if (!chip) return;
        const old = drop.querySelector(".dd-chip");
        if (old) itemsHost.appendChild(old);
        drop.textContent=""; drop.appendChild(chip);
        this.map[rTxt] = chip.dataset.v;
        this.live();
      });
      targetsHost.appendChild(slot);
    });

    this.el = d;
    return d;
  }
  read(){ this.user = {...this.map}; return this.user; }
  ok(){
    if (!this.user || Object.keys(this.user).length !== this.pairs.length) return false;
    for (const p of this.pairs) if (this.user[p.right] !== p.left) return false;
    return true;
  }
  live(){
    this.read();
    const h = this.el.querySelector(`#h_${this.id}`);
    const f = Object.keys(this.user).length, t = this.pairs.length;
    h.classList.remove("ok","bad");
    if (f === t){ h.classList.add("ok"); h.textContent="Усі пари заповнено ✅"; }
    else { h.classList.add("bad"); h.textContent=`Заповнено ${f}/${t} 🙂`; }
  }
}

class Quiz{
  constructor({name,group,level,qs}){ this.name=name; this.group=group; this.level=level; this.qs=qs; this.i=0; }
  cur(){ return this.qs[this.i]; }
  text(){ return `${this.i+1} / ${this.qs.length}`; }
  total(){ return this.qs.reduce((s,q)=>s+q.pts(),0); }
  correct(){ return this.qs.filter(q=>q.ok()).length; }
}

const mk = (c) => {
  if (c.type==="radio") return new RadioQ(c);
  if (c.type==="checkbox") return new CheckQ(c);
  if (c.type==="select") return new SelectQ(c);
  if (c.type==="fill") return new FillQ(c);
  if (c.type==="dragdrop") return new DragQ(c);
  return new TextQ(c);
};

const pick10 = (bank) => {
  const pool = bank.map(mk);
  const by = (t) => pool.filter(q=>q.type===t);
  const out = [];
  const used = new Set();
  for (const t of RQ){
    const c = by(t).filter(x=>!used.has(x.id));
    if (c.length){ const q = c[Math.floor(Math.random()*c.length)]; out.push(q); used.add(q.id); }
  }
  const rest = sh(pool.filter(x=>!used.has(x.id)));
  while (out.length<10 && rest.length) { const q = rest.shift(); out.push(q); used.add(q.id); }
  return sh(out);
};

const banks = {
  beginner: [
    {id:"b1",type:"radio",title:"Яке ключове слово оголошує клас у JavaScript (ES6+)?",options:[{value:"class",text:"`class`"},{value:"struct",text:"`struct`"},{value:"type",text:"`type`"},{value:"object",text:"`object`"}],correctValue:"class"},
    {id:"b2",type:"radio",title:"Який метод викликається автоматично при створенні екземпляра класу?",options:[{value:"constructor",text:"`constructor()`"},{value:"init",text:"`init()`"},{value:"create",text:"`create()`"},{value:"start",text:"`start()`"}],correctValue:"constructor"},
    {id:"b3",type:"checkbox",title:"Що може містити клас?",subtitle:"Оберіть всі правильні варіанти.",options:[{value:"constructor",text:"Конструктор"},{value:"methods",text:"Методи екземпляра"},{value:"static",text:"Статичні методи"},{value:"htmltag",text:"HTML-теги як синтаксис мови"}],correctValues:["constructor","methods","static"]},
    {id:"b4",type:"select",title:"Оберіть правильний виклик створення об’єкта з класу `User`",options:[{value:"newUser",text:"`User()`"},{value:"new User()",text:"`new User()`"},{value:"create",text:"`User.create()`"},{value:"make",text:"`make User`"}],correctValue:"new User()"},
    {id:"b5",type:"fill",title:"Заповніть пропуски: клас з конструктором",parts:["class Person {\n  ","(name) {\n    ",".name = name;\n  }\n}\n"],blanks:["constructor","this"]},
    {id:"b6",type:"code",title:"Напишіть клас `Car` з конструктором `brand` і методом `getBrand()`",subtitle:"Метод має повертати рядок з брендом.",prompt:`const c = new Car("Audi");\nc.getBrand() -> "Audi"`,must:["classcar","constructor","this.brand","getbrand",/return/i]},
    {id:"b7",type:"debug",title:"Виправте помилку: неправильно звертаємось до поля",prompt:`class User {\n  constructor(name) {\n    name = name;\n  }\n}`,must:["this.name=name"]},
    {id:"b8",type:"dragdrop",title:"Встановіть відповідність термін ↔ пояснення",pairs:[{left:"constructor",right:"Метод, який викликається під час створення обʼєкта (new)"},{left:"this",right:"Посилання на поточний екземпляр класу"},{left:"method",right:"Функція, оголошена в класі"}]},
    {id:"b9",type:"select",title:"Що повертає метод `greet()` якщо name='Anna'?",subtitle:`return \`Hello, I'm \${this.name}\`;`,options:[{value:"Hello, I'm Anna",text:"Hello, I'm Anna"},{value:"Hello, I'm ${this.name}",text:"Hello, I'm ${this.name}"},{value:"Anna",text:"Anna"},{value:"undefined",text:"undefined"}],correctValue:"Hello, I'm Anna"},
    {id:"b10",type:"checkbox",title:"Оберіть правильні твердження про `this` у методі класу",options:[{value:"points",text:"`this` вказує на екземпляр, у якого викликали метод"},{value:"global",text:"`this` завжди = window"},{value:"fields",text:"Через `this` звертаємось до полів: `this.name`"},{value:"static",text:"У статичному методі `this` — це клас"}],correctValues:["points","fields","static"]},
    {id:"b11",type:"fill",title:"Заповніть пропуск: створення екземпляра",parts:["const p = "," Person('Oleh');"],blanks:["new"]},
    {id:"b12",type:"debug",title:"Виправте помилку: метод не повертає значення",prompt:`class Box {\n  getValue() {\n    10;\n  }\n}`,must:["return10"]},
    {id:"b13",type:"dragdrop",title:"Встановіть відповідність: код ↔ що робить",pairs:[{left:"new Person()",right:"Створює новий обʼєкт (екземпляр) класу"},{left:"this.age = age",right:"Записує значення в поле поточного обʼєкта"},{left:"class A {}",right:"Оголошення класу"}]},
    {id:"b14",type:"radio",title:"Який запис правильний для методу в класі?",options:[{value:"m1",text:"greet() { return 'hi'; }"},{value:"m2",text:"function greet() { return 'hi'; }"},{value:"m3",text:"greet: function() { return 'hi'; }"},{value:"m4",text:"let greet() => 'hi';"}],correctValue:"m1"},
    {id:"b15",type:"select",title:"Як коректно викликати метод екземпляра `p.greet()`?",options:[{value:"dot",text:"Через крапку: `p.greet()`"},{value:"brackets",text:"`p['greet']` без виклику"},{value:"classcall",text:"`Person.greet()`"},{value:"newcall",text:"`new p.greet()`"}],correctValue:"dot"},
  ],
  intermediate: [
    {id:"i1",type:"radio",title:"Яке ключове слово використовується для наслідування класу?",options:[{value:"extends",text:"`extends`"},{value:"inherits",text:"`inherits`"},{value:"super",text:"`super`"},{value:"prototype",text:"`prototype`"}],correctValue:"extends"},
    {id:"i2",type:"radio",title:"Що робить `super(name)` у конструкторі дочірнього класу?",options:[{value:"parentCtor",text:"Викликає конструктор батьківського класу"},{value:"createsObj",text:"Створює новий обʼєкт замість `new`"},{value:"imports",text:"Імпортує модуль"},{value:"casts",text:"Перетворює типи"}],correctValue:"parentCtor"},
    {id:"i3",type:"checkbox",title:"Які твердження про наслідування правильні?",options:[{value:"override",text:"Метод можна перевизначити в дочірньому класі"},{value:"superMethod",text:"Можна викликати батьківський метод через `super.method()`"},{value:"mustSuper",text:"Перед `this` треба викликати `super()`"},{value:"noMethods",text:"Дочірній клас не отримує методи батька"}],correctValues:["override","superMethod","mustSuper"]},
    {id:"i4",type:"select",title:"Оберіть правильний запис статичного методу",options:[{value:"s1",text:"static create() { return new User(); }"},{value:"s2",text:"create static() { return new User(); }"},{value:"s3",text:"static: create() => new User()"},{value:"s4",text:"let static create = () => new User()"}],correctValue:"s1"},
    {id:"i5",type:"fill",title:"Заповніть пропуски: наслідування + super",parts:["class Student "," Person {\n  constructor(name, group) {\n    ","(name);\n    this.group = group;\n  }\n}\n"],blanks:["extends","super"]},
    {id:"i6",type:"code",title:"Напишіть `Animal.speak()` і `Dog extends Animal` з `speak()` -> 'woof'",prompt:`new Dog().speak() -> "woof"`,must:["classanimal","classdogextendsanimal","extends",/return['"]woof['"]/i]},
    {id:"i7",type:"debug",title:"Виправте помилку: використали this до super()",prompt:`class A { constructor(x){ this.x = x; } }\nclass B extends A {\n  constructor(x){\n    this.y = 1;\n    super(x);\n  }\n}`,must:["super(x)","this.y=1"]},
    {id:"i8",type:"dragdrop",title:"Відповідність: ключове слово ↔ призначення",pairs:[{left:"extends",right:"Створює наслідування (дочірній клас)"},{left:"super()",right:"Викликає конструктор батьківського класу"},{left:"static",right:"Метод належить класу, а не екземпляру"}]},
    {id:"i9",type:"fill",title:"Заповніть: виклик батьківського методу",parts:["class A { greet(){ return 'hi'; } }\nclass B extends A {\n  greet(){ return ",".greet() + '!!!'; }\n}\n"],blanks:["super"]},
    {id:"i10",type:"checkbox",title:"Оберіть, що вірно про static методи",options:[{value:"classcall",text:"Їх викликають на класі: `User.create()`"},{value:"instcall",text:"Їх викликають лише на екземплярі: `u.create()`"},{value:"noThis",text:"У static методі `this` може посилатись на клас"},{value:"inherit",text:"Static методи успадковуються"}],correctValues:["classcall","noThis","inherit"]},
    {id:"i11",type:"select",title:"Що буде результатом?",subtitle:`class A { greet(){ return 'A'; } }\nclass B extends A { greet(){ return super.greet() + 'B'; } }`,options:[{value:"AB",text:"AB"},{value:"BA",text:"BA"},{value:"A",text:"A"},{value:"B",text:"B"}],correctValue:"AB"},
    {id:"i12",type:"debug",title:"Виправте: static викликають неправильно",prompt:`class User { static create(){ return new User(); } }\nconst u = new User();\nu.create();`,must:["user.create"]},
    {id:"i13",type:"dragdrop",title:"Відповідність: приклад ↔ тип",pairs:[{left:"User.create()",right:"Виклик static методу"},{left:"new User()",right:"Створення екземпляра"},{left:"class Admin extends User {}",right:"Оголошення наслідування"}]},
    {id:"i14",type:"radio",title:"Чи можна мати кілька constructor у класі?",options:[{value:"no",text:"Ні, тільки один"},{value:"yes",text:"Так, скільки завгодно"},{value:"depends",text:"Тільки якщо static"},{value:"onlyTS",text:"Тільки в TypeScript"}],correctValue:"no"},
    {id:"i15",type:"code",title:"Напишіть клас `Counter` зі static `fromZero()` -> new Counter(0)",prompt:`Counter.fromZero() -> Counter(0)`,must:["classcounter","staticfromzero","returnnewcounter(0)",/constructor/i]},
  ],
  advanced: [
    {id:"a1",type:"radio",title:"Що означає `#field` у класі (ES2022+)?",options:[{value:"private",text:"Приватне поле класу"},{value:"public",text:"Публічне поле"},{value:"decorator",text:"Декоратор"},{value:"id",text:"ID елемента DOM"}],correctValue:"private"},
    {id:"a2",type:"checkbox",title:"Оберіть правильні твердження про перевизначення методів",options:[{value:"override",text:"Метод дитини з тим самим імʼям замінює метод батька"},{value:"supercall",text:"Можна викликати реалізацію батька: `super.greet()`"},{value:"noaccess",text:"Дитина не має доступу до методів батька"},{value:"polym",text:"Це прояв поліморфізму"}],correctValues:["override","supercall","polym"]},
    {id:"a3",type:"select",title:"Що поверне `instanceof`?",subtitle:`class A {} class B extends A {} const b = new B();`,options:[{value:"true",text:"true"},{value:"false",text:"false"},{value:"error",text:"Error"},{value:"null",text:"null"}],correctValue:"true"},
    {id:"a4",type:"fill",title:"Заповніть пропуски: getter/setter",parts:["class Person {\n  constructor(name){ this._name = name; }\n  "," name(){ return this._name; }\n  "," name(v){ this._name = v; }\n}\n"],blanks:["get","set"]},
    {id:"a5",type:"code",title:"Напишіть `Wallet` з приватним `#balance`, `deposit(x)` і `getBalance()`",prompt:`const w=new Wallet(); w.deposit(10); w.getBalance() -> 10`,must:["classwallet","#balance","deposit","this.#balance","getbalance",/return/i]},
    {id:"a6",type:"debug",title:"Виправте: extends має бути від класу, не від екземпляра",prompt:`class A {}\nconst a = new A();\nclass B extends a {}`,must:["classbextendsa"]},
    {id:"a7",type:"dragdrop",title:"Відповідність: поняття ООП ↔ приклад у класах",pairs:[{left:"Наслідування",right:"`class B extends A`"},{left:"Інкапсуляція",right:"Приватні поля `#x` + методи доступу"},{left:"Поліморфізм",right:"Перевизначення методу `greet()` у нащадках"}]},
    {id:"a8",type:"fill",title:"Заповніть: виклик static методу всередині static",parts:["class X {\n  static a(){ return 1; }\n  static b(){ return ",".a() + 1; }\n}\n"],blanks:["this"]},
    {id:"a9",type:"checkbox",title:"Оберіть, що правильно про приватні поля `#`",options:[{value:"onlyInside",text:"Доступні тільки всередині класу"},{value:"inherit",text:"Доступні напряму в дочірніх як `this.#x` без оголошення"},{value:"syntax",text:"Це синтаксис мови"},{value:"outsideOk",text:"Можна читати ззовні: obj.#x"}],correctValues:["onlyInside","syntax"]},
    {id:"a10",type:"select",title:"Що буде результатом?",subtitle:`class A { static x(){ return 2; } } class B extends A {}`,options:[{value:"2",text:"2"},{value:"undefined",text:"undefined"},{value:"error",text:"Error"},{value:"1",text:"1"}],correctValue:"2"},
    {id:"a11",type:"debug",title:"Виправте: зробіть getter для name",prompt:`class User {\n  getName() { return this.name; }\n}`,must:[/getname\(/i, "returnthis.name"]},
    {id:"a12",type:"code",title:"Напишіть `class Admin extends User` з `role()` -> 'admin'",prompt:`new Admin().role() -> "admin"`,must:["classadminextendsuser","extends",/return['"]admin['"]/i]},
    {id:"a13",type:"dragdrop",title:"Відповідність: конструкції ↔ результат",pairs:[{left:"super()",right:"Ініціалізація частини батьківського класу"},{left:"instanceof",right:"Перевірка ланцюжка наслідування"},{left:"#field",right:"Приватне поле (інкапсуляція)"}]},
    {id:"a14",type:"radio",title:"Чому в constructor дочірнього класу не можна `this` до `super()`?",options:[{value:"because",text:"Бо `this` підготовлюється батьківським конструктором"},{value:"perf",text:"Бо так швидше"},{value:"dom",text:"Бо DOM не завантажився"},{value:"strict",text:"Бо strict mode вимикається"}],correctValue:"because"},
    {id:"a15",type:"fill",title:"Заповніть: правильний виклик батьківського методу",parts:["class A { greet(){ return 'A'; } }\nclass B extends A {\n  greet(){ return ",".greet() + 'B'; }\n}\n"],blanks:["super"]},
  ]
};

let quiz = null;

function validate(){
  err("studentName",""); err("studentGroup","");
  let ok = true;
  const n = S.name.value.trim(), g = S.group.value.trim();
  if (!n || n.length < 3){ err("studentName","Вкажіть ПІБ/ім’я (мін. 3 символи)."); ok=false; }
  if (!g){ err("studentGroup","Вкажіть групу."); ok=false; }
  else if (!/^[A-Za-zА-Яа-яІіЇїЄєҐґ0-9\-]{2,15}$/.test(g)){ err("studentGroup","Формат: літери/цифри/дефіс (напр. ІО-01)."); ok=false; }
  return ok;
}

function render(){
  const q = quiz.cur();
  S.host.innerHTML = "";
  S.host.appendChild(q.mount());
  S.prog.textContent = quiz.text();
  S.score.textContent = String(quiz.total());
  S.fill.style.width = `${Math.round((quiz.i/quiz.qs.length)*100)}%`;
  S.prev.disabled = quiz.i === 0;
  S.next.disabled = quiz.i === quiz.qs.length - 1;
}

function finish(){
  quiz.cur().read();
  const total = quiz.total();
  const correct = quiz.correct();
  saveRes({ts:now(),name:quiz.name,group:quiz.group,level:quiz.level,score:total,correct,totalQuestions:quiz.qs.length});
  S.rScore.textContent = String(total);
  S.rCorr.textContent = `${correct} / ${quiz.qs.length}`;
  S.rLvl.textContent = lvlLabel(quiz.level);
  S.mistakes.innerHTML = "";
  const wrong = quiz.qs.filter(q=>!q.ok());
  if (!wrong.length) S.mistakes.innerHTML = `<div class="hint ok">Без помилок! 🔥</div>`;
  else wrong.forEach(q=>{
    const b = document.createElement("div");
    b.className="hint bad";
    b.innerHTML=`<strong>${q.title}</strong><div class="muted tiny">Тип: ${q.type}</div>`;
    S.mistakes.appendChild(b);
  });
  hide(S.quiz); hide(S.start); hide(S.hist); show(S.res);
  S.fill.style.width = "100%";
}

function renderHist(){
  const list = loadRes();
  S.histList.innerHTML = "";
  if (!list.length){ S.histList.innerHTML = `<div class="hint">Історія порожня 🙂</div>`; return; }
  list.forEach(r=>{
    const d = new Date(r.ts);
    const c = document.createElement("div");
    c.className="hint";
    c.innerHTML = `<div><strong>${r.name}</strong> • ${r.group} • ${lvlLabel(r.level)}</div>
      <div class="muted tiny">${d.toLocaleString()} • бали: <strong>${r.score}</strong> • правильних: <strong>${r.correct}/${r.totalQuestions}</strong></div>`;
    S.histList.appendChild(c);
  });
}

S.hdrTopic.textContent = TOPIC;

S.form.addEventListener("submit",(e)=>{
  e.preventDefault();
  if (!validate()) return;
  const name = S.name.value.trim(), group = S.group.value.trim(), level = S.level.value;
  S.hdrName.textContent = name; S.hdrGroup.textContent = group;
  quiz = new Quiz({name,group,level,qs:pick10(banks[level])});
  hide(S.start); hide(S.res); hide(S.hist); show(S.quiz);
  render();
});

S.prev.addEventListener("click",()=>{ if(!quiz) return; quiz.cur().read(); quiz.i = Math.max(0, quiz.i-1); render(); });
S.next.addEventListener("click",()=>{ if(!quiz) return; quiz.cur().read(); quiz.i = Math.min(quiz.qs.length-1, quiz.i+1); render(); });
S.fin.addEventListener("click",()=>{ if(!quiz) return; finish(); });

S.restart.addEventListener("click",()=>{
  if(!quiz) return;
  quiz = new Quiz({name:S.hdrName.textContent,group:S.hdrGroup.textContent,level:quiz.level,qs:pick10(banks[quiz.level])});
  hide(S.res); hide(S.start); hide(S.hist); show(S.quiz);
  S.fill.style.width="0%";
  render();
});

S.back.addEventListener("click",()=>{
  quiz = null;
  S.hdrName.textContent="—"; S.hdrGroup.textContent="—";
  hide(S.res); hide(S.quiz); hide(S.hist); show(S.start);
  S.fill.style.width="0%";
});

S.showHist.addEventListener("click",()=>{ renderHist(); hide(S.start); hide(S.quiz); hide(S.res); show(S.hist); });
S.closeHist.addEventListener("click",()=>{ hide(S.hist); show(S.start); });
S.clearHist.addEventListener("click",()=>{ localStorage.removeItem(LS); renderHist(); });
