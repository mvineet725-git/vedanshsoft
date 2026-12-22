export const COMPANY_NAME = "Vedansh Software Services";

// The live domain (the bare vedanshsoft.com redirects here). Canonical URLs, link-preview
// images and structured data use it. Keep in step with index.html, public/robots.txt and
// public/sitemap.xml. This file has no imports so vite.config.ts can load it in Node.
export const SITE_URL = "https://www.vedanshsoft.com";
export const COMPANY_PHONE_DISPLAY = "+91 91724 76575";
export const COMPANY_PHONE_TEL = "+919172476575";
export const COMPANY_EMAIL = "vedanshsoft@gmail.com";
export const WHATSAPP_NUMBER = "919172476575";

// Date of the current privacy policy text. Change it whenever the text changes: it is shown on the
// page and saved with every inquiry as the version the visitor agreed to.
export const PRIVACY_POLICY_DATE = "2026-12-18";

// Online demo booking page: the owner's Google Calendar appointment schedule "Free Demo –
// SocietySphere / EducationSphere" (added 18 Dec 2026). The "Book a demo time" buttons show
// only while this is set; set it to "" to hide them everywhere.
export const DEMO_BOOKING_URL = "https://calendar.app.google/4kXPcC5JfvinYgqFA";

// SocietySphere's official social accounts (links given by the owner, 18 Dec 2026). Shown in the
// footer and on the Contact page as "Follow SocietySphere", and as sameAs in its structured data.
export const SOCIETYSPHERE_SOCIAL_LINKS = [
  { network: "instagram", label: "Instagram", url: "https://www.instagram.com/societysphere_india/" },
  { network: "facebook", label: "Facebook", url: "https://www.facebook.com/profile.php?id=61597128706427" },
  { network: "youtube", label: "YouTube", url: "https://www.youtube.com/@societysphere_india" },
] as const;

export const COMPANY_ADDRESS_LINE1 = "Plot No 106, Mangalmurti Colony";
export const COMPANY_ADDRESS_LINE2 = "Near ITI College, Wanadongri";
export const COMPANY_ADDRESS_CITY = "Nagpur";
export const COMPANY_ADDRESS_STATE = "Maharashtra";
export const COMPANY_ADDRESS_POSTAL_CODE = "441110";
export const COMPANY_ADDRESS_COUNTRY = "India";
export const COMPANY_ADDRESS_FULL = `${COMPANY_ADDRESS_LINE1}, ${COMPANY_ADDRESS_LINE2}, ${COMPANY_ADDRESS_CITY}, ${COMPANY_ADDRESS_STATE} - ${COMPANY_ADDRESS_POSTAL_CODE}, ${COMPANY_ADDRESS_COUNTRY}`;
export const COMPANY_ADDRESS_MAPS_QUERY = encodeURIComponent(COMPANY_ADDRESS_FULL);

export function whatsappLink(message: string): string {
  return `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`;
}
