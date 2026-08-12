import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { apiRequest, saveSession } from "../lib/api";

function LoginPage() {
  const navigate = useNavigate();
  const [form, setForm] = useState({ email: "", password: "" });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleChange = (event) => {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setLoading(true);
    setError("");

    try {
      const data = await apiRequest("/auth/login", {
        method: "POST",
        body: JSON.stringify(form)
      });

      saveSession(data.token, data.user);
      navigate("/", { replace: true });
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-screen">
      <section className="auth-panel">
        <p className="eyebrow">Clinova</p>
        <h1>Clinical work, beautifully organized.</h1>
        <p className="auth-copy">
          Sign in to manage the day across patients, appointments, prescriptions,
          pharmacy stock, and role-based clinic operations.
        </p>

        <form className="auth-form" onSubmit={handleSubmit}>
          <label>
            Email
            <input
              type="email"
              name="email"
              value={form.email}
              onChange={handleChange}
              placeholder="you@example.com"
              required
            />
          </label>

          <label>
            Password
            <input
              type="password"
              name="password"
              value={form.password}
              onChange={handleChange}
              placeholder="Enter your password"
              required
            />
          </label>

          {error ? <p className="error-message">{error}</p> : null}

          <button type="submit" className="primary-button" disabled={loading}>
            {loading ? "Signing in..." : "Sign in"}
          </button>
        </form>
      </section>

      <aside className="auth-aside">
        <div className="hero-card">
          <span className="hero-badge">Clinova workspace</span>
          <h2>A calmer command center for busy clinics.</h2>
          <p>
            Every role sees the right workspace: reception assigns visits,
            doctors work from their schedule, and pharmacy keeps medicine flow visible.
          </p>
        </div>
      </aside>
    </div>
  );
}

export default LoginPage;
