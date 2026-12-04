import {downloadBrief} from './download-brief.js';
import {finishes,podUses} from './configuration-choices.js';

const form = document.querySelector('[data-direct-enquiry]');
const topicChoices = {site:'Site review',home:'Home golf',partner:'Funding or partnership',event:'Playing or hosting an event',demo:'Bradford demo visit'};
const fields = new Map([
  ['name','Name'], ['email','Email'], ['company','Company or venue'], ['phone','Telephone'],
  ['topic','Enquiry type'], ['location','Postcode or town'], ['format','Format'], ['model','Pod model'],
  ['venue','Venue type'], ['length','Usable length (m)'], ['width','Usable width (m)'],
  ['height','Usable height (m)'], ['notes','Project notes']
]);
const topicInput = form.elements.namedItem('Enquiry type');
const format = form.elements.namedItem('Format');
const project = document.querySelector('#enquiry-project-fields');
const notes = form.elements.namedItem('Project notes');
const photos = form.elements.namedItem('Photos and plans');
const status = document.querySelector('#status');
const submit = form.querySelector('[value="send"]');
const fileLimit = 5 * 1024 * 1024;

const params = new URLSearchParams(location.search);
const initialTopic = topicChoices[params.get('topic')];
if (typeof initialTopic === 'string') topicInput.value = initialTopic;
if (initialTopic === 'Home golf') format.value = 'Garden golf studio';
if (initialTopic === 'Funding or partnership' && !params.has('format')) format.value = 'Exploring both';
format.dispatchEvent(new Event('change'));

const finish = finishes.get(params.get('finish'));
const intendedUse = podUses.get(params.get('podUse'));
const prefill = [];
if (finish) prefill.push('Cladding finish: '+finish.label);
if (intendedUse) prefill.push('Intended use: '+intendedUse);
if (initialTopic === 'Bradford demo visit') {
  const day = params.get('demoDate');
  if (day && /^\d{4}-\d{2}-\d{2}$/.test(day) && Number.isFinite(Date.parse(day))) {
    prefill.push('Preferred date: '+new Intl.DateTimeFormat('en-GB',{dateStyle:'long',timeZone:'Europe/London'}).format(new Date(day)));
  }
  const time = params.get('demoTime');
  if (['morning','afternoon'].includes(time)) prefill.push('Preferred time: '+time);
  const visitors = Number(params.get('demoGuests'));
  if (Number.isInteger(visitors) && visitors >= 1 && visitors <= 30) prefill.push('Number of visitors: '+visitors);
}
if (prefill.length) notes.value = [notes.value,...prefill].filter(Boolean).join('\n');


function syncTopic() {
  const event = topicInput.value === 'Playing or hosting an event';
  const demo = topicInput.value === 'Bradford demo visit';
  project.hidden = project.disabled = event || demo;
  document.querySelector('#enquiry-notes-label').textContent = demo ? 'Visit preferences' : event ? 'Event and group size' : 'Project notes';
  notes.placeholder = demo ? 'Preferred date, time and number of visitors' : event ? 'For example, the Monthly Open for two players' : 'Footprint, access, number of bays or target opening';
  submit.textContent = demo ? 'Preview visit request' : 'Preview enquiry';
}
topicInput.addEventListener('change',syncTopic);
syncTopic();

function showFiles() {
  const files = [...photos.files];
  const size = files.reduce((total,file)=>total+file.size,0);
  photos.setCustomValidity(files.length > 6 || size > 3 * fileLimit || files.some(file=>file.size > fileLimit)
    ? 'Attach up to six files, up to 5 MB each and 15 MB in total.' : '');
  const summary = form.querySelector('#enquiry-file-list');
  summary.replaceChildren(...files.map(file=>{
    const item = document.createElement('li');
    item.textContent = file.name;
    return item;
  }));
}

photos.addEventListener('change',showFiles);
form.addEventListener('input',()=>{
  status.textContent = '';
});
form.addEventListener('submit',event=>{
  event.preventDefault();
  const entries = new FormData(form);
  if (event.submitter?.value === 'download') {
    const details = Array.from(fields.values(), label => [label, entries.get(label)?.trim()])
      .filter(([, value]) => value);
    const model = entries.get('Pod model');
    const images = {
      'Indoor multi-sim':'lounge.webp',
      'Garden golf studio':'home-studio.webp',
      'Existing room or garage':'simulator-interior.webp'
    };
    const image = ['X','XL','XXL'].includes(model)
      ? 'pod-renders/pod-' + model.toLowerCase() + '-exterior.webp'
      : images[entries.get('Format')] || 'hero.webp';
    await downloadBrief({
      title:'Project brief',
      details,
      image,
      followUp:'Bring site measurements, access details, services and a short description of how you want to use the space.'
    },'Pro-Golf-Pod-Project-Brief.pdf',status);
    return;
  }
  const isDemoVisit = topicInput.value === 'Bradford demo visit';
  status.textContent = isDemoVisit
    ? 'Demo visit request previewed. No appointment was made.'
    : 'Enquiry previewed. Your details and any files stayed in this browser.';
  status.focus();
});
