// npm install --prefix <tempdir> --ignore-scripts three@0.180.0 esbuild@0.25.11
// node scripts/build-blender-webgl.cjs <tempdir>
const {resolve,join}=require("node:path");
const {readFileSync}=require("node:fs");
const dir=resolve(process.argv[2]||".","node_modules");
const license=readFileSync(join(dir,"three","LICENSE"),"utf8");
require(join(dir,"esbuild")).buildSync({
  nodePaths:[dir], entryPoints:[join(__dirname,"blender-webgl.entry.js")],
  outfile:join(__dirname,"../blender-webgl.js"),
  minify:true,format:"iife",target:"es2020",bundle:true,
  banner:{js:"/*! three.js 0.180.0\n"+license+"\n*/"}
});
