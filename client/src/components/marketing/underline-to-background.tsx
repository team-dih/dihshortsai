"use client"

import type { ComponentPropsWithRef, CSSProperties, ElementType } from "react"
import { motion, ValueAnimationTransition } from "motion/react"

import { cn } from "@/lib/utils"

const MotionText = motion.create(function TextTag({
  as: Tag = "span",
  ...props
}: ComponentPropsWithRef<"span"> & { as?: ElementType }) {
  return <Tag {...props} />
})

interface UnderlineProps {
  /**
   * The content to be displayed and animated
   */
  children: React.ReactNode

  /**
   * HTML Tag to render the component as
   * @default span
   */
  as?: ElementType

  /**
   * Optional class name for styling
   */
  className?: string

  /**
   * Animation transition configuration
   * @default { type: "spring", damping: 30, stiffness: 300 }
   */
  transition?: ValueAnimationTransition

  /**
   * The color that the text will animate to on hover
   */
  targetTextColor: string

  /**
   * The color of the underline background
   * @default currentColor
   */
  underlineColor?: string

  /**
   * Height of the underline as a ratio of font size
   * @default 0.1
   */
  underlineHeightRatio?: number

  /**
   * Padding of the underline as a ratio of font size
   * @default 0.01
   */
  underlinePaddingRatio?: number
}

export const UnderlineToBackground = ({
  children,
  as,
  className,
  transition = { type: "spring", damping: 30, stiffness: 300 },
  underlineHeightRatio = 0.1, // Default to 10% of font size
  underlinePaddingRatio = 0.01, // Default to 1% of font size
  targetTextColor = "#fef",
  underlineColor = "currentColor",
  ...props
}: UnderlineProps) => {
  // Animation variants for the underline background
  const underlineVariants = {
    idle: {
      height: "var(--underline-height)",
    },
    target: {
      height: "100%",
      transition: transition,
    },
  }

  return (
    <MotionText
      as={as}
      className={cn("group/underline relative inline-block cursor-pointer", className)}
      initial={false}
      animate="idle"
      whileHover="target"
      {...props}
    >
      <motion.div
        className="pointer-events-none absolute w-full"
        style={{
          "--underline-height": `${underlineHeightRatio}em`,
          height: "var(--underline-height)",
          bottom: `${-underlinePaddingRatio}em`,
          backgroundColor: underlineColor,
        } as CSSProperties}
        variants={underlineVariants}
        aria-hidden="true"
      />
      <span
        className="relative motion-safe:transition-colors group-hover/underline:[color:var(--underline-target-color)]"
        style={{ "--underline-target-color": targetTextColor } as CSSProperties}
      >
        {children}
      </span>
    </MotionText>
  )
}

UnderlineToBackground.displayName = "UnderlineToBackground"


