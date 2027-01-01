// Classify one spoken clause. Require a speech act before letting punctuation
// or capitals boost its delivery. Whole-clause matches protect reported speech.
function shoutIntent(line,tw){
  const neutral=()=>({kind:'neutral',strength:0})
  const raw=line.normalize('NFKC').replace(/[’‘]/g,"'").trim()
  if(!raw||/[?「」『』“”"…]|\.{2,}/.test(raw))return neutral()
  const bang=/!$/.test(raw), emphatic=/!!$/.test(raw)
  const caps=!tw&&/[A-Z]{2}/.test(raw)&&!/[a-z]/.test(raw)
  const text=raw.replace(/[!.,。;:、]+$/u,'').trim().toLowerCase()
  // Negative imperatives can be genuine safety calls or encouragement.
  // They are explicitly recognized below. Avoid arbitrary substring hits.
  let kind,base
  if(tw){
    const s=text.replace(/\s/g,'').replace(/^(?:大家|各位|全隊|所有人|全體隊員|弟兄們|兄弟們|各單位|你們|隊友們|隊長|快點|各位隊員)[,、]?/,'').replace(/[啊呀啦喔哦]+$/,'')
    if(/^(?:(?:[前後左右]方|後面|前面|背後)?小心(?:背後|後面|前面|左邊|右邊|上面|車子?|落石|炸彈|敵人|腳下)?|快(?:點)?(?:跑|逃|躲開|閃開|離開|走|趴下|撤退|救人|來救我|停下來)|危險|救命|救我|快來人|來人|跑|閃開|趴下|躲開|讓開|有人落水|緊急避難|快離開這裡|快逃命|快躲起來|快點離開這裡|救救我|住手|停手|不要動|別動|不准動|別過來|不要過來|別靠近|不要靠近|著火了|失火了|爆炸了|緊急(?:撤離|疏散|警報|求救)|來不及了|有埋伏|敵襲|快撤|有危險)$/.test(s)){
      kind='warning';base=.84
    }else if(/^(?:(?:台灣|臺灣|中華隊|台灣隊|臺灣隊|台北|中華|紅隊|藍隊|一起|再|繼續|為[\p{Script=Han}]{1,6})?(?:加油){1,4}|(?:衝|衝刺|衝吧){1,3}|(?:我們|咱們|中華隊|台灣|臺灣)?(?:贏了|做到了|勝利了|成功了|是冠軍|奪冠了)|太棒了|好球|全壘打|進球了|得分了|漂亮|萬歲|必勝|最後一球|最後一擊|逆轉勝|逆轉了|太好了|太帥了|幹得好|好樣的|讚|再來一球|再來一次|撐住|堅持住|(?:不要|別|永不|絕不)放棄|拚了|拼了|太厲害了|太神了|突破終點)$/.test(s)){
      kind='cheer';base=.65
    }else if(/^(?:現在|立刻|馬上|立即|準備|一起|跟我|全速|全力|全軍|全員|全體|給我|所有隊員|各小隊|小隊|第一隊|通通|快|向前|向後|開始|第一小隊)?(?:出發|出動|跟緊我|躲避|解散|開動|開始行動|進入戰鬥位置|各就各位|進入戰鬥狀態|全速前進|起飛|起跑|集合|就位|注意|前進|進攻|衝鋒|撤退|撤離|開火|停火|發射|攻擊|行動|啟動|變形|戰鬥|作戰|救援|上車|下車|跟上|停下|停下來|站住|聽令|向前衝|鎖定目標|準備戰鬥|準備出發|守住(?:防線|陣地)?|掩護我|倒數|放手|出擊|上場|應戰|突破|進場|出發吧|衝出去|衝過去|給我衝|加速|執行任務)$/.test(s)){
      kind='command';base=.55
    }
    if(!bang&&/^(?:太好了|讚|漂亮|注意|出發吧|再來一次|準備出發|出發|下車|上車|行動|戰鬥|攻擊|啟動|跑|小心|來人|放手)$/.test(s))return neutral()
  }else{
    const s=text.replace(/\s+/g,' ').replace(/^(?:everybody|everyone|all units|team|squad|guys|soldiers|hey|quick|now|troops|all hands)[,:]? /,'').replace(/(?:,? (?:now|right now|immediately|everybody|everyone|team|guys|soldiers|captain))$/,'')
    if(/^(?:watch out(?: for (?:the |that )?(?:car|bus|truck|train|fire|bomb|enemy|falling rocks))?|look out(?: behind you)?|heads up|watch your back|brace (?:yourself|yourselves|for impact)|stay away|back off|call for help|call (?:an ambulance|the police)|hit the deck|get (?:down|back|out|out of (?:here|the way)|to safety)|take cover|duck|run(?: away| for (?:it|your (?:life|lives)|cover))?|help(?: me| us)?|fire|incoming|danger|mayday|emergency|hurry(?: up)?|save (?:me|us)|behind you|evacuate|stay back|stop|freeze|(?:don't|do not) (?:move|touch (?:it|that)|come closer|look back|go in there|go near (?:it|that)|let go)|they(?:'re| are) coming|it's a trap|there's a fire)$/.test(s)){
      kind='warning';base=.84
    }else if(/^(?:we (?:did it|won|made it|can do (?:this|it)|are the champions|are number one)|we're (?:the champions|number one)|we've (?:won|done it)|great job|good job|let's do (?:it|this)|amazing|incredible|nice shot|that was (?:amazing|incredible)|you (?:did it|can do it|got this)|you've got this|yes|victory|goal+|home run|touchdown|what a (?:shot|goal|save|play)|come on|let's go(?: team| taiwan)?|go(?:[ ,]+go){1,3}|go (?:team|taiwan)|keep (?:going|pushing|fighting)|(?:never|don't|do not) give up|hold on|bring it on|one more (?:time|goal|point)|fight on|way to go)$/.test(s)){
      kind='cheer';base=.65
    }else if(/^(?:move(?: out| it| in| forward| your feet)?|go|go ahead|stand your ground|take (?:the shot|the lead|your positions)|defend (?:the base|the line)|stay (?:in formation|together)|clear the area|regroup|pull back|sound the alarm|let's roll|charge|launch|attack|retreat|roll out|fall back|advance|deploy|engage|fire at will|open fire|cease fire|hold (?:the line|your fire)|cover me|follow me|stand (?:by|down)|all aboard|prepare for (?:battle|launch|takeoff)|get ready|lock (?:on|the target)|full speed ahead|attention|to your stations|on my mark|take off|assemble|let's move|go for it|hit it|start your engines|ready set go)$/.test(s)){
      kind='command';base=.55
    }
    if(!bang&&!caps&&/^(?:yes|amazing|incredible|good job|great job|hurry|heads up|go|go ahead|move|hold on|help|duck|fire|run|stop|freeze|come on|follow me|let's go|attention|charge|launch|attack|goal|take off|home run|incoming|victory)$/.test(s))return neutral()
  }
  if(!kind)return neutral()
  const boost=(bang ? .24 : 0)+(emphatic ? .09 : 0)+(caps ? .12 : 0)
  return {kind,strength:Math.min(1,base+boost)}
}
