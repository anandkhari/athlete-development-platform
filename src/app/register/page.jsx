"use client";

import React, { useEffect, Suspense } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowRight, GraduationCap, UserRound } from "lucide-react";
import { RegisterHeader, RegisterHelpStrip } from "@/components/register/RegisterShell";

function RegisterChooserContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const typeParam = (searchParams.get("type") || "").toLowerCase();
  const sportParam = (searchParams.get("sport") || "").toLowerCase();

  // Backward compatibility: forward legacy /register?type=adult links straight to /register/adults
  useEffect(() => {
    if (typeParam === "adult" || typeParam === "older" || typeParam === "parent") {
      const target = sportParam
        ? `/register/adults?sport=${encodeURIComponent(sportParam)}`
        : "/register/adults";
      router.replace(target);
    } else if (typeParam === "kids" || typeParam === "child" || typeParam === "student") {
      const target = sportParam
        ? `/register/kids?sport=${encodeURIComponent(sportParam)}`
        : "/register/kids";
      router.replace(target);
    }
  }, [typeParam, sportParam, router]);

  const kidsHref = sportParam
    ? `/register/kids?sport=${encodeURIComponent(sportParam)}`
    : "/register/kids";
  const adultsHref =
    sportParam === "swimming" || sportParam === "badminton"
      ? `/register/adults?sport=${encodeURIComponent(sportParam)}`
      : "/register/adults";

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      <RegisterHeader backHref="/" backLabel="Home" />

      <main className="flex-1 flex items-start sm:items-center justify-center px-4 sm:px-6 pt-10 pb-16">
        <div className="w-full max-w-2xl space-y-8">
          <div className="text-center space-y-2.5">
            <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-[#061523]">
              Academy Registration
            </h1>
            <p className="text-sm text-slate-500">
              Choose who is joining to open the right registration form.
            </p>
            <RegisterHelpStrip whatsappTopic="academy registration" />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-5">
            {/* Kids & Students Card */}
            <Link
              href={kidsHref}
              className="group bg-white rounded-3xl border-2 border-slate-200 hover:border-[#05b292] p-6 sm:p-7 shadow-xs hover:shadow-md transition-all flex flex-col justify-between gap-6"
            >
              <div className="space-y-4">
                <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-[#059669] flex items-center justify-center group-hover:bg-[#05b292] group-hover:text-white transition-colors">
                  <GraduationCap className="w-6 h-6" />
                </div>
                <div className="space-y-1.5">
                  <div className="text-lg font-black text-[#061523]">
                    Kids &amp; Students
                  </div>
                  <p className="text-xs sm:text-sm text-slate-500 leading-relaxed">
                    Ages 4 – 17 · School &amp; Academy youth training batches.
                  </p>
                </div>
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {["Football", "Swimming", "Badminton", "Kho Kho"].map((sp) => (
                    <span
                      key={sp}
                      className="px-2.5 py-1 rounded-full bg-slate-100 text-[11px] font-bold text-slate-700"
                    >
                      {sp}
                    </span>
                  ))}
                </div>
              </div>

              <div className="inline-flex items-center justify-between w-full pt-3 border-t border-slate-100 text-sm font-black text-[#059669] group-hover:text-[#047857]">
                <span>Register a Child</span>
                <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
              </div>
            </Link>

            {/* Adults & Parents Card */}
            <Link
              href={adultsHref}
              className="group bg-white rounded-3xl border-2 border-slate-200 hover:border-[#0284c7] p-6 sm:p-7 shadow-xs hover:shadow-md transition-all flex flex-col justify-between gap-6"
            >
              <div className="space-y-4">
                <div className="w-12 h-12 rounded-2xl bg-sky-50 text-[#0284c7] flex items-center justify-center group-hover:bg-[#0284c7] group-hover:text-white transition-colors">
                  <UserRound className="w-6 h-6" />
                </div>
                <div className="space-y-1.5">
                  <div className="text-lg font-black text-[#061523]">
                    Adults &amp; Parents
                  </div>
                  <p className="text-xs sm:text-sm text-slate-500 leading-relaxed">
                    Ages 18+ · Quick 4-field signup for morning &amp; evening batches.
                  </p>
                </div>
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {["Swimming", "Badminton"].map((sp) => (
                    <span
                      key={sp}
                      className="px-2.5 py-1 rounded-full bg-sky-50 text-[11px] font-bold text-sky-800"
                    >
                      {sp}
                    </span>
                  ))}
                </div>
              </div>

              <div className="inline-flex items-center justify-between w-full pt-3 border-t border-slate-100 text-sm font-black text-[#0284c7] group-hover:text-[#0369a1]">
                <span>Register as Adult</span>
                <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
              </div>
            </Link>
          </div>
        </div>
      </main>
    </div>
  );
}

export default function RegisterChooserPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-slate-50 flex items-center justify-center text-sm text-slate-500">
          Loading…
        </div>
      }
    >
      <RegisterChooserContent />
    </Suspense>
  );
}
