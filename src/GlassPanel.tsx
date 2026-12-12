import {useId,type ReactNode} from "react";

export interface GlassPanelProps {
  heading: ReactNode;
  headingLevel?: 2|3|4|5|6;
  description?: ReactNode;
  children?: ReactNode;
  actions?: ReactNode;
  as?: "section"|"article";
  tone?: "neutral"|"accent"|"warm";
  theme?: "auto"|"light"|"dark";
  glow?: boolean;
  translucent?: boolean;
  className?: string;
}

/** Opt-in surface only. It never takes ownership of input, focus, dialog behavior or actions. */
export function GlassPanel({
  heading,headingLevel=2,description,children,actions,as:Element="section",tone="neutral",theme="auto",
  glow=false,translucent=true,className,
}:GlassPanelProps){
  const id=useId(), title=id+"-title", subtitle=id+"-description";
  const headings={2:"h2",3:"h3",4:"h4",5:"h5",6:"h6"} as const;
  const Heading=headings[headingLevel]??"h2";
  return <Element className={["di-glass-panel",className].filter(Boolean).join(" ")}
    aria-labelledby={title} aria-describedby={description!=null?subtitle:undefined} data-glass-theme={theme}
    data-glass-tone={tone} data-glass-glow={glow||undefined} data-glass-translucent={translucent||undefined}>
    <header className="di-glass-heading">
      <Heading id={title}>{heading}</Heading>
      {description!=null&&<div id={subtitle} className="di-glass-description">{description}</div>}
    </header>
    {children!=null&&<div className="di-glass-body">{children}</div>}
    {actions!=null&&<div className="di-glass-actions">{actions}</div>}
  </Element>;
}
