// app/admin/layout.jsx
import Sidebar from "@/components/layouts/sidebar";

export default function AdminLayout({ children }) {
  return (
    <div className="flex h-screen overflow-hidden bg-[#f4f7fc] text-slate-900 antialiased font-sans">
      <Sidebar />
      <main className="flex-1 min-w-0 overflow-y-auto pt-14 md:pt-0 bg-[#f4f7fc]">
        {children}
      </main>
    </div>
  );
}
