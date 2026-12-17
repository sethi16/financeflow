import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { errorMessage } from "../api/client.js";
import { useAuth } from "../context/AuthContext.jsx";

export default function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ username: "", email: "", password: "", confirm: "" });
  const [error, setError] = useState("");

  async function handleSubmit(e) {
    e.preventDefault();
    if (form.password !== form.confirm) return setError("Passwords do not match.");
    setError("");
    try {
      await register(form.username, form.email, form.password);
      navigate("/");
    } catch (err) {
      setError(errorMessage(err));
    }
  }

  const bind = (field) => ({
    value: form[field],
    onChange: (e) => setForm({ ...form, [field]: e.target.value }),
    required: true,
  });

  return (
    <div className="mx-auto mt-6 grid max-w-3xl items-center gap-8 md:grid-cols-2">
      <img src="/assets/hero-dashboard.svg" alt="" className="hidden w-full md:block" />
      <form onSubmit={handleSubmit} className="panel space-y-4">
        <h1 className="text-xl font-extrabold">Create your account</h1>
        {error && <p className="error" role="alert">{error}</p>}
        <div>
          <label className="label" htmlFor="username">Username (3 to 30 characters)</label>
          <input id="username" className="field" minLength={3} maxLength={30} {...bind("username")} />
        </div>
        <div>
          <label className="label" htmlFor="email">Email</label>
          <input id="email" type="email" className="field" {...bind("email")} />
        </div>
        <div>
          <label className="label" htmlFor="password">Password (at least 8 characters)</label>
          <input id="password" type="password" className="field" minLength={8} {...bind("password")} />
        </div>
        <div>
          <label className="label" htmlFor="confirm">Confirm password</label>
          <input id="confirm" type="password" className="field" {...bind("confirm")} />
        </div>
        <button className="btn w-full">Sign up</button>
        <p className="text-sm">Already registered? <Link className="font-semibold underline" to="/login">Log in</Link></p>
      </form>
    </div>
  );
}
