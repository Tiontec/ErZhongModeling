// Use absolute instants. The in-game day advances at 120x and can be skipped.
export const notice=Date.parse('2026-12-31T20:00:00+08:00')
export const midnight=Date.parse('2027-01-01T00:00:00+08:00')
export const end=Date.parse('2027-01-01T04:00:00+08:00')
export const phaseAt=now=>now<notice?'early':now<midnight?'countdown':now<end?'live':'ended'
export function timeLeft(ms){
  const t=Math.max(0,Math.ceil(ms/1000)),days=Math.floor(t/86400)
  const clock=[Math.floor(t/3600)%24,Math.floor(t/60)%60,t%60].map(v=>String(v).padStart(2,'0')).join(':')
  return (days?days+' 天 ':'')+clock
}
