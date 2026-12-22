
import { useState, useEffect } from "react";
import {
  UserRound,
  Mail,
  LockKeyhole,
  Eye,
  EyeOff,
  ArrowLeft,
} from "lucide-react";

import {
  registerUser,
  loginUser,
  verifyOTP,
  resendOTP,
} from "./api/auth";

import "./AuthPage.css";

function AuthPage({ onClose, onAuthenticated }) {
  const [isSignup, setIsSignup] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const [otpSent, setOtpSent] = useState(false);
  const [otp, setOtp] = useState("");
  const [resendCountdown, setResendCountdown] = useState(0);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  // Resend OTP countdown
  useEffect(() => {
    if (!otpSent || resendCountdown <= 0) return;

    const timer = setInterval(() => {
      setResendCountdown((current) => Math.max(0, current - 1));
    }, 1000);

    return () => clearInterval(timer);
  }, [otpSent, resendCountdown]);

  const handleSubmit = async (event) => {
    event.preventDefault();

    setError("");
    setSuccess("");

    if (otpSent && otp.length !== 6) {
      setError("Please enter the complete 6-digit OTP.");
      return;
    }

    if (!otpSent && isSignup && password.length < 8) {
      setError("Password must contain at least 8 characters.");
      return;
    }

    if (!otpSent && password.length > 72) {
      setError("Password cannot exceed 72 characters.");
      return;
    }

    setLoading(true);

    try {
      if (otpSent) {
        // Verify OTP and automatically authenticate user
        const response = await verifyOTP({
          email: email.trim(),
          otp,
        });

        setSuccess("Email verified! Account created successfully.");

        onAuthenticated?.(response.user);

      } else if (isSignup) {
        // Register details and send OTP
        await registerUser({
          full_name: fullName.trim(),
          email: email.trim(),
          password,
        });

        setOtpSent(true);
        setResendCountdown(60);
        setSuccess("OTP sent successfully! Please check your email.");

      } else {
        // Existing login functionality
        const response = await loginUser({
          email: email.trim(),
          password,
        });

        onAuthenticated?.(response.user);
        onClose?.();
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

  const handleResendOTP = async () => {
    setError("");
    setSuccess("");
    setLoading(true);

    try {
      await resendOTP(email.trim());

      setOtp("");
      setResendCountdown(60);
      setSuccess("A new OTP has been sent to your email.");

    } catch (err) {
      setError(
        err.response?.data?.detail ||
        "Unable to resend OTP. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  const handleChangeEmail = () => {
    setOtpSent(false);
    setOtp("");
    setResendCountdown(0);
    setError("");
    setSuccess("");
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
            {otpSent
              ? "Verify your email"
              : isSignup
                ? "Create your account"
                : "Welcome back!"}
          </h2>

          <p>
            {otpSent
              ? `We sent a 6-digit verification code to ${email}.`
              : isSignup
                ? "Join ShopSphere and start shopping."
                : "Sign in to continue shopping with us."}
          </p>
        </div>

        {!otpSent && (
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
        )}

        <form onSubmit={handleSubmit} className="auth-form">

          {otpSent ? (
            <>
              <div className="auth-input-group">
                <label htmlFor="verification-otp">
                  Enter Verification Code
                </label>

                <div className="auth-input">
                  <LockKeyhole size={17} />

                  <input
                    id="verification-otp"
                    name="otp"
                    type="text"
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    placeholder="Enter 6-digit OTP"
                    value={otp}
                    onChange={(e) =>
                      setOtp(e.target.value.replace(/\D/g, "").slice(0, 6))
                    }
                    maxLength={6}
                    required
                  />
                </div>
              </div>

              <button
                type="button"
                className="auth-switch"
                onClick={handleChangeEmail}
              >
                Change registration details
              </button>

              <button
                type="button"
                className="auth-switch"
                onClick={handleResendOTP}
                disabled={loading || resendCountdown > 0}
              >
                {resendCountdown > 0
                  ? `Resend OTP in ${resendCountdown}s`
                  : "Resend OTP"}
              </button>
            </>
          ) : (
            <>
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
                    placeholder={
                      isSignup
                        ? "Minimum 8 characters"
                        : "Enter your Password"
                    }
                    autoComplete={
                      isSignup ? "new-password" : "current-password"
                    }
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    minLength={isSignup ? 8 : undefined}
                    maxLength={72}
                    required
                  />

                  <button
                    type="button"
                    className="password-toggle"
                    onClick={() => setShowPassword(!showPassword)}
                    aria-label="Toggle password visibility"
                  >
                    {showPassword
                      ? <EyeOff size={19} />
                      : <Eye size={19} />}
                  </button>
                </div>
              </div>
            </>
          )}

          {error && <p className="auth-error">{error}</p>}
          {success && <p className="auth-success">{success}</p>}

          <button
            type="submit"
            className="auth-submit"
            disabled={loading}
          >
            {loading
              ? "Please wait..."
              : otpSent
                ? "Verify Email"
                : isSignup
                  ? "Create Account"
                  : "Sign In"}
          </button>

        </form>

        {!otpSent && (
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
        )}

      </div>
    </div>
  );
}

export default AuthPage;
