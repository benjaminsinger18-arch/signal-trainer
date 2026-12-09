"use client";

import { useState, useEffect, type FC, type ReactNode } from "react";
import { motion, LayoutGroup } from "motion/react";

/* ---------- Types ---------- */
interface TabItem {
    id: string;
    label: ReactNode;
}

interface ContinuousTabsProps {
    tabs?: TabItem[];
    defaultActiveId?: string;
    activeId?: string; // set from outside, e.g. the bookmarklet switching to LinkedIn
    onChange?: (id: string) => void;
}

/* ---------- Defaults ---------- */
const DEFAULT_TABS: TabItem[] = [
    { id: "home", label: "Home" },
    { id: "interactions", label: "Interactions" },
    { id: "resources", label: "Resources" },
    { id: "docs", label: "Docs" },
];

export const ContinuousTabs: FC<ContinuousTabsProps> = ({
    tabs = DEFAULT_TABS,
    defaultActiveId = "home",
    activeId,
    onChange,
}) => {
    const [active, setActive] = useState<string>(activeId ?? defaultActiveId);
    useEffect(() => {
        if (activeId) setActive(activeId);
    }, [activeId]);
    const [isMounted, setIsMounted] = useState<boolean>(false);

    useEffect(() => {
        requestAnimationFrame(() => setIsMounted(true));
    }, []);

    const handleChange = (id: string) => {
        setActive(id);
        onChange?.(id);
    };

    if (!isMounted) return null;

    return (
        <LayoutGroup>
            <nav
                className="
          relative flex items-center gap-0.5 sm:gap-1 p-1 sm:p-1.5
            rounded-full
            border border-border
            bg-linear-to-b from-card to-border
            shadow-[inset_0_-2px_4px_rgba(0,0,0,0.08),
                    inset_0_1px_0_rgba(255,255,255,0.9),
                    0_4px_12px_rgba(0,0,0,0.03)]
            transition-all duration-300
          "
            >
                {tabs.map((tab) => {
                    const isActive = active === tab.id;

                    return (
                        <motion.button
                            key={tab.id}
                            type="button"
                            onClick={() => handleChange(tab.id)}
                            whileHover={{ scale: 1.06 }}
                            whileTap={{ scale: 0.97 }}
                            transition={{ type: "spring", stiffness: 400, damping: 22 }}
                            className={`relative px-4 py-2 sm:px-6 sm:py-3 rounded-full outline-none cursor-pointer transition-[background-color,box-shadow] duration-200 ${
                                isActive
                                    ? "hover:shadow-[0_0_0_4px_rgba(16,24,40,0.08),0_6px_16px_rgba(16,24,40,0.18)]"
                                    : "hover:bg-white hover:shadow-[0_0_0_1px_rgba(16,24,40,0.06),0_6px_16px_rgba(16,24,40,0.12)]"
                            }`}
                        >
                            {/* Active pill */}
                            {isActive && (
                                <motion.div
                                    layoutId="active-pill"
                                    transition={{
                                        type: "spring",
                                        stiffness: 380,
                                        damping: 30,
                                        mass: 0.9,
                                    }}
                                    className="
                      absolute inset-0 rounded-full
                      bg-primary
                      shadow-xs
                    "
                                />
                            )}

                            {/* Text */}
                            <motion.span
                                layout="position"
                                className={`relative z-10 text-sm sm:text-base font-semibold transition-colors duration-200
                    ${isActive
                                        ? "text-primary-foreground"
                                        : "text-foreground"
                                    }
                  `}
                            >
                                {tab.label}
                            </motion.span>
                        </motion.button>
                    );
                })}
            </nav>
        </LayoutGroup>
    );
};