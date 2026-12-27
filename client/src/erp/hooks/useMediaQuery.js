import {
    useMemo,
    useSyncExternalStore,
} from "react";


// ==================================================
// Responsive Media Query Hook
// ==================================================

export function useMediaQuery(query) {

    const mediaQueryList = useMemo(() => {

        if (

            typeof window === "undefined" ||

            typeof window.matchMedia !== "function"

        ) {

            return null;

        }

        return window.matchMedia(query);

    }, [query]);


    // ==============================================
    // External store subscription
    // ==============================================

    const store = useMemo(() => ({

        subscribe(onStoreChange) {

            if (!mediaQueryList) {

                return () => { };

            }

            mediaQueryList.addEventListener(

                "change",

                onStoreChange

            );

            return () => {

                mediaQueryList.removeEventListener(

                    "change",

                    onStoreChange

                );

            };

        },


        getSnapshot() {

            return mediaQueryList?.matches ?? false;

        },


        getServerSnapshot() {

            return false;

        },

    }), [mediaQueryList]);


    return useSyncExternalStore(

        store.subscribe,

        store.getSnapshot,

        store.getServerSnapshot

    );

}