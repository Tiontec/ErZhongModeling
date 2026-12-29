// 《最后一格》. The editorial angle, shooting location and final byline
// are separate choices. Any branch can be paused and resumed from 任务.
import {hoopStop,playerSpot,shotTarget} from './courts.js'
import {Vector3} from 'three'

export const locations={
  hoop:{stop:5,name:'篮球场',prompt:'篮筐',spot:hoopStop,target:new Vector3(...shotTarget)},
  pool:{stop:10,name:'教学楼⑤水池',prompt:'水池',spot:[-183.55,12],floor:.965,target:new Vector3(-179.05,1.16,12.1)}
}
export function feature({book,life,say,arrive,leave,shoot,issue,hoops}){
  const s=book.story
  function start(){
    say('还剩一张', '印刷室只给我留了一格。获奖合照已经塞满前面几页了，这一格……你最想留住放学后的什么？',[
      ['球场上，最后一声欢呼',()=>pitch('cheer')],
      ['人走光后，风吹过来的声音',()=>pitch('quiet')]
    ],'think','close')
  }
  function pitch(idea){
    const loud=idea==='cheer'
    say('还剩一张',loud?'我想拍进球的一瞬间。就算是练习赛，大家也会一起跳起来。':'想拍安静一点的画面。比如人都走了，水里的倒影还在晃。',[
      ['听听小禾的想法',()=>{
        s.idea=idea;s.stage=1;book.save()
        book.incoming(18,loud?'我去占排版机啦。去球场问问阿远，那场比赛最后一球是谁投的？':'我跟排版室说好了，封底先空着。阿远说他知道哪里最安静。')
        say('约在球场',loud?'阿远那场球赛只差一分。你去问问他，那一球过后，大家到底在欢呼什么？':'阿远说，每次训练完，都会特意绕一段远路。去球场找他吧，说不定他能带你听见。',[
          ['去篮球场找阿远',()=>arrive(19)],['我自己走过去',leave]
        ],'nod','wide')
      }]
    ],'talk','player')
  }
  function interview(){
    say('终场以后',s.idea==='cheer'?'最后一球？砸在篮筐上，弹出去了。可我回头的时候，全队都在喊我的名字。':'那天我投丢了最后一球。往宿舍走的时候，球场太吵了，我拐去了教学楼。',[
      ['后来发生了什么？',()=>{
        say('终场以后','小禾拿着相机追到水池边。她没问比分，只给我看了一张照片。你猜照片里是什么？',[
          ['是你投篮的背影？',()=>reveal(false)],['是来找你的队友？',()=>reveal(true)]
        ],'think','close')
      }]
    ],'talk','shoulder')
  }
  function reveal(team){
    say('终场以后',team?'猜对一半。水里映着五件白校服，少了我。后来他们硬是把我拉过去，重新拍了一张。':'我也以为是。结果水里映着五个跑来找我的人。他们说还缺一个，又把我拉进了镜头。',[
      ['拍篮筐，记住那次出手',()=>assign('hoop')],
      ['拍水池，记住等你的人',()=>assign('pool')]
    ],'smile','wide')
  }
  function assign(route){
    s.route=route;s.stage=2;book.save()
    const hoop=route==='hoop'
    book.incoming(19,hoop?'我帮你把篮球捡回来。别忘了把篮筐框在正中央！':'你去⑤号楼的水池吧。风一吹，教学楼就会在水里晃。')
    say('放学取景',hoop?'好啊，把篮筐留在中间。这次投不投得进，都算数。':'那就拍⑤号楼前的水池吧。照片里没有人也没关系，我知道他们都在那里。',[
      ['去'+locations[route].name+'取景',shoot],
      ...(hoop?[['先投五个球热身',hoops]]:[]),
      ['我自己走过去',leave]
    ],'nod','close')
  }
  function finish(){
    const hoop=s.route==='hoop'
    say('封底留白',hoop?'这张篮筐照，连篮网的线都看得见。没有比分，也没有人。我在下面留了一行空白，你来写吧。':'你拍到水池了！那天的六个人没入镜，可这片水还记得。封底差一句话，你来写吧。',[
      [hoop?'投丢的那一球，也算青春。':'风停的时候，我们都在。',()=>caption('self')],
      [hoop?'他们记得我，胜过记得比分。':'第六个人，是来赴约的。',()=>caption('team')]
    ],'smile','close')
  }
  function caption(ending){
    const solo=ending==='self',hoop=s.route==='hoop'
    const line=hoop?(solo?'投丢的那一球，也算青春。':'他们记得我，胜过记得比分。')
      :(solo?'风停的时候，我们都在。':'第六个人，是来赴约的。')
    say('封底留白',line,[
      ['把这句交给小禾',()=>{
        if(s.stage!==3)return
        s.stage=4;s.ending=hoop?(solo?'下一次出手':'比分以外'):(solo?'风停时':'第六个人')
        s.caption=line;book.save()
        if(book.bond(18,'issue',18))life.reward(12)
        book.bond(19,'issue',18)
        book.incoming(19,solo?'读到封底了。明天多练五个罚球，你来不来？':'这期《竹影》给我留六本好吗？我想给他们一人一本。')
        book.incoming(18,'《'+s.ending+'》付印啦。你可以去「任务 → 最后一格」重看我们的封底。')
        say('付印',s.idea==='cheer'?'原来，赢球和有人为你欢呼，是两件事。来，把这页翻过来看看。':'你说想听风声。我把它读给排版室的人听，大家都安静了几秒。',[
          ['翻开校刊封底',issue],['下次再见',leave]
        ],'smile','wide')
      }],['换一句话',finish]
    ],'nod','player')
  }
  function current(id){
    if(id===18&&s.stage===0)return ['校刊 · 最后一格',start]
    if(id===19&&s.stage===1)return ['聊聊那场球赛',interview]
    if(id===18&&s.stage===1)return ['去篮球场找阿远',()=>arrive(19)]
    if(s.stage===2&&(id===18||id===19))return ['去'+locations[s.route].name+'取景',shoot]
    if(id===18&&s.stage===3)return ['把照片交给小禾',finish]
    if(id===19&&s.stage===3)return ['送回竹影小径',()=>arrive(18)]
    if(s.stage===4&&(id===18||id===19))return ['翻开校刊封底',issue]
  }
  function continueStory(){
    if(s.stage===4)return issue()
    if(s.stage===2)return shoot()
    arrive(s.stage===1?19:18,true)
  }
  return {current,continueStory,
    get goal(){return [null,playerSpot,locations[s.route]?.spot,[-54.3,33.6],null][s.stage]},
    get label(){return ['找小禾','篮球场 · 找阿远',locations[s.route]?.name+' · 取景','小径 · 交照片','重看封底'][s.stage]}}
}
