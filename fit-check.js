import {outdoorModels as models, findFittingShells} from './pod-models.js';

const form = document.querySelector('#footprint-form');
const output = document.querySelector('#fit-result');
const plans = [...document.querySelectorAll('[data-plan]')];
function paragraph(text) {
  const element = document.createElement('p');
  element.textContent = text;
  return element;
}

form.addEventListener('submit', event => {
  event.preventDefault();
  const length = form.elements.namedItem('length').valueAsNumber;
  const width = form.elements.namedItem('width').valueAsNumber;
  const fits = findFittingShells(length, width);
  output.replaceChildren();
  plans.forEach(plan => {
    plan.classList.toggle('plan-match', fits.some(model => model.name === plan.dataset.plan));
  });
  if (!fits.length) {
    output.append(paragraph('None of the standard shells fits within these dimensions.'));
  } else {
    output.append(paragraph(fits.length === 1 ? 'One shell fits on paper.' : fits.length + ' shells fit on paper.'));
  }
  const list = document.createElement('ul');
  for (const model of [...fits, {name: 'Bespoke size'}]) {
    const item = document.createElement('li');
    const link = document.createElement('a');
    const params = new URLSearchParams({format: 'outdoor', model: model.name.toLowerCase(), length, width});
    link.href = 'index.html?' + params + '#brief';
    link.textContent = model.name === 'Bespoke size' ? 'Discuss a bespoke size' : 'Plan ' + model.name;
    item.append(link);
    if (model.rotated) item.append(' (shell turned 90°)');
    list.append(item);
  }
  output.append(list);
});

const layout = document.querySelector('[data-pod-layout]');
const layoutChoices = [...layout.querySelectorAll('[data-model-choice]')];
const dimensionText = layout.querySelector('[data-plan-dimensions]');
const areaText = layout.querySelector('[data-plan-area]');
const renderImage = layout.querySelector('[data-plan-render]');
const renderLink = layout.querySelector('[data-plan-render-link]');
const floorImage = layout.querySelector('[data-plan-floor-image]');
const floorLink = layout.querySelector('[data-plan-floor-link]');
const floorLength = layout.querySelector('[data-floor-length]');
const floorWidth = layout.querySelector('[data-floor-width]');
const viewGroup = layout.querySelector('.layout-view-switch');
const views = [...viewGroup.querySelectorAll('[data-layout-view]')];
const panels = [...layout.querySelectorAll('[data-layout-panel]')];

viewGroup.hidden = false;
views.forEach(button => {
  button.addEventListener('click', () => {
    const active = button.dataset.layoutView;
    panels.forEach(panel => { panel.hidden = panel.dataset.layoutPanel !== active; });
    views.forEach(view => view.setAttribute('aria-pressed', String(view === button)));
  });
});
const modelTitle = layout.querySelector('[data-plan-title]');
const footprintText = layout.querySelector('[data-plan-footprint]');
const clearText = layout.querySelector('[data-plan-clear]');
const usageText = layout.querySelector('[data-plan-use]');
const reviewLink = layout.querySelector('[data-plan-review]');

layoutChoices.forEach(button => {
  button.addEventListener('click', () => {
    const model = models.find(item => item.name === button.dataset.modelChoice);
    const footprint = `${model.length.toFixed(1)} × ${model.width.toFixed(1)} m`;
    layout.dataset.model = model.name;
    layout.style.setProperty('--layout-length', model.length);
    layout.style.setProperty('--layout-width', model.width);
    dimensionText.textContent = `${footprint} externally`;
    const render = `pod-renders/pod-${model.name.toLowerCase()}.webp`;
    renderImage.src = render;
    renderImage.alt = `${model.name} pod cutaway showing the impact screen, hitting mat and entrance seating`;
    renderLink.href = render;
    const floorPlan = `pod-renders/pod-${model.name.toLowerCase()}-floor-plan.webp`;
    const hittingPosition = model.name === 'XXL' ? 'a centred hitting position' : 'two hitting positions';
    floorImage.width = Math.round(model.width * 145);
    floorImage.height = Math.round(model.length * 145);
    floorImage.src = floorPlan;
    floorImage.alt = `Top-down 3D floor plan of pod ${model.name}. The impact screen is at the far end, with ${hittingPosition} on the mat and seating beside the entrance.`;
    floorLink.href = floorPlan;
    floorLength.textContent = `${model.length.toFixed(1)} m`;
    floorWidth.textContent = `${model.width.toFixed(1)} m`;
    const teeDepth = model.name === 'X' ? 3.17 : 3.35;
    layout.style.setProperty('--floor-tee-y', `${50 + (teeDepth / model.length - .5) * 100 / 1.026}%`);
    layout.style.setProperty('--floor-seat-y', `${50 + (.5 - 1.16 / model.length) * 100 / 1.026}%`);
    layout.style.setProperty('--floor-tee-offset', `${.53 * 100 / (model.width * 1.026)}%`);
    areaText.textContent = `${(model.width * model.length).toFixed(1)} m²`;
    modelTitle.textContent = model.name;
    footprintText.textContent = footprint;
    clearText.textContent = `${model.clear.toFixed(1)} m`;
    usageText.textContent = model.name === 'XXL'
      ? 'A centred hitting position can be assessed for both handedness options.'
      : 'Separate positions for left- and right-handed players can be assessed.';
    reviewLink.textContent = `Request a site review for ${model.name}`;
    reviewLink.href = `index.html?format=outdoor&model=${model.name.toLowerCase()}#brief`;
    layoutChoices.forEach(choice => choice.setAttribute('aria-pressed', String(choice === button)));
  });
});
