// app/admin/layout.js
import Sidebar from "@/components/layouts/sidebar";
import AdminInstitutionBar from "@/components/layouts/AdminInstitutionBar";
import { InstitutionProvider } from "@/context/InstitutionContext";

export default function AdminLayout({ children }) {
  return (
    <InstitutionProvider>
      <div className="flex h-screen overflow-hidden bg-[#f4f7fc] text-slate-900 antialiased font-sans">
        <Sidebar />
        <main className="flex-1 min-w-0 overflow-y-auto pt-14 md:pt-0 bg-[#f4f7fc] flex flex-col">
          <AdminInstitutionBar />
          <div className="flex-1">{children}</div>
        </main>
      </div>
    </InstitutionProvider>
  );
}
