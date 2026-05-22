import { useEffect, useRef, useState } from "react";
import { Upload, RotateCcw, User, Loader2 } from "lucide-react";
import { useAppAuthState, useProfile } from "../../state/auth";
import { api } from "../../lib/api";
import { useQueryClient } from "@tanstack/react-query";
import { confirm } from "@tauri-apps/plugin-dialog";
import { ReactSkinview3d } from "react-skinview3d";
import { useTranslation } from "react-i18next";

export function SkinsGrid() {
    const { t } = useTranslation();
    const skinViewerRef = useRef<HTMLDivElement>(null);

    const auth = useAppAuthState();
    const profile = useProfile();
    const queryClient = useQueryClient();

    const [skinModel, setSkinModel] = useState<"slim" | "default">("default");

    useEffect(() => {
        if (profile === undefined) {
            return;
        }

        setSkinModel(profile.slimArms ? "slim" : "default");
    }, [profile?.slimArms]);

    const handleFileUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];
        if (file) {
            if (file.type !== "image/png") {
                alert(t("pages.skins.errors.notImage"));
                return;
            }

            const data = new FormData();

            data.set("file", file);

            api.setSkin({ slim: skinModel === "slim" }, undefined, {
                headers: {
                    "X-Access-Token": auth?.accessToken,
                    "Content-Type": "multipart/form-data",
                },

                data,
            })
                .then(() => {
                    queryClient.invalidateQueries({ queryKey: ["profile"] });
                    console.log(
                        "Skin uploaded:",
                        file.name,
                        "Model:",
                        skinModel,
                    );
                })
                .catch(() => {
                    alert(t("pages.skins.errors.changeFailed"));
                });
        }
    };

    const handleResetSkin = () => {
        confirm(t("pages.skins.alerts.confirmReset")).then(result => {
            if (!result) {
                return;
            }

            api.removeSkin(null, undefined, {
                headers: { "X-Access-Token": auth?.accessToken },
            })
                .then(() => {
                    queryClient.invalidateQueries({ queryKey: ["profile"] });
                    console.log("Skin reset to default");
                })
                .catch(() => {
                    alert(t("pages.skins.errors.resetFailed"));
                });
        });
    };

    if (profile === undefined) {
        return (
            <div className="w-full h-full flex items-center justify-center">
                <Loader2 className="animate-spin" size={64} />
            </div>
        );
    }

    const displaySkin = profile?.skinUrl;
    const isDefaultSkin = displaySkin.includes("default");

    return (
        <div className="h-full flex justify-center overflow-y-auto custom-scrollbar px-1">
            <div className="max-w-2xl w-full">
                <div className="text-center mb-6">
                    <h2 className="text-3xl font-bold text-white mb-2">
                        {t("pages.skins.headings.first")}
                    </h2>
                    <p className="text-gray-400">
                        {t("pages.skins.headings.second")}
                    </p>
                </div>

                <div className="bg-[#2a1a4a] rounded-lg border border-purple-800/30 p-8 mb-6">
                    <div className="flex gap-8 items-start">
                        <div className="flex-shrink-0">
                            <div className="relative">
                                <div
                                    className="w-48 h-64 bg-[#1a0b2e] rounded-lg border-2 border-purple-500/50 overflow-hidden"
                                    ref={skinViewerRef}
                                >
                                    <ReactSkinview3d
                                        skinUrl={displaySkin}
                                        options={{
                                            model:
                                                profile.slimArms ? "slim" : (
                                                    "default"
                                                ),
                                        }}
                                        width={
                                            skinViewerRef.current?.clientWidth
                                            ?? 192
                                        }
                                        height={
                                            skinViewerRef.current?.clientHeight
                                            ?? 256
                                        }
                                    />
                                </div>

                                <div
                                    className={`absolute -top-3 -right-3 px-3 py-1 rounded-full text-xs font-bold ${
                                        isDefaultSkin ?
                                            "bg-blue-600 text-white"
                                        :   "bg-green-600 text-white"
                                    }`}
                                >
                                    {isDefaultSkin ?
                                        t("pages.skins.alerts.default")
                                    :   t("pages.skins.alerts.custom")}
                                </div>
                            </div>
                        </div>

                        <div className="flex-1">
                            <div className="bg-purple-900/20 border border-purple-500/30 rounded-lg p-5 mb-4">
                                <div className="flex items-center gap-2 mb-3">
                                    <User
                                        className="text-purple-400"
                                        size={20}
                                    />
                                    <h3 className="text-lg font-bold text-white">
                                        {t("pages.skins.headings.currentSkin")}
                                    </h3>
                                </div>
                                <p className="text-gray-400 text-sm mb-4">
                                    {isDefaultSkin ?
                                        t("pages.skins.alerts.defaultSkin")
                                    :   t("pages.skins.alerts.customSkin")}
                                </p>

                                <div className="bg-purple-950/40 border border-purple-500/20 rounded-lg p-3">
                                    <p className="text-xs text-gray-400 mb-1">
                                        <strong>
                                            {t(
                                                "pages.skins.alerts.requirements.name",
                                            )}
                                        </strong>
                                    </p>
                                    <ul className="text-xs text-gray-500 space-y-0.5">
                                        <li>
                                            •{" "}
                                            {t(
                                                "pages.skins.alerts.requirements.format",
                                                { value: "PNG" },
                                            )}
                                        </li>
                                        <li>
                                            •{" "}
                                            {t(
                                                "pages.skins.alerts.requirements.imageSize",
                                                { value: "64x64" },
                                            )}
                                        </li>
                                        <li>
                                            •{" "}
                                            {t(
                                                "pages.skins.alerts.requirements.maxFileSize",
                                                { value: 1 },
                                            )}
                                        </li>
                                    </ul>
                                </div>
                            </div>

                            <div className="bg-purple-900/20 border border-purple-500/30 rounded-lg p-5 mb-4">
                                <div className="flex items-center gap-2 mb-3">
                                    <User
                                        className="text-purple-400"
                                        size={18}
                                    />
                                    <h3 className="text-sm font-bold text-white">
                                        {t("pages.skins.fields.model.name")}
                                    </h3>
                                </div>
                                <p className="text-gray-400 text-xs mb-3">
                                    {t("pages.skins.fields.model.description")}
                                </p>

                                <div className="flex gap-3">
                                    <label className={`flex-1 cursor-pointer`}>
                                        <input
                                            type="radio"
                                            name="skinModel"
                                            value="default"
                                            checked={skinModel === "default"}
                                            onChange={e =>
                                                setSkinModel(
                                                    e.target.value as
                                                        | "default"
                                                        | "slim",
                                                )
                                            }
                                            className="sr-only"
                                        />
                                        <div
                                            className={`p-3 rounded-lg border-2 transition-all duration-200 ${
                                                skinModel === "default" ?
                                                    "border-purple-500 bg-purple-600/30"
                                                :   "border-purple-500/30 bg-purple-900/20 hover:border-purple-500/50"
                                            }`}
                                        >
                                            <div className="text-center">
                                                <div className="text-2xl mb-1">
                                                    🦾
                                                </div>
                                                <p className="text-white font-bold text-sm">
                                                    Default
                                                </p>
                                                <p className="text-gray-400 text-xs">
                                                    {t(
                                                        "pages.skins.fields.model.values.default",
                                                    )}
                                                </p>
                                            </div>
                                        </div>
                                    </label>

                                    <label className={`flex-1 cursor-pointer`}>
                                        <input
                                            type="radio"
                                            name="skinModel"
                                            value="slim"
                                            checked={skinModel === "slim"}
                                            onChange={e =>
                                                setSkinModel(
                                                    e.target.value as
                                                        | "default"
                                                        | "slim",
                                                )
                                            }
                                            className="sr-only"
                                        />
                                        <div
                                            className={`p-3 rounded-lg border-2 transition-all duration-200 ${
                                                skinModel === "slim" ?
                                                    "border-purple-500 bg-purple-600/30"
                                                :   "border-purple-500/30 bg-purple-900/20 hover:border-purple-500/50"
                                            }`}
                                        >
                                            <div className="text-center">
                                                <div className="text-2xl mb-1">
                                                    💪
                                                </div>
                                                <p className="text-white font-bold text-sm">
                                                    Slim
                                                </p>
                                                <p className="text-gray-400 text-xs">
                                                    {t(
                                                        "pages.skins.fields.model.values.slim",
                                                    )}
                                                </p>
                                            </div>
                                        </div>
                                    </label>
                                </div>
                            </div>

                            <div className="space-y-3">
                                <label className="block">
                                    <input
                                        type="file"
                                        accept="image/png"
                                        onClick={event =>
                                            (event.currentTarget.value = "")
                                        }
                                        onChange={handleFileUpload}
                                        className="hidden"
                                    />
                                    <div className="flex items-center justify-center gap-2 w-full px-4 py-3 bg-purple-600 hover:bg-purple-500 text-white rounded-lg transition-all duration-200 border border-purple-500 shadow-lg shadow-purple-900/50 font-bold cursor-pointer">
                                        <Upload size={20} />
                                        <span>
                                            {t("pages.skins.buttons.upload")}
                                        </span>
                                    </div>
                                </label>

                                {!isDefaultSkin && (
                                    <button
                                        onClick={handleResetSkin}
                                        className="flex items-center justify-center gap-2 w-full px-4 py-3 bg-gray-700 hover:bg-gray-600 text-white rounded-lg transition-all duration-200 border border-gray-600 font-bold"
                                    >
                                        <RotateCcw size={20} />
                                        <span>
                                            {t("pages.skins.buttons.reset")}
                                        </span>
                                    </button>
                                )}
                            </div>
                        </div>
                    </div>
                </div>

                <div className="bg-[#2a1a4a] rounded-lg border border-blue-500/30 p-4">
                    <div className="flex items-start gap-3">
                        <div className="flex-shrink-0 w-8 h-8 bg-blue-600 rounded-full flex items-center justify-center">
                            <span className="text-white font-bold text-sm">
                                i
                            </span>
                        </div>
                        <div>
                            <h4 className="text-white font-bold mb-1">
                                {t("pages.skins.alerts.howTo.name")}
                            </h4>
                            <p className="text-gray-400 text-sm">
                                {t("pages.skins.alerts.howTo.message")}
                            </p>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
