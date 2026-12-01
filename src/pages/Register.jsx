import { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
    Lock, Eye, EyeOff, ArrowRight, Loader2, CheckCircle2,
    // PAUSED: Meta WhatsApp OTP & manual registration icons
    // User, Phone, Mail, Pencil, CheckCircle,
} from "lucide-react";
// import API from "../ApiCall/Api.jsx"; // PAUSED: Meta WhatsApp OTP registration
import SEO from "../components/seo/SEO.jsx";
import { useToast } from "../components/useToast";
import { useAuthStore } from "../components/store/AuthStore";
import AuthLayout, {
    StepDots,
    GoogleAuthButton,
    // PAUSED: Meta WhatsApp OTP registration UI helpers
    // OtpBoxes, fieldClass,
} from "../components/layout/AuthLayout";
import { usePublicSettings } from "../hookqueries/useSettings";
import { useGoogleAuth } from "../hookqueries/useGoogleAuth";

/* --- PAUSED: Meta WhatsApp OTP & manual registration constants ---
const OTP_LENGTH = 6;
const EMPTY_OTP = Array(OTP_LENGTH).fill("");

const isValidPhone = (v) => /^[6-9]\d{9}$/.test(v.trim());
const isValidEmail = (v) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.trim());
------------------------------------------------------------------ */

// ── per-step heading/subtext, shown above the form on both layouts ────
const STEP_COPY = {
    1: { title: "Register New Account", subtitle: "Sign up with your Google account" },
    // 2: { title: "Verify WhatsApp OTP", subtitle: "Enter the 6-digit code we sent you" },
    // 3: { title: "Set your password", subtitle: "Choose a password to finish creating your account" },
};

export default function Register() {
    const navigate = useNavigate();
    const { isAuthenticated } = useAuthStore();
    const { data: settings = {}, isLoading: settingsLoading } = usePublicSettings();

    useEffect(() => {
        if (isAuthenticated) {
            navigate("/", { replace: true });
        }
    }, [isAuthenticated, navigate]);

    const step = 1;
    const [loading, setLoading] = useState(false);

    const {
        setError: setApiErr,
        displayedError: displayedApiErr,
        toastVisible,
    } = useToast();

    const {
        handleGoogleCredential,
        needsPasswordConfirm,
        handlePasswordConfirm,
        clearConfirm,
        googleLoading,
    } = useGoogleAuth({ redirectTo: "/", setError: setApiErr, setLoading, page: "register" });

    const [confirmPwGoogle, setConfirmPwGoogle] = useState("");
    const [showConfirmPwGoogle, setShowConfirmPwGoogle] = useState(false);

    /* --- PAUSED: 3-step Phone + WhatsApp OTP + Password Registration state/handlers ---
    const [view, setView] = useState("register");
    const step = view === "otp" ? 2 : view === "password" ? 3 : 1;

    const [form, setForm] = useState({
        fullName: "",
        phone: "",
        email: "",
        password: "",
        confirm: "",
    });

    const [otp, setOtp] = useState(EMPTY_OTP);
    const [showPw, setShowPw] = useState(false);
    const [showCf, setShowCf] = useState(false);
    const [errors, setErrors] = useState({});
    const [otpExpiryTime, setOtpExpiryTime] = useState(0);

    useEffect(() => {
        if (view !== "otp" || otpExpiryTime === 0) return;

        const checkExpiry = setInterval(() => {
            if (Date.now() >= otpExpiryTime) {
                clearInterval(checkExpiry);
                setApiErr("OTP expired. Please try again.");
                setView("register");
                setOtp(EMPTY_OTP);
            }
        }, 1000);

        return () => clearInterval(checkExpiry);
    }, [view, otpExpiryTime, setApiErr]);

    const set = (k, v) => {
        setForm((f) => ({ ...f, [k]: v }));
        setErrors((e) => ({ ...e, [k]: "" }));
        setApiErr("");
    };

    const validateStep1 = () => {
        const e = {};
        if (!form.fullName.trim()) e.fullName = "Full name is required";
        if (!isValidPhone(form.phone)) e.phone = "Enter a valid 10-digit mobile number";
        if (form.email && !isValidEmail(form.email)) e.email = "Enter a valid email address";
        setErrors(e);
        return Object.keys(e).length === 0;
    };

    const validateStep3 = () => {
        const e = {};
        if (form.password.length < 6) e.password = "Minimum 6 characters";
        if (form.password !== form.confirm) e.confirm = "Passwords do not match";
        setErrors(e);
        return Object.keys(e).length === 0;
    };

    const passwordsMatch =
        form.password.length >= 6 &&
        form.confirm.length > 0 &&
        form.password === form.confirm;

    const handleSendOtp = async (e) => {
        e.preventDefault();
        if (!validateStep1()) return;
        setLoading(true);
        try {
            const cleanPhone = form.phone.replace(/\D/g, "");
            console.log("[FE] POST /auth/check-phone", { phone: cleanPhone });
            await API.post("/auth/check-phone", { phone: cleanPhone });

            console.log("[FE] POST /auth/register-otp", { phone: cleanPhone });
            await API.post("/auth/register-otp", { phone: cleanPhone });
            setView("otp");
            setOtp(EMPTY_OTP);
            setOtpExpiryTime(Date.now() + 180 * 1000);
        } catch (err) {
            console.error("[FE] register step-1 →", err.response?.status ?? "network error", err.response?.data?.message ?? err.message);
            setApiErr(err.response?.data?.message || err.message || "Failed to send OTP. Please try again.");
        } finally {
            setLoading(false);
        }
    };

    const handleResend = async () => {
        const cleanPhone = form.phone.replace(/\D/g, "");
        setOtp(EMPTY_OTP);
        setLoading(true);
        try {
            console.log("[FE] POST /auth/register-otp (resend)", { phone: cleanPhone });
            await API.post("/auth/register-otp", { phone: cleanPhone });
            setOtpExpiryTime(Date.now() + 180 * 1000);
        } catch (err) {
            console.error("[FE] POST /auth/register-otp (resend) →", err.response?.status ?? "network error", err.response?.data?.message ?? err.message);
            setApiErr(err.response?.data?.message || err.message || "Could not resend OTP.");
        } finally {
            setLoading(false);
        }
    };

    const handleVerifyOtp = async (e) => {
        e.preventDefault();
        const otpValue = otp.join("");
        if (otp.some((d) => d === "")) { setErrors({ otp: "Enter the 6-digit OTP" }); return; }

        const cleanPhone = form.phone.replace(/\D/g, "");
        setLoading(true);
        try {
            console.log("[FE] POST /auth/otp-verify", { phone: cleanPhone });
            await API.post("/auth/otp-verify", { phone: cleanPhone, otp: otpValue });
            setView("password");
        } catch (err) {
            console.error("[FE] POST /auth/otp-verify →", err.response?.status ?? "network error", err.response?.data?.message ?? err.message);
            setApiErr(err.response?.data?.message || err.message || "Invalid or expired OTP.");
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
        setErrors({});
        setApiErr("");
        if (value && index < OTP_LENGTH - 1) {
            document.getElementById(`reg-otp-${index + 1}`)?.focus();
        }
    };

    const handleOtpKeyDown = (index, e) => {
        if (e.key === "Backspace" && !otp[index] && index > 0) {
            document.getElementById(`reg-otp-${index - 1}`)?.focus();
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
        setErrors({});
        setApiErr("");
        const focusIndex = Math.min(pasted.length, OTP_LENGTH - 1);
        document.getElementById(`reg-otp-${focusIndex}`)?.focus();
    };

    const handleChangePhone = () => {
        setView("register");
        setOtp(EMPTY_OTP);
        setApiErr("");
        setErrors({});
        setOtpExpiryTime(0);
    };

    const handleSetPassword = async (e) => {
        e.preventDefault();
        if (!validateStep3()) return;

        setLoading(true);
        try {
            console.log("[FE] POST /auth/register", { fullName: form.fullName.trim(), phone: form.phone.trim(), email: form.email.trim() || undefined, hasOtp: !!otp.join("") });
            const res = await API.post("/auth/register", {
                fullName: form.fullName.trim(),
                phone: form.phone.trim(),
                identifier: form.phone.trim(),
                email: form.email.trim() || undefined,
                password: form.password,
                otp: otp.join(""),
            });
            console.log("[FE] POST /auth/register →", res.status, res.data?.message);
            navigate("/login", {
                replace: true,
                state: { registeredPhone: form.phone.trim() },
            });
        } catch (err) {
            console.error("[FE] POST /auth/register →", err.response?.status ?? "network error", err.response?.data?.message ?? err.message);
            setApiErr(err.response?.data?.message || err.message || "Registration failed. Please try again.");
        } finally {
            setLoading(false);
        }
    };
    ----------------------------------------------------------------------------------- */

    const copy = STEP_COPY[step];

    // ── Brand panel content — perks list ──
    const brandContent = (
        <ul className="relative z-10 space-y-2.5 mt-2">
            {[
                "Direct from coastal fishermen",
                "100% natural, no preservatives",
                "Hygienic airtight packaging",
                "Free shipping on orders ₹499+",
            ].map((perk) => (
                <li key={perk} className="flex items-start gap-2">
                    <CheckCircle2 size={14} className="text-amber-400 mt-0.5 shrink-0" />
                    <span className="font-body text-amber-300 text-xs leading-snug">{perk}</span>
                </li>
            ))}
        </ul>
    );

    const bottomLink = (
        <p className="relative z-10 font-body text-amber-500 text-xs text-center mt-auto">
            Already have an account?{" "}
            <Link to="/login" className="text-amber-300 font-semibold hover:underline">
                Sign In
            </Link>
        </p>
    );

    // ── Heading block ──
    const titleNode = (
        <h2 className="reg-title-fluid font-display md:text-2xl font-bold text-brand-900 mb-1 whitespace-nowrap">
            {copy.title}
        </h2>
    );

    const subtitleNode = copy.subtitle ? (
        <span className="reg-subtitle-fluid font-body md:text-sm">
            {copy.subtitle}
        </span>
    ) : null;

    // Registration disabled by admin — show message instead of the form.
    if (!settingsLoading && settings.registrationsEnabled === false) {
        return (
            <AuthLayout
                mode="register"
                step={1}
                title={<h2 className="font-display text-2xl font-bold text-brand-900 mb-1">Sign-ups paused</h2>}
                subtitle={null}
                brandContent={<StepDots step={1} />}
                bottomLink={
                    <p className="relative z-10 font-body text-amber-500 text-xs text-center mt-auto">
                        Already have an account?{" "}
                        <Link to="/login" className="text-amber-300 font-semibold hover:underline">Sign In</Link>
                    </p>
                }
                pageClassName="h-[calc(100dvh-4rem)] lg:min-h-[calc(100vh-5.5rem)] px-3 py-1.5 lg:py-10"
            >
                <div className="flex flex-col items-center justify-center gap-5 py-6 text-center">
                    <p className="font-body text-sm text-amber-700 max-w-xs">
                        New sign-ups are temporarily paused. Please check back later or contact us for assistance.
                    </p>
                    <Link to="/login" className="btn-md btn-primary">
                        Sign In Instead <ArrowRight size={15} />
                    </Link>
                </div>
            </AuthLayout>
        );
    }

    return (
        <>
        <SEO
            title="Register | Namma Oor Karuvattu Kadai"
            description="Create a Namma Oor Karuvattu Kadai account to place orders, save addresses, and track your dry fish and pickle deliveries."
            url="https://nammaoorkaruvattukadai.com/register"
            noindex={true}
        />
        <AuthLayout
            mode="register"
            step={step}
            title={titleNode}
            subtitle={subtitleNode}
            centerHeader
            brandContent={brandContent}
            bottomLink={bottomLink}
            toast={{ message: displayedApiErr, type: "error", visible: toastVisible }}
            pageClassName="h-[calc(100dvh-4rem)] lg:min-h-[calc(100vh-5.5rem)] px-3 py-1.5 lg:py-10 overflow-hidden lg:overflow-visible"
            cardClassName="reg-card-fluid max-h-[96%] lg:max-h-none"
            formPanelClassName="reg-form-fluid flex-1 min-h-0 overflow-y-auto lg:overflow-visible"
        >
            {/* ── Google Sign-In Only (Phone + WhatsApp OTP + Password steps paused) ── */}
            <div className="my-2">
                <GoogleAuthButton onCredential={handleGoogleCredential} disabled={loading || googleLoading} />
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
                            onChange={(e) => { setConfirmPwGoogle(e.target.value); setApiErr(""); }}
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

            {/* --- PAUSED: 3-step Phone + WhatsApp OTP + Password Registration JSX ---
            <div className="flex items-center gap-3 my-1"> ... </div>
            <form onSubmit={handleSendOtp} ...> ... </form>
            {view === "otp" && ( <form onSubmit={handleVerifyOtp} ...> ... </form> )}
            {view === "password" && ( <form onSubmit={handleSetPassword} ...> ... </form> )}
            ----------------------------------------------------------------------- */}

            <p className="lg:hidden font-body text-xs text-center text-amber-700 mt-3">
                Already have an account?{" "}
                <Link to="/login" className="font-semibold text-brand-800 underline">
                    Sign In
                </Link>
            </p>
        </AuthLayout>
        </>
    );
}
