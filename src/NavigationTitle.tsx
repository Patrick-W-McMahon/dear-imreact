import React from "react";

export interface NavigationTitleProps {
  /** Plain text shown before the first navigation item. Blank text renders nothing. */
  title?: string;
}

/** A display label, not a command, so it never takes keyboard focus. */
export function NavigationTitle({title}: NavigationTitleProps) {
  const text = title?.trim();
  return text ? <span className="di-navigation-title" title={text}>{text}</span> : null;
}
