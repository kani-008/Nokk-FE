import { useState, useEffect, useCallback } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import {
    Eye, EyeOff, Lock, Loader2,
    // PAUSED: Meta WhatsApp OTP & password login icons
    // Phone, Mail, ArrowRight, KeyRound, ShieldCheck,
} from "lucide-react";
import API from "../ApiCall/Api";
import SEO from "../components/seo/SEO.jsx";
import { useAuthStore } from "../components/store/AuthStore";
import { useToast } from "../components/useToast";
import AuthLayout, {
    GoogleAuthButton,
    // PAUSED: Meta WhatsApp OTP & password login UI helpers
    // StepDots, OtpBoxes, fieldClass,
} from "../components/layout/AuthLayout";
import { useGoogleAuth } from "../hookqueries/useGoogleAuth";

/* --- PAUSED: Meta WhatsApp OTP & password login constants ---
const OTP_LENGTH = 6;
const EMPTY_OTP = Array(OTP_LENGTH).fill("");

const isPhoneLike = (value) => /^\d{10}$/.test(value.replace(/\s+/g, ""));
const isValidPhone = (v) => /^[6-9]\d{9}$/.test(v.trim());
-------------------------------------------------------------- */

export default function Login() {
    const navigate = useNavigate();
    const location = useLocation();
    const { login, isAuthenticated } = useAuthStore();
    const redirectTo = location.state?.from || "/";

    useEffect(() => {
        if (isAuthenticated) {
            navigate(redirectTo, { replace: true });
        }
    }, [isAuthenticated, navigate, redirectTo]);

    // ── Custom Toast Hook (supports error & success) ──
    const { setError, displayedError, displayedType, toastVisible } = useToast();

    const [loading, setLoading] = useState(false);

    // ── View States: "login" | "deactivated" (forgot-* paused with WhatsApp OTP) ──
    const [view, setView] = useState("login");

    // ── Reactivation credentials (saved from login attempt) ──
    const [reactivateCreds, setReactivateCreds] = useState(null);

    // ── Google Sign-In ──
    const {
        handleGoogleCredential,
        needsPasswordConfirm,
        handlePasswordConfirm,
        clearConfirm,
        googleLoading,
    } = useGoogleAuth({ redirectTo, setError, setLoading, page: "login" });

    const [confirmPwGoogle, setConfirmPwGoogle] = useState("");
    const [showConfirmPwGoogle, setShowConfirmPwGoogle] = useState(false);

    useEffect(() => {
        if (location.state?.googleDeactivated && location.state?.credential) {
            (async () => {
                const data = await handleGoogleCredential(location.state.credential);
                if (data?.code === "DEACTIVATED") {
                    setReactivateCreds({ credential: location.state.credential, viaGoogle: true });
                    setView("deactivated");
                }
            })();
            window.history.replaceState({}, "");
        }
    }, []); // eslint-disable-line react-hooks/exhaustive-deps

    const onGoogleCredential = useCallback(async (credential) => {
        const data = await handleGoogleCredential(credential);
        if (data?.code === "DEACTIVATED") {
            setReactivateCreds({ credential, viaGoogle: true });
            setView("deactivated");
        }
    }, [handleGoogleCredential]);

    /* --- PAUSED: Password Login & WhatsApp OTP Forgot-Password state/handlers ---
    const [form, setForm] = useState({ identifier: "", password: "" });
    const [showPw, setShowPw] = useState(false);
    const [phone, setPhone] = useState("");
    const [otp, setOtp] = useState(EMPTY_OTP);
    const [newPw, setNewPw] = useState("");
    const [confirmPw, setConfirmPw] = useState("");
    const [showFpPw, setShowFpPw] = useState(false);
    const [showFpCf, setShowFpCf] = useState(false);
    const [forgotErrors, setForgotErrors] = useState({});
    const [otpExpiryTime, setOtpExpiryTime] = useState(0);

    const clearForgotErrors = useCallback(() => {
        setForgotErrors({});
        setError("");
    }, [setError]);

    const goToOtpStep = useCallback(() => {
        setView("forgot-phone");
        setOtp(EMPTY_OTP);
        clearForgotErrors();
    }, [clearForgotErrors]);

    useEffect(() => {
        if (view !== "forgot-otp" || otpExpiryTime === 0) return;

        const checkExpiry = setInterval(() => {
            if (Date.now() >= otpExpiryTime) {
                clearInterval(checkExpiry);
                setError("OTP expired. Please request a new one.");
                goToOtpStep();
            }
        }, 1000);

        return () => clearInterval(checkExpiry);
    }, [view, otpExpiryTime, setError, goToOtpStep]);

    const set = (k, v) => {
        setForm((f) => ({ ...f, [k]: v }));
        setError("");
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!form.identifier.trim()) { setError("Please enter your phone number or email"); return; }
        if (!form.password.trim()) { setError("Please enter your password"); return; }

        const trimmedId = form.identifier.trim().replace(/\s+/g, "");

        setLoading(true);
        try {
            const payload = isPhoneLike(trimmedId)
                ? { identifier: trimmedId, password: form.password }
                : { identifier: trimmedId.toLowerCase(), password: form.password };
            console.log("[FE] POST /auth/user-login", { identifier: payload.identifier });
            const response = await API.post("/auth/user-login", payload);
            const res = response.data;
            if (res.code === "DEACTIVATED") {
                setReactivateCreds(payload);
                setView("deactivated");
                return;
            }
            login(res.user, res.accessToken || res.token, res.refreshToken);
            navigate(res.user?.role === "admin" ? "/admin" : redirectTo, { replace: true });
        } catch (err) {
            setError(err.response?.data?.message || err.message || "Invalid credentials. Please try again.");
        } finally {
            setLoading(false);
        }
    };

    const handleLoginKeyDown = (e) => {
        if (e.key === "Enter" && !loading) handleSubmit(e);
    };
    --------------------------------------------------------------------------- */

    // ── Reactivation Handler ──
    const handleReactivate = async () => {
        if (!reactivateCreds) return;
        setLoading(true);
        try {
            if (reactivateCreds.viaGoogle) {
                if (!confirmPwGoogle.trim()) {
                    setError("Please enter your password to reactivate.");
                    setLoading(false);
                    return;
                }
                const res = await API.post("/auth/google-link-confirm", {
                    credential: reactivateCreds.credential,
                    password: confirmPwGoogle,
                });
                login(res.data.user, res.data.accessToken, res.data.refreshToken);
                navigate(res.data.user?.role === "admin" ? "/admin" : redirectTo, { replace: true });
            } else {
                const res = await API.post("/auth/reactivate", reactivateCreds);
                login(res.data.user, res.data.accessToken, res.data.refreshToken);
                navigate(res.data.user?.role === "admin" ? "/admin" : redirectTo, { replace: true });
            }
        } catch (err) {
            setError(err.response?.data?.message || "Failed to reactivate account. Please try again.");
            setView("login");
        } finally {
            setLoading(false);
        }
    };

    /* --- PAUSED: Forgot Password via WhatsApp OTP Handlers ---
    const handleSendOtp = async (e) => {
        e.preventDefault();
        const cleanPhone = phone.replace(/\D/g, "");
        if (!isValidPhone(cleanPhone)) { setForgotErrors({ phone: "Enter a valid 10-digit mobile number" }); return; }
        setForgotErrors({});

        setLoading(true);
        try {
            await API.post("/auth/otp-create", { phone: cleanPhone, identifier: cleanPhone });
            setSuccess("OTP sent to your WhatsApp!");
            setView("forgot-otp");
            setOtp(EMPTY_OTP);
            setOtpExpiryTime(Date.now() + 180 * 1000);
        } catch (err) {
            setError(err.response?.data?.message || err.message || "Failed to send OTP. Please try again.");
        } finally {
            setLoading(false);
        }
    };

    const handlePhoneKeyDown = (e) => {
        if (e.key === "Enter" && !loading) handleSendOtp(e);
    };

    const handleResend = async () => {
        const cleanPhone = phone.replace(/\D/g, "");
        setOtp(EMPTY_OTP);
        setLoading(true);
        try {
            await API.post("/auth/otp-create", { phone: cleanPhone, identifier: cleanPhone });
            setSuccess("New OTP sent to your WhatsApp!");
            setOtpExpiryTime(Date.now() + 180 * 1000);
        } catch (err) {
            setError(err.response?.data?.message || err.message || "Could not resend OTP.");
        } finally {
            setLoading(false);
        }
    };

    const handleVerifyOtp = async (e) => {
        e.preventDefault();
        const otpValue = otp.join("");
        if (otp.some((d) => d === "")) { setForgotErrors({ otp: "Enter the 6-digit OTP" }); return; }

        const cleanPhone = phone.replace(/\D/g, "");
        setLoading(true);
        try {
            await API.post("/auth/otp-verify", { phone: cleanPhone, identifier: cleanPhone, otp: otpValue });
            setView("forgot-reset");
        } catch (err) {
            setError(err.response?.data?.message || err.message || "Invalid or expired OTP.");
        } finally {
            setLoading(false);
        }
    };

    const handleOtpChange = (index, value) => {
        if (!/^\d?$/.test(value)) return;
        setOtp((prev) => {
            const updated = [...prev];
            updated[index] = value;
            return updated;
        });
        clearForgotErrors();
        if (value && index < OTP_LENGTH - 1) {
            document.getElementById(`fp-otp-${index + 1}`)?.focus();
        }
    };

    const handleOtpKeyDown = (index, e) => {
        if (e.key === "Backspace" && !otp[index] && index > 0) {
            document.getElementById(`fp-otp-${index - 1}`)?.focus();
        }
        if (e.key === "Enter" && !loading) {
            handleVerifyOtp(e);
        }
    };

    const handleOtpPaste = (e) => {
        e.preventDefault();
        const pasted = e.clipboardData.getData("text").replace(/\D/g, "").slice(0, OTP_LENGTH);
        if (!pasted) return;
        const updated = [...EMPTY_OTP];
        pasted.split("").forEach((char, i) => { updated[i] = char; });
        setOtp(updated);
        clearForgotErrors();
        const focusIndex = Math.min(pasted.length, OTP_LENGTH - 1);
        document.getElementById(`fp-otp-${focusIndex}`)?.focus();
    };

    const validateStep3 = () => {
        const e = {};
        if (newPw.length < 6) e.newPw = "Minimum 6 characters";
        if (newPw !== confirmPw) e.confirmPw = "Passwords do not match";
        setForgotErrors(e);
        return Object.keys(e).length === 0;
    };

    const handleResetPassword = async (e) => {
        e.preventDefault();
        if (!validateStep3()) return;

        const cleanPhone = phone.replace(/\D/g, "");
        setLoading(true);
        try {
            await API.post("/auth/reset-password", {
                phone: cleanPhone,
                identifier: cleanPhone,
                password: newPw,
                newPassword: newPw,
                confirmPass: confirmPw,
            });
            setSuccess("Password reset successful. Please sign in.");
            resetForgotFlow(true);
        } catch (err) {
            setError(err.response?.data?.message || err.message || "Could not reset password. Please try again.");
        } finally {
            setLoading(false);
        }
    };

    const handleResetKeyDown = (e) => {
        if (e.key === "Enter" && !loading) handleResetPassword(e);
    };

    const resetForgotFlow = (keepToast = false) => {
        setView("login");
        setPhone("");
        setOtp(EMPTY_OTP);
        setNewPw("");
        setConfirmPw("");
        setShowFpPw(false);
        setShowFpCf(false);
        setForgotErrors({});
        setOtpExpiryTime(0);
        if (!keepToast) {
            setError("");
        }
    };
    --------------------------------------------------------- */

    const step = 1;

    const brandContent = (
        <p className="relative z-10 font-body text-amber-300 text-sm text-center leading-relaxed max-w-[200px]">
            Authentic dry fish & coastal pickles — straight from coastal fishermen.
        </p>
    );

    const bottomLink = null;

    const titleNode = (
        <h2 className="font-display text-2xl md:text-3xl font-extrabold text-brand-900 mb-1">
            {view === "login" && "Welcome back"}
            {view === "deactivated" && "Account Inactive"}
        </h2>
    );

    const subtitleNode =
        view === "deactivated" ? "We found your account" :
        view === "login" ? "Sign in with Google to continue shopping" : null;

    return (
        <>
        <SEO
            title="Login | Namma Oor Karuvattu Kadai"
            description="Log in to your Namma Oor Karuvattu Kadai account to track orders, manage your wishlist, and check out faster."
            url="https://nammaoorkaruvattukadai.com/login"
            noindex={true}
        />
        <AuthLayout
            mode="login"
            step={step}
            title={titleNode}
            subtitle={subtitleNode}
            centerHeader
            brandContent={brandContent}
            bottomLink={bottomLink}
            toast={{ message: displayedError, type: displayedType, visible: toastVisible }}
            pageClassName="h-[calc(100dvh-4rem)] lg:min-h-[calc(100vh-5.5rem)] px-3 py-1.5 lg:pb-10 overflow-hidden lg:overflow-visible"
            cardClassName="login-card-fluid max-h-[96%] lg:max-h-none"
            formPanelClassName="login-form-fluid flex-1 min-h-0 overflow-y-auto lg:overflow-visible"
        >
            {/* ── View: Google Sign-In Only (Password & WhatsApp OTP paused) ── */}
            {view === "login" && (
                <>
                {/* --- PAUSED: Password Login Form ---
                <form onSubmit={handleSubmit} className="flex flex-col gap-3.5 sm:gap-4">
                    ...
                </form>

                <div className="flex items-center gap-3 my-2">
                    <div className="flex-1 h-px bg-sandal-200" />
                    <span className="font-body text-xs text-amber-500 uppercase tracking-wider">or sign in with Google</span>
                    <div className="flex-1 h-px bg-sandal-200" />
                </div>
                ------------------------------------ */}

                <div className="my-2">
                    <GoogleAuthButton onCredential={onGoogleCredential} disabled={loading || googleLoading} />
                </div>

                {needsPasswordConfirm && (
                    <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 mt-3">
                        <p className="font-body text-sm font-semibold text-amber-800 mb-2">
                            Confirm your password to link this Google account
                        </p>
                        <div className="relative">
                            <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-amber-400">
                                <Lock size={18} />
                            </span>
                            <input
                                type={showConfirmPwGoogle ? "text" : "password"}
                                value={confirmPwGoogle}
                                onChange={(e) => { setConfirmPwGoogle(e.target.value); setError(""); }}
                                placeholder="Your existing password"
                                className="field-input pl-10 pr-10 w-full"
                                autoComplete="current-password"
                                onKeyDown={(e) => {
                                    if (e.key === "Enter") {
                                        e.preventDefault();
                                        handlePasswordConfirm(confirmPwGoogle);
                                    }
                                }}
                            />
                            <button
                                type="button"
                                onClick={() => setShowConfirmPwGoogle((s) => !s)}
                                className="absolute right-3.5 top-1/2 -translate-y-1/2 text-amber-400 hover:text-brand-700 transition-colors bg-transparent border-none cursor-pointer flex items-center justify-center p-0.5"
                            >
                                {showConfirmPwGoogle ? <Eye size={18} /> : <EyeOff size={18} />}
                            </button>
                        </div>
                        <div className="flex gap-2 mt-3">
                            <button
                                type="button"
                                onClick={() => handlePasswordConfirm(confirmPwGoogle)}
                                disabled={googleLoading || !confirmPwGoogle.trim()}
                                className="btn-md btn-primary flex-1"
                            >
                                {googleLoading ? <><Loader2 size={16} className="animate-spin" /> Confirming…</> : "Confirm & Sign In"}
                            </button>
                            <button
                                type="button"
                                onClick={() => { clearConfirm(); setConfirmPwGoogle(""); setShowConfirmPwGoogle(false); }}
                                className="font-body text-xs text-amber-500 hover:text-brand-700 transition-colors bg-transparent border-none cursor-pointer px-2"
                            >
                                Cancel
                            </button>
                        </div>
                    </div>
                )}

                {/* --- PAUSED: Register link removed while Google-only Sign-In handles login & signup ---
                <p className="font-body text-sm text-center text-amber-700 mt-4">
                    Don't have an account?{" "}
                    <Link to="/register" className="font-semibold text-brand-800 underline">
                        Register
                    </Link>
                </p>
                --------------------------------------------------------------------------------------- */}
                </>
            )}

            {/* ── View: Account Deactivated ── */}
            {view === "deactivated" && (
                <div className="flex flex-col gap-5 text-center">
                    <div className="bg-amber-50 border border-amber-200 rounded-xl p-4">
                        <p className="font-body text-sm font-semibold text-amber-800 mb-1">Account Deactivated</p>
                        <p className="font-body text-xs text-amber-700 leading-relaxed">
                            Your account has been deactivated. {reactivateCreds?.viaGoogle
                                ? "Enter your password to reactivate and sign in."
                                : "Would you like to reactivate it and sign in?"}
                        </p>
                    </div>
                    {reactivateCreds?.viaGoogle && (
                        <div className="relative text-left">
                            <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-amber-400">
                                <Lock size={18} />
                            </span>
                            <input
                                type="password"
                                value={confirmPwGoogle}
                                onChange={(e) => { setConfirmPwGoogle(e.target.value); setError(""); }}
                                placeholder="Your existing password"
                                className="field-input pl-10 w-full"
                                autoComplete="current-password"
                                onKeyDown={(e) => { if (e.key === "Enter") handleReactivate(); }}
                            />
                        </div>
                    )}
                    <button
                        type="button"
                        onClick={handleReactivate}
                        disabled={loading}
                        className="btn-md btn-primary w-full"
                    >
                        {loading ? <><Loader2 size={16} className="animate-spin" /> Reactivating…</> : "Yes, Reactivate My Account"}
                    </button>
                    <button
                        type="button"
                        onClick={() => { setView("login"); setReactivateCreds(null); setConfirmPwGoogle(""); clearConfirm(); }}
                        className="font-body text-xs text-amber-500 hover:text-brand-700 transition-colors bg-transparent border-none cursor-pointer"
                    >
                        ← Back to Login
                    </button>
                </div>
            )}

            {/* --- PAUSED: Forgot Password via WhatsApp OTP views (forgot-phone, forgot-otp, forgot-reset) --- */}
        </AuthLayout>
        </>
    );
}
