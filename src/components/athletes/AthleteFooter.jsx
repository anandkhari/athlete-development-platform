import React from "react";
import Link from "next/link";
import { Mail, MapPin, Phone } from "lucide-react";
import LipsBrandLogo from "./LipsBrandLogo";

export default function AthleteFooter() {
  return (
    <footer className="bg-[#030d17] text-slate-300 border-t border-slate-900 pt-16 pb-10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Main Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-10 pb-12 border-b border-slate-800/80">
          {/* Col 1 & 2: Branding */}
          <div className="lg:col-span-2 space-y-4">
            <LipsBrandLogo isDark={true} href="/" />

            <p className="text-xs text-slate-400 leading-relaxed max-w-sm pt-2">
              The official sports academy of Little India Public School —
              empowering young athletes and families through discipline,
              structured coaching, and world-class campus facilities.
            </p>
          </div>

          {/* Col 3: Explore */}
          <div className="space-y-3">
            <h4 className="text-xs font-black uppercase tracking-widest text-[#05b292]">
              Explore
            </h4>
            <ul className="space-y-2 text-xs font-medium text-slate-300">
              <li>
                <Link href="/" className="hover:text-white transition-colors">
                  Academy Home
                </Link>
              </li>
              <li>
                <Link href="/#facilities" className="hover:text-white transition-colors">
                  Campus Facilities
                </Link>
              </li>
              <li>
                <Link href="/athletes" className="hover:text-white transition-colors">
                  Discover Athletes
                </Link>
              </li>
              <li>
                <Link href="/register" className="hover:text-[#05b292] transition-colors">
                  Register Online
                </Link>
              </li>
            </ul>
          </div>

          {/* Col 4: Quick Links */}
          <div className="space-y-3">
            <h4 className="text-xs font-black uppercase tracking-widest text-[#05b292]">
              Academy
            </h4>
            <ul className="space-y-2 text-xs font-medium text-slate-300">
              <li>
                <Link href="/contact" className="hover:text-white transition-colors">
                  Contact Us
                </Link>
              </li>
              <li>
                <Link href="/register?type=adult" className="hover:text-white transition-colors">
                  Parents &amp; Adults
                </Link>
              </li>
              <li>
                <Link href="/sign-in" className="hover:text-[#05b292] transition-colors">
                  Staff &amp; Coach Login
                </Link>
              </li>
            </ul>
          </div>

          {/* Col 5: Contact & Location */}
          <div className="space-y-3">
            <h4 className="text-xs font-black uppercase tracking-widest text-[#05b292]">
              Campus
            </h4>
            <div className="space-y-2.5 text-xs text-slate-300">
              <div className="flex items-start gap-2">
                <MapPin className="w-4 h-4 text-[#05b292] shrink-0 mt-0.5" />
                <span>
                  Arimbra – Mongam Road, Thadaparamba, Mongam, Malappuram,
                  Kerala – 673642
                </span>
              </div>
              <div className="flex items-center gap-2">
                <Phone className="w-3.5 h-3.5 text-[#05b292] shrink-0" />
                <a href="tel:+917994921304" className="hover:text-white transition-colors">
                  +91 7994 921 304
                </a>
              </div>
              <div className="flex items-center gap-2">
                <Phone className="w-3.5 h-3.5 text-[#05b292] shrink-0" />
                <a href="tel:09207773835" className="hover:text-white transition-colors">
                  092077 73835
                </a>
              </div>
              <div className="flex items-center gap-2">
                <Mail className="w-3.5 h-3.5 text-[#05b292] shrink-0" />
                <a
                  href="mailto:littleindiaprincipal@gmail.com"
                  className="hover:text-white transition-colors break-all"
                >
                  littleindiaprincipal@gmail.com
                </a>
              </div>
            </div>
          </div>
        </div>

        {/* Bottom Bar */}
        <div className="pt-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-[11px] text-slate-400">
          <div>
            © 2026 Little India Public School. All rights reserved.
          </div>
          <div className="font-semibold text-slate-300">
            LIPS Sports Academy — Little India Public School, Malappuram.
          </div>
        </div>
      </div>
    </footer>
  );
}
