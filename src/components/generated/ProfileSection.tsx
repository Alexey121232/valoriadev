import { useState, useEffect } from "react";
import { Shield, Mail, Lock, LogOut, Loader2 } from "lucide-react";
import { TwoFactorModal } from "./auth/TwoFactorModal";
import { useAppConfig } from "../../state/config";
import { useAppAuth, useAppAuthState, useProfile } from "../../state/auth";
import { api } from "../../lib/api";
import { useQueryClient } from "@tanstack/react-query";
import { AxiosError } from "axios";
import { confirm } from "@tauri-apps/plugin-dialog";
import { useTranslation } from "react-i18next";
import { EmailVerificationModal } from "./EmailVerificationModal";
import { McAvatar } from "../McAvatar";

export function ProfileSection() {
    const { t } = useTranslation();

    const config = useAppConfig();
    const profile = useProfile();
    const authState = useAppAuthState();
    const auth = useAppAuth();
    const queryClient = useQueryClient();

    const [show2FAModal, setShow2FAModal] = useState(false);
    const [email, setEmail] = useState("");
    const [nickname, setNickname] = useState("");
    const [newPassword, setNewPassword] = useState("");
    const [confirmPassword, setConfirmPassword] = useState("");
    const [isEditingEmail, setIsEditingEmail] = useState(false);
    const [isEditingNickname, setIsEditingNickname] = useState(false);
    const [isEditingPassword, setIsEditingPassword] = useState(false);
    const [showEmailVerification, setShowEmailVerification] = useState(false);
    const [pendingEmail, setPendingEmail] = useState("");

    useEffect(() => {
        if (profile === undefined) {
            return;
        }

        setEmail(profile.email ?? "");
        setNickname(profile.username);
    }, [profile]);

    if (profile === undefined) {
        return (
            <div className="w-full h-full flex items-center justify-center">
                <Loader2 className="animate-spin" size={64} />
            </div>
        );
    }

    const handleDevModeToggle = () => {
        const newDevMode = !config.devMode;
        config.update({ devMode: newDevMode });

        if (newDevMode) {
            console.log("DEV-MODE activated");
        } else {
            console.log("DEV-MODE deactivated");
        }
    };

    const handle2FAToggle = () => {
        if (!profile?.hasTotp) {
            setShow2FAModal(true);
        } else {
            confirm(t("pages.profile.alerts.disableTotp")).then(result => {
                if (!result) {
                    return;
                }

                api.removeTotpSecret(null, undefined, {
                    headers: { "X-Access-Token": authState?.accessToken },
                }).then(() => {
                    queryClient.invalidateQueries({ queryKey: ["profile"] });
                });
            });
        }
    };

    const handleSaveNickname = () => {
        const trimmedNickname = nickname.trim();
        if (!trimmedNickname) {
            alert(t("pages.profile.errors.usernameMissing"));
            setNickname(profile?.username ?? "");
            return;
        }

        if (trimmedNickname.toLowerCase() === profile?.username.toLowerCase()) {
            setNickname(profile?.username ?? "");
            setIsEditingNickname(false);
            return;
        }

        api.setUsername(
            null,
            { username: trimmedNickname },
            { headers: { "X-Access-Token": authState?.accessToken } },
        )
            .then(() => {
                setNickname(trimmedNickname);
                setIsEditingNickname(false);
            })
            .catch((error: AxiosError) => {
                if (error.response?.status === 409) {
                    alert(t("pages.profile.errors.usernameTaken"));
                } else {
                    alert(t("pages.profile.errors.serverError"));
                }

                setNickname(profile?.username ?? "");
                setIsEditingNickname(false);
            });
    };

    const handleSaveEmail = () => {
        const trimmedEmail = email.trim();
        if (!trimmedEmail) {
            alert(t("pages.profile.errors.emailMissing"));
            setEmail(profile.email ?? "");
            return;
        }

        if (!trimmedEmail.includes("@") || !trimmedEmail.includes(".")) {
            alert(t("pages.profile.errors.emailInvalid"));
            return;
        }

        if (trimmedEmail === profile.email) {
            setIsEditingEmail(false);
            return;
        }

        api.setEmail(
            null,
            { email: trimmedEmail },
            { headers: { "X-Access-Token": authState?.accessToken } },
        )
            .then(() => {
                setPendingEmail(trimmedEmail);
                setShowEmailVerification(true);
            })
            .catch(() => {
                alert(t("pages.profile.errors.emailInvalid"));
                setEmail(profile.email ?? "");
                return;
            });

        console.log("Sending verification code to:", trimmedEmail);
    };

    const handleEmailVerification = () => {
        setEmail(pendingEmail);
        setIsEditingEmail(false);
        setShowEmailVerification(false);
        alert(t("pages.profile.alerts.emailChanged"));
        queryClient.invalidateQueries({ queryKey: ["profile"] });
    };

    const handleSavePassword = () => {
        const trimmedNew = newPassword;
        const trimmedConfirm = confirmPassword;

        if (!trimmedNew || !trimmedConfirm) {
            alert(t("pages.profile.errors.passwordMissing"));
            return;
        }
        if (trimmedNew.length < 6) {
            alert(t("pages.profile.errors.passwordShort", { minLength: 6 }));
            return;
        }
        if (trimmedNew !== trimmedConfirm) {
            alert(t("pages.profile.errors.passwordMismatch"));
            return;
        }

        api.setPassword(
            null,
            { password: newPassword },
            { headers: { "X-Access-Token": authState?.accessToken } },
        )
            .then(() => {
                alert(t("pages.profile.alerts.passwordChanged"));
                setNewPassword("");
                setConfirmPassword("");
                setIsEditingPassword(false);
            })
            .catch(() => {
                alert(t("pages.profile.errors.serverError"));
            });
    };

    const handleLogout = () => {
        confirm(t("pages.profile.alerts.logout")).then(result => {
            if (!result) {
                return;
            }

            console.log("Account log out");
            auth.logout();
            alert(t("pages.profile.alerts.logoutSuccess"));
        });
    };

    return (
        <div className="w-full h-full overflow-y-auto custom-scrollbar px-1">
            <div className="max-w-2xl mx-auto">
                <div className="bg-[#2a1a4a] rounded-lg border border-purple-800/30 p-6 mb-4">
                    <h2 className="text-2xl font-bold text-white mb-6">
                        {t("pages.profile.headings.first")}
                    </h2>

                    <div className="flex items-center gap-4 mb-6 pb-6 border-b border-purple-500/30">
                        <div className="relative">
                            <McAvatar
                                skinUrl={profile.skinUrl}
                                className="w-20 h-20 rounded-full object-cover border-2 border-purple-500"
                            />
                            <div
                                className={`absolute bottom-0 right-0 w-4 h-4 rounded-full border-2 border-[#2a1a4a] ${
                                    config.devMode ? "bg-green-500" : (
                                        "bg-gray-500"
                                    )
                                }`}
                            />
                        </div>
                        <div className="flex-1">
                            {isEditingNickname ?
                                <div className="flex gap-2">
                                    <input
                                        type="text"
                                        value={nickname}
                                        onChange={e =>
                                            setNickname(e.target.value)
                                        }
                                        className="flex-1 bg-[#1a0b2e] border border-purple-500/50 rounded px-3 py-2 text-white font-bold text-xl focus:outline-none focus:border-purple-400"
                                    />
                                    <button
                                        onClick={handleSaveNickname}
                                        className="px-4 py-2 bg-purple-600 hover:bg-purple-500 text-white rounded text-sm font-bold transition-colors"
                                    >
                                        {t("pages.profile.buttons.save")}
                                    </button>
                                </div>
                            :   <div className="flex items-center gap-2">
                                    <h3 className="text-xl font-bold text-white">
                                        {nickname}
                                    </h3>
                                    <button
                                        onClick={() =>
                                            setIsEditingNickname(true)
                                        }
                                        className="px-2 py-1 bg-purple-900/50 hover:bg-purple-800/70 text-white rounded text-xs transition-colors"
                                    >
                                        {t("pages.profile.buttons.edit")}
                                    </button>
                                </div>
                            }
                            <div className="flex items-center gap-2 mt-1">
                                {profile?.roles.map(role => (
                                    <>
                                        <span className="text-sm text-gray-400">
                                            {role}
                                        </span>
                                    </>
                                ))}

                                {profile?.roles.includes("dev") && (
                                    <span className="px-2 py-0.5 bg-purple-600 rounded text-xs font-bold">
                                        DEV
                                    </span>
                                )}
                            </div>
                        </div>
                    </div>

                    <div className="space-y-4">
                        {profile?.hasTotp ?
                            <div className="bg-purple-900/20 border border-purple-500/30 rounded-lg p-4">
                                <div className="flex items-center gap-2 mb-2">
                                    <Mail
                                        className="text-purple-400"
                                        size={18}
                                    />
                                    <h3 className="text-sm font-bold text-gray-400">
                                        {t("pages.profile.fields.email.name")}
                                    </h3>
                                </div>
                                {isEditingEmail ?
                                    <div className="flex gap-2">
                                        <input
                                            type="email"
                                            value={email}
                                            onChange={e =>
                                                setEmail(e.target.value)
                                            }
                                            className="flex-1 bg-[#1a0b2e] border border-purple-500/50 rounded px-3 py-2 text-white text-sm focus:outline-none focus:border-purple-400"
                                        />
                                        <button
                                            onClick={handleSaveEmail}
                                            className="px-4 py-2 bg-purple-600 hover:bg-purple-500 text-white rounded text-sm font-bold transition-colors"
                                        >
                                            {t("pages.profile.buttons.save")}
                                        </button>
                                    </div>
                                :   <div className="flex items-center justify-between">
                                        <span className="text-white">
                                            {email}
                                        </span>
                                        <button
                                            onClick={() =>
                                                setIsEditingEmail(true)
                                            }
                                            className="px-2 py-1 bg-purple-900/50 hover:bg-purple-800/70 text-white rounded text-xs transition-colors"
                                        >
                                            {t("pages.profile.buttons.edit")}
                                        </button>
                                    </div>
                                }
                            </div>
                        :   <div className="bg-purple-900/20 border border-yellow-500/30 rounded-lg p-4">
                                <div className="flex items-center gap-2 mb-2">
                                    <Shield
                                        className="text-yellow-400"
                                        size={18}
                                    />
                                    <h3 className="text-sm font-bold text-yellow-400">
                                        {t(
                                            "pages.profile.alerts.emailAccess.name",
                                        )}
                                    </h3>
                                </div>
                                <p className="text-gray-400 text-sm mb-3">
                                    {t(
                                        "pages.profile.alerts.emailAccess.message",
                                    )}
                                </p>
                                <button
                                    onClick={() => setShow2FAModal(true)}
                                    className="w-full px-4 py-2 bg-yellow-600 hover:bg-yellow-500 text-white rounded text-sm font-bold transition-colors"
                                >
                                    {t(
                                        "pages.profile.alerts.emailAccess.setupTotp",
                                    )}
                                </button>
                            </div>
                        }

                        <div className="bg-purple-900/20 border border-purple-500/30 rounded-lg p-4">
                            <div className="flex items-center gap-2 mb-2">
                                <Lock className="text-purple-400" size={18} />
                                <h3 className="text-sm font-bold text-gray-400">
                                    {t("pages.profile.fields.password.name")}
                                </h3>
                            </div>
                            {isEditingPassword ?
                                <div className="space-y-3">
                                    <div>
                                        <label className="block text-xs text-gray-400 mb-1">
                                            {t(
                                                "pages.profile.fields.newPassword.name",
                                            )}
                                        </label>
                                        <input
                                            type="password"
                                            value={newPassword}
                                            onChange={e =>
                                                setNewPassword(e.target.value)
                                            }
                                            placeholder={t(
                                                "pages.profile.fields.newPassword.placeholder",
                                            )}
                                            className="w-full bg-[#1a0b2e] border border-purple-500/50 rounded px-3 py-2 text-white text-sm focus:outline-none focus:border-purple-400"
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-xs text-gray-400 mb-1">
                                            {t(
                                                "pages.profile.fields.confirmPassword.name",
                                            )}
                                        </label>
                                        <input
                                            type="password"
                                            value={confirmPassword}
                                            onChange={e =>
                                                setConfirmPassword(
                                                    e.target.value,
                                                )
                                            }
                                            placeholder={t(
                                                "pages.profile.fields.confirmPassword.placeholder",
                                            )}
                                            className="w-full bg-[#1a0b2e] border border-purple-500/50 rounded px-3 py-2 text-white text-sm focus:outline-none focus:border-purple-400"
                                        />
                                    </div>
                                    <div className="flex gap-2">
                                        <button
                                            onClick={handleSavePassword}
                                            className="flex-1 px-4 py-2 bg-purple-600 hover:bg-purple-500 text-white rounded text-sm font-bold transition-colors"
                                        >
                                            {t("pages.profile.buttons.save")}
                                        </button>
                                        <button
                                            onClick={() => {
                                                setNewPassword("");
                                                setConfirmPassword("");
                                                setIsEditingPassword(false);
                                            }}
                                            className="px-4 py-2 bg-gray-700 hover:bg-gray-600 text-white rounded text-sm font-bold transition-colors"
                                        >
                                            {t("pages.profile.buttons.cancel")}
                                        </button>
                                    </div>
                                </div>
                            :   <div className="flex items-center justify-between">
                                    <span className="text-white">
                                        ••••••••••
                                    </span>
                                    <button
                                        onClick={() =>
                                            setIsEditingPassword(true)
                                        }
                                        className="px-3 py-1 bg-purple-900/50 hover:bg-purple-800/70 text-white rounded text-xs transition-colors"
                                    >
                                        {t("pages.profile.buttons.edit")}
                                    </button>
                                </div>
                            }
                        </div>
                    </div>

                    <div className="mt-4">
                        <button
                            onClick={handleLogout}
                            className="w-full flex items-center justify-center gap-2 px-4 py-3 bg-red-600 hover:bg-red-500 text-white rounded font-bold transition-colors"
                        >
                            <LogOut size={18} />
                            {t("pages.profile.buttons.logOut")}
                        </button>
                    </div>
                </div>

                {profile?.roles.includes("dev") && (
                    <div className="bg-[#2a1a4a] rounded-lg border border-purple-800/30 p-6 mb-4">
                        <div className="bg-purple-900/20 border border-purple-500/30 rounded-lg p-5">
                            <div className="flex items-start justify-between">
                                <div className="flex-1">
                                    <div className="flex items-center gap-2 mb-2">
                                        <Shield
                                            className="text-purple-400"
                                            size={20}
                                        />
                                        <h3 className="text-lg font-bold text-white">
                                            {t(
                                                "pages.profile.alerts.devMode.name",
                                            )}
                                        </h3>
                                    </div>
                                    <p className="text-gray-400 text-sm mb-4">
                                        {t(
                                            "pages.profile.alerts.devMode.message",
                                        )}
                                    </p>
                                    <button
                                        onClick={handleDevModeToggle}
                                        className={`px-6 py-2 rounded font-bold transition-all duration-300 border-2 ${
                                            config.devMode ?
                                                "bg-green-600 hover:bg-green-500 border-green-500 text-white"
                                            :   "bg-gray-700 hover:bg-gray-600 border-gray-600 text-white"
                                        }`}
                                    >
                                        {config.devMode ?
                                            t(
                                                "pages.profile.alerts.devMode.activated",
                                            )
                                        :   t(
                                                "pages.profile.alerts.devMode.activate",
                                            )
                                        }
                                    </button>
                                </div>
                            </div>
                        </div>
                    </div>
                )}

                <div className="bg-[#2a1a4a] rounded-lg border border-purple-800/30 p-6">
                    <div className="bg-purple-900/20 border border-purple-500/30 rounded-lg p-5">
                        <div className="flex items-start justify-between">
                            <div className="flex-1">
                                <div className="flex items-center gap-2 mb-2">
                                    <Shield
                                        className="text-purple-400"
                                        size={20}
                                    />
                                    <h3 className="text-lg font-bold text-white">
                                        {t("pages.profile.alerts.totp.name")}
                                    </h3>
                                </div>
                                <p className="text-gray-400 text-sm mb-4">
                                    {t("pages.profile.alerts.totp.message")}
                                </p>
                                <button
                                    onClick={handle2FAToggle}
                                    className={`px-6 py-2 rounded font-bold transition-all duration-300 border-2 ${
                                        profile?.hasTotp ?
                                            "bg-green-600 hover:bg-green-500 border-green-500 text-white"
                                        :   "bg-gray-700 hover:bg-gray-600 border-gray-600 text-white"
                                    }`}
                                >
                                    {profile?.hasTotp ?
                                        t("pages.profile.alerts.totp.activated")
                                    :   t("pages.profile.alerts.totp.activate")}
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            {show2FAModal && (
                <TwoFactorModal
                    onClose={() => setShow2FAModal(false)}
                    userEmail={profile?.email ?? ""}
                />
            )}

            {showEmailVerification && (
                <EmailVerificationModal
                    email={pendingEmail}
                    onClose={() => {
                        setShowEmailVerification(false);
                        setEmail(profile.email ?? "");
                    }}
                    onVerify={handleEmailVerification}
                />
            )}
        </div>
    );
}
