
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
  loginAdmin,
  verifyOTP,
  resendOTP,
  requestPasswordReset,
  resendPasswordResetOTP,
  verifyPasswordResetOTP,
  resetPassword,
  logoutUser,
} from "./api/auth";

import "./AuthPage.css";

function AuthPage({
  onClose,
  onAuthenticated,
  isAdminLogin = false,
}) {
  const [isSignup, setIsSignup] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  // Registration fields
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  // Registration OTP
  const [otpSent, setOtpSent] = useState(false);
  const [otp, setOtp] = useState("");

  // Password recovery
  const [recoveryMode, setRecoveryMode] = useState(false);
  const [recoveryStep, setRecoveryStep] = useState(0);
  const [resetToken, setResetToken] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  // Common UI state
  const [resendCountdown, setResendCountdown] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const isRecoveryOTP = recoveryMode && recoveryStep === 1;
  const isRegistrationOTP = otpSent;
  const isOTPView = isRegistrationOTP || isRecoveryOTP;

  // =====================================================
  // OTP RESEND COUNTDOWN
  // =====================================================

  useEffect(() => {
    if (!isOTPView || resendCountdown <= 0) return;

    const timer = setInterval(() => {
      setResendCountdown((current) =>
        Math.max(0, current - 1)
      );
    }, 1000);

    return () => clearInterval(timer);
  }, [isOTPView, resendCountdown]);

  // =====================================================
  // COMMON ERROR HANDLER
  // =====================================================

  const getErrorMessage = (err, fallback) => {
    const detail = err.response?.data?.detail;
    const message = err.response?.data?.message;

    if (typeof detail === "string") {
      return detail;
    }

    if (Array.isArray(detail)) {
      return detail
        .map((item) => {
          if (typeof item === "string") return item;
          return item?.msg || "Invalid input.";
        })
        .join(", ");
    }

    if (typeof message === "string") {
      return message;
    }

    if (typeof err.message === "string") {
      return err.message;
    }

    return fallback;
  };

  // =====================================================
  // LOGIN / REGISTRATION / PASSWORD RECOVERY
  // =====================================================

  const handleSubmit = async (event) => {
    event.preventDefault();

    setError("");
    setSuccess("");

    // Admin login cannot use customer OTP or recovery flows.
    if (isAdminLogin && (isSignup || otpSent || recoveryMode)) {
      setError("This option is available only for customer accounts.");
      return;
    }

    // Validate OTP
    if (isOTPView && otp.length !== 6) {
      setError("Please enter the complete 6-digit OTP.");
      return;
    }

    // Validate registration password
    if (
      !recoveryMode &&
      !otpSent &&
      isSignup &&
      password.length < 8
    ) {
      setError("Password must contain at least 8 characters.");
      return;
    }

    if (
      !recoveryMode &&
      !otpSent &&
      password.length > 72
    ) {
      setError("Password cannot exceed 72 characters.");
      return;
    }

    // Validate new password
    if (recoveryMode && recoveryStep === 2) {
      if (newPassword.length < 8) {
        setError("New password must contain at least 8 characters.");
        return;
      }

      if (newPassword.length > 72) {
        setError("Password cannot exceed 72 characters.");
        return;
      }

      if (newPassword !== confirmPassword) {
        setError("New password and confirm password do not match.");
        return;
      }
    }

    setLoading(true);

    try {
      // -------------------------------------------------
      // 1. VERIFY CUSTOMER REGISTRATION OTP
      // -------------------------------------------------

      if (otpSent) {
        const response = await verifyOTP({
          email: email.trim(),
          otp,
        });

        if (!response?.user) {
          logoutUser();

          throw new Error(
            "Unable to authenticate your account."
          );
        }

        if (
          String(response.user.role || "")
            .trim()
            .toLowerCase() !== "user"
        ) {
          logoutUser();

          setError(
            "Only customer accounts can register through this form."
          );

          return;
        }

        setSuccess(
          "Email verified! Account created successfully."
        );

        onAuthenticated?.(response.user);
        onClose?.();

      // -------------------------------------------------
      // 2. REQUEST PASSWORD RESET OTP
      // -------------------------------------------------

      } else if (recoveryMode && recoveryStep === 0) {
        await requestPasswordReset(email.trim());

        setRecoveryStep(1);
        setOtp("");
        setResendCountdown(60);

        setSuccess(
          "If an active account exists with this email, a password reset OTP will be sent."
        );

      // -------------------------------------------------
      // 3. VERIFY PASSWORD RESET OTP
      // -------------------------------------------------

      } else if (recoveryMode && recoveryStep === 1) {
        const response = await verifyPasswordResetOTP({
          email: email.trim(),
          otp,
        });

        if (!response?.reset_token) {
          throw new Error(
            "Reset authorization was not returned. Please try again."
          );
        }

        setResetToken(response.reset_token);
        setRecoveryStep(2);
        setOtp("");
        setResendCountdown(0);

        setSuccess(
          "OTP verified successfully. You can now create a new password."
        );

      // -------------------------------------------------
      // 4. SAVE NEW PASSWORD
      // -------------------------------------------------

      } else if (recoveryMode && recoveryStep === 2) {
        await resetPassword({
          reset_token: resetToken,
          new_password: newPassword,
        });

        setRecoveryMode(false);
        setRecoveryStep(0);
        setResetToken("");
        setNewPassword("");
        setConfirmPassword("");
        setPassword("");
        setOtp("");
        setIsSignup(false);

        setSuccess(
          "Password reset successfully! Please sign in with your new password."
        );

      // -------------------------------------------------
      // 5. REGISTER CUSTOMER
      // -------------------------------------------------

      } else if (isSignup) {
        await registerUser({
          full_name: fullName.trim(),
          email: email.trim(),
          password,
        });

        setOtpSent(true);
        setOtp("");
        setResendCountdown(60);

        setSuccess(
          "OTP sent successfully! Please check your email."
        );

      // -------------------------------------------------
      // 6. CUSTOMER / ADMIN LOGIN
      // -------------------------------------------------

      } else {
        const credentials = {
          email: email.trim(),
          password,
        };

        const response = isAdminLogin
          ? await loginAdmin(credentials)
          : await loginUser(credentials);

        const user = response?.user;

        if (!user) {
          logoutUser();

          throw new Error(
            "Login successful, but user details were not returned."
          );
        }

        const role = String(user.role || "")
          .trim()
          .toLowerCase();

        // Admin login accepts only admin accounts.
        if (isAdminLogin && role !== "admin") {
          logoutUser();

          setError(
            "Access denied. Admin accounts only."
          );

          return;
        }

        // Customer login accepts only customer accounts.
        if (!isAdminLogin && role !== "user") {
          logoutUser();

          setError(
            "This login is only for customer accounts. Please use the appropriate login portal."
          );

          return;
        }

        onAuthenticated?.(user);
        if(!isAdminLogin){
          window.location.replace("/admin/dashboard");
        }else{
          onClose?.();
        }
      }

    } catch (err) {
      setError(
        getErrorMessage(
          err,
          "Something went wrong. Please try again."
        )
      );

    } finally {
      setLoading(false);
    }
  };

  // =====================================================
  // RESEND OTP
  // =====================================================

  const handleResendOTP = async () => {
    if (
      isAdminLogin ||
      loading ||
      resendCountdown > 0
    ) {
      return;
    }

    setError("");
    setSuccess("");
    setLoading(true);

    try {
      if (isRecoveryOTP) {
        await resendPasswordResetOTP(email.trim());

        setSuccess(
          "If the recovery request is valid, a new OTP will be sent."
        );
      } else {
        await resendOTP(email.trim());

        setSuccess(
          "A new verification OTP has been sent to your email."
        );
      }

      setOtp("");
      setResendCountdown(60);

    } catch (err) {
      setError(
        getErrorMessage(
          err,
          "Unable to resend OTP. Please try again."
        )
      );

    } finally {
      setLoading(false);
    }
  };

  // =====================================================
  // CHANGE REGISTRATION EMAIL
  // =====================================================

  const handleChangeEmail = () => {
    setOtpSent(false);
    setOtp("");
    setResendCountdown(0);
    setError("");
    setSuccess("");
  };

  // =====================================================
  // OPEN FORGOT PASSWORD
  // =====================================================

  const handleForgotPassword = () => {
    if (isAdminLogin) return;

    setRecoveryMode(true);
    setRecoveryStep(0);
    setOtp("");
    setResetToken("");
    setNewPassword("");
    setConfirmPassword("");
    setResendCountdown(0);
    setError("");
    setSuccess("");
    setShowPassword(false);
    setShowConfirmPassword(false);
  };

  // =====================================================
  // BACK TO LOGIN / PREVIOUS RECOVERY STEP
  // =====================================================

  const handleBackToLogin = () => {
    setRecoveryMode(false);
    setRecoveryStep(0);
    setResetToken("");
    setNewPassword("");
    setConfirmPassword("");
    setOtp("");
    setResendCountdown(0);
    setError("");
    setSuccess("");
    setPassword("");
    setIsSignup(false);
  };

  const handleRecoveryBack = () => {
    if (recoveryStep === 2) {
      setRecoveryStep(1);
      setResetToken("");
      setOtp("");
      setError("");
      setSuccess("");
      return;
    }

    if (recoveryStep === 1) {
      setRecoveryStep(0);
      setOtp("");
      setResendCountdown(0);
      setError("");
      setSuccess("");
      return;
    }

    handleBackToLogin();
  };

  // =====================================================
  // PAGE HEADING
  // =====================================================

  const heading = isAdminLogin
    ? "Welcome back!"
    : recoveryMode
      ? recoveryStep === 0
        ? "Forgot Password?"
        : recoveryStep === 1
          ? "Verify Reset OTP"
          : "Create New Password"
      : otpSent
        ? "Verify your email"
        : isSignup
          ? "Create your account"
          : "Welcome back!";

  const subtitle = isAdminLogin
    ? "Sign in to access the ShopSphere administration dashboard."
    : recoveryMode
      ? recoveryStep === 0
        ? "Enter your registered email address to recover your account."
        : recoveryStep === 1
          ? `Enter the 6-digit reset code sent to ${email}.`
          : "Choose a strong new password for your account."
      : otpSent
        ? `We sent a 6-digit verification code to ${email}.`
        : isSignup
          ? "Join ShopSphere and start shopping."
          : "Sign in to continue shopping with us.";

  // =====================================================
  // UI
  // =====================================================

  return (
    <div className="auth-page">
      <div className="auth-card">

        {/* BACK BUTTON */}

        <button
          type="button"
          className="auth-back"
          onClick={() => {
          if (recoveryMode) {
          handleRecoveryBack();
          } else if (isAdminLogin) {
          window.location.replace("/");
          } else {
          onClose?.();
          }
        }}
        >
          <ArrowLeft size={18} />
          {recoveryMode
            ? "Back"
            : isAdminLogin
              ? "Back"
              : "Back to Shop"}
        </button>

        {/* BRAND */}

        <div className="auth-brand">
          Shop<span>Sphere...</span>
        </div>

        {/* HEADING */}

        <div className="auth-heading">
          <h2>{heading}</h2>
          <p>{subtitle}</p>
        </div>

        {/* SIGN IN / SIGN UP TABS */}

        {!isAdminLogin && !otpSent && !recoveryMode && (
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

        {/* AUTHENTICATION FORM */}

        <form
          onSubmit={handleSubmit}
          className="auth-form"
        >

          {/* REGISTRATION OTP / PASSWORD RESET OTP */}

          {isOTPView ? (
            <>
              <div className="auth-input-group">
                <label htmlFor="verification-otp">
                  {isRecoveryOTP
                    ? "Enter Password Reset OTP"
                    : "Enter Verification Code"}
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
                      setOtp(
                        e.target.value
                          .replace(/\D/g, "")
                          .slice(0, 6)
                      )
                    }
                    maxLength={6}
                    required
                  />
                </div>
              </div>

              <button
                type="button"
                className="auth-switch"
                onClick={
                  isRecoveryOTP
                    ? handleRecoveryBack
                    : handleChangeEmail
                }
              >
                {isRecoveryOTP
                  ? "Change email address"
                  : "Change registration details"}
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

          ) : recoveryMode && recoveryStep === 2 ? (

            /* NEW PASSWORD FORM */

            <>
              <div className="auth-input-group">
                <label htmlFor="new-password">
                  New Password
                </label>

                <div className="auth-input">
                  <LockKeyhole size={17} />

                  <input
                    id="new-password"
                    name="newPassword"
                    type={showPassword ? "text" : "password"}
                    placeholder="Enter new password"
                    autoComplete="new-password"
                    value={newPassword}
                    onChange={(e) =>
                      setNewPassword(e.target.value)
                    }
                    minLength={8}
                    maxLength={72}
                    required
                  />

                  <button
                    type="button"
                    className="password-toggle"
                    onClick={() =>
                      setShowPassword(!showPassword)
                    }
                    aria-label="Toggle new password visibility"
                  >
                    {showPassword
                      ? <EyeOff size={19} />
                      : <Eye size={19} />}
                  </button>
                </div>
              </div>

              <div className="auth-input-group">
                <label htmlFor="confirm-password">
                  Confirm New Password
                </label>

                <div className="auth-input">
                  <LockKeyhole size={17} />

                  <input
                    id="confirm-password"
                    name="confirmPassword"
                    type={
                      showConfirmPassword ? "text" : "password"
                    }
                    placeholder="Confirm new password"
                    autoComplete="new-password"
                    value={confirmPassword}
                    onChange={(e) =>
                      setConfirmPassword(e.target.value)
                    }
                    minLength={8}
                    maxLength={72}
                    required
                  />

                  <button
                    type="button"
                    className="password-toggle"
                    onClick={() =>
                      setShowConfirmPassword(!showConfirmPassword)
                    }
                    aria-label="Toggle confirm password visibility"
                  >
                    {showConfirmPassword
                      ? <EyeOff size={19} />
                      : <Eye size={19} />}
                  </button>
                </div>
              </div>

              <p className="auth-password-hint">
                Password must contain at least 8 characters.
              </p>
            </>

          ) : (

            /* EMAIL / LOGIN / REGISTRATION FORM */

            <>
              {/* FULL NAME */}

              {!isAdminLogin && !recoveryMode && isSignup && (
                <div className="auth-input-group">
                  <label htmlFor="full-name">
                    Full Name
                  </label>

                  <div className="auth-input">
                    <UserRound size={17} />

                    <input
                      id="full-name"
                      name="fullName"
                      type="text"
                      placeholder="Enter your full name"
                      autoComplete="name"
                      value={fullName}
                      onChange={(e) =>
                        setFullName(e.target.value)
                      }
                      required
                    />
                  </div>
                </div>
              )}

              {/* EMAIL */}

              <div className="auth-input-group">
                <label htmlFor="email">
                  Email Address
                </label>

                <div className="auth-input">
                  <Mail size={17} />

                  <input
                    id="email"
                    name="email"
                    type="email"
                    placeholder="Enter your email"
                    autoComplete="email"
                    value={email}
                    onChange={(e) =>
                      setEmail(e.target.value)
                    }
                    required
                  />
                </div>
              </div>

              {/* LOGIN / REGISTRATION PASSWORD */}

              {!recoveryMode && (
                <div className="auth-input-group">
                  <label htmlFor="signup-password">
                    Password
                  </label>

                  <div className="auth-input">
                    <LockKeyhole size={17} />

                    <input
                      id="signup-password"
                      name="password"
                      type={
                        showPassword ? "text" : "password"
                      }
                      placeholder={
                        isSignup
                          ? "Minimum 8 characters"
                          : "Enter your Password"
                      }
                      autoComplete={
                        isSignup
                          ? "new-password"
                          : "current-password"
                      }
                      value={password}
                      onChange={(e) =>
                        setPassword(e.target.value)
                      }
                      minLength={isSignup ? 8 : undefined}
                      maxLength={72}
                      required
                    />

                    <button
                      type="button"
                      className="password-toggle"
                      onClick={() =>
                        setShowPassword(!showPassword)
                      }
                      aria-label="Toggle password visibility"
                    >
                      {showPassword
                        ? <EyeOff size={19} />
                        : <Eye size={19} />}
                    </button>
                  </div>
                </div>
              )}

              {/* FORGOT PASSWORD LINK */}

              {!isAdminLogin && !recoveryMode && !isSignup && (
                <div className="forgot-password-row">
                  <button
                    type="button"
                    className="forgot-password-link"
                    onClick={handleForgotPassword}
                  >
                    Forgot Password?
                  </button>
                </div>
              )}
            </>
          )}

          {/* ERROR MESSAGE */}

          {error && (
            <p className="auth-error" role="alert">
              {error}
            </p>
          )}

          {/* SUCCESS MESSAGE */}

          {success && (
            <p className="auth-success" role="status">
              {success}
            </p>
          )}

          {/* SUBMIT BUTTON */}

          <button
            type="submit"
            className="auth-submit"
            disabled={loading}
          >
            {loading
              ? "Please wait..."
              : recoveryMode
                ? recoveryStep === 0
                  ? "Send Reset OTP"
                  : recoveryStep === 1
                    ? "Verify OTP"
                    : "Reset Password"
                : otpSent
                  ? "Verify Email"
                  : isSignup
                    ? "Create Account"
                    : "Sign In"}
          </button>
        </form>

        {/* SIGNUP / LOGIN SWITCH */}

        {!isAdminLogin && !otpSent && !recoveryMode && (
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
                setPassword("");
              }}
            >
              {isSignup ? "Sign In" : "Sign Up"}
            </button>
          </p>
        )}

        {/* BACK TO LOGIN AFTER RECOVERY */}

        {recoveryMode && !isAdminLogin && (
          <div className="forgot-password-page">
            <button
              type="button"
              className="auth-switch recovery-login-link"
              onClick={handleBackToLogin}
            >
              Back to Sign In
            </button>
          </div>
        )}

      </div>
    </div>
  );
}

export default AuthPage;
