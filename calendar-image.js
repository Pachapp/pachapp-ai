// The month calendar that guests get as a picture: green = free, red = booked. No guest names.
const fs = require('fs');
const path = require('path');
const FONTS = ['LiberationSans-Regular.ttf', 'LiberationSans-Bold.ttf'].map(function(f){ return path.join(__dirname, 'fonts', f); });
let _logo = null;
function logo(){
  if(_logo === null) _logo = 'data:image/png;base64,' + fs.readFileSync(path.join(__dirname, 'logo-white.png')).toString('base64');
  return _logo;
}
const MONTHS = ['January','February','March','April','May','June','July','August','September','October','November','December'];

// booked: Set of day numbers. firstFree: days before it are over and shown grey.
function calendarSvg(year, month, booked, firstFree){
  const days = new Date(year, month + 1, 0).getDate();
  const skip = (new Date(year, month, 1).getDay() + 6) % 7;
  const rows = Math.ceil((skip + days) / 7);
  const bottom = 138 + rows * 69;
  const text = function(x, y, size, fill, s, more){ return '<text x="' + x + '" y="' + y + '" font-size="' + size + '" fill="' + fill + '" ' + (more || 'text-anchor="middle"') + '>' + s + '</text>'; };
  const box = function(x, y, w, h, r, fill){ return '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="' + r + '" fill="' + fill + '"/>'; };
  const bold = 'text-anchor="middle" font-weight="700"';
  let out = box(0, 0, 540, 88, 0, '#24401a')
    + '<image x="24" y="18" width="131" height="52" preserveAspectRatio="xMinYMid meet" href="' + logo() + '"/>'
    + text(516, 48, 30, '#ffffff', MONTHS[month] + ' ' + year, 'text-anchor="end" font-weight="700"')
    + text(516, 71, 15, '#d8e2d3', 'Pool Villa, Wayanad', 'text-anchor="end"');
  ['Mon','Tue','Wed','Thu','Fri','Sat','Sun'].forEach(function(w, i){ out += text(51 + i * 73, 119, 14, '#6b7566', w, bold); });
  for(let d = 1; d <= days; d++){
    const i = skip + d - 1, x = 18 + (i % 7) * 73, y = 131 + Math.floor(i / 7) * 69;
    const past = d < firstFree, taken = !past && booked.has(d);
    out += box(x, y, 66, 62, 12, past ? '#f1f1ee' : taken ? '#c0392b' : '#e4f1dc')
      + text(x + 33, y + (taken ? 30 : 40), 24, past ? '#a9ada5' : taken ? '#ffffff' : '#1d2b1a', d, bold);
    if(taken) out += text(x + 33, y + 49, 12, '#ffffff', 'Booked');
  }
  out += box(178, bottom + 12, 18, 18, 5, '#e4f1dc') + text(204, bottom + 27, 17, '#1d2b1a', 'Free', 'font-weight="700"')
    + box(270, bottom + 12, 18, 18, 5, '#c0392b') + text(296, bottom + 27, 17, '#1d2b1a', 'Booked', 'font-weight="700"')
    + text(270, bottom + 62, 17, '#1d2b1a', 'Reply with the date you want');
  const height = bottom + 82;
  return '<svg xmlns="http://www.w3.org/2000/svg" width="540" height="' + height + '" viewBox="0 0 540 ' + height + '" font-family="Liberation Sans">'
    + box(0, 0, 540, height, 0, '#ffffff') + out + '</svg>';
}

function calendarPng(year, month, booked, firstFree){
  const Resvg = require('@resvg/resvg-js').Resvg;
  return new Resvg(calendarSvg(year, month, booked, firstFree), {fitTo: {mode: 'width', value: 1080}, font: {fontFiles: FONTS, loadSystemFonts: false, defaultFontFamily: 'Liberation Sans'}}).render().asPng();
}

module.exports = {calendarPng, calendarSvg};
