import {downloadBrief} from './download-brief.js';
import {operatorRoutes, operatorOptions} from './operator-options.js';

const form = document.querySelector('#operator-brief-form');
const enquiry = form.querySelector('[data-operator-enquiry]');
const status = document.querySelector('#operator-brief-status');
const routeImages = {
  single:'hero.webp',
  indoor:'eight-bay-render.webp',
  rollout:'outdoor-range.webp',
  host:'golf-club-concept.webp'
};

function updateEnquiry() {
  const data = new FormData(form);
  const route = data.get('route');
  const options = data.getAll('option');
  const query = new URLSearchParams({topic:'operator',route});
  for (const option of options) query.append('option',option);
  enquiry.href = `partnerships.html?${query}#enquiry`;
  return {route,options};
}

form.addEventListener('change', updateEnquiry);
form.addEventListener('submit', event => {
  event.preventDefault();
  const {route, options} = updateEnquiry();
  downloadBrief({
    title:'Operator brief',
    details:[
      ['Project format',operatorRoutes.get(route)],
      ['Operating options',options.map(key => operatorOptions.get(key)).join('\n') || 'To be agreed']
    ],
    image:routeImages[route] || 'hero.webp',
    imageLabel:route === 'indoor' ? 'Eight-bay layout' : '',
    followUp:'Bring the location, measurements and site photos, and outline delivery access, services, planned opening hours and funding. Agree who will look after access, cleaning, maintenance and support.'
  },'Pro-Golf-Pod-Operator-Brief.pdf',status);
});

updateEnquiry();
form.hidden = false;
