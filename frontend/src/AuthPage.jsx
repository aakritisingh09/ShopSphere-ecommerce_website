
import { useState } from "react";
import {
  UserRound,
  Mail,
  LockKeyhole,
  Eye,
  EyeOff,
  ArrowLeft,
} from "lucide-react";

import { registerUser, loginUser } from "./api/auth";
import "./AuthPage.css";

function AuthPage({ onClose, onAuthenticated }) {
  const [isSignup, setIsSignup] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const handleSubmit = async (event) => {
    event.preventDefault();

    setError("");
    setSuccess("");
    setLoading(true);

    try {
      if (isSignup) {
        await registerUser({
          full_name: fullName,
          email,
          password,
        });

        // Sign in automatically after successful registration.
        const response = await loginUser({ email, password });

        setSuccess("Account created successfully!");

        onAuthenticated?.(response.user);
      } else {
        const response = await loginUser({ email, password });

        onAuthenticated?.(response.user);
      }
    } catch (err) {
      setError(
        err.response?.data?.detail ||
        err.response?.data?.message ||
        "Something went wrong. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-card">

        <button
          type="button"
          className="auth-back"
          onClick={onClose}
        >
          <ArrowLeft size={18} />
          Back to Shop
        </button>

        <div className="auth-brand">
          Shop<span>Sphere...</span>
        </div>

        <div className="auth-heading">
          <h2>
            {isSignup ? "Create your account" : "Welcome back!"}
          </h2>

          <p>
            {isSignup
              ? "Join ShopSphere and start shopping."
              : "Sign in to continue shopping with us."}
          </p>
        </div>

        <div className="auth-tabs">
          <button
            type="button"
            className={!isSignup ? "active" : ""}
            onClick={() => {
              setIsSignup(false);
              setError("");
              setSuccess("");
            }}
          >
            Sign In
          </button>

          <button
            type="button"
            className={isSignup ? "active" : ""}
            onClick={() => {
              setIsSignup(true);
              setError("");
              setSuccess("");
            }}
          >
            Sign Up
          </button>
        </div>

        <form onSubmit={handleSubmit} className="auth-form">

          {isSignup && (
            <div className="auth-input-group">
              <label htmlFor="full-name">Full Name</label>
              <div className="auth-input">
                <UserRound size={17} />
                <input
                  id="full-name"
                  name="fullName"
                  type="text"
                  placeholder="Enter your full name"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  required
                />
              </div>
            </div>
          )}

          <div className="auth-input-group">
            <label htmlFor="email">Email Address</label>
            <div className="auth-input">
              <Mail size={17} />
              <input
                  id="email"
                  name="email"
                  type="email"
                  placeholder="Enter your email"
                  autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>
          </div>

          <div className="auth-input-group">
            <label htmlFor="signup-password">Password</label>
            <div className="auth-input">
              <LockKeyhole size={17} />
              <input
                id="signup-password"
                name="password"
                type={showPassword ? "text" : "password"}
                placeholder="Enter your password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                minLength={6}
                required
              />

              <button
                type="button"
                className="password-toggle"
                onClick={() => setShowPassword(!showPassword)}
                aria-label="Toggle password visibility"
              >
                {showPassword ? <EyeOff size={19} /> : <Eye size={19} />}
              </button>
            </div>
          </div>

          {error && <p className="auth-error">{error}</p>}
          {success && <p className="auth-success">{success}</p>}

          <button
            type="submit"
            className="auth-submit"
            disabled={loading}
          >
            {loading
              ? "Please wait..."
              : isSignup
                ? "Create Account"
                : "Sign In"}
          </button>

        </form>

        <p className="auth-switch">
          {isSignup
            ? "Already have an account?"
            : "Don't have an account?"}

          <button
            type="button"
            onClick={() => {
              setIsSignup(!isSignup);
              setError("");
              setSuccess("");
            }}
          >
            {isSignup ? "Sign In" : "Sign Up"}
          </button>
        </p>

      </div>
    </div>
  );
}

export default AuthPage;
