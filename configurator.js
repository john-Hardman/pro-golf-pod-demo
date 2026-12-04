import {outdoorModels} from './pod-models.js';
import {finishes,podUses} from './configuration-choices.js';
import {downloadBrief} from './download-brief.js';

const choose = id=>document.getElementById(id);
const viewer = choose('pod-viewer');
const fallback = choose('model-fallback');
const cutaway = choose('configuration-cutaway');
const status = choose('configuration-status');
const link = choose('configuration-link');
const useInput = choose('configuration-use');
const models = new Map(outdoorModels.map(model=>[model.name,model]));
const cacheKey = 'pro-golf-pod-configuration';
const hiddenFinishes = new Set([
  'Removable roof','Interior ceiling','Cutaway side','Cutaway lining','Cutaway impact tiles',
  'Front fascia','Fascia coping','Fascia sign','Front glazing','Entrance frame','Door hardware',
  'Entrance timber','Entrance timber light','Entrance timber dark','Canopy lights','Entrance accent'
]);
const defaultOrbits = {exterior:'19deg 78deg auto',cutaway:'40deg 61deg auto'};
const originalMaterials = new Map();
let fallbackActive = false;
let arActive = false;
let saved = {};

try { saved = JSON.parse(localStorage.getItem(cacheKey)) || {}; } catch {}
const params = new URLSearchParams(location.search);
const incomingShared = params.has('model') || params.has('finish') || params.has('podUse') || params.has('view');
const source = incomingShared ? Object.fromEntries(params) : saved;
const state = {
  model:models.has(source.model?.toUpperCase?.()) ? source.model.toUpperCase() : 'XL',
  finish:finishes.has(source.finish) ? source.finish : 'charcoal',
  podUse:podUses.has(source.podUse) ? source.podUse : 'practice',
  view:source.view === 'cutaway' ? 'cutaway' : 'exterior'
};

function applyAppearance() {
  const cut = state.view === 'cutaway' && !arActive;
  if (!viewer.model) return;
  for (const material of viewer.model.materials) {
    const {name,pbrMetallicRoughness:pbr} = material;
    if (!originalMaterials.has(material)) {
      originalMaterials.set(material,{color:[...pbr.baseColorFactor],mode:material.getAlphaMode()});
    }
    const original = originalMaterials.get(material);
    const hide = cut && hiddenFinishes.has(name);
    const color = ['Metal cladding','Cutaway side','Removable roof'].includes(name) && !arActive
      ? finishes.get(state.finish).color : original.color;
    material.setAlphaMode(hide ? 'BLEND' : original.mode);
    pbr.setBaseColorFactor(hide ? [...color.slice(0,3),0] : color);
  }
}

function refresh() {
  const current = models.get(state.model);
  const slug = current.name.toLowerCase();
  const width = current.width.toFixed(1), length = current.length.toFixed(1);
  const cut = state.view === 'cutaway';
  choose('configuration-size').textContent = length+' × '+width+' m';
  choose('configuration-clear').textContent = current.clear.toFixed(1)+' m';
  document.querySelector('input[name="configuration-model"][value="'+current.name+'"]').checked = true;
  document.querySelector('input[name="configuration-finish"][value="'+state.finish+'"]').checked = true;
  useInput.value = state.podUse;
  cutaway.setAttribute('aria-pressed',String(cut));
  cutaway.textContent = cut ? 'Show exterior' : 'Show cutaway';
  choose('configuration-inside').hidden = !cut;
  const poster = 'pod-renders/pod-'+slug+'-exterior.webp';
  const modelSrc = 'models/'+slug+'.glb';
  if (viewer.getAttribute('src') !== modelSrc) {
    viewer.setAttribute('poster',poster);
    viewer.setAttribute('src',modelSrc);
  }
  fallback.src = cut ? 'pod-renders/pod-'+slug+'.webp' : poster;
  fallback.alt = current.name+(cut ? ' simulator cutaway concept' : ' simulator exterior concept');
  const project = new URLSearchParams({format:'outdoor',model:slug,finish:state.finish,podUse:state.podUse});
  choose('configuration-enquiry').href = 'index.html?'+project+'#brief';
  applyAppearance();
}

function useFallback() {
  fallbackActive = true;
  viewer.hidden = true;
  fallback.hidden = false;
  choose('configuration-reset-view').hidden = true;
  choose('model-caption').hidden = true;
  choose('model-static-note').hidden = false;
  refresh();
}

viewer.addEventListener('load',()=>{
  if (fallbackActive) return;
  applyAppearance();
});
viewer.addEventListener('error',useFallback);
choose('pod-ar').addEventListener('click',()=>{
  arActive = true;
  applyAppearance();
},{capture:true});
viewer.addEventListener('ar-status',event=>{
  if (['not-presenting','failed'].includes(event.detail.status)) {
    arActive = false;
    applyAppearance();
  }
});
function frameModel() {
  viewer.cameraOrbit = defaultOrbits[state.view];
  viewer.fieldOfView = '31deg';
  viewer.jumpCameraToGoal?.();
}

choose('configuration-reset-view').addEventListener('click',frameModel);
cutaway.addEventListener('click',()=>{
  state.view = state.view === 'cutaway' ? 'exterior' : 'cutaway';
  refresh();
  frameModel();
});

function hideOldLink() {
  link.hidden = true;
  choose('configuration-link-label').hidden = true;
  status.textContent = '';
}

for (const input of document.querySelectorAll('input[name="configuration-model"], input[name="configuration-finish"]')) {
  input.addEventListener('change',()=>{
    if (input.name === 'configuration-model') state.model = input.value;
    else state.finish = input.value;
    hideOldLink();
    refresh();
  });
}
useInput.addEventListener('change',()=>{
  state.podUse = useInput.value;
  hideOldLink();
  refresh();
});
cutaway.addEventListener('click',hideOldLink);
choose('configuration-save').addEventListener('click',()=>{
  try {
    localStorage.setItem(cacheKey,JSON.stringify(state));
    status.textContent = 'Project saved on this device.';
  } catch {
    status.textContent = 'This browser couldn’t save the project. Copy the share link or download the brief.';
  }
});
choose('configuration-share').addEventListener('click',async()=>{
  const url = new URL('configure.html',location.href);
  url.search = new URLSearchParams(state);
  const shared = url.href;
  try {
    await navigator.clipboard.writeText(shared);
    status.textContent = 'Configuration link copied.';
  } catch {
    status.textContent = 'Copy the configuration link below.';
  }
  link.value = shared;
  link.hidden = false;
  choose('configuration-link-label').hidden = false;
});
choose('configuration-download').addEventListener('click',()=>{
  const selected = models.get(state.model);
  downloadBrief({
    title:'Pod configuration',
    details:[
      ['Model',selected.name],
      ['External footprint',selected.length.toFixed(1)+' × '+selected.width.toFixed(1)+' m'],
      ['Target clear width',selected.clear.toFixed(1)+' m'],
      ['Cladding finish',finishes.get(state.finish).label],
      ['Intended use',podUses.get(state.podUse)]
    ],
    image:fallback.getAttribute('src'),
    followUp:'Check the fit, delivery route and specification. Confirm the cladding finish with your project team.'
  },'Pro-Golf-Pod-Configuration.pdf',status);
});
viewer.setAttribute('camera-orbit',defaultOrbits[state.view]);
refresh();
import('./vendor/model-viewer-4.4.0.js').catch(useFallback);
