
import type { Metadata } from 'next';
import type { CSSProperties } from 'react';
import Script from 'next/script';
import CustomerProgress from './customer-progress';
import { prisma } from '@/lib/prisma';
import './globals.css';

const META_PIXEL_ID = '1720757799700406';

async function getWebsiteSettings() {
  return prisma.brand.findUnique({
    where: { slug: 'styletech-bd' },
    select: {
      name: true,
      tagline: true,
      faviconUrl: true,
      primaryColor: true,
      secondaryColor: true,
    },
  });
}

export async function generateMetadata(): Promise<Metadata> {
  const brand = await getWebsiteSettings();

  const websiteName = brand?.name || 'StyleTech BD';

  return {
    title: 'StyleTech BD | Premium Shoes, Fashion & Accessories in Bangladesh',
    description: 'StyleTech BD offers premium shoes, fashion, bags and accessories in Bangladesh. Discover quality products at great prices with Cash on Delivery.',
    icons: brand?.faviconUrl
      ? {
          icon: brand.faviconUrl,
        }
      : undefined,

    verification: {
      google: 'ONR8ueduNwuEKt0RZKYabuVN4KLHmA2wcDVKSYUYyFE',
    },
  };
}

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const brand = await getWebsiteSettings();

  const themeStyle = {
    '--primary-color': brand?.primaryColor || '#00c8b8',
    '--secondary-color': brand?.secondaryColor || '#061820',
  } as CSSProperties;

  return (
    <html lang="bn" style={themeStyle}>
      <body>
        <Script
          id="meta-pixel"
          strategy="afterInteractive"
          dangerouslySetInnerHTML={{
            __html: `
              !function(f,b,e,v,n,t,s)
              {if(f.fbq)return;n=f.fbq=function(){
              n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};
              if(!f._fbq)f._fbq=n;
              n.push=n;n.loaded=!0;n.version='2.0';
              n.queue=[];
              t=b.createElement(e);t.async=!0;
              t.src=v;
              s=b.getElementsByTagName(e)[0];
              s.parentNode.insertBefore(t,s)}
              (window, document,'script',
              'https://connect.facebook.net/en_US/fbevents.js');

              fbq('init', '${META_PIXEL_ID}');
              fbq('track', 'PageView');
            `,
          }}
        />
        <CustomerProgress />
        {children}

        <noscript>
          <img
            height="1"
            width="1"
            style={{ display: 'none' }}
            src={`https://www.facebook.com/tr?id=${META_PIXEL_ID}&ev=PageView&noscript=1`}
            alt=""
          />
        </noscript>
      </body>
    </html>
  );
}
