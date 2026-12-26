import {
    Inbox,
    SearchX,
    ShoppingBag,
    UsersRound,
    Package,
    FileText,
    BellOff,
    CalendarDays,
} from "lucide-react";

import FeedbackState from "../FeedbackState/FeedbackState";


const EMPTY_STATE_PRESETS = {

    default: {
        icon: Inbox,
        title: "No records found",
        description:
            "There are no records to display.",
    },

    search: {
        icon: SearchX,
        title: "No matching results",
        description:
            "Try changing your search or clearing the applied filters.",
    },

    customers: {
        icon: UsersRound,
        title: "No customers yet",
        description:
            "Customer records will appear here once they are added.",
    },

    orders: {
        icon: ShoppingBag,
        title: "No orders yet",
        description:
            "New restaurant orders will appear here.",
    },

    inventory: {
        icon: Package,
        title: "No inventory items",
        description:
            "Add inventory items to start managing your restaurant stock.",
    },

    documents: {
        icon: FileText,
        title: "No documents found",
        description:
            "Available documents will appear here.",
    },

    notifications: {
        icon: BellOff,
        title: "You're all caught up",
        description:
            "There are no new notifications.",
    },

    calendar: {
        icon: CalendarDays,
        title: "No scheduled events",
        description:
            "Upcoming events will appear here.",
    },

};


const EmptyState = ({
    preset = "default",

    icon,
    title,
    description,

    announce = false,

    ...props
}) => {

    const configuration = Object.hasOwn(
        EMPTY_STATE_PRESETS,
        preset
    )
        ? EMPTY_STATE_PRESETS[preset]
        : EMPTY_STATE_PRESETS.default;

    return (
        <FeedbackState
            {...props}

            variant="neutral"

            icon={
                icon === undefined
                    ? configuration.icon
                    : icon
            }

            title={
                title ??
                configuration.title
            }

            description={
                description ??
                configuration.description
            }

            announcement={
                announce
                    ? "status"
                    : undefined
            }
        />
    );
};

export default EmptyState;