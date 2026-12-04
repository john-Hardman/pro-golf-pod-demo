import {downloadBrief} from './download-brief.js';

const menuButton = document.querySelector('.menu-toggle');
const navigation = document.querySelector('#main-nav');
const narrow = matchMedia('(max-width: 1020px)');

function setMenu(open) {
  menuButton.setAttribute('aria-expanded', String(open));
  navigation.hidden = narrow.matches && !open;
}

function updateMenuLayout() {
  const focusWasInMenu = navigation.contains(document.activeElement);
  menuButton.hidden = !narrow.matches;
  setMenu(false);
  if (narrow.matches && focusWasInMenu) menuButton.focus();
}

if (menuButton && navigation) {
  updateMenuLayout();
  narrow.addEventListener('change', updateMenuLayout);
  menuButton.addEventListener('click', () => {
    setMenu(menuButton.getAttribute('aria-expanded') === 'false');
  });
  document.querySelector('.top').addEventListener('keydown', event => {
    if (event.key === 'Escape' && menuButton.getAttribute('aria-expanded') === 'true') {
      setMenu(false);
      menuButton.focus();
    }
  });
}

const form = document.querySelector('#brief-form');

if (form) {
  const format = form.elements.namedItem('Format');
  const model = form.elements.namedItem('Pod model');
  const venue = form.elements.namedItem('Venue type');
  const modelField = document.querySelector('#model-field');
  const params = new URLSearchParams(location.search);
  const formats = new Map([['outdoor', 'Outdoor simulator pod'], ['indoor', 'Indoor multi-sim']]);
  const venueTypes = new Map([
    ['golf', 'Golf club or driving range'],
    ['padel', 'Padel club or sports venue'],
    ['retail', 'Retail park or destination'],
    ['hotel', 'Hotel or resort'],
    ['leisure', 'Leisure or entertainment venue'],
    ['estate', 'Workplace or campus']
  ]);

  if (model && modelField) {
    const selectedFormat = formats.get(params.get('format'));
    if (selectedFormat) format.value = selectedFormat;
    const selectedModel = params.get('model')?.toUpperCase();
    const modelOption = [...model.options].find(option => option.value.toUpperCase() === selectedModel);
    if (modelOption) model.value = modelOption.value;

    const updateModel = () => {
      const showModel = format.value === formats.get('outdoor');
      modelField.hidden = !showModel;
      model.disabled = !showModel;
    };
    updateModel();
    format.addEventListener('change', updateModel);
  }

  for (const dimension of ['length', 'width', 'height']) {
    const input = document.querySelector(`#review-${dimension}`);
    const value = Number(params.get(dimension));
    if (input && value >= Number(input.min) && value <= Number(input.max)) {
      input.value = value.toFixed(2);
    }
  }

  const selectedVenue = venueTypes.get(params.get('venue'));
  if (venue && selectedVenue) venue.value = selectedVenue;

  const projectNotes = form.elements.namedItem('Project notes');
  if (venue && projectNotes && (params.has('use') || params.has('bays') || params.has('power'))) {
    const notes = [];
    const bays = Number(params.get('bays'));
    if (format.value === formats.get('indoor') && Number.isInteger(bays) && bays >= 1 && bays <= 100) notes.push(`Target bay count: ${bays}`);
    const uses = params.getAll('use').filter(use => ['Coaching and fitting', 'Pay-to-play bookings', 'Members’ practice', 'Groups and leagues'].includes(use));
    if (uses.length) notes.push(`Intended use: ${[...new Set(uses)].join(', ')}`);
    const power = params.get('power');
    if (['Existing supply to review', 'New connection to plan'].includes(power)) notes.push(`Site power: ${power}`);
    if (notes.length) projectNotes.value = notes.join('\n');
  }

  form.addEventListener('submit', event => {
    if (form.hasAttribute('data-direct-enquiry')) return;
    event.preventDefault();
    const entries = [...new FormData(form)].map(([label, value]) => [label, value.trim() || 'To be confirmed']);
    const followUp = 'Bring the room or garden measurements, delivery access and photos to your site review.';
    const status = document.querySelector('#status');
    if (event.submitter?.value === 'email' && form.dataset.enquiry) {
      const brief = ['PRO GOLF POD | PROJECT BRIEF', ...entries.map(entry => entry.join(': ')), followUp].join('\n');
      const query = `subject=${encodeURIComponent('Pro Golf Pod site review')}&body=${encodeURIComponent(brief)}`;
      const draft = document.createElement('a');
      draft.href = `mailto:${form.dataset.enquiry}?${query}`;
      draft.textContent = 'Open the email draft again';
      status.replaceChildren('Send the draft from your email app. ', draft);
      draft.click();
      return;
    }

    downloadBrief({
      title:'Home golf brief',
      details:entries,
      image:format.value === 'Existing room or garage' ? 'simulator-interior.webp' : 'home-studio.webp',
      followUp
    },'Pro-Golf-Pod-Home-Golf-Brief.pdf',status);
  });
}

document.querySelectorAll('[data-showcase]').forEach(showcase => {
  const choices = [...showcase.querySelectorAll('[data-showcase-choice]')];
  const panels = [...showcase.querySelectorAll('[data-showcase-panel]')];
  const group = showcase.querySelector('[role="group"]');

  const select = choice => {
    for (const panel of panels) panel.hidden = panel.dataset.showcasePanel !== choice.dataset.showcaseChoice;
    for (const button of choices) button.setAttribute('aria-pressed', String(button === choice));
  };

  select(choices[0]);
  group.hidden = false;
  for (const choice of choices) {
    choice.addEventListener('click', () => {
      if (choice.getAttribute('aria-pressed') === 'true') return;
      select(choice);
      const active = panels.find(panel => !panel.hidden);
      if (!matchMedia('(prefers-reduced-motion: reduce)').matches && active?.animate) {
        active.animate([{opacity: .68}, {opacity: 1}], {duration: 225, easing: 'ease-out'});
      }
    });
  }
});

const imageViewer = document.querySelector('#image-viewer');
if (imageViewer?.showModal) {
  const image = imageViewer.querySelector('img');
  const caption = imageViewer.querySelector('[data-image-caption]');
  let opener;
  document.querySelectorAll('[data-image-view]').forEach(link => {
    link.setAttribute('aria-haspopup', 'dialog');
    link.addEventListener('click', event => {
      if (event.defaultPrevented || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const preview = link.parentElement.querySelector('img');
      if (!preview) return;
      event.preventDefault();
      opener = link;
      image.alt = preview.alt;
      caption.textContent = link.dataset.viewCaption || preview.parentElement.querySelector('.venue-caption')?.textContent || '';
      image.src = link.href;
      imageViewer.showModal();
    });
  });
  imageViewer.addEventListener('close', () => opener?.focus());
}
