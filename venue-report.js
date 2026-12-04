import {PDFDocument,StandardFonts,rgb} from './vendor/pdf-lib-1.17.1.esm.min.js';
import {decimal,money} from './venue-financials.js';

const palette = {
  ink:rgb(.075,.118,.13),
  cream:rgb(.969,.969,.933),
  white:rgb(1,1,1),
  lime:rgb(.725,.980,.224),
  muted:rgb(.29,.36,.33),
  rule:rgb(.76,.81,.75),
  pale:rgb(.9,.94,.85)
};
const date = new Intl.DateTimeFormat('en-GB',{dateStyle:'long',timeZone:'Europe/London'});
const formatMoney = value=>money.format(value).replace('−','-');
const percentage = value=>decimal.format(value)+'%';

export async function buildVenueReport({inputs,result,venue,logo,created=new Date()}) {
  const pdf = await PDFDocument.create();
  const page = pdf.addPage([595.28,841.89]);
  const normal = await pdf.embedFont(StandardFonts.Helvetica);
  const bold = await pdf.embedFont(StandardFonts.HelveticaBold);
  const mark = await pdf.embedPng(logo);
  const {width,height} = page.getSize();
  const left = 40, right = width-left;

  function text(value,x,y,size,options={}) {
    const font = options.bold ? bold : normal;
    const measured = font.widthOfTextAtSize(value,size);
    if (measured > (options.maxWidth || Infinity)) size *= options.maxWidth / measured;
    const aligned = options.right ? x-font.widthOfTextAtSize(value,size) : x;
    page.drawText(value,{x:aligned,y:height-y-size,size,font,color:options.color || palette.ink});
  }
  function rect(x,y,w,h,color) {
    page.drawRectangle({x,y:height-y-h,width:w,height:h,color});
  }
  function rule(y,start=left,end=right) {
    rect(start,y,end-start,.6,palette.rule);
  }

  pdf.setTitle('Pro Golf Pod | Venue Scenario');
  pdf.setAuthor('Pro Golf Pod');
  pdf.setSubject('Illustrative weekly golf simulator venue scenarios');
  pdf.setCreationDate(created);
  rect(0,0,width,height,palette.cream);
  rect(0,0,width,165,palette.ink);
  rect(0,164,width,2,palette.lime);
  const markWidth = 201;
  const markHeight = markWidth*mark.height/mark.width;
  page.drawImage(mark,{x:left,y:height-28-markHeight,width:markWidth,height:markHeight});
  text('Commercial planning',right,38,10,{bold:true,color:palette.lime,right:true});
  text('Venue scenario',left,77,31,{bold:true,color:palette.white});
  text(venue || 'Golf simulator venue',left,123,11,{color:palette.white});
  text('Prepared '+date.format(created),right,124,10,{color:palette.white,right:true});

  text('Weekly results',left,190,19,{bold:true});
  text('Each scenario varies booked hours. Figures exclude VAT.',left,217,10,{color:palette.muted});
  const tableTop = 242;
  const columns = [left+11,left+178,left+281,left+385,right-11];
  rect(left,tableTop,right-left,28,palette.ink);
  for (const [index,label] of ['Scenario','Booked bay-hours','Total takings','Costs entered','Balance'].entries()) {
    text(label,columns[index],tableTop+8,9.5,{bold:true,color:palette.white,right:index>0});
  }
  for (const [index,row] of result.scenarios.entries()) {
    const y = tableTop+28+index*33;
    if (index===1) rect(left,y,right-left,33,palette.pale);
    const values = [row.name,decimal.format(row.booked),formatMoney(row.totalTakings),formatMoney(row.totalCosts),formatMoney(row.balance)];
    values.forEach((value,i)=>text(value,columns[i],y+9,10.5,{bold:index===1 || i===4,right:i>0,maxWidth:i>1?96:120}));
    rule(y+33);
  }
  text('Break-even share of sellable hours',left,390,11,{bold:true});
  text(result.breakEven,right,389,12,{bold:true,right:true});
  text('Assumes the same percentage of bookings across the rate bands entered.',left,409,9.5,{color:palette.muted});
  text('Cautious uses 75% of expected demand. Busy uses 125%, capped at full capacity.',left,426,9.5,{color:palette.muted});

  text('Assumptions supplied',left,463,17,{bold:true});
  rule(491);
  const mid = left+(right-left+22)/2;
  const volume = [
    ['Simulator bays',String(inputs.bays)],
    ['Sellable hours per bay / week',decimal.format(inputs.hours)],
    ...result.bands.map(band=>[band.name,decimal.format(band.hours)+' h at '+formatMoney(band.rate)+' / '+percentage(band.occupancy)])
  ];
  const costs = [
    ['Variable cost per booked hour',formatMoney(inputs.variable)],
    ['Fixed operating costs',formatMoney(inputs.fixed)],
    ['Finance or lease costs',formatMoney(inputs.funding)],
    ['Other weekly takings',formatMoney(inputs.extras)],
    ['Direct cost of other takings',formatMoney(inputs.extrasCost)]
  ];
  for (const [index,[label,value]] of volume.entries()) {
    const y = 504+index*25;
    text(label,left,y,10,{bold:true,maxWidth:157});
    text(value,mid-15,y,10,{right:true,maxWidth:index>1?151:78});
  }
  for (const [index,[label,value]] of costs.entries()) {
    const y = 504+index*25;
    text(label,mid,y,10,{bold:true,maxWidth:166});
    text(value,right,y,10,{right:true,maxWidth:85});
  }
  rule(637);
  text('What the weekly balance includes',left,656,12,{bold:true});
  text('All takings entered, less the operating, finance and other costs entered above.',left,677,10);
  text('Upfront investment and tax are outside this weekly scenario. Results are illustrative.',left,695,10,{color:palette.muted});
  text('Contact Pro Golf Pod to review your assumptions alongside the site and proposed fit-out.',left,725,10,{bold:true});
  text('helpdesk@profacilities.co.uk',left,743,10,{color:palette.muted});

  rect(0,793,width,49,palette.ink);
  text('Pro Facilities Ltd trading as Pro Golf Pod | Company No. 07496043',left,809,8.6,{color:palette.white});
  text('1',right,809,8.6,{color:palette.white,right:true});
  return pdf.save();
}
