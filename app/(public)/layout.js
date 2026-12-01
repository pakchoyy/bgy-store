import { fetchStoreShell } from '@/lib/store-shell';
import { themeStyle } from '@/lib/store-theme';
import ScrollToTopButton from '@/components/public/ScrollToTopButton';
import AnalyticsTracker from '@/components/public/AnalyticsTracker';
import VoucherCapture from '@/components/public/VoucherCapture';
import PwaSetup from '@/components/public/PwaSetup';
import PromoSoal from '@/components/public/PromoSoal';
export default async function PublicLayout({children}) {
  const {settings}=await fetchStoreShell();
  return <div className="store-theme" data-button-style={settings.theme_button_style || 'solid'} data-motion={settings.animations_enabled === 'false' ? 'off' : 'on'} style={themeStyle(settings)}>{children}<ScrollToTopButton /><AnalyticsTracker /><VoucherCapture /><PwaSetup /><PromoSoal /></div>;
}
