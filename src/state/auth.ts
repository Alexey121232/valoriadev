import { useEffect } from "react";
import { useNavigate } from "react-router";
import { create } from "zustand";
import { persist } from "zustand/middleware";
import { ProfileDto } from "../openapi";
import { useQuery } from "@tanstack/react-query";
import { api } from "../lib/api";

export interface AppAuthState {
    accessToken: string;
    expiresAt: string;
    autoRefresh: boolean;
}

export interface AppAuth {
    state?: AppAuthState;

    setState(state: AppAuthState): void;
    logout(): void;
}

export const useAppAuth = create<AppAuth>()(
    persist(
        set => ({
            setState(state) {
                set({ state });
            },

            logout() {
                set({ state: undefined });
            },
        }),

        { name: "auth" },
    ),
);

export function useAppAuthState(): AppAuthState | undefined {
    const navigate = useNavigate();
    const auth = useAppAuth();

    useEffect(() => {
        if (auth.state === undefined) {
            navigate("/sign-in");
        }
    }, [auth]);

    return auth.state;
}

export function useProfile(): ProfileDto | undefined {
    const auth = useAppAuth();
    const authState = useAppAuthState();

    const { data, error } = useQuery({
        queryKey: ["profile"],
        queryFn: async () =>
            await api.getProfile(null, undefined, {
                headers: { "X-Access-Token": authState!.accessToken },
            }),
        enabled: authState !== undefined,
    });

    useEffect(() => {
        if (error !== null) {
            auth.logout();
        }
    }, [error]);

    return data?.data;
}
