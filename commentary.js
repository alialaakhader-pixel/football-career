/* commentary.js - Arabic commentary layer (event driven, lazy loaded, phone first)
   Public: window.COMM = {emit(event,opts), setEnabled(v), enabled(), ready(), debug(),
                          stop(), preload(cat), line(cat,opt)}
   Events: kickoff goal miss save foul offside corner half full penalty card sub
           attack clearance (derived by match-sound.js from real ball state)
   Clips come from commentary/manifest.json; each event category is fetched only
   when that event first fires, then cached. Nothing is fetched on page load, and a
   missing manifest is remembered for the session instead of re-fetched per category.
   With no clips shipped, the varied Arabic text lines below ARE the commentary.
   Context: emit() feeds a match story (chance/save/corner/attack streaks,
   scorer tallies, comeback arc, star watch, late pressure, result-aware
   half/full lines) read from window.__M() + opts {minute,score,name,diff,
   tally,red,impact,subOut,star}; COMM.context()/note() expose it. */
(function(){
const MAN='commentary/manifest.json';
/* card outranks foul so the caption for one incident upgrades foul -> card instead of
   the card being swallowed by the anti-spam gap; attack/clearance never interrupt. */
const PRI={goal:5,full:4,half:3,penalty:3,var:3,kickoff:2,card:2,corner:1,save:1,foul:1,offside:1,miss:1,woodwork:1,sub:1,skill:0,tackle:0,attack:0,clearance:0};
/* per-category cooldowns (ms): frequent events cannot machine-gun captions */
const CD={foul:7000,offside:9000,corner:9000,sub:12000,miss:3500,save:3500,card:6000,
          attack:30000,clearance:30000,kickoff:8000,half:8000,penalty:6000,
          woodwork:6000,skill:25000,tackle:25000,var:8000};
const CATS=['kickoff','goal','miss','save','foul','offside','corner','half','full','penalty','card','sub','attack','clearance','woodwork','skill','tackle','var'];
const LBL={goal:'هدف!',miss:'قريب جداً!',save:'تصدّى الحارس',foul:'خطأ',offside:'تسلل',corner:'ركلة ركنية',kickoff:'انطلاق المباراة',half:'نهاية الشوط الأول',full:'صافرة النهاية',penalty:'ركلة جزاء',card:'بطاقة',sub:'تبديل',attack:'هجمة خطيرة',clearance:'تشتيت',woodwork:'القائم!',skill:'مهارة',tackle:'افتكاك',var:'مراجعة VAR'};
const LINES={
goal:['جوووول! ⚽ الشباك اهتزت والجماهير انفجرت!','هدف! تسديدة لا تُصد ولا تُرد!','يا سلام عليك! كورة في المرمى والفرحة في المدرجات!','جووول! لحظة تستاهل تتعاد ميت مرة!','هدف جميل! الدفاع اتفرج والكورة عدّت!','في الشباك! ⚽ إنهاء من طراز الكبار!','جوووول! المدرجات ولّعت من الفرحة!','هدف! دي كورة بتتدرس في مدارس الكورة!','جوووول! ⚽⚽ دي ما بتتوقفش!','هدف عالمي! الحارس ما شافهاش أصلاً!'],
goalLate:['جوووول في الوقت القاتل! ⚽⏰ دي ما بتتنسيش!','هدف في آخر الأنفاس! الجماهير مش مصدقة!','في الدقائق الأخيرة… جوووول! جنون في الملعب!'],
goalEq:['جوووول التعادل! ⚽ الماتش ولع من جديد!','هدف التعادل! رجعنا في المباراة يا بطل!','تعادل! الكورة دي غيّرت شكل الماتش كله!'],
goalWin:['جوووول الفوز! ⚽🏆 دي كورة البطولة!','هدف الحسم! خلاص… النقاط في الجيب!'],
goalAgainst:['هدف في مرمانا… 😖 يلا نرجع، لسه في وقت!','استقبلنا هدف، بس الماتش ما خلصش!','آه… الكورة دخلت. راسنا مرفوعة ونكمّل!','هدف للخصم. الرد لازم ييجي بسرعة!'],
miss:['أوووه! قريبة جداً… عدّت جنب القائم!','يا خسارة! فرصة كانت في الشباك خلاص!','تسديدة قوية بس برّه! الجماهير مسكت راسها!','قريبة! سنتيمترات بس عن الهدف!','دي كانت فرصة العمر… ضاعت!','الكورة عدّت العارضة بشعرة! آه يا قلبي!'],
save:['تصدّي خرافي من الحارس! 🧤 شالها من الشباك!','الحارس قال لأ! تصدّي يستاهل التصفيق!','يا سلام على الحارس! رد فعل من عالم تاني!','كورة كانت داخلة… والحارس طار وشالها!','تصدّي الموسم! الجماهير واقفة تصفق!'],
kickoff:['انطلقت المباراة! ⚽ يلا يا بطل، ورّينا لعبك!','صافرة البداية… والحماس في أعلى مستوى!','بدأت الحكاية! تسعين دقيقة من المتعة!','الكورة اتحركت… والمدرجات كلها عيونها عليك!'],
half:['نهاية الشوط الأول! استراحة قصيرة ونكمل الحكاية ⏸️','صافرة الشوط الأول… لسه الماتش ما خلصش!','انتهى الشوط الأول، والشوط التاني هيبقى نار!'],
full:['صافرة النهاية! 🏁 مباراة هتفضل في الذاكرة!','انتهت المباراة! شكراً على المتعة يا أبطال!','خلاص… الحكم صفّر، والجماهير بتصفق للفريقين!','نهاية المباراة! دي كانت ليلة كروية بجد!'],
corner:['ركلة ركنية! فرصة خطيرة جاية 🚩','كورنر! الكل طالع في المنطقة… خلي بالك!','ركنية جديدة، والضغط بيزيد!','ركنية! الكل في المنطقة، دي لحظة الخطر!'],
foul:['خطأ! الحكم وقّف اللعب ✋','فاول واضح… اللعب هيقف لحظة!','تدخل عنيف، والحكم ما ترددش!','خطأ تكتيكي… الحكم شافها على طول!'],
offside:['تسلل! 🚩 الراية اترفعت في آخر لحظة!','أوفسايد! كان متقدم بخطوة واحدة بس!','الحكم المساعد قال تسلل… الفرحة اتأجلت!'],
penalty:['ركلة جزاء! 😱 لحظة تحبس الأنفاس!','بينالتي! الملعب كله واقف على رجليه!','ركلة جزاء! دي لحظة الأعصاب الحديد!'],
card:['بطاقة من الحكم! 🟨 لازم يهدّي لعبه شوية!','إنذار! التدخل ده كان زيادة عن اللزوم!','الحكم طلّع البطاقة… خلي بالك من اللي جاي!'],
sub:['تبديل! دم جديد نازل الملعب 🔄','تغيير تكتيكي… نشوف هيعمل إيه!','تبديل جديد، نشوف تأثيره على الماتش!'],
attack:['هجمة خطيرة! ⚡ الدفاع بيتراجع!','الضغط بيزيد… دي لحظة الخطر!','هجمة سريعة! الجماهير وقفت على رجليها!','بنقرب من المرمى… يلا يا بطل!'],
clearance:['تشتيت في الوقت المناسب! 🛡️','إبعاد مهم من قلب المنطقة!','الدفاع صاحي! الكورة اتشالت بعيد!'],
goalHat:['هاتريك! ⚽⚽⚽ ليلة للتاريخ يا نجم!','الثالث! الكورة بتسمع كلامه النهاردة!','هاتريك خيالي! الجماهير بتغنّي باسمه!'],
goalComeback:['جوووول! ⚽ العودة اكتملت… من التأخر للتقدم!','قلبنا الماتش! دي روح الأبطال الحقيقية!','من ورا لقدّام! الريمونتادا حصلت يا جماعة!'],
goalBrace:['الثاني له في المباراة! ⚽⚽ مش بيوقف!','ثنائية! النهاردة يومه بلا منازع!'],
missStreak:['فرصة ورا فرصة… والهدف مش راضي ييجي!','الضغط متواصل بس اللمسة الأخيرة غايبة!','كام فرصة ضاعت؟ الدفاع والحارس صامدين!','بنقرّب كل مرة… الهدف مسألة وقت!'],
saveStreak:['الحارس عامل ماتش العمر! 🧤🧤','كل كورة بتتوقف! ده جدار مش حارس!','تصدّي ورا تصدّي… الجماهير مش مصدقة!'],
attackStreak:['موجة هجمات ما بتقفش! 🌊 الدفاع بيترنّح!','ضغط خانق! الخصم مش قادر يطلع بالكورة!','هجمة ورا هجمة… الملعب مولّع!'],
pressure:['الوقت بيجري والضغط بيزيد! ⏰','دقائق أخيرة وكل كورة بحسابها!','الأعصاب مشدودة… لحظة واحدة تغيّر كل حاجة!'],
starWatch:['نجم المباراة لحد دلوقتي… كل لعبة خطيرة من عنده! ⭐','اللاعب المتألق بيقود فريقه بثقة الكبار!','عيون الجماهير كلها على النجم المتألق!'],
cardRed:['بطاقة حمراء! 🟥 طرد… والمباراة اتقلبت!','أحمر مباشر! الفريق هيكمل ناقص!','طرد! قرار قاسي بس الحكم حسمها!'],
penaltyLate:['ركلة جزاء في وقت قاتل! 😱 دي لحظة الموسم!','بينالتي في الدقائق الأخيرة… الأعصاب على آخرها!'],
cornerStreak:['ركنية ورا ركنية! الضغط في المنطقة بيزيد 🚩','الكورنرات بتتكرر… الدفاع تحت حصار!'],
subImpact:['التبديل عمل فرق فوراً! 🔄 دم جديد وروح جديدة!','البديل نازل يقلب الماتش!'],
halfLead:['نهاية الشوط الأول واحنا متقدمين! نكمّل بنفس الروح 💪','شوط أول ممتاز… التقدم مستحق!'],
halfTrail:['نهاية الشوط الأول واحنا متأخرين… الشوط التاني للعودة!','لسه في ٤٥ دقيقة… العودة ممكنة يا أبطال!'],
fullWin:['صافرة النهاية والفوز لينا! 🏆🎉 ليلة ما تتنسيش!','انتصرنا! ثلاث نقاط غالية والجماهير بتحتفل!','خلاص… الفوز اتحسم! أداء يستاهل التحية!'],
fullDraw:['تعادل في النهاية… نقطة لكل فريق 🤝','انتهت بالتعادل بعد مباراة متكافئة!'],
fullLoss:['صافرة النهاية… خسارة مؤلمة، بس هنرجع أقوى 💔','انتهت المباراة بهزيمة… الدرس هيتعلّم منه الفريق!'],
goalOpener:['جوووول الافتتاح! ⚽ أول أهداف المباراة!','هدف أول! كسرنا التعادل والمدرجات انفجرت!','الافتتاحية وصلت! جوووول يفتح المباراة على مصراعيها!'],
goalExtend:['جوووول! ⚽ بنوسّع الفارق وبنقرّب من الحسم!','هدف جديد يريّح الأعصاب! الفارق بيكبر!','واحد كمان! ⚽ السيطرة بتتحول لأهداف!'],
goalCounter:['جوووول من هجمة مرتدة خاطفة! ⚡⚽','مرتدة قاتلة! من الدفاع للشباك في ثواني!','خطفناها وخلّصناها! هدف مرتدة من كتاب الكورة!'],
missLate:['ياااه! فرصة في الوقت القاتل ضاعت! ⏰','قريبة جداً في آخر الدقائق… الأعصاب مولّعة!','دي كانت كورة التعادل! عدّت بجانب القائم!'],
saveLate:['تصدّي في الوقت القاتل! 🧤 الحارس أنقذ المباراة!','في آخر لحظة الحارس شالها! تصدّي بنكهة الفوز!'],
clearanceStreak:['الدفاع صامد تحت الحصار! 🛡️ تشتيت ورا تشتيت!','كل كورة بتتشال! جدار دفاعي ما بيتهزش!','حصار كامل… والدفاع بيرد كل مرة!'],
foulLate:['خطأ في وقت حساس! ⏰ الحكم وقّف اللعب!','فاول تكتيكي لقطع الهجمة في آخر الدقائق!'],
subLate:['تبديل في الدقائق الأخيرة… ورقة أخيرة من المدرب 🔄','دم جديد في وقت الحسم! نشوف تأثيره!'],
fullBigWin:['صافرة النهاية وفوز عريض! 🏆🏆 ليلة استعراضية!','انتصار كبير بأداء يليق بالكبار! الجماهير في قمة السعادة!'],
halfDraw:['نهاية الشوط الأول بالتعادل… كل شيء مفتوح في الثاني!','شوط متكافئ، والحسم مؤجل للشوط الثاني!'],
kickoffSecond:['انطلق الشوط الثاني! ⚽ ٤٥ دقيقة للحسم!','رجعنا للملعب… الشوط الثاني بدأ والحماس أعلى!'],
woodwork:['القائم! 🥅 الكورة خبطت في الخشب وطلعت!','العارضة بترفض الهدف! يا للحرمان!','في القائم! سنتيمترات حرمتنا من الاحتفال!','الخشب قال لأ! فرصة كانت هدف أكيد!'],
skill:['مهارة عالمية! ✨ عدّى من المدافع كأنه مش موجود!','مراوغة من كتاب السحر! الجماهير قامت تصفق!','لمسة فنان! كسر ضهر الدفاع بحركة واحدة!','يا سلام على المهارة! دي لقطة هتتعاد كتير!','كوبري! عدّاها من بين رجليه بكل ثقة!','رقصة بالكورة على الخط… الدفاع تاه!'],
tackle:['افتكاك نظيف في الوقت المناسب! 🛡️','قطعها بذكاء! قراءة ممتازة للهجمة!','تدخل حاسم… الكورة رجعت لينا!','افتكاك من الطراز الأول، من غير فاول!','ضغط عالٍ وافتكاك… الهجمة ماتت بدري!','رجع بسرعة وقطعها قبل ما تكبر!'],
var:['مراجعة VAR! 📺 الكل مستني قرار الحكم…','الفار بيراجع اللقطة… لحظات من الترقب!','الحكم راح للشاشة! القرار قرب يطلع!','توقف للمراجعة… الأعصاب مشدودة في المدرجات!','اللقطة بتتعاد من كل الزوايا… القرار قرب!'],
goalHeader:['جوووول بالرأس! ⚽ ارتقاء وتوجيه مثالي!','رأسية لا تُصد! طار فوق الكل وحطها في الشباك!','هدف رأسي جميل! العرضية اتقابلت صح!'],
goalFreeKick:['جوووول من ركلة حرة! 🎯 حطها في المقص!','ركلة حرة عالمية! الكورة لفت ودخلت!','من الثبات… هدف يدرّس في تنفيذ الكرات الثابتة!'],
goalPenalty:['جوووول من نقطة الجزاء! ⚽ أعصاب حديد!','بينالتي في الشباك! الحارس راح في ناحية والكورة في ناحية!','هدف من ركلة جزاء بثقة الكبار!'],
goalReduce:['جوووول تقليص الفارق! ⚽ لسه في أمل… العودة قربت!','قلّصنا الفارق! الماتش لسه مفتوح يا أبطال!','هدف يرجّعنا في الصورة! الضغط هيزيد دلوقتي!'],
savePenalty:['تصدّي لركلة جزاء! 🧤🧤 الحارس بطل اللحظة!','شال البينالتي! الملعب انفجر من الفرحة!','الحارس قال لأ من نقطة الجزاء! تصدّي تاريخي!'],
kickoffDerby:['ديربي! 🔥 أجواء مشتعلة والكل عايز الفوز!','مباراة قمة… صافرة البداية والحماس في السما!','ليلة الديربي بدأت! تسعين دقيقة من النار!']};
const EXTRA={
goal:['جوووول! ⚽ دي لمسة فنان!','هدف! الزاوية المستحيلة اتفتحت!','في الشباك! إنهاء بارد بثقة الكبار!','جوووول! الكورة رقصت في الشباك!','هدف يليق بليلة كبيرة! ⚽','جوووول! الصوت في المدرجات ما بيوقفش!'],
miss:['أوووه! فوق العارضة بشعرة!','تسديدة صاروخية… بس برّه الإطار!','يا خسارة! اللمسة الأخيرة خانتنا!','قريبة! القائم كان أقرب من الشباك!'],
save:['الحارس طار وشالها من الزاوية! 🧤','رد فعل خيالي! الكورة كانت في الشباك!','تصدّي يدرّس! الحارس في يومه!'],
attack:['انطلاقة سريعة! الدفاع بيجري ورا الكورة! ⚡','بنفتح الملعب… الخطر بيقرب!','تمريرة بينية جميلة… الهجمة بتكبر!'],
corner:['ركنية! الطوال كلهم في المنطقة 🚩','كورنر خطير… العرضية جاية!'],
foul:['خطأ واضح والحكم قريب من اللعبة!','احتكاك قوي… صافرة الحكم وصلت!'],
clearance:['تشتيت بعيد عن الخطر! 🛡️','إبعاد في آخر لحظة من قلب الدفاع!'],
kickoff:['أجواء عالمية في الملعب! انطلقت المواجهة ⚽','الكل مستني… والصافرة أعلنت البداية!'],
sub:['ورقة جديدة من المدرب 🔄 نشوف تأثيرها!','تغيير لتنشيط الخطوط… الجماهير بتسقف!']};
Object.keys(EXTRA).forEach(k=>{LINES[k]=(LINES[k]||[]).concat(EXTRA[k])});
const bags={},lastLine={};
function shuffled(pool){const a=pool.slice();
 for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));const t=a[i];a[i]=a[j];a[j]=t}
 return a}
/* ---- match story: chance streaks, scorer tallies, comeback arc ----
   Updated from emit() only (noteEvent), read by pickLine. Direct line()
   calls stay side-effect free apart from the anti-repeat bags. */
const STORY={matchRef:null,tally:{},chances:[],saves:[],corners:[],attacks:[],clearances:[],
             wasTrailing:false,recent:[],phraseN:0,attackN:0};
function storyReset(M){STORY.matchRef=M;STORY.tally={};STORY.chances=[];STORY.saves=[];
 STORY.corners=[];STORY.attacks=[];STORY.clearances=[];STORY.wasTrailing=false}
function inWindow(list,minute,span){return list.filter(m=>minute==null||minute-m<=span).length}
/* live-match context index.html never passes: minute/score/scorer/star,
   read-only. Goal-only facts (against/equalizer) still require the goal
   state, so mini-game goals keep the celebratory lines. */
function liveCtx(opt){
 opt=opt||{};
 const ctx={minute:opt.minute,name:opt.name,score:opt.score,diff:opt.diff,
   equalizer:opt.equalizer,winner:opt.winner,late:opt.late,against:opt.against,
   tally:opt.tally,hattrick:opt.hattrick,comeback:opt.comeback,red:opt.red,counter:opt.counter,secondHalf:opt.secondHalf,
   kind:opt.kind,woodwork:opt.woodwork,derby:opt.derby,
   impact:opt.impact,subOut:opt.subOut,star:opt.star,streak:opt.streak};
 try{
  const M=(typeof LM!=='undefined'&&LM)||(window.__M&&window.__M());
  if(M&&!(M.cfg&&M.cfg.drill)&&M.sc){
   if(STORY.matchRef!==M)storyReset(M);
   const ut=(M.P&&M.P[M.ctrl]&&M.P[M.ctrl].t!=null)?M.P[M.ctrl].t:0;
   if(ctx.minute==null&&M.dur>0)ctx.minute=Math.min(90,Math.floor(M.t/M.dur*90));
   if(ctx.score==null)ctx.score=M.sc[0]+' - '+M.sc[1];
   if(ctx.diff==null)ctx.diff=ut===0?M.sc[0]-M.sc[1]:M.sc[1]-M.sc[0];
   if(ctx.diff<0)STORY.wasTrailing=true;
   const st=M.stats||{};
   if(ctx.star==null)ctx.star=(st.g>=2||st.a>=2||(st.g>=1&&st.sh>=4));
   if(M.state==='goal'){
    if(ctx.against==null&&M.concede!=null)ctx.against=(M.concede===ut);
    if(!ctx.against){
     if(ctx.equalizer==null)ctx.equalizer=(M.sc[0]===M.sc[1]);
     if(ctx.winner==null)ctx.winner=(ctx.diff===1&&ctx.minute>=80);
     if(ctx.comeback==null)ctx.comeback=(STORY.wasTrailing&&ctx.diff>0);
    }
    const sc=M.ball&&M.ball.last;
    if(ctx.name==null&&sc&&typeof sc.nm==='string'&&sc.nm&&!ctx.against)ctx.name=sc.nm;
   }
  }
 }catch(e){}
 if(ctx.tally==null&&ctx.name&&STORY.tally[ctx.name])ctx.tally=STORY.tally[ctx.name];
 return ctx}
function goalCtx(opt){return liveCtx(opt)}
/* record a real event into the story; returns enriched ctx for pickLine */
function noteEvent(cat,opt){
 const ctx=liveCtx(opt);const min=ctx.minute==null?0:ctx.minute;
 try{
  if(cat==='goal'&&!ctx.against){
   if(ctx.name){STORY.tally[ctx.name]=(STORY.tally[ctx.name]||0)+1;ctx.tally=STORY.tally[ctx.name]}
   if(ctx.comeback)STORY.wasTrailing=false;
   STORY.chances=[];STORY.attacks=[];
  }
  if(cat==='miss'||cat==='save'){STORY.chances.push(min);
   if(cat==='save')STORY.saves.push(min)}
  if(cat==='corner')STORY.corners.push(min);
  if(cat==='clearance')STORY.clearances.push(min);
  if(cat==='attack'){STORY.attacks.push(min);STORY.attackN++}
  const span=14;
  ctx.streak={chances:inWindow(STORY.chances,min,span),saves:inWindow(STORY.saves,min,span),
              corners:inWindow(STORY.corners,min,span),attacks:inWindow(STORY.attacks,min,span),
              clearances:inWindow(STORY.clearances,min,span)};
 }catch(e){}
 return ctx}
function poolKey(cat,ctx){
 if(cat==='goal'){
  if(ctx.against)return'goalAgainst';
  if(ctx.hattrick||ctx.tally>=3)return'goalHat';
  if(ctx.comeback)return'goalComeback';
  if(ctx.kind==='header')return'goalHeader';
  if(ctx.kind==='freekick')return'goalFreeKick';
  if(ctx.kind==='penalty')return'goalPenalty';
  if(ctx.winner)return'goalWin';
  if(ctx.diff===-1)return'goalReduce';
  if(ctx.tally===2)return'goalBrace';
  if(ctx.equalizer)return'goalEq';
  if(ctx.counter)return'goalCounter';
  if(ctx.late||ctx.minute>=85)return'goalLate';
  if(ctx.diff>=2)return'goalExtend';
  if(ctx.diff===1&&(ctx.score==='1 - 0'||ctx.score==='0 - 1'))return'goalOpener';
  return'goal'}
 const st=ctx.streak||{};
 if((cat==='miss'&&ctx.woodwork)||cat==='woodwork')return'woodwork';
 if(cat==='save'&&ctx.kind==='penalty')return'savePenalty';
 if(cat==='kickoff'&&ctx.derby)return'kickoffDerby';
 if(cat==='miss'&&st.chances>=3)return'missStreak';
 if(cat==='save'&&st.saves>=3)return'saveStreak';
 if(cat==='corner'&&st.corners>=3)return'cornerStreak';
 if(cat==='attack'&&st.attacks>=3)return'attackStreak';
 if(cat==='clearance'&&st.clearances>=3)return'clearanceStreak';
 if(cat==='miss'&&ctx.minute>=82)return'missLate';
 if(cat==='save'&&ctx.minute>=82)return'saveLate';
 if(cat==='foul'&&ctx.minute>=80)return'foulLate';
 if(cat==='sub'&&ctx.minute>=75&&!ctx.impact)return'subLate';
 if(cat==='kickoff'&&ctx.secondHalf)return'kickoffSecond';
 if(cat==='attack'&&ctx.star&&STORY.attackN%3===0&&STORY.attackN>0)return'starWatch';
 if((cat==='attack'||cat==='miss'||cat==='corner')&&ctx.minute>=78&&ctx.diff!=null&&ctx.diff<=0)
  return'pressure';
 if(cat==='card'&&ctx.red)return'cardRed';
 if(cat==='penalty'&&ctx.minute>=80)return'penaltyLate';
 if(cat==='sub'&&ctx.impact)return'subImpact';
 if(cat==='half'&&ctx.diff===0)return'halfDraw';
 if(cat==='half'&&ctx.diff>0)return'halfLead';
 if(cat==='half'&&ctx.diff<0)return'halfTrail';
 if(cat==='full'&&ctx.diff>=3)return'fullBigWin';
 if(cat==='full'&&ctx.diff>0)return'fullWin';
 if(cat==='full'&&ctx.diff<0)return'fullLoss';
 if(cat==='full'&&ctx.diff===0)return'fullDraw';
 return cat}
function pickLine(cat,opt){
 const ctx=liveCtx(opt);STORY.lastCtx=ctx;const key=poolKey(cat,ctx);
 const pool=LINES[key]||LINES[cat]||[LBL[cat]||''];
 if(!bags[key]||!bags[key].length){
  bags[key]=shuffled(pool);
  /* never repeat the previous line across a reshuffle (pop() takes the tail) */
  if(pool.length>1&&bags[key][bags[key].length-1]===lastLine[key]){
   const t=bags[key][bags[key].length-1];bags[key][bags[key].length-1]=bags[key][0];bags[key][0]=t}}
 let line=bags[key].pop();
 /* cross-pool guard: avoid anything said recently, and avoid opening two
    captions in a row with the same word (the classic repeat tic) */
 const opener=t=>String(t||'').split(/[!؟…\s]/)[0];
 /* hard rule: never the same line twice in a row. Soft rules (recent
    window, same opener) yield when a small pool makes them unsatisfiable:
    scan the bag for a soft-good line, else keep the first non-repeat. */
 const softBad=t=>STORY.recent.indexOf(t)>=0||
   (STORY.lastOpener&&opener(t)===STORY.lastOpener&&pool.length>3);
 if(line===lastLine[key]||softBad(line)){
  let fallback=(line!==lastLine[key])?line:null,chosen=null;
  for(let guard=0;guard<bags[key].length;guard++){
   const alt=bags[key][guard];
   if(alt===lastLine[key])continue;
   if(!fallback)fallback=alt;
   if(!softBad(alt)){chosen=alt;break}}
  const pick=chosen||fallback;
  if(pick&&pick!==line){
   bags[key].splice(bags[key].indexOf(pick),1);
   bags[key].unshift(line); /* rejected line drawn last, never next */
   line=pick}}
 lastLine[key]=line;STORY.lastOpener=opener(line);
 STORY.recent.push(line);if(STORY.recent.length>10)STORY.recent.shift();
 if(ctx.name&&(cat==='goal'||cat==='miss'||cat==='save'||cat==='sub'))
  line=line+' — '+ctx.name+(cat==='sub'&&ctx.subOut?' مكان '+ctx.subOut:'');
 if(ctx.tally>=2&&cat==='goal'&&key!=='goalHat'&&key!=='goalBrace')
  line=line+' (هدفه رقم '+ctx.tally+')';
 if(ctx.score&&(cat==='goal'||cat==='full'||cat==='half'))line=line+'  ('+ctx.score+')';
 else if(ctx.minute!=null&&(cat==='miss'||cat==='save'||cat==='attack'||cat==='corner'||cat==='penalty'||cat==='card')){
  /* rotating context phrase: present often enough to feel live, never a tic */
  STORY.phraseN++;
  if(STORY.phraseN%3===0){
   const ph=[' — الدقيقة '+ctx.minute+(ctx.score?' والنتيجة '+ctx.score:''),
     ' (الدقيقة '+ctx.minute+')',
     ctx.score?' — والنتيجة لسه '+ctx.score+' في الدقيقة '+ctx.minute:' — الدقيقة '+ctx.minute,
     ctx.diff>0?' — واحنا متقدمين '+ctx.score+' في الدقيقة '+ctx.minute
       :ctx.diff<0?' — واحنا متأخرين '+ctx.score+' ولازم نرجع'
       :ctx.score?' — التعادل '+ctx.score+' لسه قائم في الدقيقة '+ctx.minute:' — الدقيقة '+ctx.minute];
   line=line+ph[(STORY.phraseN/3-1)%ph.length]}
 }
 return line}
const S={man:null,manErr:0,manFailAt:0,clips:{},busy:{},clipBag:{},cur:null,curPri:0,
         lastAt:0,lastCat:{},cap:null,capT:0,capPri:0,capUntil:0,capCat:'',capSince:0,ready:false,duckT:0};
function on(){
 /* ST.comm is the settings source of truth; legend_comm is its persisted mirror.
    commentary.js loads after the first applySet(), so ST must win when present. */
 try{if(window.ST&&window.ST.comm!=null)return !!window.ST.comm}catch(e){}
 try{const v=localStorage.getItem('legend_comm');return v===null?true:v==='1'}catch(e){return true}}
function setOn(v){v=!!v;try{localStorage.setItem('legend_comm',v?'1':'0')}catch(e){}
 if(!v)stop();else S.lastAt=0}
function duck(v){window.__commDuck=v?1:0;
 clearTimeout(S.duckT);
 /* safety: a clip that never fires onended must not duck the crowd forever */
 if(v)S.duckT=setTimeout(()=>{duck(false)},9000)}
function stop(){try{if(S.cur){S.cur.pause();S.cur=null}}catch(e){}S.curPri=0;duck(false);hideCap()}
function commLowQ(){try{const G=window.G3D;if(G&&typeof G.quality==='function')return G.quality()===0;
 return localStorage.getItem('legend_q')==='0'}catch(e){return false}}
function escHtml(t){return String(t==null?'':t).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]))}
function cap(){if(S.cap)return S.cap;
 const st=document.createElement('style');st.textContent=
  '@keyframes commPop{0%{transform:translateX(-50%) translateY(14px) scale(.94);opacity:0}55%{transform:translateX(-50%) translateY(0) scale(1.03);opacity:1}100%{transform:translateX(-50%) scale(1);opacity:1}}'
  +'#commcap .ccChip{display:inline-block;background:linear-gradient(135deg,#7dd3fc,#2563eb);color:#fff;font-size:10.5px;font-weight:1000;letter-spacing:.14em;border-radius:999px;padding:2px 12px;margin-bottom:5px;box-shadow:0 6px 16px #0009,0 0 14px #0ea5e955}'
  +'#commcap.goal .ccChip{background:linear-gradient(135deg,#fff3c4,#c9a24a);color:#0a1220}'
  +'#commcap .ccMeta{display:inline-block;background:rgba(148,163,184,.22);color:#e2e8f0;border:1px solid rgba(203,213,225,.4);font-size:10.5px;font-weight:900;border-radius:999px;padding:2px 10px;margin:0 6px 5px}'
  +'#commcap .ccTxt{display:block}'
  +'#commcap:before{content:"";position:absolute;top:0;bottom:0;right:0;width:5px;border-radius:14px;background:linear-gradient(180deg,#26c06a,#e5c46e)}'
  +'#commcap.goal:before{background:linear-gradient(180deg,#ffd23f,#ff8a3d)}'
  +'@media (prefers-reduced-motion:reduce){#commcap{animation:none!important}}';
 document.head.appendChild(st);
 const d=document.createElement('div');d.id='commcap';
 d.style.cssText='position:fixed;left:50%;transform:translateX(-50%);bottom:172px;z-index:95;max-width:86vw;box-sizing:border-box;padding:10px 20px 13px;border-radius:14px;background:linear-gradient(160deg,rgba(10,23,48,.94),rgba(4,18,10,.94));color:#fff;font:800 16px/1.75 system-ui,sans-serif;text-align:center;direction:rtl;white-space:normal;word-break:break-word;pointer-events:none;opacity:0;transition:opacity .18s;border:1px solid #e5c46e66;box-shadow:0 14px 36px #000b;text-shadow:0 1px 3px #000;overflow:hidden';
 document.body.appendChild(d);S.cap=d;return d}
function showCap(t,cat){if(!t)return;const d=cap();
 const big=(cat==='goal'||cat==='full'||cat==='penalty');
 const lq=commLowQ();
 /* broadcast lower-third: event chip over the line; weak devices get the
    same readable card with no blur and no pop animation */
 const lc=STORY.lastCtx||{};
 const meta=(lc.minute!=null||lc.score)?'<span class="ccMeta" dir="rtl">'+(lc.minute!=null?lc.minute+"'":'')
   +(lc.minute!=null&&lc.score?'  •  ':'')+(lc.score||'')+'</span>':'';
 d.innerHTML='<span class="ccChip">'+escHtml(LBL[cat]||'تعليق')+'</span>'+meta+'<span class="ccTxt">'+escHtml(t)+'</span>';
 S.capText=t;
 d.className=cat==='goal'?'goal':'';
 d.style.backdropFilter=lq?'none':'blur(9px)';
 d.style.fontSize=big?'20px':'16px';d.style.borderColor=cat==='goal'?'#ffd23f':'#e5c46e66';
 d.style.color=cat==='goal'?'#fff7d6':'#fff';
 d.style.animation='none';void d.offsetWidth;
 if(!lq)d.style.animation='commPop .45s ease both';
 /* reading time scales with line length, clamped so it never lingers */
 const dur=Math.max(big?4200:3000,Math.min(6000,1800+t.length*55));
 d.style.opacity='1';S.capPri=PRI[cat]||0;S.capCat=cat;S.capSince=Date.now();S.capUntil=S.capSince+dur;
 clearTimeout(S.capT);S.capT=setTimeout(hideCap,dur)}
function hideCap(){S.capPri=0;S.capUntil=0;S.capCat='';try{if(S.cap)S.cap.style.opacity='0'}catch(e){}}
function abs(base,f){try{if(/^https?:|^\//.test(f))return f;return (base||'commentary/')+f}catch(e){return f}}
function norm(j){
 const ev={};let base='commentary/';
 if(!j||typeof j!=='object')return {base,ev};
 if(typeof j.base==='string')base=j.base;
 const src=j.events&&typeof j.events==='object'?j.events:(Array.isArray(j)?null:j);
 if(Array.isArray(j)){j.forEach(x=>{if(!x)return;const e=String(x.event||x.e||'');if(!e)return;(ev[e]=ev[e]||[]).push({f:x.file||x.f||'',t:x.text||x.t||''})});return {base,ev}}
 if(src)Object.keys(src).forEach(k=>{const v=src[k];if(!Array.isArray(v))return;
  ev[k]=v.map(x=>typeof x==='string'?{f:x,t:''}:{f:(x&&(x.file||x.f))||'',t:(x&&(x.text||x.t))||''}).filter(x=>x.f)});
 return {base,ev}}
function loadMan(){
 if(S.man)return Promise.resolve(S.man);
 if(S.manP)return S.manP;
 /* shipped state has no manifest: remember the failure instead of a 404 per category.
    Retry at most every 5 minutes (e.g. clips deployed mid-session). */
 if(S.manFailAt&&Date.now()-S.manFailAt<300000)return Promise.reject(new Error('manifest unavailable'));
 S.manP=fetch(MAN,{cache:'force-cache'}).then(r=>{if(!r.ok)throw new Error('manifest '+r.status);return r.json()})
  .then(j=>{S.man=norm(j);S.ready=true;S.manP=null;return S.man})
  .catch(e=>{S.manErr++;S.manFailAt=Date.now();S.manP=null;throw e});
 return S.manP}
function loadCat(cat){
 if(S.clips[cat])return Promise.resolve(S.clips[cat]);
 if(S.busy[cat])return S.busy[cat];
 S.busy[cat]=loadMan().then(m=>{
  const list=(m.ev[cat]||[]).filter(x=>x&&x.f);
  if(!list.length){S.clips[cat]=[];return []}
  const made=list.map(x=>{const a=new Audio();a.preload='auto';a.src=abs(m.base,x.f);a.__t=x.t||'';return a});
  S.clips[cat]=made;return made}).catch(e=>{S.clips[cat]=[];return []});
 return S.busy[cat]}
function clipVol(){ /* voice clips obey the master slider; 0 = caption only */
 try{const m=window.ST&&window.ST.master;return m==null?1:Math.max(0,Math.min(1,+m||0))}catch(e){return 1}}
function play(cat,list,opt){
 if(!list||!list.length)return false;
 if(!S.clipBag[cat]||!S.clipBag[cat].length)S.clipBag[cat]=shuffled(list.map((_,i)=>i));
 const a=list[S.clipBag[cat].pop()];
 const vol=clipVol();
 try{a.currentTime=0;a.volume=vol;
  if(vol>0){const p=a.play();if(p&&p.catch)p.catch(()=>{})}}catch(e){return false}
 S.cur=vol>0?a:null;S.curPri=vol>0?(PRI[cat]||0):0;S.lastAt=Date.now();
 if(vol>0)duck(true);
 showCap(a.__t||pickLine(cat,opt),cat);
 a.onended=()=>{if(S.cur===a){S.cur=null;S.curPri=0;duck(false);hideCap()}};
 a.onerror=()=>{if(S.cur===a){S.cur=null;S.curPri=0;duck(false);hideCap()}};
 return true}
function emit(cat,opt){
 try{
  if(!on())return false;
  if(CATS.indexOf(cat)<0)return false;
  const pri=PRI[cat]||0,now=Date.now();
  if(CD[cat]&&S.lastCat[cat]&&now-S.lastCat[cat]<CD[cat])return false;
  const capLive=S.capUntil>now;
  const finalWhistle=(cat==='full'||cat==='half');         /* never buried under a goal caption */
  if(S.cur&&pri<=S.curPri&&!finalWhistle)return false;     /* voice clip playing */
  if(capLive&&pri<S.capPri&&!finalWhistle)return false;    /* lesser event, caption busy */
  if(capLive&&pri===S.capPri&&cat===S.capCat)return false;/* same event repeating */
  if(capLive&&pri===S.capPri&&now-S.capSince<2200)return false; /* let equal events be read */
  /* global anti-spam gap, except genuine upgrades (goal, card-over-foul, penalty…) */
  if(now-S.lastAt<1200&&!(capLive&&pri>S.capPri)&&cat!=='goal'&&cat!=='full')return false;
  if(S.cur&&(pri>S.curPri||finalWhistle))stop();
  S.lastCat[cat]=now;S.lastAt=now;
  opt=noteEvent(cat,opt); /* story first, so streak/tally pools can fire */
  const c=S.clips[cat];
  if(c&&c.length)return play(cat,c,opt);
  /* No cached clips: show the Arabic text call right away (never wait on a
     fetch that may 404), and warm the clip cache for later events. If clips
     do exist they take over from the next event, so nothing doubles up. */
  showCap(pickLine(cat,opt),cat);
  if(!c)loadCat(cat);
  return true;
 }catch(e){return false}}
window.COMM={emit:emit,setEnabled:setOn,enabled:on,ready:()=>S.ready,
 debug:()=>({man:!!S.man,err:S.manErr,cats:Object.keys(S.clips),cur:S.cur?S.cur.src:'',pri:S.curPri,capCat:S.capCat,capText:S.capText||'',lowQ:commLowQ(),duck:!!window.__commDuck,on:on()}),
 stop:stop,preload:loadCat,line:pickLine,
 /* coordinator hooks: story snapshot + feed context without a caption */
 context:()=>{const ctx=liveCtx({});return{minute:ctx.minute,score:ctx.score,diff:ctx.diff,
   star:!!ctx.star,wasTrailing:STORY.wasTrailing,tally:Object.assign({},STORY.tally),
   chances:STORY.chances.length,saves:STORY.saves.length,corners:STORY.corners.length}},
 note:(cat,opt)=>noteEvent(cat,opt),
 pools:()=>{const o={};Object.keys(LINES).forEach(k=>o[k]=LINES[k].length);return o}};
document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()});
})();
