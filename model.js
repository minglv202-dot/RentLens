import {subtotal} from './costs.js';
export const statuses=['Saved','Contacted','Viewing booked','Applied','Accepted','Archived'];
export const epcs=['A+','A','B','C','D','E','F','Unknown'];
export const initialWeights={price:40,location:30,energy:20,space:10};
export const demo=[
{id:'demo-1',name:'Garden apartment',address:'Leuven centre (demo)',rent:1000,fees:40,utilities:null,area:70,bedrooms:2,epc:'C',commute:12,lat:50.874,lon:4.713,status:'Saved',viewing:'',url:'',notes:'Illustrative listing; not currently verified.',favorite:true},
{id:'demo-2',name:'Modern two-bedroom',address:'Station district (demo)',rent:1150,fees:110,utilities:null,area:78,bedrooms:2,epc:'B',commute:10,lat:50.881,lon:4.718,status:'Contacted',viewing:'',url:'',notes:'Illustrative listing.',favorite:true},
{id:'demo-3',name:'Energy-efficient apartment',address:'Heverlee (demo)',rent:1195,fees:165,utilities:null,area:73,bedrooms:2,epc:'A',commute:8,lat:50.859,lon:4.699,status:'Saved',viewing:'',url:'',notes:'Illustrative listing.',favorite:false},
{id:'demo-4',name:'Compact student studio',address:'Leuven (demo)',rent:690,fees:75,utilities:60,area:32,bedrooms:1,epc:'B',commute:15,lat:50.875,lon:4.694,status:'Saved',viewing:'',url:'',notes:'Illustrative listing.',favorite:false}
];
export const fixedCost=p=>p.rent+(p.fees??0);
export const monthlyCost=subtotal;
const clamp=x=>Math.max(0,Math.min(100,x));
export function score(p,w=initialWeights,budget=1400){const factors={price:clamp(100*(1-monthlyCost(p)/(2*budget))),location:p.commute==null?null:clamp(100-2*p.commute),energy:({ 'A+':100,A:95,B:80,C:65,D:45,E:25,F:10})[p.epc]??null,space:p.area==null?null:clamp(p.area)}; const entries=Object.entries(factors).filter(([k,v])=>v!==null&&w[k]>0);const denominator=entries.reduce((s,[k])=>s+w[k],0);return denominator?Math.round(entries.reduce((s,[k,v])=>s+w[k]*v,0)/denominator):null;}
export function filterListings(rows,{query='',budget=Infinity,bedrooms=0,epc='',status='',favorites=false}={}){return rows.filter(p=>(p.name+' '+p.address).toLowerCase().includes(query.toLowerCase())&&monthlyCost(p)<=budget&&p.bedrooms>=bedrooms&&(!epc||p.epc===epc)&&(!status||p.status===status)&&(!favorites||p.favorite));}
export function validate(p){if(!p.name.trim()||!p.address.trim())throw Error('Name and address are required.');for(const key of ['rent','bedrooms'])if(!Number.isFinite(p[key])||p[key]<0)throw Error('Enter valid non-negative numbers.');if(p.rent<=0||p.area!=null&&p.area<=0||!Number.isInteger(p.bedrooms))throw Error('Rent and area must be positive; bedrooms must be an integer.');for(const key of ['fees','area','utilities','commute','water','electricity','heating','internet','deposit','parking'])if(p[key]!=null&&(!Number.isFinite(p[key])||p[key]<0))throw Error('Optional costs and commute must be non-negative.');if((p.lat==null)!==(p.lon==null)||p.lat!=null&&(!Number.isFinite(p.lat)||!Number.isFinite(p.lon)||Math.abs(p.lat)>90||Math.abs(p.lon)>180))throw Error('Provide a valid latitude and longitude pair, or leave both blank.');if(p.url&&!/^https?:\/\//i.test(p.url))throw Error('Use an http or https listing URL.');if(!statuses.includes(p.status)||!epcs.includes(p.epc))throw Error('Invalid status or EPC.');return p;}
export function saveListing(rows,p){validate(p);return rows.some(r=>r.id===p.id)?rows.map(r=>r.id===p.id?p:r):[...rows,p];}
