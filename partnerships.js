import {operatorRoutes, operatorOptions} from './operator-options.js';

const form = document.querySelector('#partnership-form');
const venue = form.elements.namedItem('venue');
const source = new URLSearchParams(location.search);
const selectedVenue = source.get('venue');
if ([...venue.options].some(option => option.value === selectedVenue)) venue.value = selectedVenue;
if (source.get('topic') === 'operator') {
  form.elements.namedItem('interest').value = 'Operating or co-funding a project';
  const route = operatorRoutes.get(source.get('route'));
  const options = [...new Set(source.getAll('option'))].map(key => operatorOptions.get(key)).filter(Boolean);
  const startingNotes = [];
  if (route) startingNotes.push(`Project format: ${route}`);
  if (options.length) startingNotes.push(`Options to discuss: ${options.join('; ')}`);
  if (startingNotes.length) form.elements.namedItem('details').value = startingNotes.join('\n');
}
form.hidden = false;

form.addEventListener('submit', event => {
  event.preventDefault();
  document.querySelector('#partnership-status').textContent = 'Partnership enquiry previewed. Your details stayed in this browser.';
});
