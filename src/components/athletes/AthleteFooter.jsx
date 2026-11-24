import React from "react";
import Link from "next/link";
import { MapPin, Phone } from "lucide-react";
import LipsBrandLogo from "./LipsBrandLogo";

export default function AthleteFooter() {
  return (
    <footer className="bg-[#030d17] text-slate-300 border-t border-slate-900 pt-16 pb-10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Main Grid: 4 Columns */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-10 pb-12 border-b border-slate-800/80">
          
          {/* Col 1 & 2: Branding */}
          <div className="lg:col-span-2 space-y-4">
            <LipsBrandLogo isDark={true} />

            <p className="text-xs text-slate-400 leading-relaxed max-w-sm pt-2">
              Empowering student athletes through discipline, passion, and structured development across sports.
            </p>
          </div>

          {/* Col 3: Explore */}
          <div className="space-y-3">
            <h4 className="text-xs font-black uppercase tracking-widest text-[#05b292]">
              Explore
            </h4>
            <ul className="space-y-2 text-xs font-medium text-slate-300">
              <li>
                <Link href="/athletes" className="hover:text-white transition-colors">
                  Discover Athletes
                </Link>
              </li>
              <li>
                <Link href="/athletes?sport=football" className="hover:text-white transition-colors">
                  Explore Sports
                </Link>
              </li>
              <li>
                <Link href="/academy#about" className="hover:text-white transition-colors">
                  About the School
                </Link>
              </li>
              <li>
                <Link href="/" className="hover:text-[#05b292] transition-colors">
                  LIPS Sports Tracker Platform
                </Link>
              </li>
            </ul>
          </div>

          {/* Col 4: Support */}
          <div className="space-y-3">
            <h4 className="text-xs font-black uppercase tracking-widest text-[#05b292]">
              Support
            </h4>
            <ul className="space-y-2 text-xs font-medium text-slate-300">
              <li>
                <span className="cursor-default hover:text-white transition-colors">
                  Contact Us
                </span>
              </li>
              <li>
                <span className="cursor-default hover:text-white transition-colors">
                  Privacy Policy
                </span>
              </li>
              <li>
                <span className="cursor-default hover:text-white transition-colors">
                  Terms of Use
                </span>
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
                <span>Thadaparamba, Mongam Malappuram, Kerala</span>
              </div>
              <div className="flex items-center gap-2">
                <Phone className="w-3.5 h-3.5 text-[#05b292] shrink-0" />
                <a href="tel:7994921304" className="hover:text-white transition-colors">
                  7994 921 304
                </a>
              </div>
              <div className="flex items-center gap-2">
                <Phone className="w-3.5 h-3.5 text-[#05b292] shrink-0" />
                <a href="tel:9061226636" className="hover:text-white transition-colors">
                  9061 226 636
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
            Athlete Discovery — A Sporting Initiative of Little India Public School.
          </div>
        </div>

      </div>
    </footer>
  );
}
