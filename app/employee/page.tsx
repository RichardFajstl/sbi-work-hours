import { redirect } from "next/navigation";
import { getSession } from "@/lib/session";
import EmployeeForm from "@/components/EmployeeForm";

export default function EmployeePage() {
  const session = getSession();
  if (!session) redirect("/login");
  if (session.role !== "EMPLOYEE") redirect("/admin");

  return <EmployeeForm userId={session.userId} userName={session.name} />;
}
