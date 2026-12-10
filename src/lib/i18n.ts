export type Locale = "pt" | "en";

const pt = {
    vault_cta: "Quero receber",
    name: "Nome",
    email: "E-mail",
    whatsapp: "WhatsApp (com DDD)",
    consent: "Concordo em receber o material e comunicações por e-mail e WhatsApp. Posso cancelar quando quiser.",
    consent_email: "Concordo em receber o material e comunicações por e-mail. Posso cancelar quando quiser.",
    sending: "Enviando...",
    success_title: "Pronto! Confira seu e-mail.",
    success_body: "Enviamos o material para o e-mail informado. Se não aparecer em alguns minutos, olhe o spam.",
    error_generic: "Não deu certo. Confira os dados e tente de novo.",
    error_name: "Digite seu nome.",
    error_email: "E-mail inválido.",
    error_whatsapp: "WhatsApp inválido. Use DDD + número.",
    error_consent: "Marque a caixa de consentimento.",
    not_found: "Campanha não encontrada ou encerrada.",
  };

export type Dict = typeof pt;

const en: Dict = {
    vault_cta: "Send it to me",
    name: "Name",
    email: "Email",
    whatsapp: "WhatsApp (with country code)",
    consent: "I agree to receive the material and messages by email and WhatsApp. I can unsubscribe anytime.",
    consent_email: "I agree to receive the material and messages by email. I can unsubscribe anytime.",
    sending: "Sending...",
    success_title: "Done! Check your email.",
    success_body: "We sent the material to your email. If it doesn't show up in a few minutes, check spam.",
    error_generic: "Something went wrong. Check your details and try again.",
    error_name: "Enter your name.",
    error_email: "Invalid email.",
    error_whatsapp: "Invalid WhatsApp number.",
    error_consent: "Please tick the consent box.",
  not_found: "Campaign not found or closed.",
};

export function t(locale: string | undefined): Dict {
  return locale === "en" ? en : pt;
}

export const DEFAULT_CAMPAIGN_TEXT = {
  pt: {
    dm_text: "Aqui está seu acesso 🎁 Abra o cofre e deixe seu e-mail para receber: {link}",
    reply_ok: "Te mandei no direct! 📩",
    reply_fail: "Não consegui te mandar no direct 😕 Me chama no direct que eu te envio o link!",
    email_subject: "Seu presente chegou, {name} 🎁",
    email_body: "Oi {name}!\n\nAqui está o que você pediu:\n{link}\n\nAproveite!",
  },
  en: {
    dm_text: "Here's your access 🎁 Open the vault and leave your email to get it: {link}",
    reply_ok: "Sent it to your DMs! 📩",
    reply_fail: "I couldn't DM you 😕 Send me a message and I'll share the link!",
    email_subject: "Your gift is here, {name} 🎁",
    email_body: "Hi {name}!\n\nHere's what you asked for:\n{link}\n\nEnjoy!",
  },
};
