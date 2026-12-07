import { LoginForm } from "./LoginForm";

export default function AdminLoginPage() {
  return (
    <main className="admin-page">
      <div className="admin-panel">
        <p className="admin-eyebrow">Meraj Visuals / Admin</p>
        <h1>Sign in</h1>
        <p>Enter your administrator credentials to continue.</p>
        <LoginForm />
      </div>
    </main>
  );
}
