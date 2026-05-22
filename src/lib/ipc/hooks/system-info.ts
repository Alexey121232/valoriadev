import { useQuery } from "@tanstack/react-query";
import { invoke } from "@tauri-apps/api/core";
import { useErrorCapture } from "../../../hooks/error-capture";
import { SystemInfo } from "../types/system-info";

export function useSystemInfo(): SystemInfo {
    const query = useQuery({
        queryKey: ["system-info"],
        queryFn: () => invoke<SystemInfo>("get_system_info"),
    });

    useErrorCapture("Error while getting system info", query.error);

    return query.data ?? { totalMemory: 0, cpus: 0 };
}
