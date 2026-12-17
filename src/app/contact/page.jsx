"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  ExternalLink,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
  Send,
  Sparkles,
} from "lucide-react";
import AthleteNavbar from "@/components/athletes/AthleteNavbar";
import AthleteFooter from "@/components/athletes/AthleteFooter";

const MAPS_URL =
  "https://www.google.com/maps/search/?api=1&query=Little+India+Public+School+Arimbra+Mongam+Road+Thadaparamba+Mongam+Malappuram+Kerala+673642";

const TOPICS = [
  "Kids Sports Registration",
  "Parents & Adults (Swimming / Badminton)",
  "Batch Timings & Fees",
  "Campus Visit / Trial",
];

export default function ContactPage() {
  const [name, setName] = useState("");
  const [topic, setTopic] = useState(TOPICS[0]);
  const [message, setMessage] = useState("");

  const handleWhatsAppSubmit = (e) => {
    e.preventDefault();
    const lines = [
      `Hi LIPS Sports Academy!`,
      name.trim() ? `Name: ${name.trim()}` : null,
      `Enquiry: ${topic}`,
      message.trim() ? `Message: ${message.trim()}` : null,
    ].filter(Boolean);

    const url = `https://wa.me/917994921304?text=${encodeURIComponent(
      lines.join("\n")
    )}`;
    window.open(url, "_blank", "noopener,noreferrer");
  };

  return (
    <div className="min-h-screen bg-[#f4f7f5] text-[#061523] font-sans flex flex-col">
      <AthleteNavbar />

      <main className="flex-1">
        {/* 1. HERO BANNER */}
        <section className="relative overflow-hidden bg-[#061523] text-white">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_15%_20%,rgba(5,178,146,0.22),transparent_48%),radial-gradient(circle_at_85%_80%,rgba(5,178,146,0.14),transparent_45%)]"
          />

          <div className="relative z-10 max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16">
            <div className="max-w-2xl space-y-4">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 border border-white/15">
                <span className="w-2 h-2 rounded-full bg-[#05b292]" />
                <span className="text-[11px] font-extrabold uppercase tracking-[0.16em] text-[#05bfa5]">
                  Little India Public School · Malappuram
                </span>
              </div>

              <h1 className="text-3xl sm:text-5xl font-black tracking-tight leading-[1.06]">
                Contact LIPS Sports Academy
              </h1>

              <p className="text-sm sm:text-base text-slate-300 leading-relaxed">
                Have a question about kids batches, parents swimming &amp;
                badminton slots, or campus facilities? Reach our sports
                coordinator directly by call or WhatsApp.
              </p>

              <div className="pt-2 flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
                <a
                  href={`https://wa.me/917994921304?text=${encodeURIComponent(
                    "Hi! I would like to know more about LIPS Sports Academy."
                  )}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-2xl bg-[#05b292] hover:bg-[#049c80] text-[#061523] text-sm font-black shadow-md transition-colors"
                >
                  <MessageCircle className="w-4 h-4" />
                  <span>WhatsApp 7994 921 304</span>
                </a>

                <a
                  href="tel:+917994921304"
                  className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-2xl bg-white/10 hover:bg-white/15 border border-white/20 text-white text-sm font-bold transition-colors"
                >
                  <Phone className="w-4 h-4 text-[#05bfa5]" />
                  <span>Call Sports Desk</span>
                </a>
              </div>
            </div>
          </div>
        </section>

        {/* 2. CONTACT DETAILS CARDS */}
        <section className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14 space-y-8">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 sm:gap-5">
            {/* Sports Coordinator */}
            <div className="bg-white rounded-3xl border border-slate-200/80 shadow-2xs p-6 flex flex-col justify-between gap-4">
              <div className="space-y-3">
                <div className="w-11 h-11 rounded-2xl bg-emerald-50 text-[#059669] flex items-center justify-center">
                  <MessageCircle className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-xs font-extrabold uppercase tracking-wider text-slate-400">
                    Sports Academy Desk
                  </h2>
                  <p className="text-lg font-black text-[#061523] tabular-nums mt-1">
                    +91 7994 921 304
                  </p>
                  <p className="text-xs text-slate-500 mt-1">
                    Admissions, batch info &amp; WhatsApp support
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2 pt-1">
                <a
                  href="tel:+917994921304"
                  className="flex-1 text-center py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-bold text-[#061523] transition-colors"
                >
                  Call
                </a>
                <a
                  href="https://wa.me/917994921304"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex-1 text-center py-2.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-xs font-bold text-emerald-800 transition-colors"
                >
                  WhatsApp
                </a>
              </div>
            </div>

            {/* School Office */}
            <div className="bg-white rounded-3xl border border-slate-200/80 shadow-2xs p-6 flex flex-col justify-between gap-4">
              <div className="space-y-3">
                <div className="w-11 h-11 rounded-2xl bg-sky-50 text-sky-600 flex items-center justify-center">
                  <Phone className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-xs font-extrabold uppercase tracking-wider text-slate-400">
                    School Office
                  </h2>
                  <p className="text-lg font-black text-[#061523] tabular-nums mt-1">
                    092077 73835
                  </p>
                  <p className="text-xs text-slate-500 mt-1">
                    Little India Public School main campus reception
                  </p>
                </div>
              </div>
              <a
                href="tel:09207773835"
                className="w-full text-center py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-bold text-[#061523] transition-colors"
              >
                Call School Office
              </a>
            </div>

            {/* Email */}
            <div className="bg-white rounded-3xl border border-slate-200/80 shadow-2xs p-6 flex flex-col justify-between gap-4">
              <div className="space-y-3">
                <div className="w-11 h-11 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center">
                  <Mail className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-xs font-extrabold uppercase tracking-wider text-slate-400">
                    Email
                  </h2>
                  <p className="text-sm font-black text-[#061523] break-all mt-1.5">
                    littleindiaprincipal@gmail.com
                  </p>
                  <p className="text-xs text-slate-500 mt-1">
                    Official school &amp; academy correspondence
                  </p>
                </div>
              </div>
              <a
                href="mailto:littleindiaprincipal@gmail.com"
                className="w-full text-center py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-bold text-[#061523] transition-colors"
              >
                Send Email
              </a>
            </div>
          </div>

          {/* 3. CAMPUS ADDRESS & QUICK WHATSAPP ENQUIRY */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Left: Campus Address & Programmes */}
            <div className="lg:col-span-5 bg-white rounded-3xl border border-slate-200/80 shadow-2xs p-6 sm:p-8 flex flex-col justify-between gap-6">
              <div className="space-y-5">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-2xl bg-emerald-50 text-[#059669] flex items-center justify-center shrink-0">
                    <MapPin className="w-5 h-5" />
                  </div>
                  <div>
                    <h2 className="text-lg font-black text-[#061523]">
                      Campus Address
                    </h2>
                    <p className="text-xs text-slate-500">
                      Visit Little India Public School Sports Academy
                    </p>
                  </div>
                </div>

                <div className="rounded-2xl bg-[#f4f7f5] border border-slate-200/70 p-4 sm:p-5 space-y-3">
                  <div className="space-y-1 text-sm">
                    <p className="font-black text-[#061523]">
                      Little India Public School
                    </p>
                    <p className="text-slate-600 leading-relaxed">
                      Arimbra – Mongam Road, Thadaparamba,
                      <br />
                      Mongam, Malappuram,
                      <br />
                      Kerala – 673642, India
                    </p>
                  </div>

                  <a
                    href={MAPS_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center justify-center gap-1.5 w-full py-2.5 px-4 rounded-xl bg-white hover:bg-slate-50 border border-slate-200 text-xs font-bold text-[#061523] transition-colors"
                  >
                    <MapPin className="w-3.5 h-3.5 text-[#05b292]" />
                    <span>Open in Google Maps</span>
                    <ExternalLink className="w-3.5 h-3.5 text-slate-400" />
                  </a>
                </div>

                <div className="rounded-2xl bg-[#f4f7f5] border border-slate-200/70 p-4 space-y-2 text-xs">
                  <div className="flex items-center gap-1.5 font-extrabold text-[#061523]">
                    <Sparkles className="w-3.5 h-3.5 text-[#05b292]" />
                    <span>Available Programmes</span>
                  </div>
                  <p className="text-slate-600 leading-relaxed">
                    <strong className="text-[#061523]">Kids &amp; Students:</strong>{" "}
                    Football, Swimming, Badminton &amp; Kho Kho
                  </p>
                  <p className="text-slate-600 leading-relaxed">
                    <strong className="text-[#061523]">Parents &amp; Adults:</strong>{" "}
                    Swimming &amp; Badminton
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-2">
                <Link
                  href="/register/kids"
                  className="inline-flex items-center justify-center gap-1.5 py-3 px-4 rounded-2xl bg-[#061523] hover:bg-[#0d2840] text-white text-xs font-black transition-colors"
                >
                  <span>Kids Registration</span>
                  <ArrowRight className="w-3.5 h-3.5 text-[#05bfa5]" />
                </Link>
                <Link
                  href="/register/adults"
                  className="inline-flex items-center justify-center gap-1.5 py-3 px-4 rounded-2xl bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-emerald-900 text-xs font-black transition-colors"
                >
                  <span>Parents &amp; Adults</span>
                  <ArrowRight className="w-3.5 h-3.5 text-[#059669]" />
                </Link>
              </div>
            </div>

            {/* Right: Instant WhatsApp Message Box */}
            <div className="lg:col-span-7 bg-white rounded-3xl border border-slate-200/80 shadow-2xs p-6 sm:p-8 space-y-6">
              <div>
                <h2 className="text-xl font-black text-[#061523]">
                  Send a Quick Message
                </h2>
                <p className="text-xs sm:text-sm text-slate-500 mt-1">
                  Fill in your question and send it directly to our sports
                  coordinator on WhatsApp for a fast reply.
                </p>
              </div>

              <form onSubmit={handleWhatsAppSubmit} className="space-y-5">
                <div>
                  <label
                    htmlFor="contact-name"
                    className="block text-xs font-bold text-slate-700 mb-2"
                  >
                    Your Name
                  </label>
                  <input
                    id="contact-name"
                    type="text"
                    placeholder="Enter your name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full px-4 py-3.5 rounded-2xl border border-slate-200 bg-slate-50/40 focus:bg-white text-base sm:text-sm font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#05b292]/25 focus:border-[#05b292]"
                  />
                </div>

                <div>
                  <label
                    htmlFor="contact-topic"
                    className="block text-xs font-bold text-slate-700 mb-2"
                  >
                    What can we help with?
                  </label>
                  <select
                    id="contact-topic"
                    value={topic}
                    onChange={(e) => setTopic(e.target.value)}
                    className="w-full px-4 py-3.5 rounded-2xl border border-slate-200 bg-slate-50/40 focus:bg-white text-base sm:text-sm font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#05b292]/25 focus:border-[#05b292]"
                  >
                    {TOPICS.map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="contact-message"
                    className="block text-xs font-bold text-slate-700 mb-2"
                  >
                    Message{" "}
                    <span className="text-slate-400 font-normal">(Optional)</span>
                  </label>
                  <textarea
                    id="contact-message"
                    rows={3}
                    placeholder="Write your question about timings, age group, or facilities..."
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    className="w-full px-4 py-3 rounded-2xl border border-slate-200 bg-slate-50/40 focus:bg-white text-base sm:text-sm text-slate-900 resize-none focus:outline-none focus:ring-2 focus:ring-[#05b292]/25 focus:border-[#05b292]"
                  />
                </div>

                <button
                  type="submit"
                  className="w-full py-4 px-6 rounded-2xl bg-[#05b292] hover:bg-[#049c80] active:scale-[0.99] text-[#061523] text-[15px] font-black flex items-center justify-center gap-2 shadow-sm transition-all cursor-pointer"
                >
                  <Send className="w-4 h-4" />
                  <span>Send via WhatsApp</span>
                </button>
              </form>
            </div>
          </div>
        </section>
      </main>

      <AthleteFooter />
    </div>
  );
}
