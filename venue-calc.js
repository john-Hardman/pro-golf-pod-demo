import {decimal,money,modelVenue} from './venue-financials.js';

const modelForm = document.querySelector('#calc-form');
const input = name => modelForm.elements.namedItem(name);
const number = name => input(name).valueAsNumber || 0;
const peakHours = input('peak-hours');
const scenarios = document.querySelector('#venue-scenarios');
const report = document.querySelector('#venue-report');
const status = document.querySelector('#venue-report-status');
const venue = new URLSearchParams(location.search).get('venue');
const venueGuidance = new Map([
  ['golf', ['Golf clubs and driving ranges','Leave space in the diary for members, coaching and fittings. Include the income the club retains.']],
  ['padel', ['Padel and sports clubs','Allow for court changeovers. Use only the golf portion of court-and-golf package sales.']],
  ['retail', ['Retail parks and destinations','Allow for differences between weekdays and weekends. Use pod takings and your share of promotions or group sales.']],
  ['hotel', ['Hotels and resorts','Count only the value you allocate to the simulator in room or conference packages.']],
  ['leisure', ['Leisure venues','Budget for group changeovers and party staffing. Include the share of hospitality sales you retain.']],
  ['estate', ['Workplaces and campuses','Enter only sessions that generate takings. Add any committed host contribution separately.']],
  ['indoor', ['Indoor multi-sim venues','Allow for uneven occupancy across bays, group turnover time and shared building costs.']]
]);
const selectedVenue = venueGuidance.get(venue);
if (selectedVenue) {
  const [title,guidance] = selectedVenue;
  document.querySelector('#scenario-venue').textContent = title;
  document.querySelector('#scenario-guidance').textContent = guidance;
  document.querySelector('.calculator-context').hidden = false;
  document.querySelector('#venue-funding-link').href = 'partnerships.html?venue='+venue+'#enquiry';
}

function syncPeak() {
  const hours = number('hours');
  peakHours.max = input('hours').validity.valid ? hours : 168;
  peakHours.setCustomValidity(number('peak-hours') > hours ? 'Peak hours must fit within the sellable hours per bay.' : '');
  const enabled = number('peak-hours') > 0;
  input('peak-rate').disabled = !enabled;
  input('peak-occupancy').disabled = !enabled;
  document.querySelector('#base-rate-label').textContent = enabled ? 'Off-peak rate per booked hour (£)' : 'Average takings per booked hour (£)';
  document.querySelector('#base-occupancy-label').textContent = enabled ? 'Off-peak hours booked (%)' : 'Share of hours booked (%)';
}

function calculate() {
  syncPeak();
  if (!modelForm.reportValidity()) return null;
  const inputs = {
    bays:number('bays'),hours:number('hours'),occupancy:number('occupancy'),rate:number('rate'),
    peakHours:number('peak-hours'),peakOccupancy:number('peak-occupancy'),peakRate:number('peak-rate'),
    variable:number('variable'),fixed:number('fixed'),extras:number('extras'),
    extrasCost:number('extras-cost'),funding:number('funding-cost')
  };
  const result = modelVenue(inputs);
  const expected = result.scenarios[1];
  document.querySelector('#cv-hours').textContent = decimal.format(expected.booked);
  document.querySelector('#cv-gross').textContent = money.format(expected.bookingTakings);
  document.querySelector('#cv-income').textContent = money.format(expected.totalTakings);
  document.querySelector('#cv-surplus').textContent = money.format(expected.balance);
  document.querySelector('#cv-surplus').classList.toggle('negative',expected.balance < 0);
  document.querySelector('#cv-break').textContent = result.breakEven;
  scenarios.replaceChildren(...result.scenarios.map(row=>{
    const tr = document.createElement('tr');
    const label = document.createElement('th');
    label.scope = 'row';
    label.textContent = row.name;
    tr.append(label);
    for (const value of [decimal.format(row.booked),money.format(row.totalTakings),money.format(row.totalCosts),money.format(row.balance)]) {
      const cell = document.createElement('td');
      cell.textContent = value;
      tr.append(cell);
    }
    return tr;
  }));
  return {inputs,result};
}

modelForm.addEventListener('input',syncPeak);
modelForm.addEventListener('submit',event=>{
  event.preventDefault();
  if (calculate()) status.textContent = 'Scenarios updated.';
});

report.addEventListener('click',async ()=>{
  const data = calculate();
  if (!data) return;
  report.disabled = true;
  status.textContent = 'Preparing your PDF…';
  try {
    const [{buildVenueReport},response] = await Promise.all([
      import('./venue-report.js'),fetch(new URL('pro-golf-pod-report-logo.png',import.meta.url))
    ]);
    if (!response.ok) throw new Error('Logo unavailable');
    const pdf = await buildVenueReport({...data,venue:selectedVenue?.[0],logo:await response.arrayBuffer()});
    const url = URL.createObjectURL(new Blob([pdf],{type:'application/pdf'}));
    const link = document.createElement('a');
    link.href = url;
    link.download = 'Pro-Golf-Pod-Venue-Scenario.pdf';
    link.click();
    setTimeout(()=>URL.revokeObjectURL(url),30_000);
    status.textContent = 'Your venue scenario PDF is ready.';
  } catch {
    status.textContent = 'The PDF couldn’t be prepared. Your inputs are still here. Try downloading again.';
  } finally {
    report.disabled = false;
  }
});

calculate();
