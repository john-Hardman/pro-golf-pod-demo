import {checklistRequest} from './preview-checklists.js';

const api = '/api/venue-checklists';
const maxCount = 6;
const maxFile = 5 * 1024 * 1024;
const maxTotal = 15 * 1024 * 1024;
const allowedExtension = /\.(jpe?g|png|webp|heic|heif|pdf)$/i;
const previewType = /^image\/(jpeg|png|webp)$/;
const form = document.querySelector('#venue-checklist');
const fileInput = document.querySelector('#checklist-files');
const fileList = document.querySelector('#checklist-file-list');
const fileFeedback = document.querySelector('#file-feedback');
const submitFeedback = document.querySelector('#submit-feedback');
const submit = form.querySelector('[type=submit]');
const savedList = document.querySelector('#saved-checklists');
const savedFeedback = document.querySelector('#saved-feedback');
const more = document.querySelector('#more-checklists');
const record = document.querySelector('#checklist-record');
const heading = document.querySelector('#record-heading');
const recordDate = document.querySelector('#record-date');
const recordDetails = document.querySelector('#record-details');
const recordChecks = document.querySelector('#record-checks');
const recordFiles = document.querySelector('#record-files');
const params = new URLSearchParams(location.search);
const date = new Intl.DateTimeFormat('en-GB',{dateStyle:'medium',timeStyle:'short'});
let selected = [];
let previews = [];
let submissionId = crypto.randomUUID();
let cursor = null;
let detailRequest;

function formatSize(bytes) {
  return bytes >= 1024 * 1024 ? `${(bytes / (1024 * 1024)).toFixed(1)} MB` : `${Math.max(1,Math.round(bytes / 1024))} KB`;
}

function applyProjectDetails() {
  const type = {outdoor:'Outdoor pod',indoor:'Indoor multi-sim'}[params.get('format')];
  if (type) form.elements.format.value = type;
  for (const field of ['length','width','height']) {
    const input = form.elements.namedItem(field);
    input.value = params.get(field) || '';
    if (!input.validity.valid) input.value = '';
  }
  const uses = ['Coaching and fitting','Pay-to-play bookings','Members’ practice','Groups and leagues'];
  form.elements.hours.value = params.getAll('use').filter(value=>uses.includes(value)).join(', ');
}

function drawFiles() {
  previews.forEach(url=>URL.revokeObjectURL(url));
  previews = [];
  fileList.replaceChildren(...selected.map((file,index) => {
    const li = document.createElement('li');
    let graphic;
    if (previewType.test(file.type)) {
      graphic = document.createElement('img');
      const url = URL.createObjectURL(file);
      previews.push(url);
      graphic.src = url;
      graphic.alt = '';
    } else {
      graphic = document.createElement('span');
      graphic.className = 'file-placeholder';
      graphic.textContent = file.name.replace(/^.*\./,'').toUpperCase();
    }
    const name = document.createElement('span');
    name.textContent = file.name;
    const size = document.createElement('small');
    size.textContent = formatSize(file.size);
    name.append(size);
    const remove = document.createElement('button');
    remove.type = 'button';
    remove.textContent = 'Remove';
    remove.setAttribute('aria-label',`Remove ${file.name}`);
    remove.addEventListener('click',() => {
      selected.splice(index,1);
      drawFiles();
      fileInput.focus();
      fileFeedback.removeAttribute('data-error');
      fileFeedback.textContent = `${file.name} removed.`;
    });
    li.append(graphic,name,remove);
    return li;
  }));
}

fileInput.addEventListener('change',() => {
  const candidates = [...fileInput.files];
  fileInput.value = '';
  const notices = [];
  let total = selected.reduce((size,file)=>size+file.size,0);
  for (const file of candidates) {
    if (!allowedExtension.test(file.name)) {
      notices.push(`${file.name}: choose a JPG, PNG, WebP, HEIC or PDF file.`);
    } else if (!file.size || file.size > maxFile) {
      notices.push(`${file.name}: choose a file up to 5 MB.`);
    } else if (selected.length >= maxCount || total+file.size > maxTotal) {
      notices.push(`${file.name}: the checklist allows six files and 15 MB in total.`);
    } else if (!selected.some(other=>other.name===file.name && other.size===file.size && other.lastModified===file.lastModified)) {
      selected.push(file);
      total += file.size;
    }
  }
  drawFiles();
  fileFeedback.toggleAttribute('data-error',Boolean(notices.length));
  fileFeedback.textContent = notices.join(' ') || `${selected.length} ${selected.length===1 ? 'file ready' : 'files ready'} to save.`;
});

function savedEntry(entry) {
  const item = document.createElement('li');
  const link = document.createElement('a');
  const details = document.createElement('small');
  link.href = `?saved=${encodeURIComponent(entry.id)}`;
  link.textContent = entry.venue;
  details.textContent = `${date.format(new Date(entry.created))} · ${entry.files} ${entry.files === 1 ? 'attachment' : 'attachments'}`;
  link.addEventListener('click',event => {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    void openChecklist(entry.id);
  });
  item.append(link,details);
  return item;
}

async function loadSaved(append=false) {
  try {
    const result = await checklistRequest(api + (append && cursor ? '?cursor='+encodeURIComponent(cursor) : ''));
    if (!result.ok) throw new Error('Load failed');
    const data = await result.json();
    if (!append) savedList.replaceChildren();
    savedList.append(...data.entries.map(savedEntry));
    cursor = data.cursor;
    more.hidden = !cursor;
    savedFeedback.textContent = savedList.children.length ? '' : 'Sample checklists stay here until you reload this page.';
  } catch {
    savedFeedback.textContent = 'Saved checklists could not be loaded. You can still fill in the form below or download the PDF.';
  }
}

function row(label,value) {
  const group = document.createElement('div');
  const term = document.createElement('dt');
  const answer = document.createElement('dd');
  term.textContent = label;
  answer.textContent = value;
  group.append(term,answer);
  return group;
}

function showRecord(data) {
  heading.textContent = data.venue;
  recordDate.textContent = `Saved ${date.format(new Date(data.created))}`;
  recordDetails.replaceChildren(...data.details.map(({label,value})=>row(label,value)));
  recordChecks.replaceChildren(...data.items.map(item=>{
    const li = document.createElement('li');
    const label = document.createElement('strong');
    label.textContent = item.label;
    li.append(label,item.checked ? ' · Confirmed' : ' · To check');
    if (item.action) li.append(` · ${item.action}`);
    return li;
  }));
  recordFiles.replaceChildren();
  for (const file of data.photos) {
    const li = document.createElement('li');
    const link = document.createElement('a');
    link.href = file.href;
    link.className = 'textlink';
    link.textContent = `Download ${file.name}`;
    li.append(link,` (${formatSize(file.size)})`);
    recordFiles.append(li);
  }
  if (!data.photos.length) {
    const li = document.createElement('li');
    li.textContent = 'No attachments.';
    recordFiles.append(li);
  }
  form.hidden = true;
  record.hidden = false;
  heading.focus();
}

async function openChecklist(id,{updateUrl=true}={}) {
  detailRequest?.abort();
  const controller = new AbortController();
  detailRequest = controller;
  try {
    const result = await checklistRequest(`${api}/${encodeURIComponent(id)}`,{signal:controller.signal});
    if (result.status === 404) {
      savedFeedback.textContent = 'This saved checklist could not be found.';
      return;
    }
    if (!result.ok) throw new Error('Open failed');
    const data = await result.json();
    if (controller.signal.aborted) return;
    if (updateUrl) history.replaceState({},'',`?saved=${encodeURIComponent(id)}`);
    showRecord(data);
  } catch (error) {
    if (!controller.signal.aborted) {
      savedFeedback.textContent = 'The checklist could not be opened. Try again from Saved checklists.';
    }
  }
}

form.addEventListener('submit',async event=>{
  event.preventDefault();
  if (submit.disabled) return;
  const payload = new FormData(form);
  payload.set('submissionId',submissionId);
  payload.delete('photos');
  selected.forEach(file=>payload.append('photos',file));
  submit.disabled = true;
  submitFeedback.textContent = selected.length ? 'Saving your checklist and attachments…' : 'Saving your checklist…';
  try {
    const response = await checklistRequest(api,{method:'POST',body:payload});
    const data = await response.json().catch(()=>({}));
    if (!response.ok) {
      submitFeedback.textContent = data.error || 'The checklist could not be saved. Your entries are still here.';
      return;
    }
    submitFeedback.textContent = 'Checklist saved for this session.';
    form.reset();
    selected = [];
    drawFiles();
    fileFeedback.textContent = '';
    submissionId = crypto.randomUUID();
    await Promise.all([openChecklist(data.id),loadSaved()]);
  } catch {
    submitFeedback.textContent = 'The connection was interrupted. Your entries are still here. Try saving again.';
  } finally {
    submit.disabled = false;
  }
});

document.querySelector('#new-checklist').addEventListener('click',() => {
  detailRequest?.abort();
  history.replaceState({},'',location.pathname);
  record.hidden = true;
  form.hidden = false;
  submitFeedback.textContent = '';
  form.elements.venue.focus();
});
more.addEventListener('click',() => { void loadSaved(true); });
applyProjectDetails();
form.hidden = false;
if (location.hash === '#comfort-requirements') document.querySelector(location.hash).scrollIntoView();
void loadSaved();
if (params.get('saved')) void openChecklist(params.get('saved'),{updateUrl:false});
