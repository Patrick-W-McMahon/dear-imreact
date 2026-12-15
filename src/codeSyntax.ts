export type CodeTokenKind="comment"|"keyword"|"string"|"number"|"literal"|"name";
export type CodeSyntaxColors=Partial<Record<CodeTokenKind,string>>;
type Token={text:string;kind?:CodeTokenKind};
const aliases:Record<string,string>={js:"js",javascript:"js",jsx:"js",ts:"js",typescript:"js",tsx:"js",py:"py",python:"py",json:"json"};
const js=new Set("async await break case catch class const continue default delete do else export extends finally for from function if implements import in instanceof interface let new of private protected public return static super switch this throw try type typeof var void while with yield as satisfies readonly enum".split(" "));
const py=new Set("and as assert async await break class continue def del elif else except finally for from global if import in is lambda nonlocal not or pass raise return try while with yield match case".split(" "));
const literals=new Set(["true","false","null","undefined","True","False","None"]);
const grammars={
 js:/(?<comment>\/\*[\s\S]*?(?:\*\/|$)|\/\/[^\r\n]*)|(?<string>"(?:\\.|[^"\\\r\n])*"?|'(?:\\.|[^'\\\r\n])*'?|\x60(?:\\[\s\S]|[^\x60\\])*\x60?)|(?<number>\b(?:0[xX][0-9a-fA-F]+|\d+(?:\.\d+)?(?:[eE][+-]?\d+)?)\b)|(?<word>[A-Za-z_$][\w$]*)/g,
 py:/(?<comment>#[^\r\n]*)|(?<string>"""[\s\S]*?(?:"""|$)|'''[\s\S]*?(?:'''|$)|"(?:\\.|[^"\\\r\n])*"?|'(?:\\.|[^'\\\r\n])*'?)|(?<number>\b(?:0[xX][0-9a-fA-F]+|\d+(?:\.\d+)?(?:[eE][+-]?\d+)?)\b)|(?<word>[A-Za-z_]\w*)/g,
 json:/(?<string>"(?:\\.|[^"\\\r\n])*"?)|(?<number>-?\b\d+(?:\.\d+)?(?:[eE][+-]?\d+)?\b)|(?<word>[A-Za-z_]\w*)/g
};
/** Lightweight lexical coloring, never evaluates the displayed text. */
export function tokenizeCode(source:string,language?:string):Token[]|null{
 const key=(language??"").trim().toLowerCase();
 if(!Object.hasOwn(aliases,key)||source.length>60_000)return null;
 const lang=aliases[key]! as keyof typeof grammars, tokens:Token[]=[];
 let start=0;
 for(const m of source.matchAll(grammars[lang])){
  const group=m.groups!, text=m[0], i=m.index!;
  let kind:CodeTokenKind|undefined;
  if(group.comment)kind="comment";
  else if(group.string)kind=lang==="json"&&/^\s*:/.test(source.slice(i+text.length,i+text.length+80))?"name":"string";
  else if(group.number)kind="number";
  else if(literals.has(text))kind="literal";
  else if(lang!=="json"&&(lang==="js"?js:py).has(text))kind="keyword";
  if(!kind)continue;
  if(tokens.length>=4000)return null;
  if(i>start)tokens.push({text:source.slice(start,i)});
  tokens.push({kind,text});
  start=i+text.length;
 }
 if(start<source.length)tokens.push({text:source.slice(start)});
 return tokens;
}
