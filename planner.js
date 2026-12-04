import {outdoorModels, findFittingShells} from './pod-models.js';
import {downloadBrief} from './download-brief.js';

const form = document.querySelector('#planner-form');
const workspace = document.querySelector('#planner-workspace');
const modelOptions = document.querySelector('#planner-model-options');
const bayOptions = document.querySelector('#planner-bay-options');
const panels = [...form.querySelectorAll('[data-step]')];
const steps = [...workspace.querySelectorAll('[data-step-button]')];
const nextButton = form.querySelector('[data-step-next]');
const backButton = form.querySelector('[data-step-back]');
const previewModel = workspace.querySelector('[data-preview-model]');
const previewSpec = workspace.querySelector('[data-preview-spec]');
const previewImage = workspace.querySelector('[data-preview-image]');
const previewCaption = workspace.querySelector('[data-preview-caption]');
const previewLink = workspace.querySelector('[data-preview-link]');
const previewFit = workspace.querySelector('[data-preview-fit]');
const review = form.querySelector('[data-planner-review]');
const summary = form.querySelector('#planner-summary');
const status = workspace.querySelector('#planner-status');
const clearButton = workspace.querySelector('[data-clear-plan]');
const dimensions = ['length', 'width', 'height'];
const stepsInOrder = panels.map(panel => panel.dataset.step);
const key = 'podhouse-project-plan';
let activeStep = 0;
let currentSummary = [];

const field = name => form.elements.namedItem(name);

function validNumber(name) {
  const input = field(name);
  return input.validity.valid && Number.isFinite(input.valueAsNumber) ? input.valueAsNumber : null;
}

function changeStep(index) {
  activeStep = index;
  panels.forEach((panel, i) => { panel.hidden = i !== index; });
  steps.forEach((step, i) => {
    if (i === index) step.setAttribute('aria-current', 'step');
    else step.removeAttribute('aria-current');
  });
  backButton.hidden = index === 0;
  nextButton.hidden = index === steps.length - 1;
  nextButton.textContent = index === 0 ? 'Continue to site' : 'Review your brief';
  panels[index].querySelector('h2').focus();
}

function validatePanel() {
  const invalid = [...panels[activeStep].querySelectorAll('input, select')].find(input => !input.validity.valid);
  return !invalid || invalid.reportValidity();
}

function setPreview({name, spec, src, alt, caption, link, linkText, width, height}) {
  previewModel.textContent = name;
  previewSpec.textContent = spec;
  if (previewImage.getAttribute('src') !== src) {
    previewImage.width = width;
    previewImage.height = height;
    previewImage.alt = alt;
    previewImage.src = src;
  }
  previewCaption.textContent = caption;
  previewLink.href = link;
  previewLink.textContent = linkText;
}

function update() {
  const format = field('format').value;
  const outdoor = format === 'outdoor';
  const modelName = field('model').value;
  const model = outdoorModels.find(item => item.name === modelName);
  const bays = validNumber('bays');
  const length = validNumber('length');
  const width = validNumber('width');
  const height = validNumber('height');
  const venue = field('venue');
  const power = field('power').value;
  const uses = [...form.querySelectorAll('[name="use"]:checked')].map(input => input.value);

  modelOptions.hidden = !outdoor;
  modelOptions.disabled = !outdoor;
  bayOptions.hidden = outdoor;
  field('bays').disabled = outdoor;

  if (!outdoor) {
    setPreview({name:'Indoor multi-sim', spec:bays ? `${bays} ${bays === 1 ? 'bay' : 'bays'}` : 'Bay count to confirm', src:'eight-bay-render.webp', alt:'Concept cutaway of an eight-bay indoor venue', caption:'Eight-bay cutaway', link:'multi-sim.html#eight-bay',linkText:'Explore the eight-bay arrangement',width:1560,height:1180});
  } else if (model) {
    setPreview({name:`Outdoor pod ${model.name}`, spec:`${model.length.toFixed(1)} × ${model.width.toFixed(1)} m`, src:`pod-renders/pod-${model.name.toLowerCase()}-exterior.webp`, alt:`${model.name} pod exterior concept`, caption:`Standard ${model.name} exterior`, link:'outdoor-pods.html#pod-layouts', linkText:'Explore pod cutaways and floor plans',width:1060,height:740});
  } else {
    setPreview({name:'Bespoke outdoor pod',spec:'Size to agree',src:'hero.webp',alt:'Example Pro Golf Pod outdoor pod exterior',caption:'Example exterior · Bespoke design to be agreed',link:'bespoke-golf-simulator-pods.html',linkText:'Explore bespoke sizing',width:1672,height:941});
  }

  let fit = outdoor ? 'Add length and width to see which standard shells fit on paper.' : 'Add the room length and width to record its gross floor area.';
  if (length && width) {
    if (outdoor) {
      const fits = findFittingShells(length,width);
      fit = fits.length
        ? `Standard shells that fit on paper: ${fits.map(item => item.name + (item.rotated ? ' (turned 90°)' : '')).join(', ')}.`
        : 'None of the standard shell footprints fit within those dimensions. A bespoke option is worth discussing.';
    } else {
      fit = `The entered room measures ${(length*width).toFixed(1)} m². A site review is needed to check bay count, circulation and obstructions.`;
    }
  }
  if (previewFit.textContent !== fit) previewFit.textContent = fit;

  const measurements = [];
  for (const [label,value] of [['Length',length],['Width',width],['Height',height]]) {
    if (value) measurements.push(`${label} ${value.toFixed(2)} m`);
  }
  currentSummary = [
    ['Format', outdoor ? 'Outdoor simulator pod' : 'Indoor multi-sim'],
    [outdoor ? 'Model' : 'Target number of bays', outdoor ? modelName : String(bays || 'To confirm')],
    ['Venue', venue.value ? venue.selectedOptions[0].textContent : 'To confirm'],
    ['Available space', measurements.join(' · ') || 'To measure'],
    ['Site power', power || 'To check'],
    ['Intended use', uses.join(', ') || 'To agree']
  ];
  summary.replaceChildren(...currentSummary.map(([term,detail]) => {
    const row = document.createElement('div');
    const dt = document.createElement('dt');
    const dd = document.createElement('dd');
    dt.textContent = term;
    dd.textContent = detail;
    row.append(dt,dd);
    return row;
  }));

  const params = new URLSearchParams({format});
  if (outdoor) params.set('model', modelName.toLowerCase());
  else if (bays) params.set('bays',String(bays));
  if (venue.value) params.set('venue',venue.value);
  for (const [name,value] of Object.entries({length,width,height,power})) {
    if (value) params.set(name,String(value));
  }
  for (const use of uses) params.append('use',use);
  review.href = `index.html?${params}#brief`;
  form.querySelector('[data-planner-checklist]').href = `venue-checklist.html?${params}`;
}

function snapshot() {
  const state = Object.fromEntries(['format','model','venue','power','bays',...dimensions].map(name => [name,field(name).value]));
  state.uses = [...form.querySelectorAll('[name="use"]:checked')].map(input=>input.value);
  return state;
}

function restore(state) {
  if (!state || typeof state !== 'object') return;
  for (const name of ['format','model','venue','power','bays',...dimensions]) {
    if (typeof state[name] !== 'string') continue;
    const input = field(name);
    const previous = input.value;
    input.value = state[name];
    if (!input.value || input.validity?.valid === false) input.value = previous;
  }
  if (Array.isArray(state.uses)) {
    for (const input of form.querySelectorAll('[name="use"]')) input.checked = state.uses.includes(input.value);
  }
}

try {
  const saved = localStorage.getItem(key);
  if (saved) {
    restore(JSON.parse(saved));
    clearButton.hidden = false;
    status.textContent = 'Saved draft loaded.';
  }
} catch {}

const source = new URLSearchParams(location.search);
const incoming = Object.fromEntries(source);
if (incoming.model) incoming.model = [...form.querySelectorAll('[name="model"]')].find(input => input.value.toLowerCase() === incoming.model.toLowerCase())?.value;
restore(incoming);
update();
workspace.hidden = false;

form.addEventListener('input',update);
form.addEventListener('submit',event => {
  event.preventDefault();
  if (activeStep < steps.length - 1 && validatePanel()) changeStep(activeStep + 1);
});
for (const button of steps) {
  button.addEventListener('click',() => {
    const step = stepsInOrder.indexOf(button.dataset.stepButton);
    if (step <= activeStep || validatePanel()) changeStep(step);
  });
}
backButton.addEventListener('click',() => changeStep(activeStep - 1));
form.querySelector('[data-download-plan]').addEventListener('click',() => {
  downloadBrief({
    title:'Project plan',
    details:[...currentSummary,['Space assessment',previewFit.textContent]],
    image:previewImage.getAttribute('src'),
    imageLabel:field('format').value === 'indoor' ? 'Eight-bay layout' : '',
    followUp:'Confirm the finished space, simulator equipment, site access and services with the project team.'
  },'Pro-Golf-Pod-Project-Plan.pdf',status);
});
workspace.querySelector('[data-save-plan]').addEventListener('click',() => {
  try {
    localStorage.setItem(key,JSON.stringify(snapshot()));
    clearButton.hidden = false;
    status.textContent = 'Draft saved on this device.';
  } catch {
    status.textContent = 'This browser could not save a draft. You can download your brief instead.';
  }
});
clearButton.addEventListener('click',() => {
  try {
    localStorage.removeItem(key);
    workspace.querySelector('[data-save-plan]').focus();
    clearButton.hidden = true;
    status.textContent = 'Saved draft removed from this device.';
  } catch {
    status.textContent = 'This browser could not remove the saved draft.';
  }
});
