import { redirect } from "next/navigation";
import { getSession } from "@/lib/session";
import AdminDashboard from "@/components/AdminDashboard";

export default function AdminPage() {
  const session = getSession();
  if (!session) redirect("/login");
  if (session.role !== "ADMIN") redirect("/employee");

  return <AdminDashboard />;
}
