declare namespace Cloudflare {
  interface Env {
    DB?: D1Database;
    BUCKET?: R2Bucket;
    RESEND_API_KEY?: string;
    RESEND_FROM_EMAIL?: string;
    CONTACT_TO_EMAIL?: string;
    PUBLIC_GTM_ID?: string;
    PUBLIC_GA4_ID?: string;
    PUBLIC_META_PIXEL_ID?: string;
  }
}
