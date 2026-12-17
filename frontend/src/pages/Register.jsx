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
    <form onSubmit={handleSubmit} className="panel mx-auto mt-10 max-w-sm space-y-4">
      <h1 className="text-xl font-extrabold">Create your account</h1>
      {error && <p className="error" role="alert">{error}</p>}
      <div>
        <label className="label" htmlFor="username">Username</label>
        <input id="username" className="field" {...bind("username")} />
      </div>
      <div>
        <label className="label" htmlFor="email">Email</label>
        <input id="email" type="email" className="field" {...bind("email")} />
      </div>
      <div>
        <label className="label" htmlFor="password">Password (at least 8 characters)</label>
        <input id="password" type="password" className="field" {...bind("password")} />
      </div>
      <div>
        <label className="label" htmlFor="confirm">Confirm password</label>
        <input id="confirm" type="password" className="field" {...bind("confirm")} />
      </div>
      <button className="btn w-full">Sign up</button>
      <p className="text-sm">Already registered? <Link className="font-semibold underline" to="/login">Log in</Link></p>
    </form>
  );
}
