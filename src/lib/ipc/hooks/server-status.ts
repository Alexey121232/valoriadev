import { useQuery } from "@tanstack/react-query";
import { invoke } from "@tauri-apps/api/core";
import { ServerStatus } from "../types/server-status";

export function useServerStatus(host?: string): ServerStatus | undefined {
    const query = useQuery({
        queryKey: ["server-status", host],
        queryFn: () => invoke<ServerStatus>("get_server_status", { host }),
        enabled: host !== undefined,
        staleTime: 60000,
    });

    return query.data ?? undefined;
}
