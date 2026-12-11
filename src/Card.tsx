import React from "react";

export interface CardProps {
  heading:React.ReactNode;
  media?:React.ReactNode;
  children?:React.ReactNode;
  className?:string;
}

export function Card({heading,media,children,className}:CardProps){
  return <article className={["di-card",className].filter(Boolean).join(" ")}>
    {media!=null&&<div className="di-card-media">{media}</div>}
    <div className="di-card-body">
      <div className="di-card-heading">{heading}</div>
      {children!=null&&<div className="di-card-detail">{children}</div>}
    </div>
  </article>;
}

export function CardGrid({children,className}:React.PropsWithChildren<{className?:string}>){
  return <div className={["di-card-grid",className].filter(Boolean).join(" ")}>{children}</div>;
}
