import {complete,keys} from './costs.js';
import {reports, stale, reportURL} from './availability.js?v=040';
let counts = new Map();
let inventoryFailed = false;
let feedbackFailed = false;
const local = (zh, en) => lang === 'zh' ? zh : en;
function availability(item) {
  if (!item.public) return '';
  const count = counts.get(item.id) || 0;
  const date = item.checked || checked;
  const label = item.flag==='option' ? local('预订中','Under option') : item.flag==='redirect' ? local('原链接失效，待核实','Link redirected, verify') : count >= 3 ? local('可能已租出','Possibly rented') :
    count || stale(date) ? local('待核实','Verify availability') : '';
  return '<p class="fine">' + esc(date) + ' · ' + local('查阅来源','Source checked') +
    (item.rentChecked ? '<br>'+local('租金核对 ','Rent checked ')+esc(item.rentChecked) : '') +
    (label ? ' · <strong>' + label + '</strong>' : '') +
    (count ? ' (' + count + local(' 人反馈',' reports') + ')' : '') + '</p>';
}
import {translate} from './i18n.js?v=070';
import {sources, checked} from './resources.js?v=051';
const leads=[];
import {statuses, epcs, initialWeights, monthlyCost, score, saveListing} from './model.js?v=050';
import {asPublicLead, filterCatalog, propertyTypes, restoreSaved, typeOf} from './catalog.js?v=050';

const $ = id => document.getElementById(id);
const listingKey = 'rentlens-v01';
const favoriteKey = 'rentlens-public-favorites';
const languageKey = 'rentlens-language';
const preferenceKey = 'rentlens-preferences';
const esc = value => String(value ?? '').replace(/[&<>"']/g, char => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
})[char]);

function read(key, fallback) {
  try { return JSON.parse(localStorage.getItem(key)) ?? fallback; }
  catch { return fallback; }
}
function persist(key, value) {
  try { localStorage.setItem(key, JSON.stringify(value)); }
  catch {
    $('storageNotice').hidden = false;
    $('storageNotice').textContent = t('Browser storage unavailable. Export data to keep a copy.');
  }
}
function getLanguage() {
  try {
    const saved = localStorage.getItem(languageKey);
    if (saved === 'en' || saved === 'zh') return saved;
  } catch {}
  return navigator.language.startsWith('zh') ? 'zh' : 'en';
}

let lang = getLanguage();
let personal = restoreSaved(read(listingKey, []));
const savedFavorites = read(favoriteKey, []);
const publicFavorites = new Set(Array.isArray(savedFavorites) ? savedFavorites : []);
const savedPreferences = read(preferenceKey, {});
let weights = {...initialWeights, ...savedPreferences.weights};
let sortByScore = savedPreferences.sortByScore === true;
const selected = new Set();
let map;
const t = key => translate(lang, key);
const nameOf = item => item.id.startsWith('demo-') ? t(item.name) : item.name;
const addressOf = item => item.id.startsWith('demo-') ? t(item.address) : item.address;
const display = key => esc(t(key));
const euro = n => new Intl.NumberFormat(lang === 'zh' ? 'zh-CN' : 'en-IE', {
  style: 'currency', currency: 'EUR', minimumFractionDigits: 0, maximumFractionDigits: 2
}).format(n);
const unknown = () => t('Unknown');
const sourceOf = item => item.public ? item.provider : t(item.id.startsWith('demo-') ? 'Demo listing' : 'Personal listing');
const rows = () => [...personal, ...leads.map(lead => asPublicLead(lead, publicFavorites))];
const budget = () => Number($('budget').value) > 0 ? Number($('budget').value) : Infinity;
const matchScore = item => score(item, weights, Number.isFinite(budget()) ? budget() : 1400);
const formatArea = item => item.area == null ? unknown() : item.area + ' m²';
const formatRent = item => euro(item.rent) + (item.starting ? ' ' + t('and up') : '');
const pending = () => local('待与房东确认','Confirm with landlord');
const money = v => v == null ? pending() : euro(v);
const formatCost = p => complete(p) ? euro(monthlyCost(p)) + ((p.advance || p.includedAdvance) ? local('（含预付）',' incl. advance') : '') : pending();
const base = p => p.bundle ? local('打包价，未拆分','Bundled, no breakdown') : formatRent(p);
const perks = {
  bath:['独立卫浴','Private bathroom','M3 13h18l-2 6H5z M6 13V5a3 3 0 0 1 6 0 M10 6h4 M7 19v2 M17 19v2'],
  hot:['热水','Hot water','M12 3Q5 12 5 15a7 7 0 0 0 14 0Q19 12 12 3 M9 15q0 3 3 3'],
  terrace:['露台','Terrace','M2 10h20L12 3z M12 10v11 M5 15h14 M7 15v6 M17 15v6'],
  balcony:['阳台','Balcony','M5 13V3h14v10 M2 13h20 M3 20h18 M5 13v7 M12 13v7 M19 13v7'],
  furnished:['带家具','Furnished','M3 11v9 M21 11v9 M3 17h18 M5 11V6h14v5 M3 14h18'],
  kitchen:['共用厨房','Shared kitchen','M5 3v6h6V3 M8 3v18 M18 3q-5 5-4 10h4V3v18'],
  shared:['共用卫浴','Shared bathroom','M4 20V6q5-7 10 0 M10 9l4-3 4 3z M11 13v2 M17 13v2 M14 17v2'],
  garage:['车库','Garage','M2 10l10-7 10 7 M4 10v11h16V10z M8 14h8 M8 17h8'],
  lift:['电梯','Lift','M4 2h16v20H4z M8 9l4-4 4 4 M8 15l4 4 4-4'],
  wifi:['含网络','Internet included','M2 8q10-9 20 0 M5 12q7-6 14 0 M9 16q3-3 6 0 M12 20v.2']
};
function highlights(p) {
  const list = [...(p.features||[])];
  if (['r','f'].includes(p.bills?.[2])) list.push('wifi');
  return list.filter(k=>Object.hasOwn(perks,k)).map(k=>perks[k]);
}
function icons(p) {
  const list=highlights(p);
  return list.length ? '<div class="perks">'+list.map(([zh,en,path])=>`<span><svg aria-hidden="true" viewBox="0 0 24 24"><path d="${path}"/></svg>${local(zh,en)}</span>`).join('')+'</div>' : '';
}
function bill(p,k,i) {
  if(p.advanceKeys?.includes(k)) return local('含在预付款中，按用量结算','Included in advance, metered');
  if(p.utilities!=null) return local('见合计','See combined amount');
  if(p[k]!=null) return euro(p[k]);
  return ({r:local('已含在租金中','Included in rent'),f:local('已含在附费中','Included in charges'),s:local('另付，金额待确认','Separate, amount pending')})[p.bills?.[i]] || pending();
}
function costBox(p) {
  const line=(key,val)=>`<div><span>${display(key)}</span><b>${esc(val)}</b></div>`;
  return '<div class="costbox">'+line('Monthly cost',formatCost(p))+
    (complete(p)?'':line('Known subtotal',euro(monthlyCost(p))+(p.starting?' +':'')))+
    line('Deposit',money(p.deposit))+'</div>';
}
const safeLink = url => /^https?:\/\//i.test(url ?? '');
const options = (values, current) => values.map(value =>
  `<option value="${esc(value)}" ${value === current ? 'selected' : ''}>${display(value || 'Any')}</option>`
).join('');
const originalLink = (url, label = 'Open original ↗') => safeLink(url)
  ? `<a class="link-button" href="${esc(url)}" target="_blank" rel="noopener noreferrer">${display(label)}</a>` : '';

function localizedControls() {
  document.documentElement.lang = lang === 'zh' ? 'zh-CN' : 'en';
  document.title = 'RentLens · ' + t('Leuven rentals');
  document.querySelectorAll('[data-t]').forEach(node => { node.textContent = t(node.dataset.t); });
  $('language').textContent = lang === 'zh' ? 'EN' : '中文';
  $('closeDialog').setAttribute('aria-label', t('Close'));
  $('query').placeholder = t('Name or area');
  $('budget').placeholder = t('Any');
  $('type').innerHTML = options(['', ...propertyTypes], $('type').value);
  $('bedrooms').innerHTML = options(['', '1+', '2+', '3+'], $('bedrooms').value);
  $('sourceList').innerHTML = sources.map(source => `<article>
    <h3><a href="${esc(source.url)}" target="_blank" rel="noopener noreferrer">${esc(source.name)} ↗</a></h3>
    <p class="fine">${display(source.description)}</p>
  </article>`).join('');
}

function filterLabel() {
  const count = ['type','bedrooms','provider'].filter(id=>$(id).value).length;
  const open = $('toggleFilters').getAttribute('aria-expanded')==='true';
  $('toggleFilters').textContent = (open ? local('收起','Less') : local('筛选','Filters')) + (count ? ' · '+count : '');
}
$('toggleFilters').onclick = () => {
  const button=$('toggleFilters');
  const open = button.getAttribute('aria-expanded')!=='true';
  button.setAttribute('aria-expanded',String(open));
  document.querySelector('.filter-panel').classList.toggle('expanded',open);
  filterLabel();
};

function visibleRows() {
  const items = filterCatalog(rows().filter(p=>!$('provider').value || p.provider?.includes($('provider').value)), {
    query: $('query').value, budget: budget(), type: $('type').value,
    bedrooms: parseInt($('bedrooms').value, 10) || 0, favorites: $('favorites').checked
  }, item => [nameOf(item), addressOf(item), t(typeOf(item))].join(' '));
  if (sortByScore) items.sort((a, b) => (matchScore(b) ?? -1) - (matchScore(a) ?? -1));
  return items.sort((a,b) => Number(!!a.flag || counts.get(a.id)>=3) - Number(!!b.flag || counts.get(b.id)>=3));
}

function card(item) {
  const compared = selected.has(item.id);
  const favoriteLabel = t(item.favorite ? 'Remove favorite' : 'Add favorite');
  return `<article class="card">
    <div class="card-top">
      <div><h2>${esc(nameOf(item))}</h2><p class="fine">${esc(addressOf(item))}</p></div>
      <button class="icon-button" data-action="favorite" data-id="${esc(item.id)}" aria-pressed="${item.favorite}"
        title="${esc(favoriteLabel)}" aria-label="${esc(favoriteLabel + ' · ' + nameOf(item))}">${item.favorite ? '★' : '☆'}</button>
    </div>
    <span class="tag">${esc(sourceOf(item))}</span>${availability(item)}
    <p class="price"><small class="fine">${item.bundle ? local('打包月租','Bundled') : item.provider==='Zimmo' && !item.bills ? local('挂牌租金','Listed rent') : local('月租','Rent')}</small> ${esc(formatRent(item))} <small class="fine">${display('/ month')}</small></p>
    ${costBox(item)}
    ${icons(item)}
    <p class="fine">${display(typeOf(item))} · ${esc(formatArea(item))}${item.bedrooms ? ' · ' + item.bedrooms + ' ' + display('bed') : ''}</p>
    ${sortByScore ? `<p class="fine">${display('Match')} · ${matchScore(item) ?? '—'}</p>` : ''}
    <div class="actions">
      <button data-action="compare" data-id="${esc(item.id)}" aria-pressed="${compared}">${display(compared ? '✓ Selected' : 'Add to compare')}</button>
      <button data-action="details" data-id="${esc(item.id)}">${display('View details')}</button>
    </div>
  </article>`;
}
function render() {
  filterLabel();
  const items = visibleRows();
  $('count').textContent = t('listingCount').replace('{n}', items.length)
    + (inventoryFailed ? local(' · 扩展房源加载失败',' · Extra listings unavailable') : '')
    + (feedbackFailed ? local(' · 反馈暂不可用',' · Reports unavailable') : '');
  $('results').innerHTML = items.length ? `<div class="cards">${items.map(card).join('')}</div>`
    : `<p class="empty">${display('No matching listings. Adjust filters or add a home.')}</p>`;
  $('compareBar').hidden = selected.size === 0;
  document.body.classList.toggle('has-selection', selected.size > 0);
  $('compareCount').textContent = t('selectedCount').replace('{n}', selected.size);
  $('compareHint').textContent = selected.size < 2 ? t('Pick one more listing') : '';
  $('openCompare').disabled = selected.size < 2;
}

function showDialog(title, body) {
  $('tools').open = false;
  $('dialogTitle').textContent = title;
  $('dialogContent').innerHTML = body;
  $('dialogContent').scrollTop=0;
  if (!$('dialog').open) $('dialog').showModal();
}
function facts(item) {
  return [
    ['Rent', base(item)],['Bundled rent',item.bundle?formatRent(item):'—'], [local('已含预付款（不另加）','Advance already included'),item.includedAdvance ? euro(item.includedAdvance):'—'],
    ['Monthly charges', money(item.fees)+(item.advance?local('（预付）',' (advance)'):'')],
    ...keys.map((k,i)=>[k,bill(item,k,i)]),
    ['Combined utilities',item.utilities==null?'—':euro(item.utilities)],
    [local('可选车位（视空位）','Optional parking if available'),item.optionalParking?euro(item.optionalParking)+t('/ month'):'—'],
    ['Mandatory parking',item.parking==null?'—':euro(item.parking)],
    ['Known subtotal',euro(monthlyCost(item))+(item.starting?' +':'')],
    ['Monthly cost',formatCost(item)],['Deposit',money(item.deposit)],
    ['Highlights',highlights(item).map(([z,e])=>local(z,e)).join(' · ')||'—'],
    ['Terms',item.info?local(...item.info):'—'], ['Property type', t(typeOf(item))], ['Bedrooms', item.bedrooms ?? unknown()],
    ['Area', formatArea(item)], ['EPC', t(item.epc || 'Unknown')],
    ['Commute', item.commute == null ? unknown() : item.commute + ' ' + t('min')], ['Source', sourceOf(item)]
  ];
}
function details(item) {
  const localFields = item.public ? [] : [['Progress', t(item.status || 'Saved')], ['Viewing date / time', item.viewing?.replace('T', ' ') || '—'], ['Notes', item.notes || '—']];
  const definitions = [...facts(item), ...localFields].filter(([,v])=>v!=='—').map(([key, value]) => `<dt>${display(key)}</dt><dd>${esc(value)}</dd>`).join('');
  showDialog(nameOf(item), `<p class="fine">${esc(addressOf(item))}</p>${icons(item)}<dl class="detail-grid">${definitions}</dl>
    ${item.public ? `<p class="fine">${!item.note ? local('挂牌价格，费用与空房情况请向出租方确认。','Advertised rent. Confirm costs and availability with the provider.') : display(item.note)}</p>
    ${availability(item)}
    <a target="_blank" rel="noopener noreferrer" href="${esc(reportURL(item.id))}">${local('反馈已不可租 ↗','Report unavailable ↗')}</a>
    <p class="fine">${local('需登录 GitHub，反馈和用户名公开。请保留标题，勿填个人信息。近 14 天内 3 个不同账号反馈后标记为可能已租出。','Requires GitHub. Username and report are public. Keep the title and omit personal details. Three distinct accounts in 14 days flag a possible rental.')}</p>` : ''}
    <div class="actions">${originalLink(item.url)}
    ${item.public ? '' : `<button data-action="edit" data-id="${esc(item.id)}">${display('Edit')}</button>
      <button data-action="delete" data-id="${esc(item.id)}">${display('Delete')}</button>`}
    </div>`);
}

function comparison() {
  const items = rows().filter(item => selected.has(item.id));
  if (items.length < 2) return;
  const columns = items.map(facts);
  const body = columns[0].map(([key], index) => columns.every(col=>col[index][1]==='—') ? '' : `<tr><th scope="row">${display(key)}</th>${
    columns.map(col => `<td>${esc(col[index][1])}</td>`).join('')}</tr>`).join('');
  showDialog(t('Compare listings'), `<p class="fine swipe">${display('swipe')}</p><div class="table-wrap" tabindex="0"><table>
    <thead><tr><th scope="col">${display('Metric')}</th>${items.map(item => `<th scope="col">${esc(nameOf(item))}</th>`).join('')}</tr></thead>
    <tbody>${body}</tbody></table></div><p class="fine">${display('budgetNote')}</p>`);
}

const fields = [
  ['name', 'Listing name', 'text', true], ['address', 'Address / area', 'text', true],
  ['type', 'Property type', 'select', false, propertyTypes],
  ['rent', 'Rent (€)', 'number', true], ['fees', 'Monthly fees (€; optional)', 'number'],
  ...keys.map(k=>[k,k,'number']),
  ['deposit','Deposit','number'], ['parking','Mandatory parking','number'],
  ['utilities','Combined utilities','number'], ['area', 'Area (m²; optional)', 'number'],
  ['bedrooms', 'Bedrooms', 'number', true], ['epc', 'EPC', 'select', false, epcs],
  ['commute', 'Commute minutes (optional)', 'number'],
  ['status', 'Progress', 'select', false, statuses], ['viewing', 'Viewing date / time', 'datetime-local'],
  ['lat', 'Latitude (optional)', 'number'], ['lon', 'Longitude (optional)', 'number'],
  ['url', 'Source URL (optional)', 'url'], ['notes', 'Notes', 'textarea']
];
function editor(item = null) {
  const data = item ?? {type: 'Unknown', bedrooms: 1, epc: 'Unknown', status: 'Saved'};
  function field([key, label, type, required, values]) {
    const value = key === 'type' && item ? typeOf(item) : data[key];
    let input;
    if (type === 'select') input = `<select name="${key}">${options(values, value)}</select>`;
    else if (type === 'textarea') input = `<textarea name="${key}" rows="3">${esc(value)}</textarea>`;
    else input = `<input name="${key}" type="${type}" value="${esc(value)}"
      ${required ? 'required' : ''} ${type === 'number' ? 'step="any"' : ''}>`;
    return `<label class="${['address','url','notes'].includes(key) ? 'full' : ''}">${display(label)}${input}</label>`;
  }
  showDialog(t(item ? 'Edit listing' : 'Add listing'), `<form id="listingForm">
    <div class="form-grid">${fields.map(field).join('')}</div>
    <p class="fine">${local('费用单位为欧元。水电网暖可分项填写或只填合计。已包含填 0，未知留空。押金不计入月支出。','Amounts in EUR. Enter itemized utilities or their combined amount. Use 0 for included, blank for unknown. Deposit is separate.')}</p>
    <p id="formError"  class="error" role="alert"></p>
    <button class="primary" type="submit">${display('Save listing')}</button></form>`);
  $('listingForm').onsubmit = event => {
    event.preventDefault();
    const form = Object.fromEntries(new FormData(event.currentTarget));
    for (const [key,,type] of fields) if (type === 'number') form[key] = form[key] === '' ? null : Number(form[key]);
    if(form.utilities!=null && keys.some(k=>form[k]!=null)) {
      $('formError').textContent=local('请在分项与合计中选择一种填法。','Use either individual utilities or a combined amount.'); return;
    }
    form.name = form.name.trim();
    form.address = form.address.trim();
    const updated = {...item, ...form, id: item?.id ?? crypto.randomUUID(), favorite: item?.favorite ?? false};
    try {
      personal = saveListing(personal, updated);
      persist(listingKey, personal);
      $('dialog').close();
      render();
    } catch (error) {
      $('formError').textContent = t(error.message);
    }
  };
}

function preferences() {
  const labels = {price:'Price', location:'Commute', energy:'Energy efficiency', space:'Living space'};
  showDialog(t('Scoring settings'), `<p class="fine">${display('Scores are preference-based, not market valuations. Unknown EPC or commute factors are excluded; missing utilities are not estimated.')}</p>
    <label class="check"><input id="sortByScore" type="checkbox" ${sortByScore ? 'checked' : ''}>${display('Sort by match')}</label>
    <div class="form-grid">${Object.entries(labels).map(([key, label]) => `<label>${display(label)}
      <input type="range" min="0" max="100" step="5" data-weight="${key}" value="${weights[key]}">
      <output>${weights[key]}</output></label>`).join('')}</div>
    <button id="resetWeights">${display('Reset weights')}</button>`);
  function save() { persist(preferenceKey, {weights, sortByScore}); render(); }
  $('sortByScore').onchange = event => { sortByScore = event.target.checked; save(); };
  $('dialogContent').querySelectorAll('[data-weight]').forEach(input => {
    input.oninput = () => { weights[input.dataset.weight] = Number(input.value); input.nextElementSibling.value = input.value; save(); };
  });
  $('resetWeights').onclick = () => { weights = {...initialWeights}; save(); preferences(); };
}

function showMap() {
  const items = visibleRows();
  showDialog(t('Map'), `<p class="fine">${display('mapNote')}</p><div id="mapCanvas" ${window.L ? '' : 'hidden'}></div>
    <div class="map-links">${items.map(item => `<a href="https://www.openstreetmap.org/search?query=${encodeURIComponent(item.address)}" target="_blank" rel="noopener noreferrer">${esc(nameOf(item))} · ${esc(addressOf(item))} ↗</a>`).join('')}</div>`);
  if (!window.L) return;
  map = window.L.map('mapCanvas').setView([50.879,4.7], 13);
  window.L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {maxZoom:19, attribution:'© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'}).addTo(map);
  const pins = items.filter(item => Number.isFinite(item.lat) && Number.isFinite(item.lon));
  for (const item of pins) window.L.marker([item.lat,item.lon]).addTo(map).bindPopup(esc(nameOf(item)));
  if (pins.length) map.fitBounds(pins.map(item => [item.lat,item.lon]), {padding:[25,25],maxZoom:15});
}
function exportData() {
  const data = {listings: personal, publicFavorites: [...publicFavorites], preferences: {weights, sortByScore}};
  const url = URL.createObjectURL(new Blob([JSON.stringify(data,null,2)], {type:'application/json'}));
  const link = document.createElement('a');
  link.href = url;
  link.download = 'rentlens-saved-data.json';
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  $('tools').open = false;
}

function itemAction(event) {
  const button = event.target.closest('button[data-action]');
  if (!button) return;
  const item = rows().find(row => row.id === button.dataset.id);
  if (!item) return;
  switch (button.dataset.action) {
    case 'favorite':
      if (item.public) {
        if (item.favorite) publicFavorites.delete(item.id);
        else publicFavorites.add(item.id);
        persist(favoriteKey, [...publicFavorites]);
      } else {
        item.favorite = !item.favorite;
        persist(listingKey, personal);
      }
      break;
    case 'compare':
      if (selected.has(item.id)) selected.delete(item.id);
      else selected.add(item.id);
      break;
    case 'details': details(item); return;
    case 'edit': if (!item.public) editor(item); return;
    case 'delete':
      if (item.public || !confirm(t('Delete this listing?'))) return;
      personal = personal.filter(row => row.id !== item.id);
      selected.delete(item.id);
      persist(listingKey, personal);
      $('dialog').close();
      break;
  }
  render();
  const next = [...$('results').querySelectorAll('button[data-action]')]
    .find(el => el.dataset.id === item.id && el.dataset.action === button.dataset.action);
  next?.focus({preventScroll:true});
}

$('results').onclick = itemAction;
$('dialogContent').onclick = itemAction;
const modal=$('dialog');
function outside(event) {
  const box=modal.getBoundingClientRect();
  return event.target===modal && (event.clientX<box.left || event.clientX>box.right ||
    event.clientY<box.top || event.clientY>box.bottom);
}
let beganOutside=false;
modal.addEventListener('pointerdown', event=>{beganOutside=outside(event);});
modal.addEventListener('click', event=>{
  if(beganOutside && outside(event) && !$('listingForm')) modal.close();
  beganOutside=false;
});
$('closeDialog').onclick = () => $('dialog').close();
$('dialog').addEventListener('close', () => { if (map) { map.remove(); map = undefined; } });
$('language').onclick = () => {
  lang = lang === 'zh' ? 'en' : 'zh';
  try { localStorage.setItem(languageKey, lang); } catch {}
  localizedControls();
  render();
};
$('add').onclick = () => editor();
$('mapButton').onclick = showMap;
$('preferences').onclick = preferences;
$('export').onclick = exportData;
$('openCompare').onclick = comparison;
$('clearCompare').onclick = () => { selected.clear(); render(); };
for (const id of ['query','budget','type','bedrooms','favorites','provider']) $(id).addEventListener('input', render);
localizedControls();
render();

// Scheduled bot commits can precede the Pages build. Prefer main and retain the bundled snapshot.
async function readCatalog(file) {
  const sources = location.hostname === 'minglv202-dot.github.io'
    ? ['https://raw.githubusercontent.com/minglv202-dot/RentLens/main/', './'] : ['./'];
  for (const root of sources) {
    try {
      const response = await fetch(root+file,{cache:'no-cache',signal:AbortSignal.timeout(7000)});
      if (!response.ok) continue;
      const data=await response.json();
      if (Array.isArray(data) && data.length && data.every(row=>row && typeof row.id==='string' && Number.isFinite(row.rent))) return data;
    } catch { /* try the bundled snapshot */ }
  }
  throw Error('Catalog unavailable');
}
readCatalog('residences.json').then(data=>{
  leads.push(...data);
}).catch(()=>{ inventoryFailed=true; }).finally(render);
readCatalog('inventory.json').then(data => {
  leads.unshift(...data.map(row => ({type:'Apartment', provider:'Zimmo', starting:false, fees:null,...row})));
}).catch(() => { inventoryFailed = true; }).finally(render);

async function refreshReports() {
  const issues = [];
  try {
    for (let page=1; page<=10; page++) {
      const response = await fetch('https://api.github.com/repos/minglv202-dot/RentLens/issues?state=open&per_page=100&sort=created&direction=desc&page=' + page, {referrerPolicy:'no-referrer'});
      if (!response.ok) throw Error();
      const batch = await response.json();
      issues.push(...batch);
      if (batch.length < 100 || stale(batch.at(-1).created_at)) break;
      if (page === 10) throw Error();
    }
    counts = reports(issues);
    feedbackFailed = false;
  } catch { feedbackFailed = true; }
  render();
}
refreshReports();

// One counter request per published page load. Never send filter or listing data.
if (location.hostname==='minglv202-dot.github.io') {
  const hits=$('hits');
  hits.onload=()=>{hits.hidden=false;};
  hits.onerror=()=>{$('hitsError').hidden=false;};
  hits.referrerPolicy='no-referrer';
  hits.src='https://hits.sh/minglv202-dot.github.io/RentLens.svg?view=today-total&label=PV&color=245745';
} else {
  document.querySelector('.traffic').hidden=true;
}
