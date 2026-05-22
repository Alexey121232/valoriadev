import { useQuery } from "@tanstack/react-query";
import { invoke } from "@tauri-apps/api/core";
import { useErrorCapture } from "../../../hooks/error-capture";

export function useInstances(): string[] {
    const query = useQuery({
        queryKey: ["instances"],
        queryFn: () => invoke<string[]>("list_instances"),
    });

    useErrorCapture("Error while getting the list of instances", query.error);

    return query.data ?? [];
}
