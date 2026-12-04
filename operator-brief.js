import {downloadBrief} from './download-brief.js';
import {operatorRoutes, operatorOptions} from './operator-options.js';

const form = document.querySelector('#operator-brief-form');
const enquiry = form.querySelector('[data-operator-enquiry]');
const status = document.querySelector('#operator-brief-status');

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
  const brief = [
    'PRO GOLF POD | OPERATOR BRIEF',
    '',
    `Project format: ${operatorRoutes.get(route)}`,
    '',
    'Operating options to discuss',
    ...(options.length ? options.map(key => `- ${operatorOptions.get(key)}`) : ['- To be agreed']),
    '',
    'Details to bring',
    '- Venue location, proposed use, site measurements and photos',
    '- Delivery access plus available electrical and data connections',
    '- Opening hours, proposed bay pricing and expected paid hours',
    '- Project costs, recurring costs and funding route to discuss',
    '- Responsibilities for permission, access, cleaning, maintenance and support',
    '',
    'Contact: helpdesk@profacilities.co.uk',
    'Site review: https://john-hardman.github.io/pro-golf-pod-demo/venue-checklist.html',
    'Commercial model: https://john-hardman.github.io/pro-golf-pod-demo/venue-planner.html'
  ].join('\n');
  downloadBrief(brief, 'Pro-Golf-Pod-operator-brief.txt');
  status.textContent = 'Your operator brief is ready to share.';
});

updateEnquiry();
form.hidden = false;
