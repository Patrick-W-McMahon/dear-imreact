const webpack = require("webpack");
const fs = require("node:fs");
const path = require("node:path");
const base = path.resolve(__dirname,"..");
const out = path.join(base,"demo-dist");
webpack({mode:"production",context:base,entry:path.join(base,"demo/main.mjs"),output:{path:out,filename:"workspace.js"},resolve:{alias:{"dear-imreact$":path.join(base,"dist/index.js")}},module:{rules:[{resourceQuery:/source/,type:"asset/source"}]},performance:{hints:false}},(error,stats)=>{
 if(error||stats.hasErrors()){console.error(error??stats.toString({all:false,errors:true}));process.exitCode=1;return;}
 for(const [from,to] of [["demo/index.html","index.html"],["src/style.css","style.css"],["demo/catalog.css","catalog.css"]]) fs.copyFileSync(path.join(base,from),path.join(out,to));
 console.log(stats.toString({all:false,assets:true}));
});
