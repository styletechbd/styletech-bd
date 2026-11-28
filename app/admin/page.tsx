
import Link from 'next/link';
import { prisma } from '@/lib/prisma';
import { requireAdmin } from '@/lib/admin-auth';
import styles from './admin.module.css';

export const dynamic = 'force-dynamic';

const money = (value: number) =>
  `৳${new Intl.NumberFormat('en-BD').format(value)}`;

async function getDashboardData() {
  try {
    const brand = await prisma.brand.findUnique({
      where: { slug: 'styletech-bd' },
      select: { id: true },
    });

    if (!brand) {
      throw new Error('StyleTech BD brand not found');
    }

    const brandId = brand.id;

    const [
      products,
      categories,
      orders,
      customers,
      revenue,
      latestOrders,
      lowStock,
    ] = await Promise.all([
      prisma.product.count({ where: { brandId } }),
      prisma.category.count({ where: { brandId } }),
      prisma.order.count({ where: { brandId } }),
      prisma.customer.count({ where: { brandId } }),
      prisma.order.aggregate({
        where: { brandId },
        _sum: { total: true },
      }),
      prisma.order.findMany({
        where: { brandId },
        take: 6,
        orderBy: { createdAt: 'desc' },
        include: { customer: true },
      }),
      prisma.product.findMany({
        where: {
          brandId,
          stock: { lte: 5 },
          isActive: true,
        },
        take: 5,
        orderBy: { stock: 'asc' },
      }),
    ]);

    return {
      connected: true,
      products,
      categories,
      orders,
      customers,
      revenue: revenue._sum.total ?? 0,
      latestOrders,
      lowStock,
    };
  } catch (error) {
    console.error('Admin dashboard data error:', error);

    return {
      connected: false,
      products: 0,
      categories: 0,
      orders: 0,
      customers: 0,
      revenue: 0,
      latestOrders: [],
      lowStock: [],
    };
  }
}

const nav = [
  { icon: '⌂', bn: 'ড্যাশবোর্ড', en: 'Dashboard', href: '/admin', active: true },
  { icon: '▣', bn: 'প্রোডাক্ট', en: 'Products', href: '/admin/product' },
  { icon: '▦', bn: 'ক্যাটাগরি', en: 'Categories', href: '/admin/categories' },
  { icon: '▤', bn: 'অর্ডার', en: 'Orders', href: '/admin/orders' },
  { icon: '♙', bn: 'কাস্টমার', en: 'Customers', href: '/admin/customers' },
  { icon: '★', bn: 'কাস্টমার রিভিউ', en: 'Customer Reviews', href: '/admin/reviews' },
  { icon: '✧', bn: 'হোমপেজ হিরো', en: 'Homepage Hero', href: '/admin/hero' },
  { icon: '✧', bn: 'ক্যাম্পেইন পেজ', en: 'Campaign Pages', href: '/admin/landing-pages' },
  { icon: '◫', bn: 'ইনভেন্টরি', en: 'Inventory', href: '/admin/inventory' },
  { icon: '◇', bn: 'ব্র্যান্ড', en: 'Brands', href: '#brands' },
];

export default async function AdminDashboard() {
  await requireAdmin();

  const data = await getDashboardData();

  return (
    <main className={styles.shell}>
      <aside className={styles.sidebar}>
        <Link className={styles.brand} href="/">
          STYLETECH <span>BD</span>
          <small>ADMIN CONSOLE</small>
        </Link>

        <div className={styles.storeLabel}>WORKSPACE / ওয়ার্কস্পেস</div>

        <div className={styles.storeSelect}>
          <span className={styles.storeMark}>S</span>
          <span>
            <b>StyleTech BD</b>
            <small>Primary Store</small>
          </span>
          <span className={styles.chevron}>⌄</span>
        </div>

        <div className={styles.navLabel}>MAIN MENU / প্রধান মেনু</div>

        <nav className={styles.nav}>
          {nav.map((item) => (
            <Link
              key={item.en}
              href={item.href}
              className={`${styles.navItem} ${
                item.active ? styles.active : ''
              }`}
            >
              <span className={styles.navIcon}>{item.icon}</span>
              <span>
                {item.bn}
                <small>{item.en}</small>
              </span>
              {item.active ? <i /> : null}
            </Link>
          ))}
        </nav>

        <div className={styles.sidebarBottom}>
          <Link href="/admin/settings">
            ⚙ <span>সেটিংস <small>Settings</small></span>
          </Link>

          <Link href="/">
            ↗ <span>স্টোর দেখুন <small>View Storefront</small></span>
          </Link>

          <div className={styles.profile}>
            <div className={styles.avatar}>A</div>
            <span>
              <b>Administrator</b>
              <small>Super Admin</small>
            </span>
            <span className={styles.dots}>•••</span>
          </div>

          <form action="/admin/logout" method="POST">
            <button
              type="submit"
              style={{
                width: '100%',
                padding: '12px',
                marginTop: '12px',
                background: '#211818',
                color: '#ff8585',
                border: '1px solid #493030',
                borderRadius: '8px',
                cursor: 'pointer',
                fontSize: '14px',
                textAlign: 'left',
              }}
            >
              ↪ Logout
            </button>
          </form>
        </div>
      </aside>

      <section className={styles.main}>
        <header className={styles.topbar}>
          <div>
            <div className={styles.breadcrumb}>
              WORKSPACE <span>/</span> DASHBOARD
            </div>
            <h1>
              ড্যাশবোর্ড <em>/ Dashboard</em>
            </h1>
          </div>

          <div className={styles.topActions}>
            <span className={styles.language}>
              বাংলা <b>EN</b>
            </span>
            <span className={styles.topDate}>SAT, 21 NOV 2026</span>
            <div className={styles.topAvatar}>A</div>
          </div>
        </header>

        <div className={styles.content}>
          <div className={styles.welcome}>
            <div>
              <p className={styles.kicker}>YOUR BUSINESS AT A GLANCE</p>
              <h2>
                স্বাগতম, Administrator <span>✦</span>
              </h2>
              <p>
                আজ আপনার ব্যবসার সারসংক্ষেপ এক নজরে দেখুন।
                Here’s your store overview.
              </p>
            </div>

            <div className={styles.welcomeBadge}>
              <span>✧</span>
              <div>
                <b>STYLETECH BD</b>
                <small>COMMERCE MANAGEMENT</small>
              </div>
            </div>
          </div>

          {!data.connected && (
            <div className={styles.warning}>
              Database connection পাওয়া যায়নি। Supabase connection এবং Prisma
              status পরীক্ষা করুন।
            </div>
          )}

          <div className={styles.sectionTitle}>
            <div>
              <h3>
                ব্যবসার সারসংক্ষেপ <span>/ Business Overview</span>
              </h3>
              <p>আপনার স্টোরের বর্তমান পারফরম্যান্স</p>
            </div>

            <span className={styles.live}>
              <i /> DATABASE {data.connected ? 'CONNECTED' : 'OFFLINE'}
            </span>
          </div>

          <div className={styles.stats}>
            <article className={styles.statCard}>
              <div className={styles.statHead}>
                <span>
                  মোট বিক্রয় <small>Total Sales</small>
                </span>
                <b className={styles.statIcon}>৳</b>
              </div>
              <strong>{money(data.revenue)}</strong>
              <p className={styles.statFoot}>সকল রেকর্ডকৃত অর্ডার</p>
            </article>

            <article className={styles.statCard}>
              <div className={styles.statHead}>
                <span>
                  মোট অর্ডার <small>Total Orders</small>
                </span>
                <b className={styles.statIcon}>▤</b>
              </div>
              <strong>{data.orders}</strong>
              <p className={styles.statFoot}>সকল অর্ডার</p>
            </article>

            <article className={styles.statCard}>
              <div className={styles.statHead}>
                <span>
                  মোট প্রোডাক্ট <small>Total Products</small>
                </span>
                <b className={styles.statIcon}>▣</b>
              </div>
              <strong>{data.products}</strong>
              <p className={styles.statFoot}>{data.categories} টি ক্যাটাগরি</p>
            </article>

            <article className={styles.statCard}>
              <div className={styles.statHead}>
                <span>
                  মোট কাস্টমার <small>Total Customers</small>
                </span>
                <b className={styles.statIcon}>♙</b>
              </div>
              <strong>{data.customers}</strong>
              <p className={styles.statFoot}>রেজিস্টার্ড কাস্টমার</p>
            </article>
          </div>

          <div className={styles.panels}>
            <section className={styles.panel} id="orders">
              <div className={styles.panelHead}>
                <div>
                  <h3>
                    সাম্প্রতিক অর্ডার <span>/ Recent Orders</span>
                  </h3>
                  <p>সর্বশেষ ৬টি অর্ডার</p>
                </div>

                <Link href="/admin/orders">সব দেখুন ↗</Link>
              </div>

              {data.latestOrders.length ? (
                <div className={styles.tableWrap}>
                  <table>
                    <thead>
                      <tr>
                        <th>ORDER ID</th>
                        <th>CUSTOMER</th>
                        <th>DATE</th>
                        <th>AMOUNT</th>
                        <th>STATUS</th>
                      </tr>
                    </thead>

                    <tbody>
                      {data.latestOrders.map((order) => (
                        <tr key={order.id}>
                          <td className={styles.orderId}>
                            #{order.orderNumber}
                          </td>
                          <td>{order.customer.name}</td>
                          <td>
                            {new Intl.DateTimeFormat('en-GB').format(
                              order.createdAt
                            )}
                          </td>
                          <td>{money(order.total)}</td>
                          <td>
                            <span className={styles.status}>
                              {order.status}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div className={styles.empty}>
                  <span>▤</span>
                  <b>এখনো কোনো অর্ডার নেই</b>
                  <small>No orders have been recorded yet.</small>
                </div>
              )}
            </section>

            <section className={styles.panel} id="inventory">
              <div className={styles.panelHead}>
                <div>
                  <h3>
                    স্টক সতর্কতা <span>/ Stock Alerts</span>
                  </h3>
                  <p>৫ বা তার কম স্টক থাকা প্রোডাক্ট</p>
                </div>
                <span className={styles.alertCount}>
                  {data.lowStock.length} ALERTS
                </span>
              </div>

              {data.lowStock.length ? (
                <div className={styles.stockList}>
                  {data.lowStock.map((product) => (
                    <div className={styles.stockItem} key={product.id}>
                      <div className={styles.productThumb}>◇</div>
                      <span>
                        <b>{product.name}</b>
                        <small>{product.sku || 'SKU not set'}</small>
                      </span>
                      <strong>{product.stock} left</strong>
                    </div>
                  ))}
                </div>
              ) : (
                <div className={styles.empty}>
                  <span>✓</span>
                  <b>কোনো Low Stock Alert নেই</b>
                  <small>
                    Products with 5 or fewer units will appear here.
                  </small>
                </div>
              )}
            </section>
          </div>

          <div className={styles.note}>
            <span>✦</span>
            <p>
              <b>পরবর্তী ধাপ / Next step:</b> Product, Category ও Order
              Management-এর Create, Edit এবং Update সুবিধা যোগ করা হবে।
              নিরাপদ Admin Login তৈরি না হওয়া পর্যন্ত এই Dashboard শুধু
              স্থানীয় Development Preview হিসেবে ব্যবহার করুন।
            </p>
          </div>

          <footer className={styles.footer}>
            © 2026 STYLETECH BD
            <span>CRAFTED FOR SMARTER COMMERCE</span>
          </footer>
        </div>
      </section>
    </main>
  );
}
