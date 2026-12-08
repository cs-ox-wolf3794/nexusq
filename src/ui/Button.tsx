import type { ButtonHTMLAttributes, ReactNode } from "react";
import { Icon, type IconName } from "./Icon";

/** The one button. Variants: primary (one per screen), secondary, ghost (inline text
 *  action). Sizes: md (44px touch target) and sm (36px, dense rows). */
export type ButtonVariant = "primary" | "secondary" | "ghost";
export function Button({
  variant = "secondary",
  size = "md",
  icon,
  iconAfter,
  className,
  children,
  type = "button",
  ...rest
}: {
  variant?: ButtonVariant;
  size?: "md" | "sm";
  icon?: IconName;
  iconAfter?: IconName;
  children?: ReactNode;
} & ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button type={type} className={`btn btn-${variant} btn-${size}${className ? ` ${className}` : ""}`} {...rest}>
      {icon && <Icon name={icon} size={size === "sm" ? 16 : 18} />}
      {children !== undefined && children !== null && <span className="btn-label">{children}</span>}
      {iconAfter && <Icon name={iconAfter} size={size === "sm" ? 16 : 18} />}
    </button>
  );
}
