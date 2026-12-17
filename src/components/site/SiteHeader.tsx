import { getPublicSettings } from "@/lib/settings";
import { whatsappChatUrl } from "@/lib/whatsapp";
import { copy } from "@/lib/copy";
import { HeaderBar } from "./HeaderBar";

/** spec 3.2-3.3. Server part: reads the settings the mobile drawer needs. */
export async function SiteHeader() {
  const settings = await getPublicSettings();
  return (
    <HeaderBar
      phone={settings.phone}
      whatsappUrl={settings.whatsapp ? whatsappChatUrl(settings.whatsapp, copy.footer.whatsappText) : ""}
      cartCount={0}
    />
  );
}
