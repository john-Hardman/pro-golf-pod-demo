import {findFittingShells,outdoorModels} from './pod-models.js';

const answers = new Map([
  ['sizes', {text:'The X is 6.0 × 3.6 m, XL is 7.0 × 3.9 m and XXL is 8.0 × 4.9 m externally. Bespoke footprints are available subject to design and delivery checks.',href:'specifications.html#dimensions',link:'Compare dimensions'}],
  ['fit-out', {text:'Compare shell-only, fully fitted and self-service quote scopes. Agree equipment, impact protection, flooring, services, commissioning and support in your proposal.',href:'specifications.html#included',link:'See what’s included'}],
  ['engineering', {text:'The project review checks supports, delivery, services, planning and building control for the site. The technical pack sets out structural details and the calculated U-values for agreed assemblies.',href:'engineering.html',link:'Review the engineering'}],
  ['funding', {text:'Discuss direct purchase, external funding or an operator partnership. Use the venue calculator to test different booking, price and cost assumptions.',href:'partnerships.html#funding-routes',link:'Explore funding routes'}],
  ['demo', {text:'Try the simulator at Unit 1, South Bradford Trading Estate, Brighouse Road, Low Moor, Bradford, BD12 0QA. Request a visit and the team will confirm an appointment.',href:'#book',link:'Request a Bradford demo'}]
]);

function dimension(value) { return Number.isFinite(value) && value >= .1 && value <= 250; }

export function fitAdvice(length,width) {
  if (!dimension(length) || !dimension(width)) return {text:'Enter a length and width between 0.1 and 250 metres.',href:'outdoor-pods.html#fit-check',link:'Open the fit checker'};
  const fits = findFittingShells(length,width);
  const summary = fits.length ? 'External shells that fit on paper include '+fits.map(model=>model.name+(model.rotated?' (turned 90°)':'')).join(', ')+'.' :
    'The standard shells need more space. A bespoke footprint can be assessed.';
  return {text:summary+' Allow for the access route, finished height, playing clearance and safe circulation at survey.',
    href:'outdoor-pods.html#fit-check',link:'Open the fit checker'};
}

export function resolveQuestion(question) {
  const imperial = /(?:\d\s*|\b)(?:feet|foot|ft|inches|inch|mm|cm)\b|\d\s*[′″'"]/i.test(question);
  if (imperial) return {text:'Enter your length and width in metres so I can compare the external footprints.',href:'outdoor-pods.html#fit-check',link:'Open the fit checker'};
  const dimensions = question.match(/(\d+(?:[.,]\d+)?)\s*(?:metres?|meters?|m\b)?\s*(?:×|x\s*|\bby\b)\s*(\d+(?:[.,]\d+)?)/i);
  if (dimensions) return fitAdvice(Number(dimensions[1].replace(',','.')),Number(dimensions[2].replace(',','.')));
  const rules = [
    ['demo',/\b(demo|visit|address|where|try|bradford|location)\b/i],
    ['funding',/\b(fund\w*|invest\w*|cost\w*|pric\w*|partner\w*|profit\w*|financ\w*)\b/i],
    ['engineering',/\b(engineer\w*|planning|structur\w*|building control|insulat\w*|u.values?|thermal|frame)\b/i],
    ['fit-out',/\b(includ\w*|fitt\w*|fit.out|self.service|access|equipment|project\w*|floor\w*|security)\b/i],
    ['sizes',/\b(size\w*|dimension\w*|long|wide|length|width|xxl|xl|height|fit|x)\b/i]
  ];
  const match = rules.find(([,pattern])=>pattern.test(question));
  return match && answers.get(match[0]);
}

export const fallbackAdvice = {text:'Ask about length and width, what is included, engineering, funding or the Bradford demo. For site-specific questions, send a site enquiry.',href:'index.html#brief',link:'Contact Pro Golf Pod'};

export async function interpretQuestion(question) {
  if (typeof LanguageModel === 'undefined' || await LanguageModel.availability() !== 'available') return fallbackAdvice;
  const topics = [...answers.keys(),'unknown'];
  const session = await LanguageModel.create({initialPrompts:[{role:'system',content:'Classify the topic of an indoor golf pod enquiry. Use sizes for dimensions, fit-out for scope, engineering for planning or construction, funding for price and partnerships, demo for visiting. Select unknown for anything else.'}]});
  try {
    const value = await session.prompt(question,{responseConstraint:{type:'object',properties:{topic:{enum:topics}},required:['topic'],additionalProperties:false}});
    return answers.get(JSON.parse(value).topic) || fallbackAdvice;
  } finally {
    session.destroy();
  }
}

export async function registerPodTools() {
  const context = document.modelContext || navigator.modelContext;
  if (!context?.registerTool) return;
  const reply = value=>({content:[{type:'text',text:JSON.stringify(value)}]});
  await context.registerTool({
    name:'compare_pro_golf_pod_dimensions',
    description:'Read external dimensions and target clear widths for standard Pro Golf Pod concepts.',
    inputSchema:{type:'object',properties:{},additionalProperties:false},
    annotations:{readOnlyHint:true},
    execute:()=>reply(outdoorModels.map(model=>({...model,dimensions:'metres',concept:true})))
  });
  await context.registerTool({
    name:'check_pro_golf_pod_site_footprint',
    description:'Check which standard Pro Golf Pod shells fit in a usable rectangle in metres, as an initial footprint check.',
    inputSchema:{type:'object',properties:{length:{type:'number',minimum:.1,maximum:250},width:{type:'number',minimum:.1,maximum:250}},required:['length','width'],additionalProperties:false},
    annotations:{readOnlyHint:true},
    execute:({length,width})=>reply(fitAdvice(length,width))
  });
}
