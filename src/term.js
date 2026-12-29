// 2026–2027 学年第一学期教室分布图。每行从西向东，数组下标是楼层。
// The older yellow signs and green evacuation plans use other years' class lists.
export const term='2026–2027 学年第一学期'
const row=(grade,west,count=4)=>Array.from({length:count},(_,i)=>'高'+grade+'（'+(west-i)+'）班')
const classes={
  1:[null,row('二',8),row('二',4),row('三',34),row('三',30),row('三',26),row('三',22,2)],
  2:[null,null,row('三',20),row('三',16),row('三',12),row('三',8),row('三',4)],
  3:[null,null,row('一',20),row('一',16),row('一',12),row('一',8),row('一',4)],
  5:[null,null,null,null,row('一',32),row('一',28),row('一',24)],
  6:[null,row('二',32),row('二',28),row('二',24),row('二',20),row('二',16),row('二',12)]
}
export const wingTitle=id=>id===4?'实验楼':'教学楼'+'①②③④⑤⑥'[id-1]
export const className=(id,floor,col)=>classes[id]?.[floor]?.[col]||''
export function washKind(east){
  return east?'male':'female'
}
export const washTitle=kind=>kind==='male'?'男厕所':'女厕所'
