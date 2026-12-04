// The shareable demonstration keeps checklists and files in memory for this page.
const checklists = new Map();

export function checklistRequest(path, {method, body} = {}) {
  const route = new URL(path, location.origin);
  const id = route.pathname.split('/')[3];

  if (method === 'POST') {
    const id = body.get('submissionId');
    const details = [];
    for (const field of ['venue','coordinator','email','format','hours','length','width','height','notes']) {
      const control = document.querySelector('#venue-checklist').elements.namedItem(field);
      const value = body.get(field);
      if (control && value) details.push({label:control.labels[0].textContent.trim(), value});
    }
    const requirements = [...document.querySelectorAll('input[name="requirement"]:checked')];
    if (requirements.length) {
      details.push({label:'Fit-out and operating options',value:requirements.map(input=>input.labels[0].textContent.trim()).join(', ')});
    }
    const items = [...document.querySelectorAll('.readiness-check input')].map(input=>({
      label:input.labels[0].querySelector('strong').textContent,
      checked:input.checked,
      action:body.get(input.name.replace('check_','owner_'))
    }));
    const photos = body.getAll('photos').map(file=>({name:file.name,size:file.size,href:URL.createObjectURL(file)}));
    const venue = body.get('venue');
    const created = new Date().toISOString();
    checklists.set(id,{id,venue,created,details,items,photos});
    return Response.json({id},{status:201});
  }

  if (id) {
    return checklists.has(id) ? Response.json(checklists.get(id)) : Response.json({}, {status:404});
  }

  const entries = [...checklists.values()].reverse().map(({id,venue,created,photos})=>({id,venue,created,files:photos.length}));
  return Response.json({entries,cursor:null});
}
