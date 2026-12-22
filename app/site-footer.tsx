import Link from 'next/link';

type SiteFooterProps = {
  brandName: string;
  logoUrl?: string | null;
  footerText?: string | null;
  contactEmail?: string | null;
  contactAddress?: string | null;
};

export default function SiteFooter({
  brandName,
  logoUrl,
  footerText,
  contactEmail,
  contactAddress,
}: SiteFooterProps) {
  return (
    <footer id="contact" className="norasha-site-footer">
      <Link
        className="logo"
        href="/"
        style={{ display: 'inline-flex', alignItems: 'center', gap: 10 }}
      >
        {logoUrl ? (
          <img
            src={logoUrl}
            alt={`${brandName} Logo`}
            style={{ width: 42, height: 42, objectFit: 'contain' }}
          />
        ) : null}
        <span>{brandName}</span>
      </Link>

      <p>{footerText || 'Style. Quality. Confidence.'}</p>

      {(contactEmail || contactAddress) && (
        <div className="norasha-footer-contact" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8, margin: '18px 0' }}>
          {contactEmail ? (
            <p>
              Email: <a href={`mailto:${contactEmail}`}>{contactEmail}</a>
            </p>
          ) : null}
          {contactAddress ? <p>Address: {contactAddress}</p> : null}
        </div>
      )}

      <div className="norasha-footer-links" style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: 25, margin: '28px 0' }}>
        <Link href="/#shop">SHOP</Link>
        <Link href="/track-order">TRACK ORDER</Link>
        <Link href="/#contact">CONTACT</Link>
        <Link href="/#contact">PRIVACY</Link>
        <Link href="/#contact">DELIVERY &amp; RETURNS</Link>
      </div>

      <small>© {new Date().getFullYear()} {brandName}. All rights reserved.</small>
    </footer>
  );
}
