import { Suspense } from "react";
import { redirect } from "next/navigation";
import { getActiveAdmin } from "@/lib/auth/authorization";
import { logout } from "./actions";
import { LoadingSpinner } from "@/components/admin/LoadingSpinner";

async function Dashboard() {
  const admin = await getActiveAdmin();
  if (!admin) redirect("/admin/login");
  return (
    <div className="admin-panel">
      <p className="admin-eyebrow">Meraj Visuals / Admin</p>
      <h1>Dashboard</h1>
      <p>Signed in as {admin.email}.</p>
      <form action={logout}><button className="admin-button" type="submit">Sign out</button></form>
    </div>
  );
}

export default function DashboardPage() {
  return <main className="admin-page"><Suspense fallback={<LoadingSpinner label="Loading dashboard" />}><Dashboard /></Suspense></main>;
}
