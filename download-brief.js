const pageWidth = 595.28;
const pageHeight = 841.89;
const margin = 38;
const contentWidth = pageWidth - 2 * margin;
const footerSpace = 60;
const dateFormat = new Intl.DateTimeFormat('en-GB', {dateStyle:'long', timeZone:'Europe/London'});

async function embedVisual(pdf, src) {
  const image = new Image();
  image.src = new URL(src, import.meta.url).href;
  await image.decode();
  const scale = Math.min(1, 1440 / image.naturalWidth, 1100 / image.naturalHeight);
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(image.naturalWidth * scale);
  canvas.height = Math.round(image.naturalHeight * scale);
  const context = canvas.getContext('2d');
  context.fillStyle = '#f2f3eb';
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.drawImage(image, 0, 0, canvas.width, canvas.height);
  const jpeg = await new Promise(resolve => canvas.toBlob(resolve, 'image/jpeg', .9));
  if (!jpeg) throw new Error('The brief image could not be prepared.');
  return pdf.embedJpg(await jpeg.arrayBuffer());
}

function wrap(value, width, measure) {
  return value.split(/\r\n?|\n/).flatMap(paragraph => {
    const lines = [];
    let line = '';
    for (const word of paragraph.trim().split(/\s+/)) {
      const candidate = line ? line + ' ' + word : word;
      if (measure(candidate) <= width) {
        line = candidate;
        continue;
      }
      if (line) lines.push(line);
      line = '';
      for (const character of word) {
        if (measure(line + character) > width && line) {
          lines.push(line);
          line = '';
        }
        line += character;
      }
    }
    return [...lines, line];
  });
}

export async function createBriefPdf({title, details, image, imageLabel, followUp}) {
  const {PDFDocument, StandardFonts, rgb} = await import('./vendor/pdf-lib-1.17.1.esm.min.js');
  const pdf = await PDFDocument.create();
  pdf.setTitle('Pro Golf Pod | ' + title);
  pdf.setAuthor('Pro Golf Pod');
  const [regular, bold, logo, visual] = await Promise.all([
    pdf.embedFont(StandardFonts.Helvetica),
    pdf.embedFont(StandardFonts.HelveticaBold),
    fetch(new URL('pro-golf-pod-report-logo.png', import.meta.url)).then(response => {
      if (!response.ok) throw new Error('The brief logo could not be loaded.');
      return response.arrayBuffer();
    }).then(bytes => pdf.embedPng(bytes)),
    embedVisual(pdf, image)
  ]);
  const ink = rgb(.09,.15,.12);
  const muted = rgb(.24,.34,.29);
  const paper = rgb(.976,.976,.949);
  const lime = rgb(.735,.98,.27);
  const rule = rgb(.80,.84,.78);
  const white = rgb(1,1,1);
  const date = dateFormat.format(new Date());
  let page;
  let y;

  function addPage(first) {
    page = pdf.addPage([pageWidth, pageHeight]);
    const headerHeight = first ? 151 : 94;
    page.drawRectangle({x:0,y:0,width:pageWidth,height:pageHeight,color:paper});
    page.drawRectangle({x:0,y:pageHeight-headerHeight,width:pageWidth,height:headerHeight,color:ink});
    page.drawRectangle({x:0,y:pageHeight-headerHeight-3,width:pageWidth,height:3,color:lime});
    const logoSize = logo.scaleToFit(first ? 160 : 130,40);
    page.drawImage(logo,{x:margin,y:pageHeight-25-logoSize.height,...logoSize});
    const titleSize = first ? 34 : 21;
    page.drawText(title,{x:margin,y:pageHeight-headerHeight+27,size:titleSize,font:bold,color:white});
    const dateSize = 9;
    page.drawText(date,{x:pageWidth-margin-regular.widthOfTextAtSize(date,dateSize),y:pageHeight-38,size:dateSize,font:regular,color:white});
    y = pageHeight-headerHeight-27;
  }

  // Use canvas only for visitor-entered characters outside the PDF font's encoding.
  const canvas = document.createElement('canvas');
  const context = canvas.getContext('2d');
  const size = 11;
  const lineHeight = 15;
  const fontFamily = 'Arial, sans-serif';
  const fontSyntax = size + 'px ' + fontFamily;
  function measure(line) {
    try {
      return regular.widthOfTextAtSize(line, size);
    } catch {
      context.font = fontSyntax;
      return context.measureText(line).width;
    }
  }
  async function drawValue(line, x) {
    if (!line) return;
    try {
      page.drawText(line,{x,y,size,font:regular,color:ink});
    } catch {
      const width = Math.ceil(measure(line)) + 2;
      const height = lineHeight + 6;
      canvas.width = width * 3;
      canvas.height = height * 3;
      context.scale(3,3);
      context.font = fontSyntax;
      context.fillStyle = '#17261f';
      context.fillText(line,0,lineHeight);
      const bitmap = await pdf.embedPng(canvas.toDataURL('image/png'));
      page.drawImage(bitmap,{x,y:y+lineHeight-height,width,height});
    }
  }

  addPage(true);
  const imageHeight = 172;
  page.drawRectangle({x:margin,y:y-imageHeight,width:contentWidth,height:imageHeight,color:rgb(.916,.936,.90)});
  const visualSize = visual.scaleToFit(contentWidth,imageHeight);
  page.drawImage(visual,{x:margin+(contentWidth-visualSize.width)/2,y:y-imageHeight+(imageHeight-visualSize.height)/2,...visualSize});
  if (imageLabel) {
    page.drawText(imageLabel,{x:margin+9,y:y-imageHeight+10,size:9,font:bold,color:muted});
  }
  y -= imageHeight + 33;
  page.drawText('Project details',{x:margin,y,size:15,font:bold,color:ink});
  y -= 24;
  const labelWidth = 137;
  for (const [label, value] of details) {
    const lines = wrap(String(value), contentWidth-labelWidth, measure);
    const needed = lines.length * lineHeight + 12;
    if (y - Math.min(needed, 58) < footerSpace) addPage(false);
    page.drawLine({start:{x:margin,y:y+10},end:{x:pageWidth-margin,y:y+10},thickness:.6,color:rule});
    page.drawText(label,{x:margin,y,size:10,font:bold,color:muted});
    for (const line of lines) {
      if (y < footerSpace) {
        addPage(false);
        page.drawText(label + ' (continued)',{x:margin,y,size:9,font:bold,color:muted});
      }
      await drawValue(line, margin + labelWidth);
      y -= lineHeight;
    }
    y -= 10;
  }

  if (y < footerSpace + 48) addPage(false);
  page.drawText('To discuss at your site review',{x:margin,y:y-5,size:14,font:bold,color:ink});
  y -= 26;
  for (const line of wrap(followUp,contentWidth,measure)) {
    if (y < footerSpace) addPage(false);
    await drawValue(line, margin);
    y -= lineHeight;
  }

  pdf.getPages().forEach((sheet, index) => {
    sheet.drawLine({start:{x:margin,y:49},end:{x:pageWidth-margin,y:49},thickness:.6,color:rule});
    sheet.drawText('PRO GOLF POD  /  helpdesk@profacilities.co.uk',{x:margin,y:31,size:9,font:regular,color:muted});
    const number = (index + 1) + ' / ' + pdf.getPageCount();
    sheet.drawText(number,{x:pageWidth-margin-regular.widthOfTextAtSize(number,9),y:31,size:9,font:regular,color:muted});
  });
  return pdf.save();
}

export async function downloadBrief(brief, filename, status) {
  status.textContent = 'Preparing your PDF…';
  try {
    const pdf = await createBriefPdf(brief);
    const url = URL.createObjectURL(new Blob([pdf], {type:'application/pdf'}));
    const link = Object.assign(document.createElement('a'), {href:url,download:filename});
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 30_000);
    status.textContent = 'Your PDF brief is ready to share.';
  } catch {
    status.textContent = 'The PDF could not be prepared. Try downloading it again.';
  }
}
