import { serve } from 'https://deno.land/std@0.168.0/http/server.ts'
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

function corsHeaders(req: Request) {
  const origin = req.headers.get('Origin')
  const allowed = origin && ['https://luniverscreatifdanais.fr', 'https://www.luniverscreatifdanais.fr', 'http://localhost:5173'].includes(origin) ? origin : 'https://luniverscreatifdanais.fr'
  return {
    'Access-Control-Allow-Origin': allowed,
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  }
}

function getClientIp(req: Request): string {
  return (
    req.headers.get('x-forwarded-for')?.split(',')[0].trim() ??
    req.headers.get('x-real-ip') ??
    'unknown'
  )
}

async function checkRateLimit(
  supabase: ReturnType<typeof createClient>,
  ip: string,
  endpoint: string,
  maxRequests: number,
  windowMinutes: number,
): Promise<boolean> {
  const since = new Date(Date.now() - windowMinutes * 60 * 1000).toISOString()
  const { count } = await supabase
    .from('rate_limit_log')
    .select('id', { count: 'exact', head: true })
    .eq('ip', ip)
    .eq('endpoint', endpoint)
    .gte('created_at', since)
  if ((count ?? 0) >= maxRequests) return false
  await supabase.from('rate_limit_log').insert({ ip, endpoint })
  return true
}

// â”€â”€â”€ Infos par type d'atelier â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
interface CatInfo {
  emoji: string
  couleur: string
  // Paragraphe d'intro aprÃ¨s "Bonjour [PrÃ©nom]" â€” peut contenir {ATELIER}
  message: string
  // Contenu HTML de la section "Ã€ prÃ©voir"
  apporter: string
  // Info stationnement (optionnel â€” uniquement si pertinent)
  stationnement?: string
}

function getCatInfo(categorie: string): CatInfo {
  const n = categorie.toLowerCase().normalize('NFD').replace(/[Ì€-Í¯]/g, '')

  if (n.includes('couture')) return {
    emoji: 'ðŸ§µ',
    couleur: '#ec4899',
    message: "Je me permets de vous contacter pour vous rappeler votre participation Ã  l'atelier <strong>{ATELIER}</strong>, qui aura lieu prochainement.",
    apporter: `
      <ul style="margin:8px 0 4px;padding-left:20px;color:#15803d;font-size:14px;line-height:1.8;">
        <li>Votre machine Ã  coudre et vos canettes !</li>
        <li>Une paire de ciseaux</li>
        <li>Une tenue confortable adaptÃ©e aux activitÃ©s manuelles</li>
        <li>Votre bonne humeur !</li>
      </ul>
      <p style="margin:8px 0 0;color:#15803d;font-size:14px;">Le reste du matÃ©riel pour l'atelier est fourni.</p>`,
    stationnement: "Des places de stationnement sont prÃ©vues dans la cour Ã  l'arriÃ¨re de la maison, merci de vous stationner de maniÃ¨re Ã  laisser la place Ã  6 voitures maximum.",
  }

  if (n.includes('macrame') || n.includes('macramÃ©')) return {
    emoji: 'ðŸª¢',
    couleur: '#f97316',
    message: "Je me permets de vous contacter pour vous rappeler votre participation Ã  l'atelier <strong>{ATELIER}</strong>, qui aura lieu prochainement.",
    apporter: `
      <ul style="margin:8px 0 4px;padding-left:20px;color:#15803d;font-size:14px;line-height:1.8;">
        <li>Une tenue confortable adaptÃ©e aux activitÃ©s manuelles</li>
        <li>Votre bonne humeur !</li>
      </ul>
      <p style="margin:8px 0 0;color:#15803d;font-size:14px;">Le reste du matÃ©riel pour l'atelier est fourni.</p>`,
    stationnement: "Des places de stationnement sont prÃ©vues dans la cour Ã  l'arriÃ¨re de la maison, merci de vous stationner de maniÃ¨re Ã  laisser la place Ã  6 voitures maximum.",
  }

  if (n.includes('resine') || n.includes('rÃ©sine') || n.includes('bijou')) return {
    emoji: 'ðŸ’Ž',
    couleur: '#8b5cf6',
    message: "Je me permets de vous contacter pour vous rappeler votre participation Ã  l'atelier <strong>{ATELIER}</strong>, qui aura lieu prochainement.",
    apporter: `
      <ul style="margin:8px 0 4px;padding-left:20px;color:#15803d;font-size:14px;line-height:1.8;">
        <li>Une tenue confortable adaptÃ©e aux activitÃ©s manuelles</li>
        <li>Votre bonne humeur !</li>
      </ul>
      <p style="margin:8px 0 0;color:#15803d;font-size:14px;">Le reste du matÃ©riel pour l'atelier est fourni.</p>`,
    stationnement: "Des places de stationnement sont prÃ©vues dans la cour Ã  l'arriÃ¨re de la maison, merci de vous stationner de maniÃ¨re Ã  laisser la place Ã  6 voitures maximum.",
  }

  return {
    emoji: 'ðŸŽ¨',
    couleur: '#14b8a6',
    message: "Un atelier crÃ©atif qui te promet un moment de dÃ©tente, de dÃ©couverte et de partage. Tu repartiras avec une crÃ©ation dont tu seras fiÃ¨re !",
    apporter: `<p style="margin:0;color:#15803d;font-size:14px;line-height:1.6;">Tout le matÃ©riel nÃ©cessaire est fourni. Ã€ trÃ¨s bientÃ´t !</p>`,
  }
}

function modeLabel(mode: string) {
  const labels: Record<string, string> = {
    cb: 'Carte bancaire', virement: 'Virement bancaire', cheque: 'ChÃ¨que', especes: 'EspÃ¨ces',
  }
  return labels[mode] ?? mode
}

function escapeHtml(str: string) {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

// â”€â”€â”€ Carte cadeau HTML (piÃ¨ce jointe) â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
function buildGiftCardHtml(params: {
  atelier_titre: string
  dateFormatted: string
  atelier_heure: string
  atelier_image_url: string
  gift_from: string
  gift_to: string
}) {
  const { atelier_titre, dateFormatted, atelier_heure, atelier_image_url, gift_from, gift_to } = params

  const safeImgUrl = atelier_image_url.replace(/'/g, '%27')
  const leftBg = safeImgUrl
    ? `background-image:url('${safeImgUrl}');background-size:cover;background-position:center;`
    : 'background:linear-gradient(135deg,#c4955a 0%,#8b6340 100%);'

  return `<!DOCTYPE html>
<html lang="fr">
<head>
<meta charset="UTF-8">
<title>Bon Cadeau â€” L'Univers CrÃ©atif d'AnaÃ¯s</title>
<style>
  /* polices système — pas de transmission IP tierce */
  *{box-sizing:border-box;margin:0;padding:0;}
  body{
    background:#e4dcd0;
    min-height:100vh;
    display:flex;align-items:center;justify-content:center;
    font-family:Georgia,'Times New Roman',serif;
  }
  .card{
    width:800px;height:520px;
    display:flex;
    border:2px solid #8b6340;
    box-shadow:0 12px 48px rgba(0,0,0,0.28);
  }
  .left{
    width:38%;
    position:relative;
    ${leftBg}
  }
  .left-overlay{
    position:absolute;inset:0;
    background:rgba(30,15,5,0.18);
  }
  .right{
    flex:1;
    background:#faf5ec;
    border-left:2px solid #8b6340;
    padding:36px 42px;
    display:flex;
    flex-direction:column;
    justify-content:space-between;
  }
  .bon-cadeau{
    font-family:'Playfair Display',Georgia,serif;
    font-size:40px;font-weight:700;
    color:#3a2112;
    text-align:center;
    letter-spacing:5px;
    text-transform:uppercase;
  }
  .hr{height:1px;background:#c4955a;margin:14px 0;}
  .label{
    font-family:Lato,Arial,sans-serif;
    font-size:9px;color:#8b6340;
    text-transform:uppercase;letter-spacing:1.8px;
    margin-bottom:3px;
  }
  .value{
    font-family:'Playfair Display',Georgia,serif;
    font-size:17px;font-weight:700;
    color:#3a2112;margin-bottom:16px;
  }
  .row{display:flex;gap:32px;}
  .footer{
    text-align:center;
    border-top:1px solid #d4c4a8;
    padding-top:14px;
  }
  .footer-name{
    font-family:'Playfair Display',Georgia,serif;
    font-size:15px;font-weight:700;
    color:#3a2112;margin-bottom:4px;
  }
  .footer-addr{
    font-family:Lato,Arial,sans-serif;
    font-size:11px;color:#8b6340;letter-spacing:0.5px;
  }
  @media print{
    body{background:white;min-height:auto;}
    .card{box-shadow:none;}
    @page{size:A5 landscape;margin:0;}
  }
</style>
</head>
<body>
<div class="card">
  <div class="left" style="${leftBg}">
    <div class="left-overlay"></div>
  </div>
  <div class="right">
    <div>
      <div class="bon-cadeau">BON CADEAU</div>
      <div class="hr"></div>
      <div class="label">pour un atelier de :</div>
      <div class="value">${escapeHtml(atelier_titre)}</div>
      <div class="row">
        <div>
          <div class="label">De la part de :</div>
          <div class="value">${escapeHtml(gift_from || 'â€”')}</div>
        </div>
        <div>
          <div class="label">Pour :</div>
          <div class="value">${escapeHtml(gift_to || 'â€”')}</div>
        </div>
      </div>
      <div class="label">Date de l'atelier :</div>
      <div class="value" style="margin-bottom:0;font-size:15px;">le ${escapeHtml(dateFormatted)} Ã  ${escapeHtml(atelier_heure)}</div>
    </div>
    <div class="footer">
      <div class="footer-name">Avec L'Univers CrÃ©atif d'AnaÃ¯s</div>
      <div class="footer-addr">7 Rue du PrÃ© aux Clercs &mdash; 44260 Prinquiau</div>
    </div>
  </div>
</div>
</body>
</html>`
}

// â”€â”€â”€ Email client (confirmation) â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
function buildEmailClient(params: {
  prenom: string; nom: string; atelier_titre: string; dateFormatted: string
  heure: string; duree: string; lieu: string; mode_paiement: string
  nb_personnes: number; personnes_sup: { prenom: string; nom: string; age: string }[]
  total: number; catInfo: CatInfo; stripeUrl: string; reference: string
  is_gift: boolean; gift_from: string; gift_to: string
}) {
  const { prenom, nom, atelier_titre, dateFormatted, heure, duree, lieu,
    mode_paiement, nb_personnes, personnes_sup, total, catInfo, stripeUrl, reference,
    is_gift, gift_from, gift_to } = params

  const allParticipants = [
    `${prenom} ${nom}`,
    ...(personnes_sup ?? []).map((p: { prenom: string; nom: string }) => `${p.prenom} ${p.nom}`),
  ]
  const participantsListHtml = allParticipants
    .map(name => `<span style="display:block;color:#374151;font-size:13px;font-weight:600;">â€¢ ${name}</span>`)
    .join('')

  // RÃ©soudre le placeholder {ATELIER} dans le message d'intro
  const introHtml = catInfo.message.replace('{ATELIER}', atelier_titre)

  const giftBlock = is_gift ? `
    <div style="background:#fff7ed;border:2px solid #f97316;border-radius:12px;padding:18px;margin:20px 0;">
      <p style="font-weight:900;color:#9a3412;margin:0 0 8px;font-size:15px;">ðŸŽ RÃ©servation en tant que cadeau</p>
      <p style="margin:0 0 6px;color:#c2410c;font-size:14px;"><strong>De la part de :</strong> ${escapeHtml(gift_from || 'â€”')}</p>
      <p style="margin:0 0 10px;color:#c2410c;font-size:14px;"><strong>Pour :</strong> ${escapeHtml(gift_to || 'â€”')}</p>
      <p style="margin:0;color:#9a3412;font-size:13px;">ðŸ“Ž Votre bon cadeau personnalisÃ© est joint Ã  cet e-mail. Vous pouvez l'imprimer ou le transmettre au bÃ©nÃ©ficiaire.</p>
    </div>` : ''

  const paiementBlock = (() => {
    if (mode_paiement === 'virement') return `
      <div style="background:#eff6ff;border:2px solid #3b82f6;border-radius:12px;padding:20px;margin:20px 0;text-align:center;">
        <p style="font-weight:900;color:#1e40af;margin:0 0 10px;font-size:15px;">ðŸ’³ Finalise ton paiement en ligne</p>
        <p style="margin:0 0 16px;color:#3b82f6;font-size:14px;">RÃ¨gle le montant de <strong>${total} â‚¬</strong> de faÃ§on sÃ©curisÃ©e via Stripe.</p>
        <a href="${stripeUrl}" style="display:inline-block;background:#635bff;color:white;font-weight:900;font-size:15px;padding:14px 28px;border-radius:10px;text-decoration:none;">
          ðŸ’³ Payer ${total} â‚¬ en ligne â†’
        </a>
        <p style="margin:14px 0 0;color:#6b7280;font-size:12px;">âš ï¸ Le rÃ¨glement doit Ãªtre effectuÃ© avant le dÃ©but de l'atelier.</p>
      </div>`
    if (mode_paiement === 'cheque') return `
      <div style="background:#f5f3ff;border:2px solid #8b5cf6;border-radius:12px;padding:16px;margin:20px 0;">
        <p style="font-weight:900;color:#6d28d9;margin:0 0 8px;font-size:15px;">ðŸ“ RÃ¨glement par chÃ¨que</p>
        <p style="margin:0;color:#6d28d9;font-size:14px;">ChÃ¨que Ã  l'ordre de <strong>L'Univers CrÃ©atif d'AnaÃ¯s</strong>, Ã  remettre le jour de l'atelier.</p>
      </div>`
    if (mode_paiement === 'especes') return `
      <div style="background:#fffbeb;border:2px solid #f59e0b;border-radius:12px;padding:16px;margin:20px 0;">
        <p style="font-weight:900;color:#92400e;margin:0 0 8px;font-size:15px;">ðŸ’µ RÃ¨glement en espÃ¨ces</p>
        <p style="margin:0;color:#92400e;font-size:14px;"><strong>L'appoint est obligatoire.</strong> RÃ¨glement sur place le jour de l'atelier.</p>
      </div>`
    return `
      <div style="background:#f0fdf4;border:2px solid #22c55e;border-radius:12px;padding:16px;margin:20px 0;">
        <p style="font-weight:900;color:#15803d;margin:0 0 8px;font-size:15px;">âœ… Paiement confirmÃ©</p>
        <p style="margin:0;color:#15803d;font-size:14px;">Ton paiement par carte bancaire a bien Ã©tÃ© enregistrÃ©. Merci !</p>
      </div>`
  })()

  const stationnementBlock = catInfo.stationnement
    ? `<div style="background:#fefce8;border:2px solid #fde047;border-radius:12px;padding:18px;margin:20px 0;">
        <p style="font-weight:900;color:#713f12;margin:0 0 8px;font-size:15px;">ðŸ…¿ï¸ Stationnement</p>
        <p style="margin:0;color:#854d0e;font-size:14px;line-height:1.6;">${catInfo.stationnement}</p>
      </div>`
    : ''

  const gdprBlock = `
    <div style="background:#f9fafb;border:1px solid #e5e7eb;border-radius:10px;padding:16px;margin:20px 0;">
      <p style="font-weight:700;color:#374151;margin:0 0 6px;font-size:13px;">ðŸ”’ Protection de vos donnÃ©es personnelles</p>
      <p style="margin:0 0 8px;color:#6b7280;font-size:12px;line-height:1.6;">
        Vous recevez cet e-mail dans le cadre de votre rÃ©servation Ã  un atelier. Vos donnÃ©es sont utilisÃ©es uniquement pour la gestion de votre inscription et des communications liÃ©es Ã  l'Ã©vÃ©nement.
      </p>
      <p style="margin:0;color:#6b7280;font-size:12px;line-height:1.6;">
        Pour toute question relative Ã  vos donnÃ©es personnelles ou pour exercer vos droits, vous pouvez me contacter Ã 
        <a href="mailto:univers.creatif.anais@outlook.com" style="color:#ec4899;">univers.creatif.anais@outlook.com</a>.
      </p>
    </div>`

  const contactBlock = `
    <div style="border-top:2px dashed #fbcfe8;padding-top:16px;margin-top:4px;">
      <p style="color:#6b7280;font-size:13px;margin:0 0 6px;">Si vous avez une question ou si vous ne pouvez finalement pas participer, merci de me prÃ©venir dÃ¨s que possible :</p>
      <p style="margin:4px 0;font-size:13px;color:#374151;">ðŸ“§ <a href="mailto:univers.creatif.anais@outlook.com" style="color:#ec4899;text-decoration:none;">univers.creatif.anais@outlook.com</a></p>
      <p style="margin:4px 0;font-size:13px;color:#374151;">ðŸ“ž <a href="tel:+33626711479" style="color:#ec4899;text-decoration:none;">06 26 71 14 79</a></p>
    </div>`

  return `<!DOCTYPE html>
<html lang="fr">
<head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head>
<body style="margin:0;padding:0;background:#f3f4f6;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;">
<table width="100%" cellpadding="0" cellspacing="0" style="background:#f3f4f6;padding:32px 16px;">
  <tr><td align="center">
    <table width="100%" style="max-width:580px;" cellpadding="0" cellspacing="0">
      <tr><td style="background:#1A1040;padding:32px 36px;text-align:center;border-radius:20px 20px 0 0;border:3px solid #1A1040;">
        <p style="color:#ffe500;font-size:26px;font-weight:900;margin:0;">âœ¨ L'Univers CrÃ©atif d'AnaÃ¯s</p>
        <p style="color:rgba(255,255,255,0.55);font-size:14px;margin:8px 0 0;">Confirmation de rÃ©servation</p>
      </td></tr>
      <tr><td style="background:#ffffff;padding:32px 36px;border-left:3px solid #1A1040;border-right:3px solid #1A1040;">
        <p style="font-size:22px;font-weight:900;color:#1A1040;margin:0 0 12px;">Bonjour ${prenom} ${catInfo.emoji}</p>
        <p style="color:#6b7280;font-size:15px;margin:0 0 24px;line-height:1.6;">${introHtml}</p>
        ${giftBlock}
        <div style="background:#fdf2f8;border:2px solid #fbcfe8;border-radius:16px;padding:22px;">
          <p style="font-weight:900;color:#1A1040;font-size:16px;margin:0 0 16px;">ðŸ“‹ RÃ©capitulatif de votre rÃ©servation</p>
          <table width="100%" cellpadding="0" cellspacing="0">
            <tr>
              <td style="padding:6px 0;color:#9ca3af;font-size:13px;width:42%;vertical-align:top;">ðŸŽ¨ Atelier</td>
              <td style="padding:6px 0;color:#1A1040;font-weight:700;font-size:14px;">${atelier_titre}</td>
            </tr>
            <tr>
              <td style="padding:6px 0;color:#9ca3af;font-size:13px;vertical-align:top;">ðŸ“… Date</td>
              <td style="padding:6px 0;color:#1A1040;font-weight:700;font-size:14px;text-transform:capitalize;">${dateFormatted}</td>
            </tr>
            <tr>
              <td style="padding:6px 0;color:#9ca3af;font-size:13px;vertical-align:top;">â° Horaire</td>
              <td style="padding:6px 0;color:#1A1040;font-weight:700;font-size:14px;">${heure} â€” durÃ©e ${duree}</td>
            </tr>
            <tr>
              <td style="padding:6px 0;color:#9ca3af;font-size:13px;vertical-align:top;">ðŸ“ Lieu</td>
              <td style="padding:6px 0;color:#1A1040;font-weight:700;font-size:14px;">${lieu}</td>
            </tr>
            <tr>
              <td style="padding:6px 0;color:#9ca3af;font-size:13px;vertical-align:top;">ðŸ‘¤ Participants</td>
              <td style="padding:6px 0;color:#1A1040;font-weight:700;font-size:14px;">${nb_personnes} personne${nb_personnes > 1 ? 's' : ''}</td>
            </tr>
            <tr>
              <td style="padding:2px 0 6px;color:#9ca3af;font-size:13px;vertical-align:top;">ðŸ‘¥ Inscrits</td>
              <td style="padding:2px 0 6px;">${participantsListHtml}</td>
            </tr>
            <tr>
              <td style="padding:6px 0;color:#9ca3af;font-size:13px;vertical-align:top;">ðŸ’³ RÃ¨glement</td>
              <td style="padding:6px 0;color:#1A1040;font-weight:700;font-size:14px;">${modeLabel(mode_paiement)}</td>
            </tr>
            <tr>
              <td style="padding:6px 0;color:#9ca3af;font-size:13px;vertical-align:top;">ðŸ”– RÃ©fÃ©rence</td>
              <td style="padding:6px 0;color:#1A1040;font-weight:700;font-size:14px;font-family:monospace;">${reference}</td>
            </tr>
            <tr>
              <td style="padding:10px 0 0;color:#9ca3af;font-size:13px;border-top:2px dashed #fbcfe8;vertical-align:top;">ðŸ’° Total</td>
              <td style="padding:10px 0 0;color:${catInfo.couleur};font-weight:900;font-size:22px;border-top:2px dashed #fbcfe8;">${total} â‚¬</td>
            </tr>
          </table>
        </div>
        ${paiementBlock}
        <div style="background:#f0fdf4;border:2px solid #86efac;border-radius:12px;padding:18px;margin:20px 0;">
          <p style="font-weight:900;color:#166534;margin:0 0 8px;font-size:15px;">ðŸŽ’ Ã€ prÃ©voir</p>
          ${catInfo.apporter}
        </div>
        ${stationnementBlock}
        ${gdprBlock}
        ${contactBlock}
      </td></tr>
      <tr><td style="background:#fdf2f8;padding:24px 36px;text-align:center;border-radius:0 0 20px 20px;border:3px solid #1A1040;border-top:2px solid #fbcfe8;">
        <p style="color:#1A1040;font-size:15px;margin:0 0 6px;">J'ai hÃ¢te de vous accueillir et de partager ce moment crÃ©atif avec vous.</p>
        <p style="color:#ec4899;font-weight:900;font-size:16px;margin:0 0 12px;">Ã€ trÃ¨s bientÃ´t ! ðŸŒ¸</p>
        <p style="color:#374151;font-size:13px;font-weight:700;margin:0 0 2px;">AnaÃ¯s</p>
        <p style="color:#374151;font-size:13px;margin:0 0 2px;">L'Univers CrÃ©atif d'AnaÃ¯s</p>
        <p style="color:#6b7280;font-size:12px;margin:0 0 2px;">06 26 71 14 79</p>
        <p style="color:#d1d5db;font-size:12px;margin:0;"><a href="https://luniverscreatifdanais.fr" style="color:#ec4899;text-decoration:none;">luniverscreatifdanais.fr</a></p>
      </td></tr>
    </table>
  </td></tr>
</table>
</body></html>`
}

// â”€â”€â”€ Email admin (notification) â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
function buildEmailAdmin(params: {
  prenom: string; nom: string; email: string; telephone: string
  atelier_titre: string; dateFormatted: string; heure: string; categorie: string
  mode_paiement: string; nb_personnes: number
  personnes_sup: { prenom: string; nom: string; age: string }[]
  total: number; nomOrga: string; reference: string
  is_gift: boolean; gift_from: string; gift_to: string
}) {
  const { prenom, nom, email, telephone, atelier_titre, dateFormatted, heure,
    categorie, mode_paiement, nb_personnes, personnes_sup, total, nomOrga, reference,
    is_gift, gift_from, gift_to } = params

  const modeEmoji: Record<string, string> = { cb: 'ðŸ’³', virement: 'ðŸ¦', cheque: 'ðŸ“', especes: 'ðŸ’µ' }
  const alerteVirement = mode_paiement === 'virement'
    ? `<div style="background:#eff6ff;border:2px solid #93c5fd;border-radius:10px;padding:12px;margin:14px 0;">
        <p style="font-weight:900;color:#1e40af;margin:0;font-size:14px;">ðŸ’³ Lien Stripe envoyÃ© au client pour paiement en ligne.</p>
        <p style="margin:6px 0 0;color:#3b82f6;font-size:13px;">La transaction apparaÃ®tra dans Stripe et sera synchronisÃ©e avec Indy.</p>
       </div>`
    : ''

  const giftAdminBlock = is_gift
    ? `<div style="background:#fff7ed;border:2px solid #f97316;border-radius:10px;padding:12px;margin:14px 0;">
        <p style="font-weight:900;color:#9a3412;margin:0 0 4px;font-size:14px;">ðŸŽ RÃ©servation cadeau</p>
        <p style="margin:2px 0;color:#c2410c;font-size:13px;"><strong>De la part de :</strong> ${escapeHtml(gift_from || 'â€”')}</p>
        <p style="margin:2px 0;color:#c2410c;font-size:13px;"><strong>Pour :</strong> ${escapeHtml(gift_to || 'â€”')}</p>
       </div>`
    : ''

  const supBlock = personnes_sup?.length > 0
    ? `<div style="margin:14px 0;">
        <p style="font-weight:700;color:#1A1040;font-size:14px;margin:0 0 6px;">ðŸ‘¥ Participants supplÃ©mentaires :</p>
        ${personnes_sup.map(p => `<p style="margin:3px 0;color:#6b7280;font-size:13px;">â€¢ ${p.prenom} ${p.nom} (${p.age} ans)</p>`).join('')}
       </div>`
    : ''

  return `<!DOCTYPE html>
<html lang="fr">
<head><meta charset="UTF-8"></head>
<body style="margin:0;padding:20px;background:#f3f4f6;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;">
<div style="max-width:520px;margin:0 auto;background:white;border-radius:16px;border:3px solid #1A1040;overflow:hidden;">
  <div style="background:#ffe500;padding:22px 28px;border-bottom:3px solid #1A1040;">
    <p style="font-weight:900;color:#1A1040;font-size:20px;margin:0;">ðŸŽŸï¸ Nouvelle rÃ©servation !</p>
    <p style="color:#1A1040;font-size:13px;margin:6px 0 0;opacity:0.7;">${categorie} â€” ${atelier_titre}</p>
    <p style="color:#1A1040;font-size:12px;margin:2px 0 0;opacity:0.6;">${nomOrga}</p>
  </div>
  <div style="padding:24px 28px;">
    <p style="font-weight:900;color:#1A1040;font-size:16px;margin:0 0 10px;">ðŸ‘¤ Client</p>
    <p style="margin:4px 0;color:#374151;font-size:15px;"><strong>${prenom} ${nom}</strong></p>
    <p style="margin:4px 0;color:#6b7280;font-size:14px;">ðŸ“§ <a href="mailto:${email}" style="color:#ec4899;">${email}</a></p>
    <p style="margin:4px 0;color:#6b7280;font-size:14px;">ðŸ“ž ${telephone || 'â€”'}</p>
    ${giftAdminBlock}
    ${supBlock}
    <div style="background:#f9fafb;border:2px solid #e5e7eb;border-radius:12px;padding:16px;margin:18px 0;">
      <p style="margin:4px 0;font-size:14px;color:#374151;">ðŸ“… <strong>${dateFormatted}</strong> Ã  <strong>${heure}</strong></p>
      <p style="margin:6px 0;font-size:14px;color:#374151;">ðŸ‘¤ <strong>${nb_personnes} participant${nb_personnes > 1 ? 's' : ''}</strong></p>
      <p style="margin:6px 0;font-size:14px;color:#374151;">${modeEmoji[mode_paiement] ?? 'ðŸ’³'} <strong>${modeLabel(mode_paiement)}</strong></p>
      <p style="margin:6px 0;font-size:13px;color:#6b7280;">RÃ©f. <strong style="font-family:monospace;">${reference}</strong></p>
      <p style="margin:10px 0 0;font-size:20px;font-weight:900;color:#ec4899;">Total : ${total} â‚¬</p>
    </div>
    ${alerteVirement}
  </div>
</div>
</body></html>`
}

// â”€â”€â”€ Handler â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders(req) })
  if (req.method !== 'POST') return new Response('Method Not Allowed', { status: 405, headers: corsHeaders(req) })

  try {
    const supabase = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,
    )

    // Rate limit : 10 réservations par IP par heure
    const ip = getClientIp(req)
    const allowed = await checkRateLimit(supabase, ip, 'reservation', 10, 60)
    if (!allowed) {
      return new Response(
        JSON.stringify({ error: 'Trop de réservations envoyées. Veuillez réessayer dans une heure.' }),
        { status: 429, headers: { ...corsHeaders(req), 'Content-Type': 'application/json', 'Retry-After': '3600' } },
      )
    }

    // â”€â”€ Lire la config Resend depuis les settings (mÃªme source que send-contact-email)
    const { data: rows } = await supabase
      .from('settings')
      .select('key, value')
      .in('key', ['email_provider', 'email_expediteur', 'email_nom', 'smtp_password', 'stripe_secret_key'])

    const s: Record<string, string> = {}
    ;(rows ?? []).forEach((r: { key: string; value: string }) => { s[r.key] = r.value || '' })

    const apiKey        = s['smtp_password']
    const adminEmail    = s['email_expediteur']
    const nomOrga       = s['email_nom']         || "L'Univers CrÃ©atif d'AnaÃ¯s"
    const stripeSecret  = s['stripe_secret_key'] || ''

    if (!apiKey || !adminEmail) {
      return new Response(
        JSON.stringify({ error: 'Resend non configurÃ©. VÃ©rifiez les Connecteurs dans le tableau de bord.' }),
        { status: 400, headers: { ...corsHeaders(req), 'Content-Type': 'application/json' } },
      )
    }

    const data = await req.json()
    const {
      atelier_titre, atelier_date, atelier_heure, atelier_duree, atelier_lieu,
      atelier_image_url,
      category_id, client_prenom, client_nom, client_email, client_telephone,
      mode_paiement, nb_personnes, personnes_sup, total,
      is_gift, gift_from, gift_to,
    } = data

    // GÃ©nÃ©rer une rÃ©fÃ©rence de rÃ©servation lisible
    const now = new Date()
    const datePart = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}${String(now.getDate()).padStart(2, '0')}`
    const randPart = String(Math.floor(Math.random() * 9000) + 1000)
    const reference = `RES-${datePart}-${randPart}`

    // RÃ©cupÃ©rer le nom de la catÃ©gorie
    let categorie = 'Atelier crÃ©atif'
    if (category_id) {
      const { data: cat } = await supabase
        .from('atelier_categories')
        .select('nom')
        .eq('id', category_id)
        .single()
      if (cat?.nom) categorie = cat.nom
    }

    const catInfo = getCatInfo(categorie)
    const dateFormatted = new Date(atelier_date + 'T00:00:00').toLocaleDateString('fr-FR', {
      weekday: 'long', day: 'numeric', month: 'long', year: 'numeric',
    })

    // â”€â”€ CrÃ©er un lien Stripe Checkout pour le paiement en ligne (mode virement)
    let stripeUrl = 'https://luniverscreatifdanais.fr/ateliers'
    if (mode_paiement === 'virement' && stripeSecret) {
      try {
        const params = new URLSearchParams({
          mode: 'payment',
          customer_email: client_email,
          'line_items[0][quantity]': '1',
          'line_items[0][price_data][currency]': 'eur',
          'line_items[0][price_data][unit_amount]': String(Math.round(total * 100)),
          'line_items[0][price_data][product_data][name]': atelier_titre,
          'line_items[0][price_data][product_data][description]': `${dateFormatted} â€” ${atelier_heure} â€” ${atelier_lieu}`,
          success_url: 'https://luniverscreatifdanais.fr/ateliers?paiement=confirme',
          cancel_url: 'https://luniverscreatifdanais.fr/ateliers',
        })
        const stripeRes = await fetch('https://api.stripe.com/v1/checkout/sessions', {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${stripeSecret}`,
            'Content-Type': 'application/x-www-form-urlencoded',
          },
          body: params.toString(),
        })
        if (stripeRes.ok) {
          const session = await stripeRes.json()
          if (session.url) stripeUrl = session.url
        } else {
          console.error('Stripe session error:', await stripeRes.text())
        }
      } catch (e) {
        console.error('Stripe session creation failed:', e)
      }
    }

    const htmlClient = buildEmailClient({
      prenom: client_prenom, nom: client_nom, atelier_titre, dateFormatted,
      heure: atelier_heure, duree: atelier_duree, lieu: atelier_lieu,
      mode_paiement, nb_personnes, personnes_sup: personnes_sup ?? [],
      total, catInfo, stripeUrl, reference,
      is_gift: !!is_gift, gift_from: gift_from || '', gift_to: gift_to || '',
    })

    const htmlAdmin = buildEmailAdmin({
      prenom: client_prenom, nom: client_nom, email: client_email, telephone: client_telephone,
      atelier_titre, dateFormatted, heure: atelier_heure, categorie,
      mode_paiement, nb_personnes, personnes_sup: personnes_sup ?? [],
      total, nomOrga, reference,
      is_gift: !!is_gift, gift_from: gift_from || '', gift_to: gift_to || '',
    })

    // â”€â”€ GÃ©nÃ©ration de la carte cadeau en piÃ¨ce jointe
    type Attachment = { filename: string; content: string }
    let clientAttachments: Attachment[] | undefined
    if (is_gift) {
      const giftHtml = buildGiftCardHtml({
        atelier_titre,
        dateFormatted,
        atelier_heure,
        atelier_image_url: atelier_image_url || '',
        gift_from: gift_from || '',
        gift_to: gift_to || '',
      })
      // Encode UTF-8 â†’ base64
      const encoder = new TextEncoder()
      const bytes = encoder.encode(giftHtml)
      let binary = ''
      for (let i = 0; i < bytes.length; i++) {
        binary += String.fromCharCode(bytes[i])
      }
      clientAttachments = [{ filename: 'bon-cadeau.html', content: btoa(binary) }]
    }

    // â”€â”€ Envoi des emails
    async function sendEmail(
      to: string, subject: string, html: string, replyTo?: string,
      attachments?: Attachment[],
    ) {
      const body: Record<string, unknown> = {
        from: `${nomOrga} <reservation@luniverscreatifdanais.fr>`,
        to: [to], subject, html,
      }
      if (replyTo) body['reply_to'] = replyTo
      if (attachments?.length) body['attachments'] = attachments
      const res = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      })
      if (!res.ok) throw new Error(await res.text())
    }

    const clientSubject = is_gift
      ? `ðŸŽ Votre rÃ©servation cadeau est confirmÃ©e â€” ${atelier_titre}`
      : `âœ… Ta rÃ©servation est confirmÃ©e â€” ${atelier_titre}`

    await Promise.all([
      sendEmail(client_email, clientSubject, htmlClient, undefined, clientAttachments),
      sendEmail(adminEmail, `ðŸŽŸï¸ Nouvelle rÃ©servation â€” ${client_prenom} ${client_nom} â€” ${atelier_titre}`, htmlAdmin, client_email),
    ])

    return new Response(JSON.stringify({ ok: true }), {
      headers: { ...corsHeaders(req), 'Content-Type': 'application/json' },
    })

  } catch (err) {
    console.error('[send-reservation-email]', err)
    return new Response(JSON.stringify({ error: String(err) }), {
      status: 500, headers: { ...corsHeaders(req), 'Content-Type': 'application/json' },
    })
  }
})
