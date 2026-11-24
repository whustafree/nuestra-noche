import type { Postcard } from '../types';

export type PostcardFields = {
  to: string;
  message: string;
  place: string;
  time: string;
  signature: string;
  photoBase64?: string | null;
  signaturePath?: string | null;
};

function esc(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function nl2br(value: string): string {
  return esc(value).replace(/\n/g, '<br>');
}

const theme: Record<Postcard['tone'], { bg: string; ink: string; accent: string }> = {
  romantic: { bg: '#5a1822', ink: '#F3E9DC', accent: '#C9A227' },
  spicy: { bg: '#3d0b12', ink: '#F6E7DD', accent: '#E0554B' },
  invite: { bg: '#4a3018', ink: '#F6EFE2', accent: '#D8B45A' },
  playful: { bg: '#4a2020', ink: '#F3E9DC', accent: '#C9A227' },
  tender: { bg: '#3d2a22', ink: '#F3E9DC', accent: '#C9A227' },
};

const moon = `
<svg viewBox="0 0 120 150" width="74" height="92" fill="none" stroke="ACCENT" stroke-width="1.4" stroke-linejoin="round">
  <path d="M62 30a38 38 0 1 0 0 76 30 30 0 0 1 0-76z"/>
  <path d="M92 36l2.2 6 6 2.2-6 2.2-2.2 6-2.2-6-6-2.2 6-2.2z" fill="ACCENT" stroke="none"/>
</svg>`;

/** HTML A6 (105 x 148 mm) con anverso y reverso, listo para expo-print. */
export function postcardHtml(postcard: Postcard, fields: PostcardFields, vip: boolean): string {
  const t = theme[postcard.tone];
  const message = fields.message.trim() || postcard.text;
  const meta = [fields.place, fields.time].filter(Boolean).join(' · ');
  const watermark = vip
    ? ''
    : '<div style="position:absolute;bottom:8px;left:0;right:0;text-align:center;font-size:6px;letter-spacing:2px;color:rgba(243,233,220,.35)">HECHO CON NUESTRA NOCHE</div>';

  return `<!DOCTYPE html>
<html lang="es"><head><meta charset="utf-8"><style>
  @page { size: A6 portrait; margin: 0; }
  * { box-sizing: border-box; }
  html,body { margin:0; padding:0; width:105mm; height:148mm; }
  .page { width:105mm; height:148mm; position:relative; overflow:hidden; page-break-after: always; }
  .front {
    background: radial-gradient(120% 90% at 20% 0%, ${t.bg} 0%, #2a0b10 100%);
    color:${t.ink}; display:flex; flex-direction:column; align-items:center;
    justify-content:center; text-align:center; font-family:Georgia,serif;
  }
  .front::before { content:""; position:absolute; inset:3mm; border:0.4mm solid rgba(201,162,39,.45); }
  .brand { font-family:Arial,sans-serif; font-size:8px; letter-spacing:4px; color:${t.accent}; margin-bottom:10mm; }
  .quote { font-size:20px; font-style:italic; line-height:1.45; padding:0 9mm; }
  .to { font-family:Arial,sans-serif; font-size:8px; letter-spacing:2px; text-transform:uppercase;
        color:rgba(243,233,220,.6); margin-bottom:5mm; }
  .meta { font-family:Arial,sans-serif; font-size:8px; letter-spacing:1px; margin-top:7mm; color:${t.accent}; }
  .sign { font-size:13px; font-style:italic; margin-top:5mm; opacity:.85; }
  .photo { width:24mm; height:24mm; border-radius:12mm; object-fit:cover;
           border:0.4mm solid rgba(201,162,39,.7); margin-bottom:7mm; }
  .ink { margin-top:4mm; }
  .seal { position:absolute; bottom:9mm; width:11mm; height:11mm; border-radius:50%;
          background:radial-gradient(circle at 35% 30%, #9a2d3b, #5a1420);
          border:0.3mm solid rgba(201,162,39,.6); display:flex; align-items:center; justify-content:center;
          font-family:Georgia,serif; font-size:9px; color:${t.accent}; }
  .back { background:#F3E9DC; color:#3c0f16; padding:7mm; font-family:Georgia,serif; }
  .back::before { content:""; position:absolute; inset:3mm; border:0.3mm solid rgba(201,162,39,.6); }
  .stamp { position:absolute; top:7mm; right:7mm; width:14mm; height:17mm;
           border:0.3mm dashed rgba(107,31,42,.4); font-family:Arial,sans-serif; font-size:6px;
           display:flex; align-items:center; justify-content:center; color:rgba(107,31,42,.5); }
  .lines { margin-top:22mm; }
  .line { border-bottom:0.3mm solid rgba(107,31,42,.28); height:0; margin-bottom:9mm; }
  .foot { position:absolute; bottom:8mm; left:0; right:0; text-align:center; font-style:italic; font-size:11px;
          color:rgba(107,31,42,.65); }
</style></head><body>
  <div class="page front">
    ${fields.photoBase64 ? `<img class="photo" src="data:image/jpeg;base64,${fields.photoBase64}" />` : moon.replace(/ACCENT/g, t.accent)}
    <div class="brand">NUESTRA NOCHE</div>
    ${fields.to ? `<div class="to">Para ${esc(fields.to)}</div>` : ''}
    <div class="quote">${nl2br(message)}</div>
    ${meta ? `<div class="meta">${esc(meta)}</div>` : ''}
    ${fields.signaturePath
      ? `<svg class="ink" width="150" height="42" viewBox="0 0 150 42" fill="none"><path d="${fields.signaturePath}" stroke="${t.ink}" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>`
      : fields.signature ? `<div class="sign">${esc(fields.signature)}</div>` : ''}
    <div class="seal">NN</div>
    ${watermark}
  </div>
  <div class="page back">
    <div class="stamp">SELLO</div>
    <div class="lines"><div class="line"></div><div class="line"></div><div class="line"></div><div class="line"></div></div>
    <div class="foot">Para los dos.</div>
  </div>
</body></html>`;
}
