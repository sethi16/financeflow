import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { errorMessage } from "../api/client.js";
import { useAuth } from "../context/AuthContext.jsx";

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ username: "", password: "" });
  const [error, setError] = useState("");

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    try {
      await login(form.username, form.password);
      navigate("/");
    } catch (err) {
      setError(err.response?.status === 401 ? "Invalid username or password." : errorMessage(err));
    }
  }

  return (
    <div className="mx-auto mt-6 grid max-w-3xl items-center gap-8 md:grid-cols-2">
      <img src="/assets/hero-dashboard.svg" alt="" className="hidden w-full md:block" />
      <form onSubmit={handleSubmit} className="panel space-y-4">
        <h1 className="text-xl font-extrabold">Log in to FinanceFlow</h1>
        {error && <p className="error" role="alert">{error}</p>}
        <div>
          <label className="label" htmlFor="username">Username</label>
          <input id="username" className="field" value={form.username} required
                 onChange={(e) => setForm({ ...form, username: e.target.value })} />
        </div>
        <div>
          <label className="label" htmlFor="password">Password</label>
          <input id="password" type="password" className="field" value={form.password} required
                 onChange={(e) => setForm({ ...form, password: e.target.value })} />
        </div>
        <button className="btn w-full">Log in</button>
        <p className="text-sm">No account yet? <Link className="font-semibold underline" to="/register">Sign up</Link></p>
      </form>
    </div>
  );
}
