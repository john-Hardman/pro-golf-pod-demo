import {fallbackAdvice,interpretQuestion,registerPodTools,resolveQuestion} from './product-guide.js';

const inUK = new Intl.DateTimeFormat('en-CA',{timeZone:'Europe/London',year:'numeric',month:'2-digit',day:'2-digit'});
const dateParts = Object.fromEntries(inUK.formatToParts(new Date()).map(part=>[part.type,part.value]));
document.querySelector('#demo-date').min = dateParts.year+'-'+dateParts.month+'-'+dateParts.day;

const views = new Map([
  ['shell',{file:'pod-renders/pod-xl-exterior.webp',alt:'Exterior design concept of an XL golf pod',caption:'XL exterior design concept'}],
  ['bay',{file:'simulator-interior.webp',alt:'Design concept showing the hitting mat and impact screen',caption:'Simulator bay design concept'}],
  ['site',{file:'outdoor-range.webp',alt:'Design concept of golf pods at a retail park',caption:'Retail park design concept'}]
]);
const steps = [...document.querySelectorAll('[data-demo-step]')];
const image = document.querySelector('#demo-walkthrough-image');
const caption = document.querySelector('#demo-walkthrough-label');
function showStep(key) {
  const scene = views.get(key);
  steps.forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.demoStep===key)));
  document.querySelectorAll('[data-demo-panel]').forEach(panel=>{panel.hidden = panel.dataset.demoPanel !== key;});
  image.src = scene.file;
  image.alt = scene.alt;
  caption.textContent = scene.caption;
}
document.querySelector('.walkthrough-tabs').hidden = false;
showStep('shell');
for (const button of steps) button.addEventListener('click',()=>{
  const switchStep = ()=>showStep(button.dataset.demoStep);
  if (document.startViewTransition && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    document.startViewTransition(switchStep);
  } else switchStep();
});

const question = document.querySelector('#pod-question');
const form = document.querySelector('#pod-guide-form');
const result = document.querySelector('#pod-guide-answer');
let request = 0;
form.addEventListener('submit',async event=>{
  event.preventDefault();
  const text = question.value.trim();
  if (!text) return;
  const active = ++request;
  let answer = resolveQuestion(text);
  if (!answer) {
    result.textContent = 'Checking the question…';
    try { answer = await interpretQuestion(text); }
    catch { answer = fallbackAdvice; }
  }
  if (active !== request) return;
  const paragraph = document.createElement('p');
  paragraph.textContent = answer.text;
  const link = document.createElement('a');
  link.className = 'textlink';
  link.href = answer.href;
  link.textContent = answer.link;
  result.replaceChildren(paragraph,link);
});
for (const example of document.querySelectorAll('[data-guide-question]')) example.addEventListener('click',()=>{
  question.value = example.dataset.guideQuestion;
  form.requestSubmit();
});
if (typeof LanguageModel !== 'undefined') {
  LanguageModel.availability().then(available=>{
    if (available === 'available') document.querySelector('#pod-guide-capability').textContent = 'On-device AI can identify the topic. Answers use Pro Golf Pod specifications.';
  }).catch(()=>{});
}
registerPodTools().catch(()=>{});

const install = document.querySelector('#install-pod-app');
let installPrompt;
window.addEventListener('beforeinstallprompt',event=>{
  event.preventDefault();
  installPrompt = event;
  install.hidden = false;
});
install.addEventListener('click',async()=>{
  if (!installPrompt) return;
  const prompt = installPrompt;
  installPrompt = undefined;
  install.hidden = true;
  try { await prompt.prompt(); } catch {}
});
window.addEventListener('appinstalled',()=>{
  install.hidden = true;
  document.querySelector('#app-install-help').textContent = 'Open Pro Golf Pod from your home screen for the demo and saved project.';
});
