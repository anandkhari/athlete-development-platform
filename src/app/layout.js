import { ClerkProvider } from "@clerk/nextjs";
import { Analytics } from "@vercel/analytics/next";
import { Poppins } from "next/font/google";
import "./globals.css";

const poppins = Poppins({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-poppins",
  display: "swap",
});

const SITE_URL =
  process.env.NEXT_PUBLIC_SITE_URL ||
  "https://athlete-development-platform.vercel.app";

export const metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default:
      "LIPS Sports Academy — Football, Swimming, Badminton & Kho Kho | Malappuram",
    template: "%s | LIPS Sports Academy — Little India Public School",
  },
  description:
    "Official Sports Academy of Little India Public School in Mongam, Malappuram, Kerala. Professional coaching in Football, 25m Swimming Pool, Badminton, and Kho Kho for kids, students, and adults.",
  keywords: [
    "LIPS Sports Academy",
    "Little India Public School Sports",
    "Football Academy in Malappuram",
    "Swimming Classes in Malappuram",
    "25m Swimming Pool Mongam",
    "Badminton Coaching Malappuram",
    "Kho Kho Academy Kerala",
    "Kids Sports Academy Malappuram",
    "Adult Swimming Classes Malappuram",
    "Football Turf Mongam Kondotty",
  ],
  authors: [{ name: "Little India Public School — LIPS Sports Academy" }],
  creator: "Little India Public School",
  publisher: "LIPS Sports Academy",
  alternates: {
    canonical: "/",
  },
  openGraph: {
    type: "website",
    locale: "en_IN",
    url: SITE_URL,
    siteName: "LIPS Sports Academy — Little India Public School",
    title:
      "LIPS Sports Academy — Football, Swimming, Badminton & Kho Kho | Malappuram",
    description:
      "Train at Little India Public School's world-class campus in Mongam, Malappuram: 25m Swimming Pool, Artificial Football Turf, Badminton Courts & Official Athlete Passports.",
    images: [
      {
        url: "/hero-athletes.jpg",
        width: 1200,
        height: 630,
        alt: "LIPS Sports Academy — Little India Public School, Malappuram",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "LIPS Sports Academy — Little India Public School, Malappuram",
    description:
      "Football, 25m Swimming Pool, Badminton & Kho Kho coaching for kids and adults in Mongam, Malappuram, Kerala.",
    images: ["/hero-athletes.jpg"],
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-video-preview": -1,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
  category: "sports",
};

const structuredData = {
  "@context": "https://schema.org",
  "@type": "SportsActivityLocation",
  name: "LIPS Sports Academy — Little India Public School",
  url: SITE_URL,
  logo: `${SITE_URL}/lips-sports-academy-logo.png`,
  image: `${SITE_URL}/hero-athletes.jpg`,
  description:
    "Multi-sport academy at Little India Public School, Mongam, Malappuram offering structured coaching in Football, Swimming (25m Pool), Badminton, and Kho Kho.",
  telephone: "+91-7994921304",
  email: "littleindiaprincipal@gmail.com",
  sport: ["Football", "Swimming", "Badminton", "Kho Kho"],
  address: {
    "@type": "PostalAddress",
    streetAddress: "Arimbra - Mongam Road, Thadaparamba, Mongam",
    addressLocality: "Malappuram",
    addressRegion: "Kerala",
    postalCode: "673642",
    addressCountry: "IN",
  },
  parentOrganization: {
    "@type": "School",
    name: "Little India Public School",
  },
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" className={`${poppins.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col font-sans">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }}
        />
        <ClerkProvider>{children}</ClerkProvider>
        <Analytics />
      </body>
    </html>
  );
}
