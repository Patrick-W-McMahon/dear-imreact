import {useMemo,type ReactNode} from "react";
import {CodeView} from "./CodeView.js";

type HeadingLevel=1|2|3|4|5|6;
type Block=
  | {kind:"heading";level:HeadingLevel;text:string}
  | {kind:"paragraph";text:string}
  | {kind:"list";ordered:boolean;start:number;items:string[]}
  | {kind:"code";text:string;language?:string};

export interface MarkdownRenderers {
  heading?:(props:{level:HeadingLevel;children:ReactNode})=>ReactNode;
  paragraph?:(props:{children:ReactNode})=>ReactNode;
  /** Called only for destinations that passed the built-in URL policy. */
  link?:(props:{href:string;children:ReactNode})=>ReactNode;
  codeBlock?:(props:{code:string;language?:string})=>ReactNode;
}
export interface MarkdownViewerProps {
  source:string;
  className?:string;
  label?:string;
  /** Trusted app code. Markdown input never determines which callbacks run. */
  renderers?:MarkdownRenderers;
}

const maxCharacters=200_000,maxLines=5_000;
const fence=/^ {0,3}(`{3,}|~{3,})\s*([\w+#.-]{1,24})?\s*$/;
const heading=/^ {0,3}(#{1,6})[ \t]+(.*)$/;
const bullet=/^ {0,3}(?:([-+*])|(\d{1,6})[.])[ \t]+(.*)$/;
function parse(source:string){
  const allLines=source.slice(0,maxCharacters).replace(/\r\n?/g,"\n").split("\n");
  const lines=allLines.slice(0,maxLines), blocks:Block[]=[];
  const truncated=source.length>maxCharacters||allLines.length>maxLines;
  for(let i=0;i<lines.length;){
    const line=lines[i];
    if(!line.trim()){i++;continue;}
    const opener=fence.exec(line), title=heading.exec(line), firstItem=bullet.exec(line);
    if(opener){
      i++;
      const marker=opener[1], code:string[]=[];
      while(i<lines.length){
        const close=lines[i].trim();
        if(close.length>=marker.length&&Array.from(close).every(char=>char===marker[0]))break;
        code.push(lines[i++]);
      }
      if(i<lines.length)i++;
      blocks.push({kind:"code",text:code.join("\n"),language:opener[2]});
    }else if(title){
      blocks.push({kind:"heading",level:title[1].length as HeadingLevel,text:title[2]});
      i++;
    }else if(firstItem){
      const ordered=firstItem[2]!=null, items=[firstItem[3]];
      while(++i<lines.length){
        const next=bullet.exec(lines[i]);
        if(!next||(next[2]!=null)!==ordered)break;
        items.push(next[3]);
      }
      blocks.push({kind:"list",ordered,start:ordered?Number(firstItem[2]):1,items});
    }else{
      const paragraph=[line.trim()];
      while(++i<lines.length&&lines[i].trim()&&!fence.test(lines[i])&&!heading.test(lines[i])&&!bullet.test(lines[i])){
        paragraph.push(lines[i].trim());
      }
      blocks.push({kind:"paragraph",text:paragraph.join(" ")});
    }
  }
  return {blocks,truncated};
}

const base="https://relative.invalid/", baseOrigin=new URL(base).origin;
function safeHref(href:string):string|undefined{
  if(!href||/[\s\\\u0000-\u001f\u007f-\u009f]/u.test(href)||href.startsWith("//"))return;
  if(/^mailto:/i.test(href))return /^mailto:[a-z\d._+-]+@[a-z\d.-]+$/i.test(href)?href:undefined;
  try{
    const url=new URL(href,base);
    if(/^[a-z][a-z\d+.-]*:/i.test(href)){
      if(!/^https?:\/\//i.test(href)||!["http:","https:"].includes(url.protocol)||url.username||url.password)return;
    }else if(url.origin!==baseOrigin)return;
    return href;
  }catch{return;}
}

function inline(text:string,renderers?:MarkdownRenderers){
  const tokens=/<[^<>]{1,256}>|`([^`\n]{1,512})`|\[([^\[\]\n]{1,256})\]\(([^()\s]{1,1024})\)|\*\*([^*\n]{1,256})\*\*|\*([^*\n]{1,256})\*/g;
  const nodes:ReactNode[]=[];
  let offset=0;
  for(const match of text.matchAll(tokens)){
    const at=match.index!;
    if(at>offset)nodes.push(text.slice(offset,at));
    const [raw,code,label,destination,strong,emphasis]=match;
    if(code!==undefined)nodes.push(<code key={at}>{code}</code>);
    else if(label!==undefined){
      const href=text[at-1]==="!"?undefined:safeHref(destination);
      nodes.push(href?<span key={at}>{renderers?.link?renderers.link({href,children:label}):<a href={href}>{label}</a>}</span>:raw);
    }else if(strong!==undefined)nodes.push(<strong key={at}>{strong}</strong>);
    else if(emphasis!==undefined)nodes.push(<em key={at}>{emphasis}</em>);
    else nodes.push(raw);
    offset=at+raw.length;
  }
  if(offset<text.length)nodes.push(text.slice(offset));
  return nodes;
}

/** A bounded read-only Markdown subset. Never injects HTML or fetches images. */
export function MarkdownViewer({source,className,label,renderers}:MarkdownViewerProps){
  const {blocks,truncated}=useMemo(()=>parse(source),[source]);
  return <article className={["di-markdown-viewer",className].filter(Boolean).join(" ")} aria-label={label} style={{overflowWrap:"anywhere"}}>
    {blocks.map((block,index)=>{
      if(block.kind==="code")return <div key={index}>{renderers?.codeBlock
        ?renderers.codeBlock({code:block.text,language:block.language})
        :<CodeView value={block.text} language={block.language} label="Code block"/>}</div>;
      if(block.kind==="list"){
        const entries=block.items.map((item,i)=><li key={i}>{inline(item,renderers)}</li>);
        return block.ordered?<ol key={index} start={block.start}>{entries}</ol>:<ul key={index}>{entries}</ul>;
      }
      const children=inline(block.text,renderers);
      if(block.kind==="heading"){
        const Heading=("h"+block.level) as `h${HeadingLevel}`;
        return renderers?.heading?<div key={index}>{renderers.heading({level:block.level,children})}</div>:<Heading key={index}>{children}</Heading>;
      }
      return renderers?.paragraph?<div key={index}>{renderers.paragraph({children})}</div>:<p key={index}>{children}</p>;
    })}
    {truncated&&<p>Preview truncated.</p>}
  </article>;
}
