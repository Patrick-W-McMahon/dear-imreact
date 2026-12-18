const webpack = require("webpack");
const fs = require("node:fs");
const {createHash} = require("node:crypto");
const path = require("node:path");
const base = path.resolve(__dirname,"..");
const out = path.join(base,"demo-dist");
webpack({mode:"production",optimization:{minimize:false,concatenateModules:false},context:base,entry:{workspace:path.join(base,"demo/main.mjs"),canvas3d:path.join(base,"demo/canvas3d-preview.mjs")},output:{path:out,filename:"[name].js"},resolve:{alias:{"dear-imreact$":path.join(base,"dist/index.js")}},module:{rules:[{test:/\.webm$/,type:"asset/inline"},{resourceQuery:/source/,type:"asset/source"},{test:/\.jsx$/,resourceQuery:{not:[/source/]},use:path.join(base,"scripts/demo-jsx-loader.cjs")}]},performance:{hints:false}},(error,stats)=>{
 if(error||stats.hasErrors()){console.error(error??stats.toString({all:false,errors:true}));process.exitCode=1;return;}
 for(const [from,to] of [["src/style.css","style.css"],["demo/catalog.css","catalog.css"]]) fs.copyFileSync(path.join(base,from),path.join(out,to));
 fs.cpSync(path.join(base,"demo/canvas3d-media"),path.join(out,"canvas3d-media"),{recursive:true});
 const preview=fs.readFileSync(path.join(base,"demo/canvas3d-preview.html"),"utf8").replace(/(style.css|canvas3d.js)(?=")/g,(file)=>file+"?v="+createHash("sha256").update(fs.readFileSync(path.join(out,file))).digest("hex").slice(0,12));
 fs.writeFileSync(path.join(out,"canvas3d-preview.html"),preview);
 const template=fs.readFileSync(path.join(base,"demo/index.html"),"utf8");
 const html=template.replace(/\.\/(style\.css|catalog\.css|workspace\.js)(?=")/g,(url,file)=>{
  const hash=createHash("sha256").update(fs.readFileSync(path.join(out,file))).digest("hex").slice(0,12);
  return url+"?v="+hash;
 });
 fs.writeFileSync(path.join(out,"index.html"),html);
 console.log(stats.toString({all:false,assets:true}));
});
