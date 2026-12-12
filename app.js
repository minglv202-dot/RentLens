import {translate} from './i18n.js?v=030';
import {sources, leads, checked} from './resources.js?v=030';
import {statuses, epcs, initialWeights, monthlyCost, score, saveListing} from './model.js?v=030';
import {asPublicLead, filterCatalog, hasPartialCost, propertyTypes, restoreSaved, typeOf} from './catalog.js?v=030';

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
const formatFee = value => value == null ? unknown() : euro(value);
const formatCost = item => euro(monthlyCost(item)) + (item.starting ? ' ' + t('and up') : '')
  + (hasPartialCost(item) ? ' · ' + t('Costs to verify') : '');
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

function visibleRows() {
  const items = filterCatalog(rows(), {
    query: $('query').value, budget: budget(), type: $('type').value,
    bedrooms: parseInt($('bedrooms').value, 10) || 0, favorites: $('favorites').checked
  }, item => [nameOf(item), addressOf(item), t(typeOf(item))].join(' '));
  if (sortByScore) items.sort((a, b) => (matchScore(b) ?? -1) - (matchScore(a) ?? -1));
  return items;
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
    <span class="tag">${esc(sourceOf(item))}</span>
    <p class="price">${esc(formatRent(item))} <small class="fine">${display('/ month')}</small></p>
    <p class="fine">${display('Known monthly cost')} · ${esc(formatCost(item))}</p>
    <p class="fine">${display(typeOf(item))} · ${esc(formatArea(item))}${item.bedrooms ? ' · ' + item.bedrooms + ' ' + display('bed') : ''}</p>
    ${sortByScore ? `<p class="fine">${display('Match')} · ${matchScore(item) ?? '—'}</p>` : ''}
    <div class="actions">
      <button data-action="compare" data-id="${esc(item.id)}" aria-pressed="${compared}">${display(compared ? '✓ Selected' : 'Add to compare')}</button>
      <button data-action="details" data-id="${esc(item.id)}">${display('View details')}</button>
    </div>
  </article>`;
}
function render() {
  const items = visibleRows();
  $('count').textContent = t('listingCount').replace('{n}', items.length);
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
  if (!$('dialog').open) $('dialog').showModal();
}
function facts(item) {
  return [
    ['Rent', formatRent(item)], ['Monthly fees', formatFee(item.fees)], ['Utilities', formatFee(item.utilities)],
    ['Known monthly cost', formatCost(item)], ['Property type', t(typeOf(item))], ['Bedrooms', item.bedrooms ?? unknown()],
    ['Area', formatArea(item)], ['EPC', t(item.epc || 'Unknown')],
    ['Commute', item.commute == null ? unknown() : item.commute + ' ' + t('min')], ['Source', sourceOf(item)]
  ];
}
function details(item) {
  const localFields = item.public ? [] : [['Progress', t(item.status || 'Saved')], ['Viewing date / time', item.viewing?.replace('T', ' ') || '—'], ['Notes', item.notes || '—']];
  const definitions = [...facts(item), ...localFields].map(([key, value]) => `<dt>${display(key)}</dt><dd>${esc(value)}</dd>`).join('');
  showDialog(nameOf(item), `<p class="fine">${esc(addressOf(item))}</p><dl class="detail-grid">${definitions}</dl>
    ${item.public ? `<p class="fine">${display(item.note)} · ${display('Source checked')} ${checked}</p>` : ''}
    <div class="actions">${originalLink(item.url)}
    ${item.public ? '' : `<button data-action="edit" data-id="${esc(item.id)}">${display('Edit')}</button>
      <button data-action="delete" data-id="${esc(item.id)}">${display('Delete')}</button>`}
    </div>`);
}

function comparison() {
  const items = rows().filter(item => selected.has(item.id));
  if (items.length < 2) return;
  const columns = items.map(facts);
  const body = columns[0].map(([key], index) => `<tr><th scope="row">${display(key)}</th>${
    columns.map(col => `<td>${esc(col[index][1])}</td>`).join('')}</tr>`).join('');
  showDialog(t('Compare listings'), `<div class="table-wrap" tabindex="0"><table>
    <thead><tr><th scope="col">${display('Metric')}</th>${items.map(item => `<th scope="col">${esc(nameOf(item))}</th>`).join('')}</tr></thead>
    <tbody>${body}</tbody></table></div><p class="fine">${display('budgetNote')}</p>`);
}

const fields = [
  ['name', 'Listing name', 'text', true], ['address', 'Address / area', 'text', true],
  ['type', 'Property type', 'select', false, propertyTypes],
  ['rent', 'Rent (€)', 'number', true], ['fees', 'Monthly fees (€; optional)', 'number'],
  ['utilities', 'Utilities (€; optional)', 'number'], ['area', 'Area (m²; optional)', 'number'],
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
    <p id="formError" class="error" role="alert"></p>
    <button class="primary" type="submit">${display('Save listing')}</button></form>`);
  $('listingForm').onsubmit = event => {
    event.preventDefault();
    const form = Object.fromEntries(new FormData(event.currentTarget));
    for (const [key,,type] of fields) if (type === 'number') form[key] = form[key] === '' ? null : Number(form[key]);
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
for (const id of ['query','budget','type','bedrooms','favorites']) $(id).addEventListener('input', render);
localizedControls();
render();
