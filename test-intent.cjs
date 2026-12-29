const assert=require('node:assert/strict')
const {readFileSync}=require('node:fs')
const {runInNewContext}=require('node:vm')
const detect=runInNewContext(readFileSync(__dirname+'/intent.js','utf8')+'\nshoutIntent')
const cases={
  warning:['小心！','後面小心！','快躲起來！','Brace for impact!','小心後面！','快跑','大家快逃！','不要動！','救命啊！','Watch out!','Get down!',"Don’t move!",'Run for your life!','TAKE COVER'],
  cheer:['We can do this!','We did it!','太好了！','台灣加油！','加油！','大家加油！','我們贏了！','我們做到了！','不要放棄！','We did it!','Come on!','GO GO GO!','Let’s go!','Never give up!',"You've got this!"],
  command:['全員撤退！','全員注意！','出發！','準備戰鬥！','鎖定目標','立刻撤退！','全速前進！','Move out!','All units advance!','FIRE AT WILL','Hold the line!'],
  neutral:['明天見。','See you tomorrow.','明天出發！','別出發！','出發？','加油站在哪裡','謝謝你！！','我愛你！','你說「快跑」','不要喊加油','注意事項','我會小心的！','晚安！','全壘打紀錄','我們真的贏了嗎？','We will run tomorrow!','Can you help me?','Thank you!!','I love you!','What a beautiful day!','The fire is out!',"Don't run!",'Do not fire!','He said “Run!”','I can help you!','Run the tests!','GOOGLE','Stop shouting!','My goal is simple.','Hello everyone!','???','']
}
let count=0
for(const [kind,lines] of Object.entries(cases)){
  for(const line of lines){
    const {kind:actual,strength}=detect(line,/\p{Script=Han}/u.test(line))
    assert.equal(actual,kind,line)
    assert.ok(strength>=0&&strength<=1)
    assert.equal(strength===0,kind==='neutral')
    count++
  }
}
assert.ok(detect('Move out!',false).strength>detect('Move out.',false).strength)
assert.ok(detect('加油！',true).strength>detect('加油',true).strength)
console.log('PASS',count,'intent cases')

const direct=runInNewContext(['intent.js','director.js'].map(f=>readFileSync(__dirname+'/'+f,'utf8')).join('\n')+'\ndirectPerformance')
for(const [tw,text] of [[true,'小心！明天見。台灣加油！'],[false,'Watch out! See you tomorrow. We did it!']]){
  const {parts}=direct(text,tw,['stadium','tv','chief'],null,'cinematic')
  assert.equal(parts.map(x=>x.intent.kind).join(','),'warning,neutral,cheer')
  assert.equal(parts.map(x=>x.line).join(tw?'':' '),text)
}
for(const text of ['We did it!', 'Move out!', 'Watch out!', 'Go team!']){
  assert.equal(direct(text,false,['tv','stadium'],null,'chaos').parts.length,1)
}
console.log('PASS bilingual direction')
