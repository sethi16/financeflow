import { useState } from "react";
import api, { errorMessage } from "../api/client.js";
import { useAuth } from "../context/AuthContext.jsx";
import { CURRENCIES } from "../utils/format.js";

export default function Profile() {
  const { user, setUser } = useAuth();
  const [settings, setSettings] = useState({ email: user.email, currency: user.currency });
  const [settingsMsg, setSettingsMsg] = useState({ type: "", text: "" });
  const [pw, setPw] = useState({ old_password: "", new_password: "" });
  const [pwMsg, setPwMsg] = useState({ type: "", text: "" });

  async function saveSettings(e) {
    e.preventDefault();
    try {
      const { data } = await api.patch("/auth/me/", settings);
      setUser(data);
      setSettingsMsg({ type: "ok", text: "Settings saved." });
    } catch (err) {
      setSettingsMsg({ type: "error", text: errorMessage(err) });
    }
  }

  async function changePassword(e) {
    e.preventDefault();
    try {
      await api.post("/auth/change-password/", pw);
      setPw({ old_password: "", new_password: "" });
      setPwMsg({ type: "ok", text: "Password changed." });
    } catch (err) {
      setPwMsg({ type: "error", text: errorMessage(err) });
    }
  }

  const Msg = ({ m }) => m.text && (
    <p role={m.type === "error" ? "alert" : "status"} className={m.type === "error" ? "error" : "rounded-md bg-green-50 px-3 py-2 text-sm text-green-800"}>
      {m.text}
    </p>
  );

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <img src="/assets/avatar-placeholder.svg" alt="" className="h-16 w-16 rounded-full" />
        <div>
          <h1 className="text-2xl font-extrabold">{user.username}</h1>
          <p className="text-sm">{user.email}</p>
        </div>
      </div>

      <form onSubmit={saveSettings} className="panel max-w-lg space-y-4">
        <h2 className="font-semibold">Settings</h2>
        <Msg m={settingsMsg} />
        <div>
          <label className="label" htmlFor="p-email">Email</label>
          <input id="p-email" type="email" className="field" required value={settings.email}
                 onChange={(e) => setSettings({ ...settings, email: e.target.value })} />
        </div>
        <div>
          <label className="label" htmlFor="p-currency">Currency</label>
          <select id="p-currency" className="field" value={settings.currency}
                  onChange={(e) => setSettings({ ...settings, currency: e.target.value })}>
            {CURRENCIES.map((c) => <option key={c.code} value={c.code}>{c.label}</option>)}
          </select>
        </div>
        <button className="btn">Save settings</button>
      </form>

      <form onSubmit={changePassword} className="panel max-w-lg space-y-4">
        <h2 className="font-semibold">Change password</h2>
        <Msg m={pwMsg} />
        <div>
          <label className="label" htmlFor="p-old">Current password</label>
          <input id="p-old" type="password" className="field" required value={pw.old_password}
                 onChange={(e) => setPw({ ...pw, old_password: e.target.value })} />
        </div>
        <div>
          <label className="label" htmlFor="p-new">New password (at least 8 characters)</label>
          <input id="p-new" type="password" className="field" required minLength={8} value={pw.new_password}
                 onChange={(e) => setPw({ ...pw, new_password: e.target.value })} />
        </div>
        <button className="btn">Change password</button>
      </form>
    </div>
  );
}
