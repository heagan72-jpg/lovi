import React, { useEffect, useState, useRef } from "react";
import { motion, AnimatePresence, useMotionValue } from "motion/react";

export interface FollowerPointerCardProps {
  children: React.ReactNode;
  className?: string;
  style?: React.CSSProperties;
  title?: string | React.ReactNode;
  color?: string;
  avatar?: string;
  disabled?: boolean;
  onPointerMove?: (coords: { x: number; y: number; normalizedX: number; normalizedY: number }) => void;
  partnerPointer?: {
    x: number;
    y: number;
    title?: string | React.ReactNode;
    color?: string;
    isDrawing?: boolean;
  } | null;
}

export const FollowerPointerCard = ({
  children,
  className,
  style,
  title,
  color = "#E11D48",
  avatar,
  disabled = false,
  onPointerMove,
  partnerPointer,
}: FollowerPointerCardProps) => {
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const ref = useRef<HTMLDivElement>(null);
  const [isInside, setIsInside] = useState<boolean>(false);

  const updateCoordinates = (clientX: number, clientY: number) => {
    if (!ref.current) return;
    const rect = ref.current.getBoundingClientRect();
    const relativeX = clientX - rect.left;
    const relativeY = clientY - rect.top;
    
    x.set(relativeX);
    y.set(relativeY);

    if (onPointerMove && rect.width > 0 && rect.height > 0) {
      onPointerMove({
        x: relativeX,
        y: relativeY,
        normalizedX: Math.max(0, Math.min(1, relativeX / rect.width)),
        normalizedY: Math.max(0, Math.min(1, relativeY / rect.height)),
      });
    }
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (disabled) return;
    if (!isInside) setIsInside(true);
    updateCoordinates(e.clientX, e.clientY);
  };

  const handleTouchMove = (e: React.TouchEvent<HTMLDivElement>) => {
    if (disabled || !e.touches || e.touches.length === 0) return;
    if (!isInside) setIsInside(true);
    updateCoordinates(e.touches[0].clientX, e.touches[0].clientY);
  };

  const handleMouseLeave = () => {
    setIsInside(false);
  };

  const handleMouseEnter = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!disabled) {
      setIsInside(true);
      updateCoordinates(e.clientX, e.clientY);
    }
  };

  return (
    <div
      onMouseLeave={handleMouseLeave}
      onMouseEnter={handleMouseEnter}
      onMouseMove={handleMouseMove}
      onTouchMove={handleTouchMove}
      onTouchStart={(e) => {
        if (!disabled && e.touches && e.touches[0]) {
          setIsInside(true);
          updateCoordinates(e.touches[0].clientX, e.touches[0].clientY);
        }
      }}
      onTouchEnd={() => setIsInside(false)}
      style={{
        position: "relative",
        cursor: "crosshair",
        ...style
      }}
      ref={ref}
      className={className}
    >
      {/* 1. Local User Follower Pointer */}
      <AnimatePresence>
        {isInside && !disabled && (
          <FollowPointer 
            x={x} 
            y={y} 
            title={title} 
            color={color} 
            avatar={avatar} 
          />
        )}
      </AnimatePresence>

      {/* 2. Real-time Remote Partner Pointer */}
      <AnimatePresence>
        {partnerPointer && (
          <PartnerFollowPointer 
            x={partnerPointer.x} 
            y={partnerPointer.y} 
            title={partnerPointer.title} 
            color={partnerPointer.color || "#E11D48"}
            isDrawing={partnerPointer.isDrawing}
          />
        )}
      </AnimatePresence>

      {children}
    </div>
  );
};

export const FollowPointer = ({
  x,
  y,
  title,
  color,
  avatar,
}: {
  x: any;
  y: any;
  title?: string | React.ReactNode;
  color?: string;
  avatar?: string;
}) => {
  const badgeColor = color || "#2B3A4C";

  return (
    <motion.div
      style={{
        position: "absolute",
        top: 0,
        left: 0,
        x,
        y,
        pointerEvents: "none",
        zIndex: 1000,
        transformOrigin: "top left",
      }}
      initial={{ scale: 0.7, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      exit={{ scale: 0, opacity: 0 }}
      transition={{ duration: 0.12, ease: "easeOut" }}
    >
      {/* Custom Drawing Stylus Arrow */}
      <svg
        stroke="currentColor"
        fill="currentColor"
        strokeWidth="1"
        viewBox="0 0 16 16"
        style={{
          width: "22px",
          height: "22px",
          color: badgeColor,
          transform: "translate(-3px, -3px) rotate(-70deg)",
          filter: "drop-shadow(0 2px 4px rgba(0, 0, 0, 0.35))",
          display: "block"
        }}
        xmlns="http://www.w3.org/2000/svg"
      >
        <path d="M14.082 2.182a.5.5 0 0 1 .103.557L8.528 15.467a.5.5 0 0 1-.917-.007L5.57 10.694.803 8.652a.5.5 0 0 1-.006-.916l12.728-5.657a.5.5 0 0 1 .556.103z" />
      </svg>

      {/* User Label Badge */}
      <motion.div
        style={{
          backgroundColor: badgeColor,
          color: "#FFFFFF",
          padding: "3px 9px",
          borderRadius: "999px",
          fontSize: "11px",
          fontWeight: 600,
          whiteSpace: "nowrap",
          boxShadow: "0 4px 12px rgba(0, 0, 0, 0.2)",
          border: "1px solid rgba(255, 255, 255, 0.85)",
          display: "inline-flex",
          alignItems: "center",
          gap: "5px",
          marginTop: "2px",
          marginLeft: "6px"
        }}
        initial={{ scale: 0.7, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.7, opacity: 0 }}
      >
        {avatar && <span>{avatar}</span>}
        <span>{title || "You"}</span>
      </motion.div>
    </motion.div>
  );
};

export const PartnerFollowPointer = ({
  x,
  y,
  title,
  color = "#E11D48",
  isDrawing = false,
}: {
  x: number;
  y: number;
  title?: string | React.ReactNode;
  color?: string;
  isDrawing?: boolean;
}) => {
  return (
    <motion.div
      style={{
        position: "absolute",
        top: 0,
        left: 0,
        pointerEvents: "none",
        zIndex: 1001,
        transformOrigin: "top left",
      }}
      initial={{ x, y, scale: 0.7, opacity: 0 }}
      animate={{
        x,
        y,
        scale: isDrawing ? 1.15 : 1,
        opacity: 1
      }}
      exit={{ scale: 0.4, opacity: 0 }}
      transition={{
        x: { type: "spring", damping: 28, stiffness: 380, mass: 0.4 },
        y: { type: "spring", damping: 28, stiffness: 380, mass: 0.4 },
        scale: { duration: 0.12 }
      }}
    >
      {/* Partner Drawing Arrow */}
      <svg
        stroke="currentColor"
        fill="currentColor"
        strokeWidth="1"
        viewBox="0 0 16 16"
        style={{
          width: "24px",
          height: "24px",
          color: color,
          transform: "translate(-3px, -3px) rotate(-70deg)",
          filter: "drop-shadow(0 2px 6px rgba(0, 0, 0, 0.4))",
          display: "block"
        }}
        xmlns="http://www.w3.org/2000/svg"
      >
        <path d="M14.082 2.182a.5.5 0 0 1 .103.557L8.528 15.467a.5.5 0 0 1-.917-.007L5.57 10.694.803 8.652a.5.5 0 0 1-.006-.916l12.728-5.657a.5.5 0 0 1 .556.103z" />
      </svg>

      {/* Partner Info Badge */}
      <div
        style={{
          backgroundColor: color,
          color: "#FFFFFF",
          padding: "3px 10px",
          borderRadius: "999px",
          fontSize: "11px",
          fontWeight: 700,
          whiteSpace: "nowrap",
          boxShadow: isDrawing ? "0 0 12px " + color + "88, 0 4px 12px rgba(0, 0, 0, 0.25)" : "0 4px 12px rgba(0, 0, 0, 0.2)",
          border: "1.5px solid #FFFFFF",
          display: "inline-flex",
          alignItems: "center",
          gap: "5px",
          marginTop: "2px",
          marginLeft: "6px",
          transition: "box-shadow 0.15s ease"
        }}
      >
        <span>{isDrawing ? "🎨" : "✏️"}</span>
        <span>{title || "Partner"}</span>
        {isDrawing && (
          <span style={{ fontSize: "10px", opacity: 0.92, fontWeight: 500 }}>
            • drawing
          </span>
        )}
      </div>
    </motion.div>
  );
};

export default FollowerPointerCard;
