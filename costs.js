export const keys = ['water','electricity','internet','heating'];
export function subtotal(p) {
  if (p.listed != null) return p.listed;
  const utilities = p.utilities ?? keys.reduce((sum,k)=>sum+(p[k]??0),0);
  return Math.round((p.rent+(p.fees??0)+(p.parking??0)+utilities)*100)/100;
}
export function complete(p) {
  return !p.starting && p.fees!=null && ((p.utilities!=null && !p.public) || keys.every((k,i)=>p[k]!=null || ['r','f'].includes(p.bills?.[i])));
}
