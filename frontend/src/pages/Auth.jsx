import { useState } from "react";
import { Link, Navigate, useNavigate, useSearchParams } from "react-router-dom";
import { Leaf, LockKeyhole, Mail } from "lucide-react";
import { getErrorMessage } from "../api/client.js";
import { useAuth } from "../context/AuthContext.jsx";
import { useToast } from "../context/ToastContext.jsx";
import { PrimaryButton } from "../components/UI.jsx";

export default function Auth({ mode }) {
  const { user, login, register } = useAuth();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const notify = useToast();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [saving, setSaving] = useState(false);
  const registering = mode === "register";
  if (user) return <Navigate to="/" replace />;

  const submit = async (event) => {
    event.preventDefault();
    setSaving(true);
    try {
      await (registering ? register({ email, password }) : login({ email, password }));
      navigate(searchParams.get("next") || "/", { replace: true });
    } catch (error) {
      notify(getErrorMessage(error), "error");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="grid min-h-screen place-items-center bg-canvas px-4 py-10">
      <div className="w-full max-w-md">
        <Link to="/" className="mb-8 flex items-center justify-center gap-3">
          <span className="grid h-11 w-11 place-items-center rounded-xl bg-forest text-white"><Leaf size={22} fill="currentColor" /></span>
          <span className="text-2xl font-bold tracking-tight text-forest">Spend<span className="text-leaf">Wise</span></span>
        </Link>
        <section className="card p-6 sm:p-8">
          <p className="text-center text-[11px] font-bold uppercase tracking-[.15em] text-leaf">{registering ? "Create your account" : "Welcome back"}</p>
          <h1 className="mt-2 text-center text-2xl font-bold text-ink">{registering ? "Start managing your money" : "Sign in to SpendWise"}</h1>
          <p className="mt-2 text-center text-sm text-muted">{registering ? "Your transactions and plans stay private to your account." : "Your personal finance overview is ready."}</p>
          <form onSubmit={submit} className="mt-7 space-y-4">
            <div>
              <label className="label" htmlFor="email">Email address</label>
              <div className="relative"><Mail size={16} className="absolute left-3.5 top-3 text-muted" /><input id="email" type="email" autoComplete="email" className="field pl-10" value={email} onChange={(event) => setEmail(event.target.value)} required /></div>
            </div>
            <div>
              <label className="label" htmlFor="password">Password</label>
              <div className="relative"><LockKeyhole size={16} className="absolute left-3.5 top-3 text-muted" /><input id="password" type="password" autoComplete={registering ? "new-password" : "current-password"} minLength={8} maxLength={128} className="field pl-10" value={password} onChange={(event) => setPassword(event.target.value)} required /></div>
              {registering && <p className="mt-1.5 text-[11px] text-muted">Use at least 8 characters.</p>}
            </div>
            <PrimaryButton className="mt-2 w-full" disabled={saving}>{saving ? "Please wait..." : registering ? "Create account" : "Sign in"}</PrimaryButton>
          </form>
          <p className="mt-6 text-center text-sm text-muted">
            {registering ? "Already have an account?" : "New to SpendWise?"}{" "}
            <Link className="font-semibold text-leaf hover:text-forest" to={registering ? "/login" : "/register"}>{registering ? "Sign in" : "Create account"}</Link>
          </p>
        </section>
      </div>
    </div>
  );
}
