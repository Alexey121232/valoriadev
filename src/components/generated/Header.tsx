import { Swords } from "lucide-react";

export function Header() {
    return (
        <header className="bg-[#16082a] border-b border-purple-800/30 px-5 py-3 flex items-center justify-between">
            <div className="flex items-center gap-3">
                <Swords className="w-8 h-8 text-purple-400" />
                <div>
                    <h1 className="text-2xl font-bold bg-gradient-to-r from-purple-400 to-pink-400 bg-clip-text text-transparent">
                        VALORIA
                    </h1>
                    <p className="text-xs text-gray-400">Game Launcher</p>
                </div>
            </div>
        </header>
    );
}
