import { useQuery } from "@tanstack/react-query";
import { ModpackMetadata } from "../types/modpack-metadata";
import { invoke } from "@tauri-apps/api/core";
import { useErrorCapture } from "../../../hooks/error-capture";

export function useModpackMetadata(
    gameDir: string,
    id: string,
): ModpackMetadata | undefined {
    const query = useQuery({
        queryKey: ["modpack-metadata", gameDir, id],
        queryFn: () =>
            invoke<ModpackMetadata | null>("get_modpack_metadata", {
                gameDir,
                id,
            }),
    });

    useErrorCapture("Error while getting modpack metadata", query.error);

    return query.data ?? undefined;
}
