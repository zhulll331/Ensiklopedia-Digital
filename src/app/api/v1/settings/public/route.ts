import { apiOk } from "@/lib/server/http";
import {
  parseFeatureCardsSetting,
  parseHeroSlidesSetting,
  parseHomeAboutMediaSetting,
} from "@/modules/admin/ops-schemas";
import { getPublicSiteSettingsAsync } from "@/modules/admin/ops-service";
import { getPublishedStatsAsync } from "@/modules/content/service";

export async function GET() {
  const [stats, settings] = await Promise.all([
    getPublishedStatsAsync(),
    getPublicSiteSettingsAsync(),
  ]);

  const slides = parseHeroSlidesSetting(settings.hero_slides_json, settings);
  const aboutMedia = parseHomeAboutMediaSetting(settings.home_about_media_json);
  const featureCards = parseFeatureCardsSetting(settings.feature_cards_json);

  return apiOk({
    app_name: "Ensiklopedia Digital Megalitik Banyuwangi",
    short_name: "EDMB",
    target_grades: [3, 4],
    site_logo_url: settings.site_logo_url,
    hero: {
      greeting: slides[0]?.badge ?? "Selamat datang di EDMB",
      title: settings.hero_title,
      subtitle: settings.hero_subtitle,
      slogan: settings.hero_slogan,
      slides,
    },
    about_media: aboutMedia,
    feature_cards: featureCards,
    stats,
    contact: {
      organization: settings.contact_org_name,
      privacy_email: settings.contact_email,
      privacy_notice_summary: settings.privacy_notice_summary,
    },
  }, { publicCache: true });
}
