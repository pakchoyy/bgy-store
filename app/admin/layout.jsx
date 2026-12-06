import MobileTableLabels from '@/components/admin/MobileTableLabels'
import { redirect } from 'next/navigation';
import Link from 'next/link';
import { createClient } from '@/lib/supabase-server';
import { getAdminUser } from '@/lib/admin-auth';
import AdminMobileNav from '@/components/admin/AdminMobileNav';
import AdminDesktopSidebar from '@/components/admin/AdminDesktopSidebar';
import { AdminProvider } from '@/components/admin/AdminProvider';

async function getAdminCounts(supabase, isDemo) {
  if (isDemo) return { orders: 0, reviews: 0 };
  try {
    let [ordersResult, reviewsResult] = await Promise.all([
      supabase
        .from('orders')
        .select('id', { count: 'exact', head: true })
        .is('admin_read_at', null),
      supabase
        .from('product_reviews')
        .select('id', { count: 'exact', head: true })
        .eq('is_approved', false),
    ]);
    if (ordersResult.error) {
      ordersResult = await supabase
        .from('orders')
        .select('id', { count: 'exact', head: true })
        .in('status', ['pending', 'paid']);
    }
    return {
      orders: ordersResult.count || 0,
      reviews: reviewsResult.count || 0,
    };
  } catch {
    return { orders: 0, reviews: 0 };
  }
}

export default async function AdminLayout({ children }) {
  const supabase = await createClient();
  const user = await getAdminUser(supabase);

  const isDemo = !process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL === 'your_supabase_url';

  if (!isDemo && !user) {
    redirect('/login');
  }

  const counts = await getAdminCounts(supabase, isDemo);

  return (
    <AdminProvider>
      <div className="admin-root flex min-h-screen flex-col bg-[#f4f7f6] lg:flex-row">
        <MobileTableLabels />
        <Sidebar counts={counts} />
        <div className="flex-1 lg:pl-64">
          <Header />
          <main className="p-4 pb-24 md:p-5 lg:pb-8">
            <div className="mx-auto w-full max-w-6xl">
              {children}
            </div>
          </main>
        </div>
      </div>
    </AdminProvider>
  );
}

function Sidebar({ counts }) {
  const menuGroups = [
    {
      label: 'Toko',
      items: [
        { href: '/admin/produk', label: 'Produk', icon: 'package' },
        { href: '/admin/pesanan', label: 'Pesanan', icon: 'shopping-cart', countKey: 'orders' },
        { href: '/admin/pelanggan', label: 'Pelanggan', icon: 'users' },
        { href: '/admin/analytics', label: 'Analytics', icon: 'chart' },
        { href: '/admin/reviews', label: 'Review & Notifikasi', icon: 'star', countKey: 'reviews', also: ['/admin/notifikasi'] },
        { href: '/admin/halaman', label: 'Halaman, Menu, Kategori', icon: 'file-text', also: ['/admin/navigation', '/admin/kategori'] },
      ],
    },
    {
      label: 'Tampilan',
      items: [
        { href: '/admin/homepage', label: 'Tampilan Toko', icon: 'palette', also: ['/admin/theme', '/admin/promo-produk'] },
        { href: '/admin/footer', label: 'Footer', icon: 'rectangle' },
        { href: '/admin/announcement', label: 'Pengumuman', icon: 'megaphone' },
      ],
    },
    {
      label: 'Lainnya',
      items: [
        { href: '/admin/voucher', label: 'Voucher & Kupon', icon: 'ticket' },
        { href: '/admin/settings', label: 'Sistem', icon: 'settings' },
        { href: '/admin/seo', label: 'SEO', icon: 'search' },
      ],
    },
    {
      label: 'Sistem (jarang dipakai)',
      items: [
        { href: '/admin/backup', label: 'Backup Data', icon: 'database' },
        { href: '/admin/recycle-bin', label: 'Recycle Bin', icon: 'trash' },
        { href: '/admin/custom-404', label: '404 & Error Log', icon: 'alert-circle', also: ['/admin/error-log'] },
      ],
    },
  ];

  return (
    <>
    <AdminMobileNav menuGroups={menuGroups} counts={counts} />
    <AdminDesktopSidebar menuGroups={menuGroups} counts={counts} />
    </>
  );
}

function Header() {
  return (
    <header className="sticky top-0 z-30 hidden h-14 items-center justify-end border-b border-white/70 bg-white/80 px-4 shadow-sm backdrop-blur lg:flex lg:px-6">
      <div className="flex items-center gap-3">
        <form action="/auth/signout" method="post">
          <button
            type="submit"
            aria-label="Keluar dari admin"
            className="flex h-10 w-10 items-center justify-center rounded-full text-red-500 transition-colors hover:bg-red-50 active:scale-[0.96]"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
            </svg>
          </button>
        </form>
      </div>
    </header>
  );
}
