import { useContext } from "react";

import AuthContext from "../context/AuthContext";


// ==================================================
// Authentication context hook
// ==================================================

export function useAuth() {

    const context = useContext(AuthContext);

    if (context === null) {

        throw new Error(
            "useAuth must be used within an AuthProvider."
        );
    }

    return context;
}