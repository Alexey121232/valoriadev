import { useQuery } from "@tanstack/react-query";
import { ModpackDto } from "../../../openapi";
import { api } from "..";
import { useAppAuthState, useProfile } from "../../../state/auth";
import { useErrorCapture } from "../../../hooks/error-capture";

export function useModpacks(): ModpackDto[] {
    const profile = useProfile();
    const auth = useAppAuthState();

    const query = useQuery({
        queryKey: ["modpacks"],

        queryFn: () =>
            api.getModpacks(null, undefined, {
                headers: { "X-Access-Token": auth?.accessToken },
            }),

        enabled:
            profile !== undefined
            && profile.ban === undefined
            && (profile.hasTotp || !profile.forcedTotp),
    });

    useErrorCapture("Error while fetching modpacks", query.error);

    return query.data?.data.modpacks ?? [];
}
