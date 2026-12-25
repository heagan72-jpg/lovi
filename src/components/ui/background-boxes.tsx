"use client";
import React from "react";
import { motion } from "motion/react";

export interface BoxesCoreProps {
  className?: string;
  rowsCount?: number;
  colsCount?: number;
  borderColor?: string;
  iconColor?: string;
  [key: string]: any;
}

export const BoxesCore = ({ 
  className = "", 
  rowsCount = 75, 
  colsCount = 55, 
  borderColor = "rgba(100, 116, 139, 0.45)",
  iconColor,
  ...rest 
}: BoxesCoreProps) => {
  const rows = new Array(rowsCount).fill(1);
  const cols = new Array(colsCount).fill(1);
  const colors = [
    "#93c5fd",
    "#f9a8d4",
    "#86efac",
    "#fde047",
    "#fca5a5",
    "#d8b4fe",
    "#38bdf8",
    "#a5b4fc",
    "#c4b5fd",
  ];
  const getRandomColor = () => {
    return colors[Math.floor(Math.random() * colors.length)];
  };

  return (
    <div
      style={{
        position: "absolute",
        top: "50%",
        left: "50%",
        zIndex: 0,
        display: "flex",
        flexDirection: "row",
        width: "100%",
        height: "100%",
        padding: "1rem",
        transform: `translate(-50%, -50%) skewX(-48deg) skewY(14deg) scale(0.8) rotate(0deg) translateZ(0)`,
        transformOrigin: "center center",
        pointerEvents: "auto",
      }}
      className={`aceternity-boxes-container ${className}`}
      {...rest}
    >
      {rows.map((_, i) => (
        <div
          key={`row-${i}`}
          style={{
            position: "relative",
            width: "4rem",
            borderLeft: `1px solid ${borderColor}`,
            display: "flex",
            flexDirection: "column",
            boxSizing: "border-box",
            flexShrink: 0
          }}
        >
          {cols.map((_, j) => (
            <motion.div
              whileHover={{
                backgroundColor: `${getRandomColor()}`,
                transition: { duration: 0 },
              }}
              animate={{
                transition: { duration: 1.8 },
              }}
              key={`col-${j}`}
              style={{
                position: "relative",
                width: "4rem",
                height: "2.25rem",
                borderTop: `1px solid ${borderColor}`,
                borderRight: `1px solid ${borderColor}`,
                boxSizing: "border-box",
                cursor: "pointer",
                flexShrink: 0
              }}
            >
              {j % 2 === 0 && i % 2 === 0 ? (
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  fill="none"
                  viewBox="0 0 24 24"
                  strokeWidth="1.5"
                  stroke="currentColor"
                  style={{
                    position: "absolute",
                    top: "-14px",
                    left: "-22px",
                    width: "2.5rem",
                    height: "1.5rem",
                    strokeWidth: "1px",
                    color: iconColor || borderColor || "rgba(100, 116, 139, 0.6)",
                    pointerEvents: "none"
                  }}
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M12 6v12m6-6H6"
                  />
                </svg>
              ) : null}
            </motion.div>
          ))}
        </div>
      ))}
    </div>
  );
};

export const Boxes = React.memo(BoxesCore);
export default Boxes;
