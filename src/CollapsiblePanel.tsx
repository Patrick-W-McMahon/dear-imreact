import * as React from "react";

const tokens = {background:"bg",header:"header",hover:"hover",text:"text",muted:"muted",accent:"accent",
  border:"border",radius:"radius",headerPadding:"header-padding",bodyPadding:"body-padding",
  maxBodyHeight:"body-max",fontSize:"font-size",fontFamily:"font-family"} as const;
export type CollapsiblePanelTheme=Partial<Record<keyof typeof tokens,string>>;
export const lightPanelTheme:CollapsiblePanelTheme={
  background:"#f6faff",header:"#e8f1fc",hover:"#dceafa",text:"#172b48",
  muted:"#3f5776",accent:"#205da0",border:"#9aadca"
};
export interface CollapsiblePanelProps {
  title: React.ReactNode;
  children: React.ReactNode;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open:boolean)=>void;
  headingLevel?: 2|3|4|5|6;
  theme?: CollapsiblePanelTheme;
  className?:string;
  renderIndicator?: (open:boolean)=>React.ReactNode;
  /** Opt into a landmark for important content, not each item of a long list. */
  landmark?:boolean;
}
export function CollapsiblePanel({title,children,open,defaultOpen=true,onOpenChange,headingLevel=3,
  theme,className,renderIndicator,landmark=false}:CollapsiblePanelProps){
  const [innerOpen,setInnerOpen]=React.useState(defaultOpen);
  const expanded=open??innerOpen;
  const id=React.useId(), headerId=id+"-toggle",bodyId=id+"-body";
  const Heading=("h"+headingLevel) as "h2"|"h3"|"h4"|"h5"|"h6";
  const styles=Object.fromEntries(Object.entries(theme??{}).map(([key,value])=>["--di-panel-"+tokens[key as keyof CollapsiblePanelTheme],value])) as React.CSSProperties;
  return <section className={["di-panel",className].filter(Boolean).join(" ")} style={styles}>
    <Heading className="di-panel-heading">
      <button type="button" className="di-panel-toggle" id={headerId} aria-expanded={expanded} aria-controls={bodyId}
        onClick={()=>{if(open===undefined)setInnerOpen(!expanded);onOpenChange?.(!expanded);}}>
        <span className="di-panel-title">{title}</span>
        <span className="di-panel-indicator" aria-hidden="true">
          {renderIndicator?renderIndicator(expanded):<svg viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d={expanded?"m4.5 7 4.5 4.5L13.5 7":"m7 4.5 4.5 4.5L7 13.5"}/></svg>}
        </span>
      </button>
    </Heading>
    <div className="di-panel-body" id={bodyId} hidden={!expanded}
      role={landmark?"region":undefined} aria-labelledby={landmark?headerId:undefined}>
      {children}
    </div>
  </section>;
}
